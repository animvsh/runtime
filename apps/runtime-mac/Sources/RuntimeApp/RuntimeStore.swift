import AppKit
import Foundation
import RuntimeKit

@MainActor
final class RuntimeStore: ObservableObject {
    @Published var signedIn = RuntimeKeychain.read(account: "access-token") != nil
    @Published var memberName = ""
    @Published var status = "Ready"
    @Published var errorMessage: String?
    @Published var draftVersionID: String?
    @Published var compilerMode: String?
    @Published var installedSkills: [String] = []
    @Published var codexOutput = ""
    @Published var codexSessionID: String?
    @Published var isBusy = false

    let relay = RecorderRelay()
    private let hotkey = FnHotkeyMonitor()
    private var device: Device?

    init() {
        do { try relay.start() } catch { errorMessage = error.localizedDescription }
        hotkey.onToggle = { [weak self] in Task { await self?.toggleRecording() } }
        hotkey.start()
        installCLI()
        if signedIn { Task { await bootstrap() } }
    }

    var pairingToken: String { RuntimeSettings.pairingToken }

    func login(email: String, password: String) async {
        await perform("Signing in") {
            _ = try await RuntimeAPI.shared.login(email: email, password: password)
            signedIn = true
            await bootstrap()
        }
    }

    func logout() {
        RuntimeKeychain.delete(account: "access-token")
        RuntimeKeychain.delete(account: "refresh-token")
        signedIn = false
        memberName = ""
    }

    func bootstrap() async {
        await perform("Connecting") {
            let me = try await RuntimeAPI.shared.me()
            memberName = me.member.display_name
            device = try await RuntimeAPI.shared.registerDevice(name: Host.current().localizedName ?? "Runtime Mac")
            status = "Connected"
        }
    }

    func toggleRecording() async {
        if relay.isRecording { await stopRecording() } else { await startRecording() }
    }

    func startRecording() async {
        guard let device else { errorMessage = "Sign in and register this Mac first"; return }
        await perform("Starting recording") {
            let recording = try await RuntimeAPI.shared.startRecording(deviceID: device.id, title: "Grant T-Bone project access", targetOrigin: RuntimeSettings.tboneURL.absoluteString)
            relay.begin(recordingID: recording.id)
            status = "Recording · press fn to stop"
        }
    }

    func stopRecording() async {
        guard let recordingID = relay.recordingID else { return }
        let events = relay.finish()
        await perform("Compiling skill") {
            guard events.count >= 3 else { throw APIError(error: "Record at least three semantic events before stopping") }
            try await RuntimeAPI.shared.upload(recordingID: recordingID, events: events)
            let response = try await RuntimeAPI.shared.finalize(recordingID: recordingID)
            let json = try JSONSerialization.jsonObject(with: response) as? [String: Any]
            let version = json?["version"] as? [String: Any]
            draftVersionID = version?["id"] as? String
            compilerMode = json?["compilerMode"] as? String
            status = "Draft skill compiled"
        }
    }

    func publishDraft() async {
        guard let draftVersionID else { return }
        await perform("Publishing") {
            _ = try await RuntimeAPI.shared.publish(versionID: draftVersionID)
            status = "Skill published"
            await syncSkills()
        }
    }

    func syncSkills() async {
        await perform("Syncing skills") {
            let manifest = try await RuntimeAPI.shared.manifest()
            installedSkills = try manifest.skills.map { try SkillInstaller.install($0).path }
            status = "\(installedSkills.count) skill(s) synced to Codex"
        }
    }

    func runWithCodex(employee: String, project: String, role: String, days: Int, justification: String) async {
        await perform("Codex is preparing the change") {
            await syncSkills()
            let prompt = """
            Use the installed tbone-grant-project-access skill. Prepare this change using the Runtime CLI, but stop after the dry-run preview and do not confirm it yet:
            employee: \(employee)
            project: \(project)
            role: \(role)
            days: \(days)
            justification: \(justification)
            Return the execution ID, approval ID, expiry, and exact preview. This is a high-risk write.
            """
            let result = try await CodexRunner.start(prompt: prompt)
            codexOutput = result.output
            codexSessionID = result.sessionID
            guard result.succeeded, result.sessionID != nil else { throw APIError(error: "Codex preview task failed") }
            status = "Codex preview ready · confirm to continue"
        }
    }

    func confirmCodexRun() async {
        guard let sessionID = codexSessionID else { return }
        await perform("Codex is executing and verifying") {
            let result = try await CodexRunner.resume(sessionID: sessionID, prompt: "The user has now explicitly confirmed the exact preview. Continue with the same Runtime skill: call the Runtime CLI with both the execution ID and approval ID from the preview, pass --confirm, then report the separate verification and audit result. Do not change any inputs.")
            codexOutput += "\n" + result.output
            guard result.succeeded else { throw APIError(error: "Codex execution task failed") }
            status = "Codex completed and verified the task"
        }
    }

    private func perform(_ nextStatus: String, operation: () async throws -> Void) async {
        isBusy = true; status = nextStatus; errorMessage = nil
        do { try await operation() } catch { errorMessage = error.localizedDescription; status = "Needs attention" }
        isBusy = false
    }

    private func installCLI() {
        let manager = FileManager.default
        let directory = manager.homeDirectoryForCurrentUser.appending(path: ".local/bin")
        let link = directory.appending(path: "runtime")
        let bundled = Bundle.main.bundleURL.appending(path: "Contents/MacOS/runtime")
        let sibling = URL(fileURLWithPath: CommandLine.arguments[0]).deletingLastPathComponent().appending(path: "runtime")
        let source = manager.isExecutableFile(atPath: bundled.path) ? bundled : sibling
        guard manager.isExecutableFile(atPath: source.path) else { return }
        try? manager.createDirectory(at: directory, withIntermediateDirectories: true)
        if manager.fileExists(atPath: link.path) { try? manager.removeItem(at: link) }
        try? manager.createSymbolicLink(at: link, withDestinationURL: source)
    }
}
