# Orbit

Orbit is an early Windows desktop-companion project with a public-facing marketing site and an interactive UI prototype.

## Preview locally

```sh
npm ci
npm run dev
```

- Marketing site: `http://localhost:5173/`
- Companion dashboard prototype: `http://localhost:5173/app.html`

## Native Windows shell

The Tauri 2 shell opens the companion dashboard (`app.html`). On Windows, install Rust stable, Microsoft C++ Build Tools, and the WebView2 Runtime, then:

```powershell
npm ci
npm run desktop:dev
npm run desktop:build
```

Installer files are generated under `src-tauri/target/release/bundle/`.

## Website and Windows downloads

The marketing page checks the public latest-release API for `Ellistheunbeatable/orbit-deskop`. It displays an `.exe` and/or `.msi` download only when a published GitHub Release contains those assets. Draft releases do not show as downloadable. The browser can download an installer, but Windows users must open it and approve the installer prompts; websites cannot silently install desktop software.

## GitHub Actions

`.github/workflows/windows.yml` builds the Windows app on `windows-latest` and uploads NSIS/MSI installers as workflow artifacts. Pushing a version tag such as `v0.1.0` creates a draft GitHub Release with installers. After Windows testing, publish the release to make its installer links appear on the website.

## Status and safety

- This is an early project. The website describes the product direction; it is not a claim that every feature is implemented or available to download.
- A native Tauri command can query installed Ollama models and send text prompts to Ollama's loopback API. It does not install Ollama or models; the local integration has not yet been built/tested on Windows. Browser preview never calls localhost.
- The dashboard can play a user-selected local audio file through the system browser/WebView media engine. Audio is not uploaded; codec support depends on Windows WebView2/browser support. Playback was exercised with a generated WAV fixture in browser tests, not with a range of real user files.
- The browser dashboard uses the explicit system display picker (`getDisplayMedia`) and only analyzes a frame after the user clicks Read. English OCR assets are bundled and recognition runs locally; Playwright tests use a synthetic display stream. This does not yet prove capture works inside the Tauri Windows WebView.
- Screen-aware questions can pass OCR text to the local Ollama chat command only after the user asks. Ollama and a model are not bundled or auto-installed. Browser preview never calls the local Ollama endpoint.
- A Windows-only `SetWindowDisplayAffinity(WDA_EXCLUDEFROMCAPTURE)` command is wired to the Meeting Privacy control and checks Windows' reported affinity. It has not yet been compiled or verified in a real meeting/recording app. Treat capture exclusion as unverified; it is best-effort and not DRM.
- Mouse/keyboard automation is not implemented. It must remain independently permissioned, require per-action confirmation, and include an emergency stop before it is enabled.
- The current living notch is part of the dashboard window. A separate transparent, always-on-top Windows overlay and capture-exclusion implementation remains a native milestone.
- The project is not code-signed; Windows may show security warnings for an unsigned build.
