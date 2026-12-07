# Release checklist — Kosh 1.0.0

- [ ] `npm test`, `npm run typecheck`, `npx expo lint`, `npx expo-doctor` all clean (known pre-existing lint error: `use-color-scheme.web.ts`)
- [ ] Preview APK installed on a physical Android device
  - [ ] Light and dark mode on every screen; large font size; TalkBack pass
  - [ ] Add/edit/delete transaction; budgets; goals; notifications permission flow
  - [ ] PIN + biometric lock, background re-lock, privacy cover
  - [ ] Export → Delete all → Restore round trip
  - [ ] 50k-transaction scroll check (seed via test harness)
  - [ ] Upgrade-over-previous-build keeps data (migration check)
  - [ ] Airplane mode: everything works
- [ ] Privacy policy hosted at a public URL and entered in Play Console
- [ ] Data safety form and content rating completed per `store-listing.md`
- [ ] `eas build -p android --profile production` → AAB uploaded to the internal track
- [ ] Internal testing sign-off, then promote to production

## Updates (ADR-0018)

**JS/asset changes** need no steps: merging to `main` runs the "Publish Update" EAS workflow (requires the GitHub repository to be connected on expo.dev). Installed apps show "Update ready" on a later launch. Check the workflow succeeded. To publish by hand: `npx eas-cli update --channel production --message "<what changed>"`.

**Native changes** (new native module, permission, SDK bump) need a new APK:

1. Bump `expo.version` and merge.
2. Run the "Create Production Builds" workflow (`release` profile) and download the APK from expo.dev.
3. `gh release create v<version> <file>.apk --title "eKosh <version>" --notes "<what changed>"`. The tag must match `expo.version`.
4. Installed apps (1.1.0 and later) offer "Download and install". Older ones need the link sent once; they install over the app, without uninstalling.

All APKs must be signed with the same keystore, so keep it backed up.

**Verify:** install the APK, publish a test release with a higher version, then check the prompt, progress, installer and that data survives. Launch in airplane mode and confirm no error appears.
