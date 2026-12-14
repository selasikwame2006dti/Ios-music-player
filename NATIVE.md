# Tunebox native builds (Tauri)

Tunebox is still the same plain HTML/CSS/JS app. Tauri wraps it in a native window
on Linux and Windows, and in an Android WebView on phones.

The only build step is `scripts/build-web.mjs`, which copies the website into
`dist/` so Tauri can bundle it. There is no bundler and no framework.

## What gets built

| Platform | Output | Built by |
| --- | --- | --- |
| Linux | `.AppImage` and `.deb` | GitHub Actions, `linux` job |
| Windows | NSIS `.exe` installer and `.msi` | GitHub Actions, `windows` job |
| Android | debug-signed `.apk` | GitHub Actions, `android` job |

## Get the builds

1. Open the repository on GitHub.
2. Go to **Actions → Build native apps**.
3. Choose **Run workflow** on `main`.
4. When it finishes, open the run and download:
   - `tunebox-linux`
   - `tunebox-windows`
   - `tunebox-android`

The workflow also runs automatically for tags that start with `v`, for example
`v1.0.0`.

### Run on this Linux PC

```bash
chmod +x Tunebox_*.AppImage
./Tunebox_*.AppImage
```

If FUSE is unavailable, run it with:

```bash
./Tunebox_*.AppImage --appimage-extract-and-run
```

Or install the Debian package:

```bash
sudo apt install ./tunebox_*.deb
```

Linux needs WebKitGTK and GStreamer at runtime. Most desktop distributions
already have them; MP3/AAC playback also needs the GStreamer `libav` or `ugly`
plugins.

### Install on Windows

Run the NSIS `.exe` from `tunebox-windows`. It installs for the current user and
uses the Edge WebView2 runtime, which is present on current Windows versions.

### Install on Android

Copy the APK from `tunebox-android` to the phone and open it. Android will ask
you to allow installs from that app the first time.

The CI APK is **debug-signed**, which is fine for testing. A Play Store release
needs a private keystore; see [Android signing](https://v2.tauri.app/distribute/sign/android/)
before publishing.

The Android manifest enables cleartext HTTP so the many `http://` radio streams
keep working. Remove that if you only want HTTPS.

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

Install Android Studio, SDK Platform 35, Build Tools 35 and NDK `27.0.12077973`,
set `ANDROID_HOME` / `NDK_HOME`, then:

```bash
npm run android:init
node scripts/patch-android.mjs
npm run android:dev          # run on a connected phone/emulator
npm run android:build        # debug APK
```

### Windows

Build on Windows with the same `npm install` / `npm run build` commands, or use
the GitHub Actions artifact. Cross-compiling the installer from Linux is not
supported by Tauri.

## Native behaviour

- The service worker is skipped; the app is already local, so offline mode is built in.
- PWA install prompts are hidden and Settings explains that this is the native app.
- External links (YouTube, Spotify, lyrics sources) open in the system browser.
- HTML drag-and-drop is left enabled in the window config, so dropping files/folders
  onto the window still works on desktop.

## Known limitations

- Android is the only mobile target. iOS requires a Mac and Apple signing.
- Background playback on Android may pause when the screen locks; a proper media
  foreground service is not included yet.
- The Android hardware back button currently closes the activity rather than
  closing an open dialog.
- CI produces a debug APK and unsigned desktop installers. Code signing and store
  publishing need your own certificates.
