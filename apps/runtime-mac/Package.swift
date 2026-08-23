// swift-tools-version: 6.0
import PackageDescription

let package = Package(
    name: "RuntimeMac",
    platforms: [.macOS(.v13)],
    products: [
        .executable(name: "Runtime", targets: ["RuntimeApp"]),
        .executable(name: "runtime", targets: ["RuntimeCLI"]),
        .library(name: "RuntimeKit", targets: ["RuntimeKit"]),
    ],
    targets: [
        .target(name: "RuntimeKit"),
        .executableTarget(name: "RuntimeApp", dependencies: ["RuntimeKit"]),
        .executableTarget(name: "RuntimeCLI", dependencies: ["RuntimeKit"]),
    ]
)
