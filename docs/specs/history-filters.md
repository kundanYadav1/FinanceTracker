# Spec: Transaction history filters and totals

**Status:** Approved by the product owner on 2026-12-07 (plan review).

## Why
Transaction history could only be narrowed by type and text search, and it showed no totals. Users want to answer questions like "how much did I spend on Food and Transport in Poush?" without adding up rows themselves.

## Behaviour
- **Filter button** (funnel) next to search on the Transactions screen opens the *Filter transactions* sheet. A dot on the button means a date or category filter is on.
- **Date range presets:** All time, This month, Last month, Last 3 months, This year, Custom.
  - Presets follow the user's calendar setting. In BS mode "This month" is the current BS month (e.g. Poush 2081) and "This year" runs Baisakh–Chaitra. In AD mode they are Gregorian months and years. Outside the BS table (BS 2000–2090) presets fall back to AD.
  - "Last 3 months" is the current month plus the two before it.
  - **Custom** shows From and To date pickers (with the BS/AD switch). It starts from the range currently shown, or this month, capped at today. If From is set after To, the two are swapped.
  - Ranges are inclusive and compare stored AD date keys (ADR-0003, ADR-0016).
- **Categories:** select any number; none selected means all. With the Expenses or Income type chip on, only that type's categories are offered, and switching type drops selected categories of the other type.
- Changes apply immediately; **Clear filters** resets date range and categories (type and search stay); **Done** closes the sheet.
- **Active-filter chips** under the type chips (e.g. "Poush 2081 ✕", "Food, Transport ✕") remove that part of the filter when tapped.
- **Totals card** appears only while a filter is on (type, date range, category or search). It shows the number of matching transactions and the period, then:
  - All: Expenses, Income and Net
  - Expenses: Expenses only
  - Income: Income only

  Totals cover exactly the transactions in the list, are summed in integer minor units, are kept per currency (never mixed), and are masked when amounts are hidden.
- Filters live on the screen only; they reset when the app restarts. No database change.

## Acceptance criteria
1. With no filter, the screen looks as before and no totals card is shown.
2. Expenses + This month (BS) lists only this BS month's expenses, and the card's Expenses total equals the sum of those rows.
3. Selecting Food and Transport limits rows and totals to those categories; removing the date chip widens them to all time.
4. A custom range includes both end dates; choosing From after To swaps them.
5. Hide amounts masks the totals.
6. Clear filters removes the card unless type or search is still set.

## Out of scope
- Saving filters between launches.
- Filtering by payment method or amount.
- Charts.
