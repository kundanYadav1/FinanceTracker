import { StyleSheet, View } from 'react-native';

import { DatePicker } from '@/components/date-picker';
import { BottomSheet, Button, Chip, KText } from '@/components/kosh/kosh';
import { Space } from '@/constants/theme';
import type { Category } from '@/db/seed';
import type { CalendarKind } from '@/domain/calendar/format';
import {
  EMPTY_FILTER,
  orderedRange,
  presetRange,
  RANGE_PRESETS,
  type HistoryFilter,
  type RangePreset,
} from '@/domain/history/filter';

type Props = {
  visible: boolean;
  filter: HistoryFilter;
  /** Called on every change; the list and totals update live behind the sheet. */
  onChange: (filter: HistoryFilter) => void;
  onClose: () => void;
  categories: Category[];
  calendar: CalendarKind;
  onCalendarChange: (calendar: CalendarKind) => void;
  /** Today's AD key; presets are computed from it. */
  today: string;
};

/** Date-range presets / custom range and a multi-select category filter for transaction history. */
export function HistoryFilterSheet({
  visible,
  filter,
  onChange,
  onClose,
  categories,
  calendar,
  onCalendarChange,
  today,
}: Props) {
  const visibleCategories = filter.type === 'all' ? categories : categories.filter((c) => c.type === filter.type);

  const pickPreset = (preset: RangePreset) => {
    if (preset === 'custom') {
      // Start the custom range from whatever is shown now (or this month) so the user only adjusts it.
      const range = filter.range ?? presetRange('this-month', today, calendar) ?? { from: today, to: today };
      onChange({ ...filter, preset, range: { from: range.from, to: range.to > today ? today : range.to } });
      return;
    }
    onChange({ ...filter, preset, range: presetRange(preset, today, calendar) });
  };

  const setEnd = (end: 'from' | 'to', dateKey: string) => {
    const current = filter.range ?? { from: today, to: today };
    const next = end === 'from' ? orderedRange(dateKey, current.to) : orderedRange(current.from, dateKey);
    onChange({ ...filter, preset: 'custom', range: next });
  };

  const toggleCategory = (id: string) => {
    const selected = filter.categoryIds.includes(id)
      ? filter.categoryIds.filter((c) => c !== id)
      : [...filter.categoryIds, id];
    onChange({ ...filter, categoryIds: selected });
  };

  return (
    <BottomSheet visible={visible} title="Filter transactions" onClose={onClose}>
      <View style={{ gap: Space.s2 }}>
        <KText variant="overline">Date range</KText>
        <View style={styles.chips}>
          {RANGE_PRESETS.map((p) => (
            <Chip key={p.value} label={p.label} selected={filter.preset === p.value} onPress={() => pickPreset(p.value)} />
          ))}
        </View>
        {filter.preset !== 'custom' && filter.preset !== 'all' ? (
          <KText variant="caption">
            {calendar === 'BS' ? 'Months follow the Nepali (BS) calendar.' : 'Months follow the English (AD) calendar.'}
          </KText>
        ) : null}
      </View>

      {filter.preset === 'custom' && filter.range ? (
        <View style={{ gap: Space.s4 }}>
          <DatePicker
            label="From"
            value={filter.range.from}
            onChange={(d) => setEnd('from', d)}
            calendar={calendar}
            onCalendarChange={onCalendarChange}
            hideShortcuts
          />
          <DatePicker
            label="To"
            value={filter.range.to}
            onChange={(d) => setEnd('to', d)}
            calendar={calendar}
            onCalendarChange={onCalendarChange}
            hideShortcuts
          />
        </View>
      ) : null}

      <View style={{ gap: Space.s2 }}>
        <KText variant="overline">Categories</KText>
        <View style={styles.chips}>
          <Chip
            label="All categories"
            selected={filter.categoryIds.length === 0}
            onPress={() => onChange({ ...filter, categoryIds: [] })}
          />
          {visibleCategories.map((c) => (
            <Chip
              key={c.id}
              label={c.name}
              selected={filter.categoryIds.includes(c.id)}
              onPress={() => toggleCategory(c.id)}
            />
          ))}
        </View>
      </View>

      <View style={styles.actions}>
        <View style={{ flex: 1 }}>
          <Button
            variant="secondary"
            block
            onPress={() => onChange({ ...EMPTY_FILTER, type: filter.type, search: filter.search })}>
            Clear filters
          </Button>
        </View>
        <View style={{ flex: 1 }}>
          <Button block onPress={onClose}>
            Done
          </Button>
        </View>
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Space.s2 },
  actions: { flexDirection: 'row', gap: Space.s3 },
});
