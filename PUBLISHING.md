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

The GitHub Actions workflow builds on `windows-latest`, runs the browser E2E tests and native Rust tests, and uploads NSIS/MSI installers as workflow artifacts. Build/test jobs have read-only repository permissions. Only after that job succeeds on a `v*` tag does a separate Ubuntu release job receive `contents: write` and create a **draft** GitHub Release containing those exact artifacts. Rerunning the workflow replaces the assets on an existing draft; it refuses to overwrite a release that is already published. Download and install the draft assets on Windows, test them, write accurate release notes, and publish the release manually. Published release assets are then eligible to appear on the website. The revised workflow has not yet run in GitHub Actions, so this describes intended behavior, not a completed release.

A CI build is not a substitute for testing real screen capture, local Ollama, meeting/recording-app behavior, or installer UX on Windows. Capture exclusion is best-effort, unsigned installers can trigger Windows warnings, and silent installation is intentionally not promised.
