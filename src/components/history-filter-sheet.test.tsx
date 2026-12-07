/// <reference types="jest" />

import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';

jest.mock('react-native-reanimated', () => {
  const { View } = require('react-native');
  return {
    __esModule: true,
    default: { View },
    useAnimatedStyle: () => ({}),
    useReducedMotion: () => false,
    useSharedValue: (v: number) => ({ value: v }),
    withTiming: (v: number) => v,
  };
});

import type { Category } from '@/db/seed';
import { EMPTY_FILTER, type HistoryFilter } from '@/domain/history/filter';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { HistoryFilterSheet as Sheet } from './history-filter-sheet';

const METRICS = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } };
const HistoryFilterSheet = (p: React.ComponentProps<typeof Sheet>) => (
  <SafeAreaProvider initialMetrics={METRICS}>
    <Sheet {...p} />
  </SafeAreaProvider>
);

const categories: Category[] = [
  { id: 'cat_food', type: 'expense', name: 'Food', color: '#000', isDefault: true },
  { id: 'cat_transport', type: 'expense', name: 'Transport', color: '#000', isDefault: true },
  { id: 'cat_salary', type: 'income', name: 'Salary', color: '#000', isDefault: true },
];
const today = '2024-12-30'; // 15 Poush 2081

function setup(filter: HistoryFilter = EMPTY_FILTER) {
  const onChange = jest.fn();
  const props = {
    visible: true,
    filter,
    onChange,
    onClose: jest.fn(),
    categories,
    calendar: 'BS' as const,
    onCalendarChange: jest.fn(),
    today,
  };
  return { onChange, props };
}

describe('HistoryFilterSheet', () => {
  beforeEach(() => jest.useFakeTimers({ now: new Date(2024, 11, 30, 12) }));
  afterEach(() => jest.useRealTimers());

  it('sets a BS month range from a preset', async () => {
    const { onChange, props } = setup();
    await render(<HistoryFilterSheet {...props} />);
    await fireEvent.press(screen.getByText('This month'));
    expect(onChange).toHaveBeenCalledWith({
      ...EMPTY_FILTER,
      preset: 'this-month',
      range: { from: '2024-12-16', to: '2025-01-13' },
    });
  });

  it('adds and removes categories', async () => {
    const { onChange, props } = setup({ ...EMPTY_FILTER, categoryIds: ['cat_food'] });
    await render(<HistoryFilterSheet {...props} />);
    await fireEvent.press(screen.getByText('Transport'));
    expect(onChange).toHaveBeenLastCalledWith({ ...EMPTY_FILTER, categoryIds: ['cat_food', 'cat_transport'] });
    await fireEvent.press(screen.getByText('Food'));
    expect(onChange).toHaveBeenLastCalledWith({ ...EMPTY_FILTER, categoryIds: [] });
  });

  it('only offers categories of the selected type', async () => {
    const { props } = setup({ ...EMPTY_FILTER, type: 'income' });
    await render(<HistoryFilterSheet {...props} />);
    expect(screen.getByText('Salary')).toBeTruthy();
    expect(screen.queryByText('Food')).toBeNull();
  });

  it('shows From and To pickers for a custom range, capped at today', async () => {
    const { onChange, props } = setup();
    const { rerender } = await render(<HistoryFilterSheet {...props} />);
    await fireEvent.press(screen.getByText('Custom'));
    const custom = onChange.mock.calls[0][0] as HistoryFilter;
    expect(custom).toMatchObject({ preset: 'custom', range: { from: '2024-12-16', to: today } });
    await rerender(<HistoryFilterSheet {...props} filter={custom} />);
    expect(screen.getByText('From')).toBeTruthy();
    expect(screen.getByText('To')).toBeTruthy();
  });

  it('clears date range and categories but keeps type and search', async () => {
    const { onChange, props } = setup({
      type: 'expense',
      search: 'momo',
      categoryIds: ['cat_food'],
      preset: 'this-month',
      range: { from: '2024-12-16', to: '2025-01-13' },
    });
    await render(<HistoryFilterSheet {...props} />);
    await fireEvent.press(screen.getByText('Clear filters'));
    expect(onChange).toHaveBeenCalledWith({ ...EMPTY_FILTER, type: 'expense', search: 'momo' });
  });
});
