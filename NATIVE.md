# Tunebox native builds (Tauri)

Tunebox is still the same plain HTML/CSS/JS app. Tauri wraps it in a native window
on Linux, Windows and macOS, and in an Android WebView on phones.

The only build step is `scripts/build-web.mjs`, which copies the website into
`dist/` so Tauri can bundle it. There is no bundler and no framework.

## What gets built

| Platform | Output | Built by |
| --- | --- | --- |
| Linux | `.AppImage` and `.deb` | GitHub Actions, `linux` job |
| Windows | NSIS `.exe` installer and `.msi` | GitHub Actions, `windows` job |
| macOS | universal `.dmg` (Apple silicon + Intel) | GitHub Actions, `macos` job |
| Android | arm64 release `.apk` (signed) | GitHub Actions, `android` job |

## Get the builds

The website asks visitors which version they want the first time they open it, and
links straight to the newest release:

<https://github.com/selasikwame2006dti/Ios-music-player/releases/latest>

Those links use fixed file names, so they keep working for every release:

| Platform | File |
| --- | --- |
| Linux | `Tunebox-linux-x86_64.AppImage`, `Tunebox-linux-amd64.deb` |
| Windows | `Tunebox-windows-x64-setup.exe`, `Tunebox-windows-x64.msi` |
| macOS | `Tunebox-macos-universal.dmg` |
| Android | `Tunebox-android.apk` |

### Publish a release

The workflow runs on every `v*` tag and only publishes when all four platforms
built successfully:

```bash
git tag v1.0.0
git push origin v1.0.0
```

Bump `version` in `package.json` and `src-tauri/tauri.conf.json` before the next
tag. To build without publishing, use **Actions → Build native apps → Run
workflow**; that run keeps the artifacts on the run page for 30 days.

### Run on this Linux PC

```bash
chmod +x Tunebox-linux-x86_64.AppImage
./Tunebox-linux-x86_64.AppImage
```

If FUSE is unavailable, run it with:

```bash
./Tunebox-linux-x86_64.AppImage --appimage-extract-and-run
```

Or install the Debian package:

```bash
sudo apt install ./Tunebox-linux-amd64.deb
```

Without root, the package can be unpacked into your home directory:

```bash
mkdir -p ~/.local/opt/tunebox
dpkg-deb -x Tunebox-linux-amd64.deb ~/.local/opt/tunebox
ln -sfn ~/.local/opt/tunebox/usr/bin/tunebox ~/.local/bin/tunebox
```

Linux needs WebKitGTK and GStreamer at runtime. Most desktop distributions
already have them; MP3/AAC playback also needs the GStreamer `libav` or `ugly`
plugins.

### Install on Windows

Run `Tunebox-windows-x64-setup.exe`. It installs for the current user and uses
the Edge WebView2 runtime, which is present on current Windows versions. The
installer is unsigned, so SmartScreen shows a "More info → Run anyway" prompt.

### Install on macOS

Open `Tunebox-macos-universal.dmg` and drag Tunebox to Applications. The build is
signed ad-hoc but not notarised, so the first launch needs **right-click → Open**
(or System Settings → Privacy & Security → Open Anyway).

### Install on Android

Copy `Tunebox-android.apk` to the phone and open it. Android will ask you to
allow installs from that app the first time.

The APK is a **release** build for 64-bit phones (`arm64-v8a`, which covers
essentially every phone since about 2015). It is stripped, LTO-optimized and
signed with the project's upload key, so it starts fast and is far smaller than
a debug build.

The Android job signs the APK with three GitHub Actions secrets:

| Secret | Value |
| --- | --- |
| `ANDROID_KEY_ALIAS` | key alias (for example `upload`) |
| `ANDROID_KEY_PASSWORD` | keystore/key password |
| `ANDROID_KEY_BASE64` | the `.p12` / `.jks` keystore, base64-encoded |

`scripts/android-patch.mjs` runs after `tauri android init` and wires those
secrets into `app/build.gradle.kts` as the release signing config. It also turns
on cleartext HTTP so the many `http://` radio streams keep working in release
builds. Keep the keystore private: every future APK must be signed with the same
key to update an installed copy.

## Run it locally

### Linux

Install the Rust toolchain and the Tauri prerequisites:

```bash
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
sudo apt install libwebkit2gtk-4.1-dev libayatana-appindicator3-dev librsvg2-dev patchelf
```

Then:

```bash
npm install
npm run dev            # native window with hot reload of the copied files
npm run build          # bundles in src-tauri/target/release/bundle/
```

### Android

Install Android Studio, SDK Platform 37.0, Build Tools 37.0.0 and NDK
`29.0.13846066`, set `ANDROID_HOME` / `NDK_HOME`, then:

```bash
npm run android:init
npm run android:dev          # run on a connected phone/emulator
npm run android:build        # debug APK (any ABI)
npm run android:release      # release APK, needs keystore.properties (see above)
```

### Windows

Build on Windows with the same `npm install` / `npm run build` commands, or use
the GitHub Actions artifact. Cross-compiling the installer from Linux is not
supported by Tauri.

### macOS

Build on a Mac (Xcode command line tools installed):

```bash
npm install
npm run tauri -- build --target universal-apple-darwin --bundles dmg
```

## Native behaviour

- The service worker is skipped; the app is already local, so offline mode is built in.
- PWA install prompts are hidden and Settings explains that this is the native app.
- External links (YouTube, Spotify, lyrics sources) open in the system browser.
- HTML drag-and-drop is left enabled in the window config, so dropping files/folders
  onto the window still works on desktop.

## Known limitations

- Android is the only mobile target. iOS requires a Mac and Apple signing, so the
  website doesn't offer an iPhone download.
- Background playback on Android may pause when the screen locks; a proper media
  foreground service is not included yet.
- The Android hardware back button currently closes the activity rather than
  closing an open dialog.
- macOS and Windows builds are unsigned, and the APK is self-signed for
  sideloading. Code signing and store publishing need your own certificates.
