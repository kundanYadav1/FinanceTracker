# Spec: First-run user guide (welcome slides + Home tour)

**Status:** Approved by the product owner on 2026-12-07 (plan review).

## Why
Before this, a new user landed on Home with no explanation. A system notification prompt appeared with no context, and nothing showed where the features are: ☰ menu, BS calendar, budgets, goals, app lock, hide amounts. The guide explains **what** each feature is, **where** it lives and **why** it helps. It also lets the user set the important ones up as they go.

## When it shows
- `app_settings.guide_version` (migration v7) < `GUIDE_VERSION` (currently 1). New installs and existing users updating to this version both see it once.
- It appears after the lock screen (if a lock is set) and before the tabs. "Erase everything" resets it.
- **Skip** (any slide) or finishing sets the version. It never reappears unless `GUIDE_VERSION` is raised, e.g. for a future "what's new".
- **Replay:** ☰ menu → Help → **How to use eKosh**.

## Language
- English or Nepali, switchable on the first slide and in ☰ menu → Help. Saved in `app_settings.guide_language`.
- Before the guide is first finished, a phone set to Nepali starts in Nepali (`expo-localization`).
- Only the guide and tour are bilingual; the rest of the app stays English. Nepali text uses the system font, which has Devanagari, through `KText script="devanagari"`.
- **The Nepali copy in `src/domain/onboarding/content.ts` must be reviewed by a native speaker before release.**

## Slides
Each slide has a title, body, **Where** and **Why it helps**, plus optional setup. Every setup step is optional.

| # | Slide | Where | Setup |
|---|---|---|---|
| 1 | Welcome to eKosh | — | English / नेपाली |
| 2 | Record every expense | Home → Add expense, Expenses tab | — |
| 3 | Your name and calendar | ☰ Menu → Calendar | Name (saved when leaving the slide) + BS/AD |
| 4 | Set a monthly budget | Budgets tab | Overall budget for this month, validated like Budgets (`toCents`, `validateBudgetAmount`) |
| 5 | Save for your goals | Goals tab | — |
| 6 | Gentle reminders | Bell on Home | **Allow notifications** (system prompt only when tapped) |
| 7 | Keep it private | ☰ Menu → App lock, eye on Home | **Set up app lock**: PIN or pattern (shared `LockSetup`), then fingerprint/face if available |
| 8 | You're ready | — | **Show me around** (Home tour) or **Start using eKosh** |

**Notification prompt:** while the guide is open, the root layout does not ask for notification permission. If the user skipped slide 6, the old first-launch request runs once after the guide closes.

## Home tour
- Shown only after **Show me around**.
- Six steps: ☰ Menu → This month card → Add expense → Bell → Eye → Tabs below.
- The screen is dimmed, with a highlighted cut-out around each control. The last step has no cut-out because native tabs can't be measured.
- **Skip** or **Done** marks it finished (`home_tour_done`).

## Acceptance criteria
1. A fresh install shows slide 1 before Home, with no notification prompt first.
2. Switching to नेपाली changes all guide and tour text. Devanagari renders correctly.
3. Name, calendar, budget, notifications and app lock set in the guide are visible afterwards in the app: greeting, BS dates, budget card, notification settings, lock.
4. Skip at any point lands on Home. The guide does not return after a restart.
5. An existing user sees the lock screen (if set), then the guide once.
6. ☰ → How to use eKosh replays the guide. Show me around runs the tour.
7. Erase everything shows the guide again.

## Out of scope
- Translating the rest of the app.
- Videos or animations.
- Per-screen tours other than Home.
