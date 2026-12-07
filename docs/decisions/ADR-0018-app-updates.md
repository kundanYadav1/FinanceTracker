# ADR-0018: App updates via EAS Update and GitHub release APKs

Status: Accepted

## Decision
- JS/asset changes ship through EAS Update, published automatically on merge to `main` (`.eas/workflows/publish-update.yml`).
- Native changes ship as an APK attached to a GitHub release tagged `v<expo.version>`. The app compares that tag with its installed version and installs the APK through the Android installer (`REQUEST_INSTALL_PACKAGES`).
- `runtimeVersion.policy` is `fingerprint` (was `appVersion`).

## Why
eKosh is distributed as a direct APK, so there is no store to deliver upgrades. With automatic publishing, a forgotten version bump under `appVersion` could send an incompatible update to an old binary; a fingerprint changes whenever native code or configuration does.

## Consequences
- A merge containing native changes publishes an update that older APKs ignore. Those users get it only after a new APK is released.
- Google Play restricts self-updating and `REQUEST_INSTALL_PACKAGES`. Remove both before any Play submission.
- APKs installed before 1.1.0 cannot self-update and need one manual install.
