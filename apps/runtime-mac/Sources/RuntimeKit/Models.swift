import Foundation

public struct LoginResponse: Codable, Sendable {
    public let accessToken: String
    public let refreshToken: String?
    public let expiresAt: Double
}

public struct RuntimeMember: Codable, Sendable {
    public let org_id: String
    public let role: String
    public let display_name: String
}

public struct MeResponse: Codable, Sendable {
    public let member: RuntimeMember
}

public struct Device: Codable, Sendable {
    public let id: String
    public let name: String
}

public struct Recording: Codable, Sendable {
    public let id: String
    public let title: String
    public let status: String
}

public struct RecordingTarget: Codable, Sendable {
    public var role: String?
    public var label: String?
    public var stableId: String?

    public init(role: String? = nil, label: String? = nil, stableId: String? = nil) {
        self.role = role; self.label = label; self.stableId = stableId
    }
}

public enum JSONValue: Codable, Sendable, Hashable {
    case string(String), number(Double), bool(Bool), null

    public init(from decoder: Decoder) throws {
        let container = try decoder.singleValueContainer()
        if container.decodeNil() { self = .null }
        else if let value = try? container.decode(Bool.self) { self = .bool(value) }
        else if let value = try? container.decode(Double.self) { self = .number(value) }
        else { self = .string(try container.decode(String.self)) }
    }

    public func encode(to encoder: Encoder) throws {
        var container = encoder.singleValueContainer()
        switch self {
        case .string(let value): try container.encode(value)
        case .number(let value): try container.encode(value)
        case .bool(let value): try container.encode(value)
        case .null: try container.encodeNil()
        }
    }
}

public struct RecordingResult: Codable, Sendable {
    public var status: Int?
    public var entityId: String?
    public var outcome: String?

    public init(status: Int?, entityId: String?, outcome: String?) {
        self.status = status
        self.entityId = entityId
        self.outcome = outcome
    }
}

public struct RecordingEvent: Codable, Sendable {
    public let sequence: Int
    public let occurredAt: String
    public let source: String
    public let kind: String
    public let route: String
    public let target: RecordingTarget
    public let fields: [String: JSONValue]
    public let result: RecordingResult?

    public init(sequence: Int, occurredAt: String, source: String, kind: String, route: String, target: RecordingTarget, fields: [String: JSONValue], result: RecordingResult?) {
        self.sequence = sequence
        self.occurredAt = occurredAt
        self.source = source
        self.kind = kind
        self.route = route
        self.target = target
        self.fields = fields
        self.result = result
    }
}

public struct SkillCapability: Codable, Sendable {
    public let id: String
    public let slug: String
    public let name: String
    public let summary: String
}

public struct SkillManifestItem: Codable, Sendable {
    public let id: String
    public let version: Int
    public let files: [String: String]
    public let sha256: String
    public let capability: SkillCapability
}

public struct SkillManifest: Codable, Sendable {
    public let skills: [SkillManifestItem]
}

public struct PreviewResponse: Codable, Sendable {
    public let executionId: String
    public let approvalId: String
    public let expiresAt: String
    public let confirmationRequired: Bool
}

public struct ConfirmResponse: Codable, Sendable {
    public let executionId: String
    public let status: String
}

public struct APIError: Codable, Error, LocalizedError, Sendable {
    public let error: String
    public init(error: String) { self.error = error }
    public var errorDescription: String? { error }
}
