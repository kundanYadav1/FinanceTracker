# eKosh

eKosh is a local-first personal finance tracker for Android (React Native / Expo). It records expenses and income, tracks monthly and category budgets and savings goals, and gives rule-based, explainable spending suggestions. There is no account and no server for your records: your data stays in a SQLite database on your device.

## Privacy stance

- Financial data is stored only on the device and never uploaded. The only network use is an anonymous "app opened" count (PostHog, opt-out in Settings → Privacy) and update checks (EAS Update).
- The database is **not encrypted**. An optional app PIN and biometric lock guard access to the app screens.
- Android cloud backup is disabled (`allowBackup: false`). Moving to a new phone via device-to-device transfer is not blocked by this setting.
- Export (JSON backup, CSV) writes an **unencrypted** file you choose where to share.
- Settings → Data → Delete all data removes everything eKosh stored.

## Distribution and updates

Releases are a signed APK built with `eas build -p android --profile release` and hosted on the project's own website. `expo-updates` delivers JavaScript-only fixes over the air:

```bash
npx eas-cli update --channel production --message "Fix ..."
```

Updates only reach builds with the same `runtimeVersion` (the `version` in `app.json`). Any change to native code or native dependencies needs a new APK and a version bump. Keep the EAS keystore backed up (`eas credentials`): users can only update over an APK signed with the same key.

Analytics is off unless `EXPO_PUBLIC_POSTHOG_KEY` is set (for builds: `eas env:create --name EXPO_PUBLIC_POSTHOG_KEY --value phc_... --environment production --visibility plaintext`).

## Setup

```bash
npm install
npx expo run:android      # native dev build (Expo Go is not supported)
```

## Commands

| Command | Purpose |
|---|---|
| `npm test` | Jest unit and component tests |
| `npm run typecheck` | `tsc --noEmit` |
| `npx expo lint` | ESLint |
| `npx expo-doctor` | Project health check |
| `eas build -p android --profile preview` | Installable APK for device testing |
| `eas build -p android --profile production` | Play Store app bundle (AAB) |

## Documentation

Development follows SPEC → DESIGN → TASK → BUILD → TEST (see `AGENTS.md`).

- `docs/requirements/` product requirements
- `docs/specs/`, `docs/design/`, `docs/decisions/` specs, design and ADRs
- `docs/tasks/` task plan; `docs/tests/` verification evidence
- `docs/release/` privacy policy, store listing, release checklist
