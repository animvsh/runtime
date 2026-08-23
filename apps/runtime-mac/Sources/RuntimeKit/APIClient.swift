import Foundation

public actor RuntimeAPI {
    public static let shared = RuntimeAPI()
    private let decoder = JSONDecoder()
    private let encoder = JSONEncoder()

    public func login(email: String, password: String) async throws -> LoginResponse {
        let response: LoginResponse = try await request("/api/auth/mobile-login", method: "POST", body: ["email": email, "password": password], authenticated: false)
        try RuntimeKeychain.save(response.accessToken, account: "access-token")
        if let refresh = response.refreshToken { try RuntimeKeychain.save(refresh, account: "refresh-token") }
        return response
    }

    public func me() async throws -> MeResponse { try await request("/api/me") }

    public func registerDevice(name: String) async throws -> Device {
        let device: Device = try await request("/api/devices/register", method: "POST", body: ["name": name, "appVersion": "0.1.0"])
        RuntimeSettings.deviceID = device.id
        return device
    }

    public func startRecording(deviceID: String, title: String, targetOrigin: String) async throws -> Recording {
        try await request("/api/recordings", method: "POST", body: ["deviceId": deviceID, "title": title, "targetOrigin": targetOrigin])
    }

    public func upload(recordingID: String, events: [RecordingEvent]) async throws {
        struct Body: Encodable { let events: [RecordingEvent] }
        let _: EmptyResponse = try await request("/api/recordings/\(recordingID)/events", method: "POST", body: Body(events: events))
    }

    public func finalize(recordingID: String) async throws -> Data {
        try await rawRequest("/api/recordings/\(recordingID)/finalize", method: "POST", body: Optional<String>.none)
    }

    public func publish(versionID: String) async throws -> Data {
        try await rawRequest("/api/capability-versions/\(versionID)/publish", method: "POST", body: Optional<String>.none)
    }

    public func manifest() async throws -> SkillManifest { try await request("/api/skills/manifest") }

    public func preview(arguments: [String: Any]) async throws -> Data {
        try await rawJSONRequest("/api/executions/preview", json: arguments)
    }

    public func confirm(executionID: String, approvalID: String) async throws -> Data {
        try await rawJSONRequest("/api/executions/\(executionID)/confirm", json: ["approvalId": approvalID])
    }

    private func request<Response: Decodable>(_ path: String, method: String = "GET", body: (any Encodable)? = nil, authenticated: Bool = true) async throws -> Response {
        let data = try await rawRequest(path, method: method, body: body, authenticated: authenticated)
        if Response.self == EmptyResponse.self, let empty = EmptyResponse() as? Response { return empty }
        return try decoder.decode(Response.self, from: data)
    }

    private func rawJSONRequest(_ path: String, json: [String: Any]) async throws -> Data {
        let data = try JSONSerialization.data(withJSONObject: json)
        return try await send(path, method: "POST", data: data, authenticated: true)
    }

    private func rawRequest(_ path: String, method: String, body: (any Encodable)?, authenticated: Bool = true) async throws -> Data {
        let data = try body.map { try encoder.encode(AnyEncodable($0)) }
        return try await send(path, method: method, data: data, authenticated: authenticated)
    }

    private func send(_ path: String, method: String, data: Data?, authenticated: Bool) async throws -> Data {
        let url = URL(string: path, relativeTo: RuntimeSettings.apiURL)!
        var request = URLRequest(url: url)
        request.httpMethod = method
        request.timeoutInterval = 60
        if data != nil { request.setValue("application/json", forHTTPHeaderField: "Content-Type") }
        request.httpBody = data
        if authenticated {
            guard let token = RuntimeKeychain.read(account: "access-token") else { throw APIError(error: "Sign in to Runtime first") }
            request.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
        }
        let (responseData, response) = try await URLSession.shared.data(for: request)
        guard let http = response as? HTTPURLResponse, (200..<300).contains(http.statusCode) else {
            if let apiError = try? decoder.decode(APIError.self, from: responseData) { throw apiError }
            throw APIError(error: String(data: responseData, encoding: .utf8) ?? "Runtime request failed")
        }
        return responseData
    }
}

public struct EmptyResponse: Codable, Sendable { public init() {} }

private struct AnyEncodable: Encodable {
    private let encodeValue: (Encoder) throws -> Void
    init(_ value: any Encodable) { encodeValue = value.encode }
    func encode(to encoder: Encoder) throws { try encodeValue(encoder) }
}
