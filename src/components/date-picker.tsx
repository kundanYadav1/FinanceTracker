import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/kosh/icons';
import { Chip, IconButton, KText, Segmented } from '@/components/kosh/kosh';
import { FontFamily, Radius, Space, TapMin } from '@/constants/theme';
import { formatDateWithAd, type CalendarKind } from '@/domain/calendar/format';
import { monthGrid, monthOf, monthTitle, shiftViewMonth, WEEKDAY_INITIALS, type ViewMonth } from '@/domain/calendar/month';
import { toDateKey } from '@/domain/overview';
import { useTheme } from '@/hooks/use-theme';

type Props = {
  /** AD `YYYY-MM-DD`; always emitted in AD whatever calendar is shown (ADR-0016). */
  value: string;
  onChange: (dateKey: string) => void;
  calendar: CalendarKind;
  onCalendarChange: (calendar: CalendarKind) => void;
  /** Latest selectable date (AD key). Defaults to today: transactions are not recorded in the future. */
  maxDate?: string;
  /** Field label. Defaults to "Date". */
  label?: string;
  /** Hide the Today / Yesterday shortcuts (e.g. for range ends). */
  hideShortcuts?: boolean;
};

/**
 * Date field with Today / Yesterday shortcuts and an inline month calendar in AD or Bikram Sambat.
 * Inline rather than a second modal, so it works inside the transaction bottom sheet.
 */
export function DatePicker({ value, onChange, calendar, onCalendarChange, maxDate, label = 'Date', hideShortcuts }: Props) {
  const theme = useTheme();
  const now = new Date();
  const today = toDateKey(now);
  const yesterday = toDateKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1));
  const latest = maxDate ?? today;

  const [open, setOpen] = useState(false);
  const [view, setView] = useState<ViewMonth>(() => monthOf(value, calendar));

  const switchCalendar = (next: CalendarKind) => {
    setView(monthOf(value, next));
    onCalendarChange(next);
  };

  const pick = (dateKey: string) => {
    onChange(dateKey);
    setOpen(false);
  };

  const prev = shiftViewMonth(view, -1, calendar);
  const next = shiftViewMonth(view, 1, calendar);
  const grid = monthGrid(view, calendar);
  const nextDisabled = !next || monthGrid(next, calendar).days[0].dateKey > latest;

  return (
    <View style={{ gap: Space.s2 }}>
      <KText variant="overline">{label}</KText>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}, ${formatDateWithAd(value, calendar)}. ${open ? 'Close' : 'Open'} calendar`}
        accessibilityState={{ expanded: open }}
        onPress={() => {
          if (!open) setView(monthOf(value, calendar));
          setOpen(!open);
        }}
        style={[styles.field, { backgroundColor: theme.surface200, borderColor: open ? theme.brand : theme.lineStrong }]}>
        <Icon name="calendar" color={theme.inkMuted} size={20} />
        <KText variant="bodyStrong" style={{ flex: 1 }} numberOfLines={1}>
          {formatDateWithAd(value, calendar)}
        </KText>
        <KText variant="caption" color="brand">
          {calendar}
        </KText>
      </Pressable>

      {hideShortcuts ? null : (
        <View style={styles.chips}>
          <Chip label="Today" selected={value === today} onPress={() => pick(today)} />
          <Chip label="Yesterday" selected={value === yesterday} onPress={() => pick(yesterday)} />
        </View>
      )}

      {open ? (
        <View style={[styles.panel, { backgroundColor: theme.surface100, borderColor: theme.line }]}>
          <Segmented
            value={calendar}
            onChange={switchCalendar}
            options={[
              { value: 'BS', label: 'BS (Nepali)' },
              { value: 'AD', label: 'AD (English)' },
            ]}
          />

          <View style={styles.monthRow}>
            <IconButton label="Previous month" bare onPress={() => prev && setView(prev)}>
              <Icon name="chevron-left" color={prev ? theme.ink : theme.line} />
            </IconButton>
            <KText variant="heading" accessibilityRole="header" accessibilityLiveRegion="polite">
              {monthTitle(view, calendar)}
            </KText>
            <IconButton label="Next month" bare onPress={() => !nextDisabled && next && setView(next)}>
              <Icon name="chevron-right" color={nextDisabled ? theme.line : theme.ink} />
            </IconButton>
          </View>

          <View style={styles.grid}>
            {WEEKDAY_INITIALS.map((w, i) => (
              <View key={`w${i}`} style={styles.cell}>
                <KText variant="caption" color={i === 6 ? 'negative' : 'inkMuted'}>
                  {w}
                </KText>
              </View>
            ))}
            {Array.from({ length: grid.leadingBlanks }, (_, i) => (
              <View key={`b${i}`} style={styles.cell} />
            ))}
            {grid.days.map(({ day, dateKey }) => {
              const selected = dateKey === value;
              const future = dateKey > latest;
              const isToday = dateKey === today;
              return (
                <View key={dateKey} style={styles.cell}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={formatDateWithAd(dateKey, calendar)}
                    accessibilityState={{ selected, disabled: future }}
                    disabled={future}
                    onPress={() => pick(dateKey)}
                    style={[
                      styles.day,
                      selected && { backgroundColor: theme.brand },
                      !selected && isToday && { borderWidth: 2, borderColor: theme.brand },
                    ]}>
                    <KText
                      variant="bodyStrong"
                      style={{
                        fontFamily: FontFamily.sans500,
                        color: selected ? theme.onBrand : future ? theme.line : theme.ink,
                      }}>
                      {day}
                    </KText>
                  </Pressable>
                </View>
              );
            })}
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    minHeight: TapMin,
    borderWidth: 2,
    borderRadius: Radius.sm,
    paddingHorizontal: Space.s3,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.s2,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Space.s2 },
  panel: { borderWidth: 1, borderRadius: Radius.md, padding: Space.s3, gap: Space.s3 },
  monthRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: `${100 / 7}%`, aspectRatio: 1, alignItems: 'center', justifyContent: 'center' },
  day: { width: '86%', height: '86%', borderRadius: Radius.full, alignItems: 'center', justifyContent: 'center' },
});
