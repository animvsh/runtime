import Foundation
import Security

public enum RuntimeKeychain {
    private static let service = "com.runtime.demo.auth"

    public static func save(_ value: String, account: String) throws {
        let data = Data(value.utf8)
        let query: [String: Any] = [kSecClass as String: kSecClassGenericPassword, kSecAttrService as String: service, kSecAttrAccount as String: account]
        SecItemDelete(query as CFDictionary)
        var insert = query
        insert[kSecValueData as String] = data
        insert[kSecAttrAccessible as String] = kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly
        let status = SecItemAdd(insert as CFDictionary, nil)
        guard status == errSecSuccess else { throw NSError(domain: NSOSStatusErrorDomain, code: Int(status)) }
    }

    public static func read(account: String) -> String? {
        let query: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: service,
            kSecAttrAccount as String: account,
            kSecReturnData as String: true,
            kSecMatchLimit as String: kSecMatchLimitOne,
        ]
        var item: CFTypeRef?
        guard SecItemCopyMatching(query as CFDictionary, &item) == errSecSuccess,
              let data = item as? Data else { return nil }
        return String(data: data, encoding: .utf8)
    }

    public static func delete(account: String) {
        SecItemDelete([kSecClass as String: kSecClassGenericPassword, kSecAttrService as String: service, kSecAttrAccount as String: account] as CFDictionary)
    }
}

public enum RuntimeSettings {
    public static var apiURL: URL {
        get { URL(string: UserDefaults(suiteName: "com.runtime.demo.shared")!.string(forKey: "apiURL") ?? ProcessInfo.processInfo.environment["RUNTIME_API_URL"] ?? "https://runtime-cloud-production.up.railway.app")! }
        set { UserDefaults(suiteName: "com.runtime.demo.shared")!.set(newValue.absoluteString, forKey: "apiURL") }
    }
    public static var tboneURL: URL {
        get { URL(string: UserDefaults(suiteName: "com.runtime.demo.shared")!.string(forKey: "tboneURL") ?? ProcessInfo.processInfo.environment["TBONE_TOOL_URL"] ?? "https://tbone-tool-production.up.railway.app")! }
        set { UserDefaults(suiteName: "com.runtime.demo.shared")!.set(newValue.absoluteString, forKey: "tboneURL") }
    }
    public static var deviceID: String? {
        get { UserDefaults(suiteName: "com.runtime.demo.shared")!.string(forKey: "deviceID") }
        set { UserDefaults(suiteName: "com.runtime.demo.shared")!.set(newValue, forKey: "deviceID") }
    }
    public static var pairingToken: String {
        if let existing = RuntimeKeychain.read(account: "pairing-token") { return existing }
        let token = UUID().uuidString.lowercased()
        try? RuntimeKeychain.save(token, account: "pairing-token")
        return token
    }
}
