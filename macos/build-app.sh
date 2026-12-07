#!/bin/zsh
set -euo pipefail

arclight_source="${0:A:h:h}"
arclight_target="${1:-$HOME/Applications/Sunbow.app}"
arclight_target="${arclight_target:a}"
arclight_parent="${arclight_target:h}"

if [[ "$arclight_target" != *.app ]]; then
  print -u2 "安装路径必须以 .app 结尾。"
  exit 1
fi
/bin/mkdir -p "$arclight_parent"
if [[ -L "$arclight_target" || -e "$arclight_target" ]]; then
  print -u2 "目标已有应用，请指定另一个 .app 路径。"
  exit 1
fi

arclight_staging=$(/usr/bin/mktemp -d "$arclight_parent/.arclight-build.XXXXXX")
trap '/bin/rm -rf -- "$arclight_staging"' EXIT
arclight_bundle="$arclight_staging/${arclight_target:t}"
arclight_contents="$arclight_bundle/Contents"
arclight_resources="$arclight_contents/Resources"
arclight_runtime="$arclight_resources/SunbowRuntime"
arclight_iconset="$arclight_staging/Sunbow.iconset"
arclight_arch=$(/usr/bin/uname -m)

/bin/mkdir -p "$arclight_contents/MacOS" "$arclight_runtime"
/usr/bin/xcrun swiftc -swift-version 5 -O -target "${arclight_arch}-apple-macos13.0" \
  -framework AppKit "$arclight_source/macos/Launcher.swift" -o "$arclight_contents/MacOS/SunbowLauncher"
/usr/bin/xcrun swift "$arclight_source/macos/MakeIcon.swift" "$arclight_iconset"
/usr/bin/iconutil --convert icns --output "$arclight_resources/Sunbow.icns" "$arclight_iconset"
/bin/cp "$arclight_source/macos/Info.plist" "$arclight_contents/Info.plist"
/usr/libexec/PlistBuddy -c "Add :SunbowSourceDir string $arclight_source" "$arclight_contents/Info.plist" 2>/dev/null || \
  /usr/libexec/PlistBuddy -c "Set :SunbowSourceDir $arclight_source" "$arclight_contents/Info.plist"
/bin/cp "$arclight_source/sunbow.mjs" "$arclight_runtime/sunbow.mjs"
/bin/cp -R "$arclight_source/lib" "$arclight_source/renderer" "$arclight_runtime/"
/usr/bin/plutil -lint "$arclight_contents/Info.plist"
/usr/bin/codesign --force --sign - "$arclight_bundle"
/usr/bin/codesign --verify --strict "$arclight_bundle"

if [[ -L "$arclight_target" || -e "$arclight_target" ]]; then
  print -u2 "目标已有应用，已保留原文件。"
  exit 1
fi
/bin/mv -n -- "$arclight_bundle" "$arclight_target"
if [[ -e "$arclight_bundle" ]]; then
  print -u2 "目标已被其他进程占用，安装已取消。"
  exit 1
fi
print "Sunbow 已安装到 $arclight_target"
