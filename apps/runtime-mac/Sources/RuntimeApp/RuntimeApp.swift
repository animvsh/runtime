import SwiftUI

@main
struct RuntimeDesktopApp: App {
    @StateObject private var store = RuntimeStore()
    var body: some Scene {
        WindowGroup { ContentView().environmentObject(store) }
            .windowStyle(.hiddenTitleBar)
        MenuBarExtra("Runtime", systemImage: store.relay.isRecording ? "record.circle.fill" : "circle.hexagonpath") {
            Text(store.status)
            Button(store.relay.isRecording ? "Stop recording" : "Start recording") { Task { await store.toggleRecording() } }
            Divider()
            Button("Quit Runtime") { NSApplication.shared.terminate(nil) }
        }
    }
}
