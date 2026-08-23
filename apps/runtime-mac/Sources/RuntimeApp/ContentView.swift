import RuntimeKit
import SwiftUI

struct ContentView: View {
    @EnvironmentObject var store: RuntimeStore
    @State private var email = ""
    @State private var password = ""
    @State private var employee = "Noah Williams"
    @State private var project = "Project Beacon"
    @State private var role = "viewer"
    @State private var days = 7
    @State private var justification = "Partner collaboration for the Beacon launch"
    @State private var teachEmployee = "Maya Chen"
    @State private var teachProject = "Project Atlas"
    @State private var teachRole = "editor"
    @State private var teachDays = 30
    @State private var teachJustification = "Customer project collaboration"

    var body: some View {
        ZStack {
            LinearGradient(colors: [Color(red: 0.08, green: 0.06, blue: 0.15), Color(red: 0.025, green: 0.035, blue: 0.055)], startPoint: .topLeading, endPoint: .bottomTrailing).ignoresSafeArea()
            if store.signedIn { dashboard } else { login }
        }
        .frame(minWidth: 960, minHeight: 760)
        .preferredColorScheme(.dark)
    }

    private var login: some View {
        HStack(spacing: 70) {
            VStack(alignment: .leading, spacing: 14) {
                Text("runtime").font(.title2.bold())
                Spacer()
                Text("Teach once.\nRun anywhere.").font(.system(size: 54, weight: .bold, design: .rounded)).tracking(-2)
                Text("Shared workflow memory for the people and tools your company already uses.").foregroundStyle(.secondary).frame(maxWidth: 430, alignment: .leading)
                Spacer()
            }
            VStack(alignment: .leading, spacing: 14) {
                Text("Sign in").font(.title2.bold())
                TextField("Work email", text: $email).textFieldStyle(.roundedBorder)
                SecureField("Password", text: $password).textFieldStyle(.roundedBorder)
                Button("Continue") { Task { await store.login(email: email, password: password) } }.buttonStyle(.borderedProminent).disabled(store.isBusy)
                error
            }.padding(24).background(.ultraThinMaterial, in: RoundedRectangle(cornerRadius: 20)).frame(width: 340)
        }.padding(52)
    }

    private var dashboard: some View {
        VStack(alignment: .leading, spacing: 20) {
            HStack { Text("runtime").font(.title2.bold()); Spacer(); Text(store.memberName).foregroundStyle(.secondary); Button("Sign out") { store.logout() }.buttonStyle(.plain) }
            nativeToolCard
            HStack(alignment: .top, spacing: 18) {
                recorderCard
                workflowCard
            }
            HStack(alignment: .top, spacing: 18) {
                codexCard
                activityCard
            }
            error
        }.padding(30)
    }

    private var recorderCard: some View {
        card {
            Label("Native semantic recorder", systemImage: store.relay.isRecording ? "record.circle.fill" : "record.circle").font(.headline).foregroundStyle(store.relay.isRecording ? .red : .primary)
            Text(store.relay.isRecording ? "Recording \(store.relay.eventCount) safe events" : "Press fn anywhere to start").font(.title2.bold())
            Text("The built-in T-Bone tool sends routes, field meaning, chosen values, outcomes, and verification directly to Runtime—never cookies, passwords, or raw page content.").foregroundStyle(.secondary)
            HStack {
                Button(store.relay.isRecording ? "Stop and create skill" : "Start teaching") { Task { await store.toggleRecording() } }.buttonStyle(.borderedProminent)
                Text("No browser extension required").font(.caption).foregroundStyle(.secondary)
            }
        }
    }

