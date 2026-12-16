#!/usr/bin/env bash
# Build the native macOS pet app into resources/TaskPet.app.
# Requires Xcode Command Line Tools (swiftc, codesign).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
APP="$ROOT/resources/TaskPet.app"
SRC="$ROOT/app"

rm -rf "$APP"
mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources/web" "$APP/Contents/Resources/pack"

echo "==> compiling Swift app"
swiftc -O -swift-version 5 -framework AppKit -framework WebKit \
  "$SRC/main.swift" -o "$APP/Contents/MacOS/TaskPet"

cp "$SRC/Info.plist" "$APP/Contents/Info.plist"
cp "$SRC/web/"* "$APP/Contents/Resources/web/"
cp "$SRC/resources/pack/"* "$APP/Contents/Resources/pack/"

echo "==> ad-hoc signing"
codesign --force --deep --sign - "$APP" >/dev/null 2>&1 || true
echo "==> built $APP"
