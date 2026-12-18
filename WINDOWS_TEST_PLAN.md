# Orbit Windows acceptance test plan

**Purpose:** hands-on checklist for the first real Windows 10/11 run of the notch build. Passing Playwright tests does not replace this plan: Playwright uses a browser and simulated screen stream, and cannot certify Windows positioning, WebView2 permissions, media routing, capture exclusion, or installer behavior.

## Build the app on Windows

Prerequisites: Windows 10 or 11 x64, Git, Node.js 26 LTS, Rust stable with the `x86_64-pc-windows-msvc` target, Microsoft C++ Build Tools (MSVC + Windows SDK), and the WebView2 Runtime.

From PowerShell in the repository root, the prepared runner records OS/tool versions, installs dependencies, runs browser tests, builds, runs native Rust tests, packages the installer, and prints SHA-256 hashes:

```powershell
.\scripts\windows-smoke-test.ps1
```

If this local script is blocked by the machine's execution policy, you can allow it only for the current PowerShell process, then run it:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
.\scripts\windows-smoke-test.ps1
```

The log is saved as `windows-smoke-test.log`. To skip stages temporarily, use `-SkipBrowserTests`, `-SkipNativeTests`, or `-SkipInstallerBuild`; do not treat skipped stages as passed. For interactive notch testing without packaging, run `npm run desktop:dev` after installing dependencies.

Do not publish a release or describe the installer as validated until the checklist below is completed and the exact resulting binary has been smoke-tested. Unsigned builds may trigger SmartScreen. Run only installers you built or trust.

## A. Startup, placement, interaction

Record Windows version/build, display model/resolution, and Settings → System → Display → Scale for every test run.

- [ ] Cold launch opens only the notch; no dashboard/settings window or taskbar button appears.
- [ ] Notch is horizontally centered on the primary display's top edge, does not cover window controls, and remains on top of ordinary windows.
- [ ] Click opens and closes the panel. Hover expansion works while enabled; disabling “Expand on hover” persists after app restart.
- [ ] Expand/collapse does not jump off-center or clip the panel. Pointer can still reach screen areas outside the notch.
- [ ] Test resolutions 1280×720 and 1920×1080 (or available alternatives), and scale 100%, 125%, 150%, and 200% where Windows supports them.
- [ ] Test moving Orbit between displays and changing display scale/resolution while Orbit is running. Log any repositioning/clipping issue; live display-change repositioning may not yet be implemented.
- [ ] Close the panel and use other apps: no phantom transparent window blocks clicks. Verify taskbar/Alt+Tab behavior matches intended always-on-top overlay behavior.
- [ ] Settings gear remains reachable from the notch. Confirm its stated limitations; do not assume Windows startup-on-login is enabled.

## B. Daily features

- [ ] Focus: start, pause, resume, reset; close/reopen and restart the app during an active session; confirm the deadline is recovered sensibly and completion fires once. Check sleep/resume behavior.
- [ ] To-do: add a task, complete it, close/reopen the app, and verify it persists. Confirm storage is per Windows user profile.
- [ ] Shelf: add a small text file and a representative PDF/image. Restart app, save/download a copy, remove entries, then verify filenames/content. Test a file over 25 MB and confirm the UI rejects it with a useful message. Check IndexedDB quota failure behavior.
- [ ] Music: choose a local audio file, play/pause through the notch, seek in dashboard if available, and test a few supported formats. Confirm media stays local. System-wide control of other players is not implemented.
- [ ] Lyrics: enter title and artist, search LRCLIB while online, confirm synchronized line follows playback; test plain-only/no-match/offline responses. Verify only title/artist/duration metadata leaves the PC and review LRCLIB/rights limitations.

## C. Screen privacy and AI

- [ ] Click Choose display; verify the OS/WebView picker is shown and Orbit does not access a display before consent.
- [ ] Cancel selection and verify capture stays off. Select a display and verify the notch shows a visible active state.
- [ ] Read one frame; confirm English OCR output is local. Verify no automatic repeated sampling. Stop capture and confirm the stream ends and text is cleared.
- [ ] During capture, end sharing from Windows' sharing UI; confirm Orbit switches to off and cannot repopulate text from a pending OCR operation.
- [ ] Without a Gemini key, verify cloud Ask is unavailable and local Ollama check reports a clear status. Browser preview must never call loopback Ollama.
- [ ] Add a Gemini API key only in session; ask a typed question; check invalid key, no internet, quota, and timeout messages. Restart Orbit and verify the key is gone.
- [ ] Ask about screen text: cancel the “Send once” confirmation and verify no Gemini request occurs. Then confirm and verify only OCR text + question are sent (never the screenshot). Remove the key and verify Ask becomes disabled.
- [ ] If Ollama is installed and intentionally enabled for the test, verify model discovery, request, offline/model-missing errors, and that text goes only to localhost. No Ollama runtime/model is bundled or installed by Orbit.
- [ ] Treat Meeting Privacy/capture exclusion as unverified until tested in the exact target recording/meeting apps. Windows display affinity is best effort and not a confidentiality guarantee.

## D. Installer and release gate

- [ ] Install from the exact `.exe`/`.msi` generated above on a clean Windows account or VM.
- [ ] Confirm install completes, app launches straight to the notch, and uninstall completes. Check whether shortcuts/startup entries were actually created before documenting them.
- [ ] Verify the installed app's version and test the same features above from the installed bundle, not only `tauri dev`.
- [ ] Record SHA-256 for each installer: `Get-FileHash <path> -Algorithm SHA256`.
- [ ] Only after recording results, build ID, limitations, and hashes should a draft release be reviewed. Publish it manually only after acceptance. The website shows direct download links only for installer assets attached to a published GitHub Release; an Actions artifact is not a public release download.

## Result log

| Date | Windows build | Resolution / scale | Installer hash/version | Passed / failed | Notes |
|---|---|---|---|---|---|
| Not run | — | — | — | Pending | This workspace cannot perform a real Windows desktop run. |
