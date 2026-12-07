# Feature spec — App updates

## Goal
Installed copies of eKosh receive new features without the user hunting for a file.

## Behaviour
1. **Over-the-air (JS and assets).** Each merge to `main` is tested and published to the `production` channel. The app downloads it and offers "Restart now / Later".
2. **New APK (native changes).** On launch, and from Settings → Check for updates, an installed Android build asks GitHub for the latest release. If its version is newer, a sheet offers "Download and install / Later", shows download progress, then opens the Android installer.
3. The user always confirms the install in Android; the first time they also allow installs from eKosh. Silent installs are not possible.

## Rules
- Offline or failed checks are silent at launch and never block the app.
- Only `.apk` files from this repository's GitHub releases are downloaded. Android rejects an upgrade signed with a different key.
- Sheets are hidden while the app is locked or the first-run guide is open. The APK offer takes priority over the restart prompt.
- No data is sent beyond an ordinary request to GitHub. Local data is not touched.

## Out of scope
Google Play in-app updates, iOS, forced updates, background downloads.
