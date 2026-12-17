# Planned Orbit desktop companion (early Windows shell)

A Vite-based UI prototype packaged with a Tauri 2 native desktop shell. The browser preview does not access screen capture or input controls.

## Run the browser preview

```sh
npm ci
npm run dev
```

## Build/run the native shell on Windows

Install Rust (stable), Microsoft C++ Build Tools, and the WebView2 Runtime, then:

```powershell
npm ci
npm run desktop:dev
npm run desktop:build
```

Installer files are generated under `src-tauri/target/release/bundle/`.

## GitHub Actions

`.github/workflows/windows.yml` builds the app on `windows-latest` and uploads NSIS/MSI installers as workflow artifacts. Pushing a version tag such as `v0.1.0` also creates a draft GitHub Release with installers. After creating a GitHub repository, push this folder's contents to its `main` branch and push a `v*` tag to publish a draft release.

## Status and safety

- Tauri v2 native project configuration is under `src-tauri/` and app branding source is `branding/planned-orbit-icon.svg`.
- Screen reading and mouse/keyboard automation are not implemented. Current UI controls are demonstrations, not OS permissions or integrations.
- Production screen awareness needs explicit, revocable Windows capture consent, a visible active state, and reliable screen-share privacy handling. Input automation must be independently permissioned, require per-action approval, and include an emergency stop.
- The current living notch is part of the app window. A separate transparent, always-on-top Windows overlay and capture-exclusion implementation remains a native milestone.
- This source has not yet been code-signed or certified for SmartScreen; unsigned installers may show Windows security prompts.
