import { useState } from 'react';
import { Alert, FlatList, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { HistoryFilterSheet } from '@/components/history-filter-sheet';
import { Icon } from '@/components/kosh/icons';
import {
  Amount,
  Button,
  Card,
  Chip,
  EmptyState,
  IconButton,
  KText,
  TransactionRow,
} from '@/components/kosh/kosh';
import { FontFamily, MaxContentWidth, Radius, Space, TapMin } from '@/constants/theme';
import {
  applyHistoryFilter,
  EMPTY_FILTER,
  isFilterActive,
  rangeLabel,
  summarize,
  type HistoryFilter,
} from '@/domain/history/filter';
import { groupByDate, money, toDateKey } from '@/domain/overview';
import { useTheme } from '@/hooks/use-theme';
import { useTransactionEditor } from '@/hooks/use-transaction-editor';
import type { Transaction } from '@/db/transactions';
import { useAppStore } from '@/store/appStore';
import { formatRupees } from '@/utils/money';

type TypeFilter = HistoryFilter['type'];
type Group = ReturnType<typeof groupByDate>[number];
type ListItem = { kind: 'head'; key: string; group: Group } | { kind: 'row'; key: string; t: Transaction };

export default function TransactionsScreen() {
  const theme = useTheme();
  const { transactions, categories, paymentMethods, removeTransaction, hideAmounts, calendar, setCalendar } = useAppStore();
  const { openNew, openEdit, sheet } = useTransactionEditor();

  const [filter, setFilter] = useState<HistoryFilter>(EMPTY_FILTER);
  const [searching, setSearching] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);

  const catName = (id: string) => categories.find((c) => c.id === id)?.name ?? id;
  const pmName = (id?: string) => paymentMethods.find((p) => p.id === id)?.name;

  const now = new Date();
  const today = toDateKey(now);
  const filtered = applyHistoryFilter(transactions, filter, catName);
  const groups = groupByDate(filtered, now, calendar);
  const active = isFilterActive(filter);
  const summary = active ? summarize(filtered) : null;
  const periodLabel = rangeLabel(filter, today, calendar);
  const extraFilters = (filter.range ? 1 : 0) + (filter.categoryIds.length ? 1 : 0);

  // Switching Expenses/Income drops selected categories of the other type.
  const setType = (type: TypeFilter) =>
    setFilter((f) => ({
      ...f,
      type,
      categoryIds:
        type === 'all'
          ? f.categoryIds
          : f.categoryIds.filter((id) => categories.find((c) => c.id === id)?.type === type),
    }));
  const setSearch = (search: string) => setFilter((f) => ({ ...f, search }));
  const categoryChipLabel =
    filter.categoryIds.length <= 2
      ? filter.categoryIds.map(catName).join(', ')
      : `${catName(filter.categoryIds[0])} +${filter.categoryIds.length - 1}`;

  const confirmDelete = (t: Transaction) =>
    Alert.alert('Delete transaction?', `${t.note || catName(t.categoryId)} will be removed.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => removeTransaction(t.id) },
    ]);

  // React Compiler memoizes this derivation.
  const items: ListItem[] = groups.flatMap((g) => [{ kind: 'head' as const, key: `h-${g.dateKey}`, group: g }, ...g.rows.map((t) => ({ kind: 'row' as const, key: t.id, t }))]);

  const header = (
    <View style={{ gap: Space.s6, marginBottom: Space.s6 }}>
      <View style={styles.top}>
        <KText variant="title" accessibilityRole="header">
          Transactions
        </KText>
        <View style={styles.actions}>
          <IconButton
            label={searching ? 'Close search' : 'Search transactions'}
            onPress={() => {
              setSearching(!searching);
              if (searching) setSearch('');
            }}>
            <Icon name={searching ? 'close' : 'search'} color={theme.ink} />
          </IconButton>
          <View>
            <IconButton
              label={extraFilters ? `Filter transactions, ${extraFilters} active` : 'Filter transactions'}
              onPress={() => setFilterOpen(true)}>
              <Icon name="filter" color={theme.ink} />
            </IconButton>
            {extraFilters ? <View style={[styles.badge, { backgroundColor: theme.accent }]} /> : null}
          </View>
        </View>
      </View>

      {searching ? (
        <TextInput
          accessibilityLabel="Search transactions"
          autoFocus
          value={filter.search}
          onChangeText={setSearch}
          placeholder="Search category, item or place"
          placeholderTextColor={theme.inkMuted}
          style={[styles.input, { backgroundColor: theme.surface200, borderColor: theme.lineStrong, color: theme.ink }]}
        />
      ) : null}

      <View style={styles.chips}>
        <Chip label="All" selected={filter.type === 'all'} onPress={() => setType('all')} />
        <Chip label="Expenses" selected={filter.type === 'expense'} onPress={() => setType('expense')} />
        <Chip label="Income" selected={filter.type === 'income'} onPress={() => setType('income')} />
      </View>

      {extraFilters ? (
        <View style={styles.chips}>
          {periodLabel ? (
            <Chip
              label={`${periodLabel}  ✕`}
              selected
              onPress={() => setFilter((f) => ({ ...f, preset: 'all', range: null }))}
            />
          ) : null}
          {filter.categoryIds.length ? (
            <Chip label={`${categoryChipLabel}  ✕`} selected onPress={() => setFilter((f) => ({ ...f, categoryIds: [] }))} />
          ) : null}
        </View>
      ) : null}

      {summary ? (
        <Card style={{ gap: Space.s3 }}>
          <KText variant="overline" accessibilityLiveRegion="polite">
            {[`${summary.count} ${summary.count === 1 ? 'transaction' : 'transactions'}`, periodLabel ?? 'All time'].join(' · ')}
          </KText>
          {summary.totals.length === 0 ? (
            <KText variant="caption">Nothing matches these filters.</KText>
          ) : (
            summary.totals.map((t) => (
              <View key={t.currency} style={styles.totals}>
                {filter.type !== 'income' ? (
                  <View style={styles.total}>
                    <KText variant="caption">Expenses</KText>
                    <Amount money={{ currency: t.currency, cents: t.expenseCents }} tone="out" size="lg" masked={hideAmounts} />
                  </View>
                ) : null}
                {filter.type !== 'expense' ? (
                  <View style={styles.total}>
                    <KText variant="caption">Income</KText>
                    <Amount money={{ currency: t.currency, cents: t.incomeCents }} tone="in" size="lg" masked={hideAmounts} />
                  </View>
                ) : null}
                {filter.type === 'all' ? (
                  <View style={styles.total}>
                    <KText variant="caption">Net</KText>
                    <Amount money={{ currency: t.currency, cents: t.netCents }} size="lg" masked={hideAmounts} />
                  </View>
                ) : null}
              </View>
            ))
          )}
        </Card>
      ) : null}
    </View>
  );

  const footer = (
    <View style={{ marginTop: Space.s6 }}>
      <Button block onPress={() => openNew('expense')}>
        Add transaction
      </Button>
    </View>
  );

  return (
    <>
      <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: theme.surface100 }}>
        <FlatList
          data={items}
          keyExtractor={(i) => i.key}
          keyboardShouldPersistTaps="handled"
          initialNumToRender={20}
          windowSize={7}
          removeClippedSubviews
          contentContainerStyle={{
            padding: Space.s4,
            paddingBottom: Space.s8,
            width: '100%',
            maxWidth: MaxContentWidth,
            alignSelf: 'center',
          }}
          ListHeaderComponent={header}
          ListFooterComponent={footer}
          ListEmptyComponent={
            <EmptyState
              message={
                transactions.length === 0
                  ? 'No transactions yet. Add your first expense or income.'
                  : 'No transactions match your filters.'
              }
              action={transactions.length === 0 ? 'Add expense' : undefined}
              onAction={() => openNew('expense')}
            />
          }
          renderItem={({ item }) =>
            item.kind === 'head' ? (
              <View style={[styles.groupHead, { marginTop: Space.s3, marginBottom: Space.s3 }]}>
                <KText variant="heading" accessibilityRole="header">
                  {item.group.label}
                </KText>
                <KText variant="caption" style={{ fontVariant: ['tabular-nums'] }}>
                  {hideAmounts
                    ? 'Rs ••••'
                    : formatRupees(money(item.group.netCents), item.group.netCents >= 0 ? '+' : '−')}
                </KText>
              </View>
            ) : (
              <View style={{ marginBottom: Space.s2 }}>
                <TransactionRow
                  category={catName(item.t.categoryId)}
                  note={item.t.note}
                  place={item.t.place}
                  type={item.t.type}
                  money={item.t.amount}
                  meta={pmName(item.t.paymentMethodId)}
                  masked={hideAmounts}
                  onPress={() => openEdit(item.t)}
                  onDelete={() => confirmDelete(item.t)}
                />
              </View>
            )
          }
        />
      </SafeAreaView>
      {sheet}
      <HistoryFilterSheet
        visible={filterOpen}
        filter={filter}
        onChange={setFilter}
        onClose={() => setFilterOpen(false)}
        categories={categories}
        calendar={calendar}
        onCalendarChange={(c) => void setCalendar(c)}
        today={today}
      />
    </>
  );
}

const styles = StyleSheet.create({
  actions: { flexDirection: 'row', alignItems: 'center', gap: Space.s2 },
  badge: { position: 'absolute', top: 6, right: 6, width: 10, height: 10, borderRadius: Radius.full },
  totals: { flexDirection: 'row', flexWrap: 'wrap', gap: Space.s4 },
  total: { gap: 2, minWidth: 96 },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Space.s2 },
  groupHead: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  input: {
    minHeight: TapMin,
    borderWidth: 2,
    borderRadius: Radius.sm,
    paddingHorizontal: Space.s3,
    fontFamily: FontFamily.sans500,
    fontSize: 15,
  },
});
