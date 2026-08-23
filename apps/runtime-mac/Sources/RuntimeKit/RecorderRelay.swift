import Foundation
import Network

@MainActor
public final class RecorderRelay: ObservableObject {
    @Published public private(set) var isListening = false
    @Published public private(set) var isRecording = false
    @Published public private(set) var eventCount = 0
    public private(set) var recordingID: String?
    public private(set) var events: [RecordingEvent] = []

    private var listener: NWListener?
    private let queue = DispatchQueue(label: "com.runtime.demo.recorder-relay")
    private let decoder = JSONDecoder()

    public init() {}

    public func start() throws {
        guard listener == nil else { return }
        let parameters = NWParameters.tcp
        parameters.allowLocalEndpointReuse = true
        let listener = try NWListener(using: parameters, on: NWEndpoint.Port(rawValue: 47635)!)
        listener.newConnectionHandler = { [weak self] connection in self?.accept(connection) }
        listener.stateUpdateHandler = { [weak self] state in
            Task { @MainActor in self?.isListening = state == .ready }
        }
        self.listener = listener
        listener.start(queue: queue)
    }

    public func begin(recordingID: String) {
        self.recordingID = recordingID
        events = []
        eventCount = 0
        isRecording = true
    }

    public func finish() -> [RecordingEvent] {
        isRecording = false
        recordingID = nil
        return events
    }

    public func record(
        kind: String,
        route: String = "/native/tbone-access",
        fields: [String: JSONValue],
        status: Int? = nil,
        entityID: String? = nil,
        outcome: String? = nil
    ) {
        guard isRecording else { return }
        let event = RecordingEvent(
            sequence: events.count + 1,
            occurredAt: ISO8601DateFormatter().string(from: Date()),
            source: "mac-app",
            kind: kind,
            route: route,
            target: RecordingTarget(role: nil, label: "T-Bone Access Desk", stableId: "native-access-grant"),
            fields: fields,
            result: status == nil && entityID == nil && outcome == nil
                ? nil
                : RecordingResult(status: status, entityId: entityID, outcome: outcome)
        )
        events.append(event)
        eventCount = events.count
    }

    private nonisolated func accept(_ connection: NWConnection) {
        connection.start(queue: queue)
        receive(connection, buffer: Data())
    }

    private nonisolated func receive(_ connection: NWConnection, buffer: Data) {
        connection.receive(minimumIncompleteLength: 1, maximumLength: 1_048_576) { [weak self] data, _, complete, error in
            guard let self else { connection.cancel(); return }
            var next = buffer
            if let data { next.append(data) }
            if let request = HTTPRequest.parse(next) {
                Task { @MainActor in
                    let response = self.handle(request)
                    connection.send(content: response, completion: .contentProcessed { _ in connection.cancel() })
                }
            } else if complete || error != nil || next.count > 1_048_576 {
                connection.cancel()
            } else {
                self.receive(connection, buffer: next)
            }
        }
    }

    private func handle(_ request: HTTPRequest) -> Data {
        guard request.headers["authorization"] == "Bearer \(RuntimeSettings.pairingToken)" else {
            return HTTPResponse.json(["error": "unauthorized"], status: 401)
        }
        if request.method == "GET" && request.path == "/state" {
            return HTTPResponse.json(["recording": isRecording, "recordingId": recordingID as Any])
        }
        if request.method == "POST" && request.path == "/events" && isRecording {
            do {
                var event = try decoder.decode(RecordingEvent.self, from: request.body)
                event = RecordingEvent(
                    sequence: events.count + 1,
                    occurredAt: event.occurredAt,
                    source: event.source,
                    kind: event.kind,
                    route: event.route,
                    target: event.target,
                    fields: event.fields,
                    result: event.result
                )
                events.append(event)
                eventCount = events.count
                return HTTPResponse.json(["accepted": true, "sequence": event.sequence])
            } catch {
                return HTTPResponse.json(["error": "invalid semantic event"], status: 400)
            }
        }
        return HTTPResponse.json(["error": "not found"], status: 404)
    }
}

private struct HTTPRequest: Sendable {
    let method: String
    let path: String
    let headers: [String: String]
    let body: Data

    static func parse(_ data: Data) -> HTTPRequest? {
        let marker = Data("\r\n\r\n".utf8)
        guard let split = data.range(of: marker), let head = String(data: data[..<split.lowerBound], encoding: .utf8) else { return nil }
        let lines = head.components(separatedBy: "\r\n")
        guard let requestLine = lines.first?.split(separator: " "), requestLine.count >= 2 else { return nil }
        var headers: [String: String] = [:]
        for line in lines.dropFirst() {
            let parts = line.split(separator: ":", maxSplits: 1)
            if parts.count == 2 { headers[String(parts[0]).lowercased()] = parts[1].trimmingCharacters(in: .whitespaces) }
        }
        let bodyStart = split.upperBound
        let contentLength = Int(headers["content-length"] ?? "0") ?? 0
        guard data.count >= bodyStart + contentLength else { return nil }
        return HTTPRequest(method: String(requestLine[0]), path: String(requestLine[1]).components(separatedBy: "?")[0], headers: headers, body: data.subdata(in: bodyStart..<(bodyStart + contentLength)))
    }
}

private enum HTTPResponse {
    static func json(_ value: [String: Any], status: Int = 200) -> Data {
        let body = (try? JSONSerialization.data(withJSONObject: value)) ?? Data("{}".utf8)
        let reason = status == 200 ? "OK" : status == 400 ? "Bad Request" : status == 401 ? "Unauthorized" : "Not Found"
        let head = "HTTP/1.1 \(status) \(reason)\r\nContent-Type: application/json\r\nContent-Length: \(body.count)\r\nAccess-Control-Allow-Origin: *\r\nConnection: close\r\n\r\n"
        return Data(head.utf8) + body
    }
}
