import { useState } from 'react';
import { Alert, FlatList, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Icon } from '@/components/kosh/icons';
import {
  Button,
  Chip,
  EmptyState,
  IconButton,
  KText,
  TransactionRow,
} from '@/components/kosh/kosh';
import { FontFamily, MaxContentWidth, Radius, Space, TapMin } from '@/constants/theme';
import { groupByDate, money } from '@/domain/overview';
import { useTheme } from '@/hooks/use-theme';
import { useTransactionEditor } from '@/hooks/use-transaction-editor';
import type { Transaction } from '@/db/transactions';
import { useAppStore } from '@/store/appStore';
import { formatRupees } from '@/utils/money';

type TypeFilter = 'all' | 'expense' | 'income';
type Group = ReturnType<typeof groupByDate>[number];
type ListItem = { kind: 'head'; key: string; group: Group } | { kind: 'row'; key: string; t: Transaction };

export default function TransactionsScreen() {
  const theme = useTheme();
  const { transactions, categories, paymentMethods, removeTransaction, hideAmounts, calendar } = useAppStore();
  const { openNew, openEdit, sheet } = useTransactionEditor();

  const [filter, setFilter] = useState<TypeFilter>('all');
  const [searching, setSearching] = useState(false);
  const [search, setSearch] = useState('');

  const catName = (id: string) => categories.find((c) => c.id === id)?.name ?? id;
  const pmName = (id?: string) => paymentMethods.find((p) => p.id === id)?.name;

  const needle = search.trim().toLowerCase();
  const filtered = transactions.filter((t) => {
    if (filter !== 'all' && t.type !== filter) return false;
    if (needle && !`${catName(t.categoryId)} ${t.note ?? ''} ${t.place ?? ''}`.toLowerCase().includes(needle)) return false;
    return true;
  });
  const groups = groupByDate(filtered, new Date(), calendar);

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
        <IconButton
          label={searching ? 'Close search' : 'Search transactions'}
          onPress={() => {
            setSearching(!searching);
            if (searching) setSearch('');
          }}>
          <Icon name={searching ? 'close' : 'search'} color={theme.ink} />
        </IconButton>
      </View>

      {searching ? (
        <TextInput
          accessibilityLabel="Search transactions"
          autoFocus
          value={search}
          onChangeText={setSearch}
          placeholder="Search category, item or place"
          placeholderTextColor={theme.inkMuted}
          style={[styles.input, { backgroundColor: theme.surface200, borderColor: theme.lineStrong, color: theme.ink }]}
        />
      ) : null}

      <View style={styles.chips}>
        <Chip label="All" selected={filter === 'all'} onPress={() => setFilter('all')} />
        <Chip label="Expenses" selected={filter === 'expense'} onPress={() => setFilter('expense')} />
        <Chip label="Income" selected={filter === 'income'} onPress={() => setFilter('income')} />
      </View>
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
    </>
  );
}

const styles = StyleSheet.create({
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
