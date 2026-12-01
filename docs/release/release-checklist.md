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

## Over-the-air updates (EAS Update)

- JS/asset-only fix: `npx eas-cli update --channel production --message "<what changed>"`. Installed `release` builds with the same `runtimeVersion` (= `expo.version`) fetch it on next launch and show "Update ready - Restart now / Later". Users can also tap Settings -> Check for updates.
- A new native module, permission or SDK bump needs a new APK: bump `expo.version` (this changes `runtimeVersion`), run `eas build -p android --profile release`, and users reinstall it. It must be signed with the same keystore, so keep that backed up.
- Verify: install the APK, publish a visible string change as an update, relaunch, accept the prompt; launch in airplane mode and confirm no error appears.
