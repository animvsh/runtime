import CryptoKit
import Foundation

public enum SkillInstaller {
    public static func install(_ item: SkillManifestItem) throws -> URL {
        let encoder = JSONEncoder()
        encoder.outputFormatting = [.withoutEscapingSlashes]
        let entries = try item.files.keys
            .sorted { $0.utf8.lexicographicallyPrecedes($1.utf8) }
            .map { key -> String in
                let encodedKey = try encoder.encode(key)
                let encodedValue = try encoder.encode(item.files[key]!)
                return "\(String(decoding: encodedKey, as: UTF8.self)):\(String(decoding: encodedValue, as: UTF8.self))"
            }
        let canonical = Data(("{\(entries.joined(separator: ","))}").utf8)
        let hash = SHA256.hash(data: canonical).map { String(format: "%02x", $0) }.joined()
        guard hash == item.sha256 else { throw APIError(error: "Skill integrity check failed for \(item.capability.slug)") }
        let root = FileManager.default.homeDirectoryForCurrentUser.appending(path: ".agents/skills")
        let target = root.appending(path: item.capability.slug)
        let staging = root.appending(path: ".\(item.capability.slug)-\(UUID().uuidString)")
        try FileManager.default.createDirectory(at: staging, withIntermediateDirectories: true)
        do {
            for (name, contents) in item.files {
                let url = staging.appending(path: name)
                try FileManager.default.createDirectory(at: url.deletingLastPathComponent(), withIntermediateDirectories: true)
                try contents.data(using: .utf8)!.write(to: url, options: .atomic)
            }
            if FileManager.default.fileExists(atPath: target.path) { try FileManager.default.removeItem(at: target) }
            try FileManager.default.moveItem(at: staging, to: target)
            return target
        } catch {
            try? FileManager.default.removeItem(at: staging)
            throw error
        }
    }
}
