import Foundation
import RuntimeKit

struct Arguments {
    var values: [String: String] = [:]
    var flags: Set<String> = []
    init(_ input: [String]) {
        var index = 0
        while index < input.count {
            let item = input[index]
            if item.hasPrefix("--") {
                if index + 1 < input.count, !input[index + 1].hasPrefix("--") { values[item] = input[index + 1]; index += 2 }
                else { flags.insert(item); index += 1 }
            } else { index += 1 }
        }
    }
}

@main
struct RuntimeCommand {
    static func main() async {
        do {
            let raw = Array(CommandLine.arguments.dropFirst())
            guard raw.prefix(2).elementsEqual(["access", "grant"]) else { throw APIError(error: usage) }
            let args = Arguments(Array(raw.dropFirst(2)))
            if args.flags.contains("--dry-run") {
                let required = try grantArguments(args)
                guard let deviceID = RuntimeSettings.deviceID else { throw APIError(error: "Runtime Mac has not registered this device") }
                let manifest = try await RuntimeAPI.shared.manifest()
                guard let capability = manifest.skills.first(where: { $0.capability.slug == "tbone-grant-project-access" }) else { throw APIError(error: "Published T-Bone skill is not synced") }
                var payload = required
                payload["capabilityVersionId"] = capability.id
                payload["deviceId"] = deviceID
                let data = try await RuntimeAPI.shared.preview(arguments: payload)
                print(String(data: data, encoding: .utf8)!)
            } else if args.flags.contains("--confirm") {
                guard let executionID = args.values["--execution-id"], let approvalID = args.values["--approval-id"] else { throw APIError(error: "--execution-id and --approval-id are required with --confirm") }
                let data = try await RuntimeAPI.shared.confirm(executionID: executionID, approvalID: approvalID)
                print(String(data: data, encoding: .utf8)!)
            } else {
                throw APIError(error: "Choose --dry-run or --confirm")
            }
        } catch {
            let body = ["error": error.localizedDescription]
            let data = try! JSONSerialization.data(withJSONObject: body)
            FileHandle.standardError.write(data + Data("\n".utf8))
            exit(1)
        }
    }

    static func grantArguments(_ args: Arguments) throws -> [String: Any] {
        guard let employee = args.values["--employee"], let project = args.values["--project"], let role = args.values["--role"], let daysText = args.values["--days"], let days = Int(daysText), let justification = args.values["--justification"] else { throw APIError(error: usage) }
        guard ["viewer", "editor", "admin"].contains(role), (1...365).contains(days) else { throw APIError(error: "Invalid role or duration") }
        return ["employee": employee, "project": project, "role": role, "days": days, "justification": justification]
    }

    static let usage = "runtime access grant --employee NAME --project NAME --role viewer|editor|admin --days N --justification TEXT --dry-run --json | --execution-id ID --approval-id ID --confirm --json"
}
