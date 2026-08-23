#!/bin/zsh
set -euo pipefail

repo_dir="${0:A:h:h}"
package_dir="$repo_dir/apps/runtime-mac"
output_dir="$repo_dir/dist"
app_dir="$output_dir/Runtime.app"

swift build --package-path "$package_dir" -c release
bin_dir="$(swift build --package-path "$package_dir" -c release --show-bin-path)"

mkdir -p "$app_dir/Contents/MacOS" "$app_dir/Contents/Resources"
install -m 755 "$bin_dir/Runtime" "$app_dir/Contents/MacOS/Runtime"
install -m 755 "$bin_dir/runtime" "$app_dir/Contents/MacOS/runtime"
install -m 644 "$package_dir/Resources/Info.plist" "$app_dir/Contents/Info.plist"

if command -v codesign >/dev/null 2>&1; then
  codesign --force --deep --sign - "$app_dir"
fi

echo "$app_dir"
