import Foundation

public struct CodexRunResult: Sendable {
    public let sessionID: String?
    public let output: String
    public let succeeded: Bool
}

public enum CodexRunner {
    public static func start(prompt: String) async throws -> CodexRunResult {
        try await run(arguments: ["exec", "--json", "--model", "gpt-5.6-luna", "--sandbox", "workspace-write", "--skip-git-repo-check", "--cd", FileManager.default.homeDirectoryForCurrentUser.path, prompt])
    }

    public static func resume(sessionID: String, prompt: String) async throws -> CodexRunResult {
        try await run(arguments: ["exec", "resume", sessionID, "--json", prompt])
    }

    private static func run(arguments: [String]) async throws -> CodexRunResult {
        let candidates = ["/opt/homebrew/bin/codex", "/usr/local/bin/codex", "/usr/bin/codex"]
        guard let executable = candidates.first(where: FileManager.default.isExecutableFile(atPath:)) else { throw APIError(error: "Codex CLI was not found") }
        return try await withCheckedThrowingContinuation { continuation in
            let process = Process()
            let pipe = Pipe()
            process.executableURL = URL(fileURLWithPath: executable)
            process.arguments = arguments
            process.standardOutput = pipe
            process.standardError = pipe
            var environment = ProcessInfo.processInfo.environment
            let runtimeBin = FileManager.default.homeDirectoryForCurrentUser.appending(path: ".local/bin").path
            environment["PATH"] = "\(runtimeBin):\(environment["PATH"] ?? "")"
            environment["RUNTIME_API_URL"] = RuntimeSettings.apiURL.absoluteString
            process.environment = environment
            process.terminationHandler = { process in
                let data = pipe.fileHandleForReading.readDataToEndOfFile()
                let output = String(data: data, encoding: .utf8) ?? ""
                let sessionID = output.split(separator: "\n").compactMap { line -> String? in
                    guard let data = line.data(using: .utf8), let object = try? JSONSerialization.jsonObject(with: data) as? [String: Any] else { return nil }
                    return (object["thread_id"] ?? object["session_id"]) as? String
                }.first
                continuation.resume(returning: CodexRunResult(sessionID: sessionID, output: output, succeeded: process.terminationStatus == 0))
            }
            do { try process.run() } catch { continuation.resume(throwing: error) }
        }
    }
}
