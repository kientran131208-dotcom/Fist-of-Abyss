#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
app="${1:-$PWD/Fist of the Abyss.app}"
mkdir -p "$app/Contents/MacOS" "$app/Contents/Resources"
swiftc -target arm64-apple-macos13.0 -O -swift-version 5 ../Apple/GameWeb.swift main.swift -o "$app/Contents/MacOS/FistOfTheAbyss"
cp Info.plist "$app/Contents/"
cp AppIcon.icns "$app/Contents/Resources/"
ditto ../Game "$app/Contents/Resources/Game"
codesign --force --sign - "$app"
codesign --verify --deep --strict --verbose=2 "$app"
