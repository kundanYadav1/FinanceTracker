# Kosh

Kosh is a local-first personal finance tracker for Android (React Native / Expo). It records expenses and income, tracks monthly and category budgets and savings goals, and gives rule-based, explainable spending suggestions. There is no account, no server and no analytics: your data stays in a SQLite database on your device.

## Privacy stance

- Data is stored only on the device. Nothing is uploaded.
- The database is **not encrypted**. An optional app PIN and biometric lock guard access to the app screens.
- Android cloud backup is disabled (`allowBackup: false`). Moving to a new phone via device-to-device transfer is not blocked by this setting.
- Export (JSON backup, CSV) writes an **unencrypted** file you choose where to share.
- Settings → Data → Delete all data removes everything Kosh stored.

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
