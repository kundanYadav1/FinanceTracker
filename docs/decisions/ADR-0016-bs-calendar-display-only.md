# ADR-0016 — Bikram Sambat as an entry/display calendar only

**Status:** Accepted (2026-12-07)

## Context
Users want to enter and read dates in Bikram Sambat (BS). Every period calculation (budgets, savings history, goals, recommendations, notifications) and the `budget_versions.effective_from_month` CHECK assume AD `YYYY-MM-DD` / `YYYY-MM` keys (ADR-0003, ADR-0006).

## Decision
- Storage stays AD. BS is converted at the edges: the date picker emits AD keys, and formatters render BS.
- Conversion lives in `src/domain/calendar/bs.ts`. It uses a month-length table for BS 2000–2090 anchored at 1 Baisakh 2000 = 1943-04-14 (data from the MIT-licensed `nepali-date-converter`), embedded instead of added as a dependency.
- Tests check the table against published Nepali New Year dates (2000, 2077–2082) and round-trip every day in range.
- The preference is `app_settings.calendar` (`'AD' | 'BS'`, default AD, migration v6). It is read and written separately from the security settings.
- Budgets and reports keep AD months.

## Alternatives
- **Store BS dates or BS month keys:** rejected. Every period calculation and existing data would have to change, and BS month lengths are not computable.
- **Add `nepali-date-converter` as a runtime dependency:** rejected under the dependency policy. The needed logic is ~100 lines plus data.

## Consequences
- Dates past BS 2090 (AD 2034) fall back to AD display until the table is extended. Extending it is a data-only change, verified by the existing tests.
- A "BS month" budget would need its own design later.
