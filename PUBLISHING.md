# Publish Planned Orbit to GitHub (quickest path)

This workspace has no GitHub account connection or GitHub authentication, so it cannot create/push to your account. The local project is already committed on branch `main` and includes a Windows build workflow.

## GitHub Desktop (no terminal needed)
1. Create a **new empty repository** on GitHub named `planned-orbit` (do not initialize it with a README or license).
2. Unzip `planned-orbit-github-ready.zip` and open the `planned-orbit` folder in GitHub Desktop using **Add an Existing Repository**.
3. If GitHub Desktop says it is not a repository, choose **Create a Repository** at that folder; then choose **Publish repository** and sign in to your own GitHub account.
4. Push `main`. In the repository's **Actions** tab, wait for `Windows desktop build` to finish. Download `planned-orbit-windows-installers` from the run's Artifacts section.
5. To create a draft release, make and push a tag like `v0.1.0`.

The workflow builds the Windows installer; the current app does not yet implement native screen capture or input automation.
