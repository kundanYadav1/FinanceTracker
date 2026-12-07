# Spec: Nepali calendar, expense remarks, side menu and PIN/pattern/biometric lock

**Status:** Approved by the product owner on 2026-12-07 (plan review). Design: [ADR-0016](../decisions/ADR-0016-bs-calendar-display-only.md), [ADR-0017](../decisions/ADR-0017-pattern-lock.md).

## Why
Users in Nepal think in Bikram Sambat (BS) dates. They also want to remember *what* they bought and *where*. Finally, they asked for one obvious place (a side menu) to turn on fingerprint/face lock, with a PIN or pattern when the phone has no biometrics.

## Behaviour

### 1. Calendar (BS / AD)
- The user picks **BS (Nepali)** or **AD (English)** in the side menu, in Profile, or inside the date picker. Default: AD. The choice is remembered (`app_settings.calendar`).
- The add/edit transaction date field shows the date in the chosen calendar. BS also shows the AD date in brackets, e.g. `15 Poush 2081 (30 Dec 2024)`.
- Shortcuts: **Today** and **Yesterday**. Tapping the field opens an inline month calendar with ‹ › navigation, a Sunday-first week, Saturday highlighted, and future days disabled.
- Transaction list day headers use the chosen calendar (`Today`, `Yesterday`, `15 Poush`). Home shows today's BS date when BS is chosen.
- Supported BS range: 2000–2090 (AD 1943–2034). Outside it, dates fall back to AD display.

### 2. Remark: what and where
- The transaction form has an optional **Remark** section: "What did you buy?" (stored in `note`) and "Where?" (new `place`). Income wording: "What was it for?" / "From where?". Max 200 characters each, trimmed; empty means none.
- The list row title is *what*, falling back to the category. The caption is `category · place · payment method`.
- Search matches category, what and where. CSV gains a `Place` column (formula-neutralized). Backups include `place`; backups made before v6 still restore.
- Clearing a remark, or the payment method, while editing now actually clears it. Previously the old value was kept (bug).

### 3. Home header and side menu
- **☰** opens the side menu. **Bell** opens Notification settings (it previously opened general Settings). **Eye** is unchanged.
- The side menu contains: profile card (name, which opens Profile), **Biometric lock** switch, **App lock** (Off / PIN / Pattern, which opens Security), **Calendar** BS/AD, then Notifications, Privacy, Data & backup and All settings.
- Profile screen: edit name (used in the greeting "Good morning, Sita"), currency shown read-only, and the calendar choice.

### 4. App lock: PIN or pattern, plus biometrics
- Turning on the app lock asks for a lock type: **PIN** (4–6 digits, weak PINs rejected) or **Pattern** (3×3, at least 4 distinct dots, entered twice).
- **Biometric unlock** is an optional shortcut on top of a PIN or pattern:
  - If no lock is set, turning biometrics on first walks through PIN/pattern setup, then asks for the fingerprint/face.
  - If the device has no enrolled biometrics, the switch is disabled with "Not available on this device. Use a PIN or pattern."
- "Change PIN or pattern" verifies the current one, then lets the user pick either type again (so it can also switch between them).
- The lock screen shows the matching pad. Wrong attempts and lockout are identical for PIN and pattern: 5 free tries, then 30 s / 60 s / 5 min / 15 min.
- Forgotten PIN/pattern: the only way back in is "Erase data and reset" (unchanged).

## Acceptance criteria
1. Adding an expense on 15 Poush 2081 stores `2024-12-30` and shows "15 Poush" in the list when BS is chosen, or "30 Dec" when AD is chosen.
2. What and where are saved, shown in the row, found by search, exported to CSV and kept through backup/restore.
3. Editing a transaction and clearing what/where/payment method saves them empty.
4. The bell opens Notification settings. ☰ opens the side menu.
5. With biometrics available: the side-menu switch with no lock walks through PIN/pattern setup and then turns biometrics on.
6. Without biometrics: the switch is disabled, and a PIN or pattern lock can still be set and used.
7. A pattern lock locks the app, accepts the right pattern, rejects wrong ones, and locks out after 5 failures.
8. Existing users keep their PIN and lock settings after the upgrade (migration v6 defaults `lock_method` to `pin`).

## Out of scope
- BS months for budgets, reports, savings history and goals (they stay on AD months).
- Devanagari digits/labels.
- Recovering a forgotten PIN or pattern.
- Using the phone's own screen lock as a fallback.
