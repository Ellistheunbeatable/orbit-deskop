# Publishing the Orbit website and Windows installer

Repository: https://github.com/Ellistheunbeatable/orbit-deskop

## Website

The marketing site is the root route (`index.html`); the companion prototype is `/app.html`. The site reads GitHub's public latest-release API and exposes installer links only when a published release contains `.exe` and/or `.msi` assets. If there is no release, it clearly says the installer is not available. The browser downloads an installer; it cannot install it silently. The user must run the downloaded file and approve Windows prompts.

For local preview:

```sh
npm ci
npm run dev
```

Build output is `dist/` (`npm run build`). The Vercel account currently has no Orbit project configured; deploy only after the current site changes have been pushed to this repository.

## Windows build and release

The GitHub Actions workflow builds on `windows-latest`, runs the browser E2E tests and native Rust tests, and uploads NSIS/MSI installers as workflow artifacts. A pushed version tag such as `v0.1.0` creates a **draft** GitHub Release. Download and install that artifact on Windows, test it, write accurate release notes, and publish the release manually. Published release assets are then eligible to appear on the website.

A CI build is not a substitute for testing real screen capture, local Ollama, meeting/recording-app behavior, or installer UX on Windows. Capture exclusion is best-effort, unsigned installers can trigger Windows warnings, and silent installation is intentionally not promised.
