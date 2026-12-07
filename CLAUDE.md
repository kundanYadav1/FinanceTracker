# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Governing rules

Two `AGENTS.md` files apply and must be followed: `../AGENTS.md` (workspace root) and `./AGENTS.md` (the full project rulebook, ~550 lines). Key points: the **SPEC → DESIGN → TASK → BUILD → TEST** process, no silent scope expansion, local-first (no backend/auth/AI APIs unless specified), money as integer minor units with explicit currency, business logic kept out of components, schema changes only as new migrations, deterministic and explainable recommendations, and conventional commits.

Where things are documented:
- `docs/requirements/product-requirements.md` — product spec (FR-001…FR-025, NFR-001…NFR-008, financial safety/currency/precision constraints, out-of-scope list). Read the relevant FR before implementing.
- `docs/specs/` — feature specs added after the PRS (notifications, security & data portability).
- `docs/design/` — business-logic and database design.
- `docs/decisions/ADR-*.md` — architecture decisions. Check them before changing money handling, dates, migrations, navigation, backup/restore, notifications, or PIN/lock.
- `docs/tasks/` — task plan (`README.md` is the index; `task-registry.md` is the status board; one `phase-*` directory per phase).
- `docs/release/` — release checklist, store listing, privacy policy.
- `docs/architecture/system-architecture.md` and `docs/project-context.md` are empty.

## Commands

The project uses expo-dev-client (Expo Go may not work); `npx expo run:android` makes a native dev build.

Verification expected after changes (per AGENTS.md): `npm test`, `npx tsc --noEmit`, `npx expo lint`, `npx expo-doctor`. Single test: `npx jest src/domain/budget.test.ts` or `npx jest -t "name"`. Add Expo packages with `npx expo install <pkg>`. EAS profiles in `eas.json`: `development` (dev client), `preview` (Android APK), `production`. OTA updates use expo-updates with `runtimeVersion.policy: appVersion`: a native change requires an `expo.version` bump, otherwise an OTA update can land on an incompatible binary.

## Stack

React Compiler is enabled in `app.json`. Path aliases: `@/*` → `src/*`, `@/assets/*` → `assets/*`. User-facing app name is **eKosh** (package/DB names still say `financetracker`).

## Architecture

Layering: **UI (`src/app`, `src/components`) → hooks/stores (`src/hooks`, `src/store`) → services (`src/services`) / pure domain (`src/domain`) → repositories (`src/db`) → expo-sqlite**.

- `src/app/` — expo-router screens. The root `_layout.tsx` is the startup orchestrator. It calls `useAppStore.load()` and `useLockStore.init()`, shows `ErrorScreen` on failure, and handles fonts, splash, lock screen, privacy cover on background, notification setup, analytics init, stale export purge, and the OTA update prompt. Tabs come from `src/components/app-tabs.tsx` (`NativeTabs`) and `app-tabs.web.tsx`: index, transactions, budgets, goals, plus a hidden `settings` stack (`src/app/settings/`). A new tab must be added to **both** tab files.
- `src/store/appStore.ts` — Zustand store for profile, categories, payment methods, transactions, budgets, goals, notification settings, and `hideAmounts`. Its actions write through repositories, then update state (and refresh scheduled notifications). `src/store/lockStore.ts` holds PIN/biometric lock state.
- `src/domain/` — pure, unit-tested logic: `budget.ts` (budgets are effective-month versions, ADR-0006), `goals.ts`, `savings.ts`, `overview.ts` (month keys, `DEFAULT_CURRENCY`, dashboard aggregates), plus `recommendations/` (rule engine computed on demand from in-memory store data, ADR-0007/0011), `notifications/` (planner), `export/` (CSV/backup format), and `lock/` (lockout policy). Put new business logic here, not in screens or repositories.
- `src/services/` — side-effectful orchestration: `data/` (export/restore/erase), `lock/` (PIN hashing in SecureStore, biometrics), `notifications/` (scheduler + background task), `updates/` (OTA check), and `analytics/` (PostHog; a no-op unless `EXPO_PUBLIC_POSTHOG_KEY` is set and the user hasn't opted out).
- `src/db/` — repositories over expo-sqlite, mapping snake_case rows to camelCase domain types.
  - `database.ts` — `getDatabase()` lazy singleton (`financetracker.db`). It shares one in-flight open and runs migrations. Before upgrading an existing DB it copies it to `financetracker.pre-v<N>.db`, and deletes the copy on success (ADR-0009).
  - `schema.ts` — `SCHEMA_VERSION` + ordered `MIGRATIONS`. `migrate.ts` applies each one in a transaction, tracks versions in `schema_migrations`, and throws `DatabaseTooNewError` on downgrade. **Never edit a shipped migration.** `migrate.test.ts` pins a SHA-256 of each one. To change the schema, append a migration, bump `SCHEMA_VERSION`, add its hash, and add a fixture in `src/db/testing/fixtures.ts`.
  - `seed.ts` — default categories/payment methods with stable IDs (`cat_food`, `pm_upi`), inserted with `INSERT OR IGNORE`.
- `src/utils/money.ts` — `Money = { currency, cents }` with integer arithmetic, currency-mismatch guards, `toCents` (string parse, max 2 decimals), `formatMoney`, and `savingsRate`. Use it for all monetary math. DB columns are `*_cents INTEGER` + `currency TEXT` (default `INR`). Dates are local calendar dates as ISO strings, compared lexically in SQL (ADR-0003).
- `src/components/kosh/` — the app's design-system primitives (`KText`, `Card`, `Button`, `Amount`, `ProgressBar`, `StatTile`, `TransactionRow`, `EmptyState`, …). Prefer these over the leftover starter `themed-*` components. Theme tokens are in `src/constants/theme.ts`. Platform-specific files use `.web.ts(x)` suffixes.

## Tests

Tests are co-located (`*.test.ts(x)`; `tests/` is unused). Domain and money logic is tested directly. **Repository/migration tests run against real in-memory SQLite** through `src/db/testing/sqliteAdapter.ts` (`createTestDb()`, built on sql.js), which implements the slice of the expo-sqlite async API the repositories use. Use it instead of mocking `expo-sqlite`. CSS modules map to `identity-obj-proxy` in `jest.config.js`.

## Gotchas

- Do not commit `.expo/`, `dist/`, `expo-env.d.ts`, or generated `ios/`/`android/` folders; don't edit `expo-env.d.ts`.
- `npm run reset-project` moves `src/app/` into `app-example/`. It would wipe the real screens; don't run it.
- `README.md` is the unmodified create-expo-app README.
