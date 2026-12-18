# Windows quick start — get a fresh CI installer to test

The installer you tried was an old build with placeholder notch controls. This path uses the current workspace snapshot to request a fresh Windows build on your repository. **You do not need Node, Rust, Visual Studio, or Ollama on your PC for this path.** You need Git for Windows and permission to push to the repository. The helper creates a temporary branch; it never pushes to `main`, creates a tag, or publishes a release.

## 1. Download and extract the current source

Download the latest full-source ZIP linked in the assistant's message, then extract it somewhere writable, for example `C:\Orbit\orbit-desktop`. Do not use the old Windows Actions artifact for this step, and do not run a `.ps1` while it is still inside the ZIP.

## 2. Push a temporary Windows-test branch

Open the extracted folder in Windows Terminal / PowerShell and run:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
.\scripts\push-windows-test-branch.ps1
```

The script clones the existing repository, overlays the prepared source while excluding `.git`, build outputs, logs, and `.env` secrets, displays the changes, asks you to type `PREPARE`, then asks again before `PUSH`. Review the displayed change summary before confirming. Git for Windows may open its normal GitHub sign-in flow; **do not paste credentials into chat or a script**.

Pushing this branch should trigger the Windows CI workflow. It runs tests and builds on GitHub's Windows runner, then uploads a temporary `orbit-windows-installers` artifact. It does not publish a release or change the website download button. Open [GitHub Actions](https://github.com/Ellistheunbeatable/orbit-deskop/actions), wait for the `windows-test/*` run to finish, and download the artifact only if the run succeeds. Extract it and test the `.exe`/`.msi`. If the build fails, share the failed run link or error text; that run will not have a valid installer to test.

## Optional: build and test directly on the Windows PC

If you prefer your PC to compile the source itself, install Node.js 26, Rust stable, Visual Studio 2022 Build Tools with **Desktop development with C++** and a Windows SDK, plus the WebView2 Runtime. You do not need Ollama or a Gemini key for the build/test pass. Never paste API keys into logs or chat.

Run the local test/build script:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
.\scripts\windows-smoke-test.ps1
```

The script installs npm packages, runs Playwright, builds the frontend, runs Windows-target Rust tests, builds Windows installer(s), prints SHA-256 hashes, and saves `windows-smoke-test.log`. It can take several minutes. Do not close the terminal while it runs.

## After a successful build

A passing CI build is not the same as a Windows desktop acceptance test. Install one of the generated `.exe`/`.msi` files, then use `WINDOWS_TEST_PLAN.md` to check startup/placement, notch expansion/collapse, controls, screen consent, and uninstall. Send back the successful/failed Actions run link, Windows version/build, and (if an error occurred) its message. Do not send API keys, screenshots, or screen OCR text.
