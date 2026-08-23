import AppKit

@MainActor
final class FnHotkeyMonitor {
    private var globalMonitor: Any?
    private var localMonitor: Any?
    private var fnDown = false
    var onToggle: (() -> Void)?

    func start() {
        let handler: (NSEvent) -> Void = { [weak self] event in
            Task { @MainActor in self?.handle(event) }
        }
        globalMonitor = NSEvent.addGlobalMonitorForEvents(matching: .flagsChanged, handler: handler)
        localMonitor = NSEvent.addLocalMonitorForEvents(matching: .flagsChanged) { event in handler(event); return event }
    }

    private func handle(_ event: NSEvent) {
        let pressed = event.modifierFlags.contains(.function)
        if pressed && !fnDown { fnDown = true; onToggle?() }
        if !pressed { fnDown = false }
    }
}
