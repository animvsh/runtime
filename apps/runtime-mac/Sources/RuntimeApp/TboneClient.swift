import Foundation
import RuntimeKit

struct TboneEntity: Codable, Identifiable, Hashable {
    let id: String
    let name: String
}

struct TboneCatalog {
    let employees: [TboneEntity]
    let projects: [TboneEntity]
}

private struct EmployeeResponse: Decodable { let employees: [TboneEntity] }
private struct ProjectResponse: Decodable { let projects: [TboneEntity] }
private struct GrantRecord: Decodable { let id: String; let role: String }
private struct GrantResponse: Decodable { let grant: GrantRecord; let verified: Bool }
private struct VerifyResponse: Decodable { let grant: GrantRecord }

private struct GrantRequest: Encodable {
    let employee: String
    let project: String
    let role: String
    let days: Int
    let justification: String
    let idempotencyKey: String
}

enum TboneClient {
    static func catalog() async throws -> TboneCatalog {
        async let employeeResponse: EmployeeResponse = request(path: "/api/employees")
        async let projectResponse: ProjectResponse = request(path: "/api/projects")
        return try await TboneCatalog(
            employees: employeeResponse.employees,
            projects: projectResponse.projects
        )
    }

    static func grant(employee: String, project: String, role: String, days: Int, justification: String) async throws -> String {
        let input = GrantRequest(
            employee: employee,
            project: project,
            role: role,
            days: days,
            justification: justification,
            idempotencyKey: UUID().uuidString.lowercased()
        )
        let response: GrantResponse = try await request(path: "/api/access-grants", method: "POST", body: input)
        guard response.verified, response.grant.role == role else {
            throw APIError(error: "T-Bone did not verify the created grant")
        }
        return response.grant.id
    }

    static func verify(grantID: String, expectedRole: String) async throws {
        let response: VerifyResponse = try await request(path: "/api/access-grants/\(grantID)")
        guard response.grant.id == grantID, response.grant.role == expectedRole else {
            throw APIError(error: "The independent T-Bone read did not match the grant")
        }
    }

    private static func request<Response: Decodable, Body: Encodable>(
        path: String,
        method: String = "GET",
        body: Body?
    ) async throws -> Response {
        guard let token = RuntimeKeychain.read(account: "access-token") else {
            throw APIError(error: "Sign in to Runtime first")
        }
        var request = URLRequest(url: RuntimeSettings.tboneURL.appending(path: path))
        request.httpMethod = method
        request.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
        request.setValue("application/json", forHTTPHeaderField: "Accept")
        if let body {
            request.setValue("application/json", forHTTPHeaderField: "Content-Type")
            request.httpBody = try JSONEncoder().encode(body)
        }
        let (data, rawResponse) = try await URLSession.shared.data(for: request)
        guard let response = rawResponse as? HTTPURLResponse else {
            throw APIError(error: "T-Bone returned an invalid response")
        }
        guard (200..<300).contains(response.statusCode) else {
            let message = (try? JSONDecoder().decode(APIError.self, from: data).error) ?? "T-Bone request failed (\(response.statusCode))"
            throw APIError(error: message)
        }
        return try JSONDecoder().decode(Response.self, from: data)
    }

    private static func request<Response: Decodable>(path: String) async throws -> Response {
        try await request(path: path, method: "GET", body: Optional<String>.none)
    }
}
