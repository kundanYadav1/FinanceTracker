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

import { DatePicker } from './date-picker';

describe('DatePicker', () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: new Date(2024, 11, 30, 12) }); // 30 Dec 2024 = 15 Poush 2081
  });
  afterEach(() => jest.useRealTimers());

  it('shows the BS date with its AD equivalent', async () => {
    await render(<DatePicker value="2024-12-30" onChange={jest.fn()} calendar="BS" onCalendarChange={jest.fn()} />);
    expect(screen.getByText('15 Poush 2081 (30 Dec 2024)')).toBeTruthy();
  });

  it('emits AD keys when a BS day is picked', async () => {
    const onChange = jest.fn();
    await render(<DatePicker value="2024-12-30" onChange={onChange} calendar="BS" onCalendarChange={jest.fn()} />);
    await fireEvent.press(screen.getByLabelText(/^Date,/));
    expect(screen.getByText('Poush 2081')).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('1 Poush 2081 (16 Dec 2024)'));
    expect(onChange).toHaveBeenCalledWith('2024-12-16');
  });

  it('offers Today and Yesterday shortcuts', async () => {
    const onChange = jest.fn();
    await render(<DatePicker value="2024-12-01" onChange={onChange} calendar="AD" onCalendarChange={jest.fn()} />);
    await fireEvent.press(screen.getByText('Yesterday'));
    expect(onChange).toHaveBeenCalledWith('2024-12-29');
  });

  it('does not allow future dates', async () => {
    const onChange = jest.fn();
    await render(<DatePicker value="2024-12-30" onChange={onChange} calendar="AD" onCalendarChange={jest.fn()} />);
    await fireEvent.press(screen.getByLabelText(/^Date,/));
    await fireEvent.press(screen.getByLabelText('31 Dec 2024'));
    expect(onChange).not.toHaveBeenCalled();
  });
});
