#!/bin/bash
# Copy the downloaded build artifacts into "out/" under the fixed file names the
# website links to (releases/latest/download/<name>). The bundles keep their
# appimage/ nsis/ ... sub-folders, so every file is found by name.
#
# Usage: scripts/release-assets.sh [artifacts-dir] [output-dir]
set -euo pipefail

ART="${1:-artifacts}"
OUT="${2:-out}"
mkdir -p "$OUT"

cp_one() {
  local f
  f=$(find "$ART/$1" -type f -name "$2" | sort | head -1)
  if [ -z "$f" ]; then
    echo "no $2 in $ART/$1" >&2
    return 1
  fi
  cp "$f" "$OUT/$3"
}

cp_one tunebox-linux   '*.AppImage' 'Tunebox-linux-x86_64.AppImage'
cp_one tunebox-linux   '*.deb'      'Tunebox-linux-amd64.deb'
cp_one tunebox-windows '*.exe'      'Tunebox-windows-x64-setup.exe'
cp_one tunebox-windows '*.msi'      'Tunebox-windows-x64.msi'
cp_one tunebox-macos   '*.dmg'      'Tunebox-macos-universal.dmg'
# Phones get the universal build when Gradle produced one, else arm64.
cp_one tunebox-android '*universal*.apk' 'Tunebox-android.apk' \
  || cp_one tunebox-android '*arm64*.apk' 'Tunebox-android.apk' \
  || cp_one tunebox-android '*.apk' 'Tunebox-android.apk'

ls -lh "$OUT"