    private var nativeToolCard: some View {
        card {
            HStack {
                VStack(alignment: .leading, spacing: 5) {
                    Text("T-Bone Access Desk").font(.headline)
                    Text("Custom company tool · built into the Mac app").foregroundStyle(.secondary)
                }
                Spacer()
                Label(store.relay.isRecording ? "Teaching Runtime" : "Ready", systemImage: store.relay.isRecording ? "record.circle.fill" : "checkmark.circle.fill")
                    .foregroundStyle(store.relay.isRecording ? .red : .green)
            }
            HStack(spacing: 12) {
                Picker("Employee", selection: $teachEmployee) {
                    ForEach(store.employees) { Text($0.name).tag($0.name) }
                }
                Picker("Project", selection: $teachProject) {
                    ForEach(store.projects) { Text($0.name).tag($0.name) }
                }
                Picker("Role", selection: $teachRole) {
                    Text("Viewer").tag("viewer")
                    Text("Editor").tag("editor")
                    Text("Admin").tag("admin")
                }
                Stepper("\(teachDays) days", value: $teachDays, in: 1...365)
            }
            TextField("Justification", text: $teachJustification).textFieldStyle(.roundedBorder)
            HStack {
                Button("Grant access") {
                    Task {
                        await store.performNativeGrant(
                            employee: teachEmployee,
                            project: teachProject,
                            role: teachRole,
                            days: teachDays,
                            justification: teachJustification
                        )
                    }
                }
                .buttonStyle(.borderedProminent)
                .disabled(!store.relay.isRecording || store.isBusy || store.employees.isEmpty || store.projects.isEmpty)
                Text(store.nativeGrantResult.isEmpty ? "Press fn, perform the grant here, then press fn again." : store.nativeGrantResult)
                    .font(.caption)
                    .foregroundStyle(.secondary)
            }
        }
    }

    private var workflowCard: some View {
        card {
            Text("Cloud skill").font(.headline)
            Text(store.draftVersionID == nil ? "No draft yet" : "Draft compiled").font(.title2.bold())
            Text(store.compilerMode.map { "Compiler: \($0)" } ?? "Record Giwin's access-grant flow to create the first detailed capability.").foregroundStyle(.secondary)
            HStack {
                Button("Publish") { Task { await store.publishDraft() } }.disabled(store.draftVersionID == nil || store.isBusy)
                Button("Sync to this Mac") { Task { await store.syncSkills() } }.disabled(store.isBusy)
            }.buttonStyle(.bordered)
            ForEach(store.installedSkills, id: \.self) { path in Text(path).font(.system(.caption2, design: .monospaced)).foregroundStyle(.secondary).lineLimit(1) }
        }
    }

    private var codexCard: some View {
        card {
            Text("Run with Codex").font(.headline)
            HStack { TextField("Employee", text: $employee); TextField("Project", text: $project) }.textFieldStyle(.roundedBorder)
            HStack { Picker("Role", selection: $role) { Text("Viewer").tag("viewer"); Text("Editor").tag("editor"); Text("Admin").tag("admin") }; Stepper("\(days) days", value: $days, in: 1...365) }
            TextField("Justification", text: $justification).textFieldStyle(.roundedBorder)
            HStack {
                Button("Prepare with Codex") { Task { await store.runWithCodex(employee: employee, project: project, role: role, days: days, justification: justification) } }.buttonStyle(.borderedProminent).disabled(store.isBusy)
                Button("Confirm exact preview") { Task { await store.confirmCodexRun() } }.buttonStyle(.bordered).disabled(store.codexSessionID == nil || store.isBusy)
            }
        }
    }

    private var activityCard: some View {
        card {
            Text("Activity").font(.headline)
            Text(store.status).font(.title2.bold())
            ScrollView { Text(store.codexOutput.isEmpty ? "Codex task output will appear here." : store.codexOutput).font(.system(.caption, design: .monospaced)).foregroundStyle(.secondary).frame(maxWidth: .infinity, alignment: .leading).textSelection(.enabled) }.frame(height: 125)
        }
    }

    private var error: some View {
        Group { if let message = store.errorMessage { Text(message).foregroundStyle(.red).font(.caption) } }
    }

    private func card<Content: View>(@ViewBuilder content: () -> Content) -> some View {
        VStack(alignment: .leading, spacing: 12, content: content).padding(20).frame(maxWidth: .infinity, minHeight: 230, alignment: .topLeading).background(.ultraThinMaterial, in: RoundedRectangle(cornerRadius: 18)).overlay(RoundedRectangle(cornerRadius: 18).stroke(.white.opacity(0.08)))
    }
}
