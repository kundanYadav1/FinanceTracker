import { View } from 'react-native';

import { Amount, Card, EmptyState, KText, Screen, SectionHeading } from '@/components/kosh/kosh';
import { Space } from '@/constants/theme';
import { buildMonthlySavings, savingsHistoryLabel, totalSaved } from '@/domain/savings';
import { useAppStore } from '@/store/appStore';

export default function SavingsHistoryScreen() {
  const { transactions, hideAmounts } = useAppStore();
  const rows = buildMonthlySavings(transactions, new Date());
  const total = totalSaved(rows);

  return (
    <Screen>
      <Card style={{ gap: Space.s3 }}>
        <KText variant="overline">Total saved</KText>
        <Amount money={total} size="xl" masked={hideAmounts} />
        <KText variant="caption">
          Each finished month adds what you saved (income minus expenses), or subtracts what you overspent.
        </KText>
      </Card>

      <View style={{ gap: Space.s3 }}>
        <SectionHeading>History</SectionHeading>
        {rows.length === 0 ? (
          <EmptyState message="No transactions yet. Monthly savings will appear here." />
        ) : (
          rows.map((r) => (
            <Card key={r.month} style={{ gap: Space.s2 }}>
              <KText variant="bodyStrong">
                {hideAmounts ? `${r.shortLabel} savings Rs ••••` : savingsHistoryLabel(r)}
              </KText>
              <KText variant="caption">
                {r.complete ? r.month : `${r.month} · in progress, counted when the month ends`}
              </KText>
            </Card>
          ))
        )}
      </View>
    </Screen>
  );
}
