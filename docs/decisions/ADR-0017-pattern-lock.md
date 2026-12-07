# ADR-0017 — Pattern lock alongside the PIN

**Status:** Accepted (2026-12-07). Extends ADR-0014.

## Decision
- The app lock secret is either a 4–6 digit PIN or a 3×3 pattern of 4–9 distinct dots, encoded as the dot digits in drawing order (`"03678"`). Dots passed over in a straight line are joined automatically, as on Android.
- Both are stored the same way: salted, iterated SHA-256 hash in expo-secure-store under the existing key `kosh.pin.v1`, with the same lockout counters. The stored JSON gains `method`. A missing `method` means a PIN saved before this change, so existing PINs keep working.
- `app_settings.lock_method` (`'pin' | 'pattern'`, default `'pin'`, migration v6) tells the UI which pad to show. On start, the stored secret's `method` wins if the two disagree.
- One secret per device. Switching type requires the current secret.
- Biometrics remain a shortcut. Turning them on requires a PIN or pattern (the fallback) and a successful biometric check. The device's own credential is never used.
- The pattern pad uses React Native's core touch responder instead of gesture-handler, so it works inside modals.

## Consequences
- Patterns have a small search space (≈389k valid patterns) and leave smudges. Like the PIN, the lock is a privacy barrier, not encryption (ADR-0012). The lockout makes online guessing slow.
- Pattern entry is not screen-reader friendly, so the lock-type chooser recommends a PIN for screen-reader users.
