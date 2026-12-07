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

import { WelcomeGuide, type WelcomeGuideProps } from './WelcomeGuide';

function props(over: Partial<WelcomeGuideProps> = {}): WelcomeGuideProps {
  return {
    language: 'en',
    onLanguageChange: jest.fn(),
    name: '',
    onNameSave: jest.fn(),
    calendar: 'AD',
    onCalendarChange: jest.fn(),
    budgetCents: null,
    currency: 'INR',
    onBudgetSave: jest.fn(async () => undefined),
    notificationStatus: 'unknown',
    onRequestNotifications: jest.fn(async () => true),
    lockEnabled: false,
    onSetUpLock: jest.fn(),
    onFinish: jest.fn(),
    ...over,
  };
}

/** Inactive slides are hidden from assistive tech (and so from queries): move with Next like a user. */
async function goToSlide(n: number) {
  for (let i = 0; i < n; i += 1) await fireEvent.press(screen.getByText('Next'));
}

describe('WelcomeGuide', () => {
  it('explains a feature with where and why, and Skip closes it without the tour', async () => {
    const p = props();
    await render(<WelcomeGuide {...p} />);
    expect(screen.getByText('Welcome to eKosh')).toBeTruthy();
    await goToSlide(1);
    expect(screen.getByText('Record every expense')).toBeTruthy();
    expect(screen.getByText('Home → Add expense, or the Expenses tab')).toBeTruthy();
    expect(screen.getByText('Knowing where your money goes is the first step to saving.')).toBeTruthy();
    await fireEvent.press(screen.getByText('Skip'));
    expect(p.onFinish).toHaveBeenCalledWith({ tour: false });
  });

  it('shows Nepali text when the language is Nepali', async () => {
    await render(<WelcomeGuide {...props({ language: 'ne' })} />);
    expect(screen.getByText('eKosh मा स्वागत छ')).toBeTruthy();
    expect(screen.getByText('छोड्नुहोस्')).toBeTruthy();
  });

  it('switches language from the first slide', async () => {
    const p = props();
    await render(<WelcomeGuide {...p} />);
    await fireEvent.press(screen.getByText('नेपाली'));
    expect(p.onLanguageChange).toHaveBeenCalledWith('ne');
  });

  it('moves with Next and Back', async () => {
    await render(<WelcomeGuide {...props()} />);
    expect(screen.getByText('1 / 8')).toBeTruthy();
    await fireEvent.press(screen.getByText('Next'));
    expect(screen.getByText('2 / 8')).toBeTruthy();
    await fireEvent.press(screen.getByText('Back'));
    expect(screen.getByText('1 / 8')).toBeTruthy();
  });

  it('saves the typed name when the user moves on', async () => {
    const p = props();
    await render(<WelcomeGuide {...p} />);
    await goToSlide(2);
    await fireEvent.changeText(screen.getByLabelText('Your name (optional)'), '  Sita ');
    await fireEvent.press(screen.getByText('Next'));
    expect(p.onNameSave).toHaveBeenCalledWith('Sita');
  });

  it('rejects a bad budget and saves a good one in minor units', async () => {
    const p = props();
    await render(<WelcomeGuide {...p} />);
    await goToSlide(3);
    const input = screen.getByLabelText('Monthly budget (Rs, optional)');
    await fireEvent.changeText(input, '12.345');
    await fireEvent.press(screen.getAllByText('Save')[0]);
    expect(screen.getByText('Enter an amount like 25000 or 25000.50.')).toBeTruthy();
    expect(p.onBudgetSave).not.toHaveBeenCalled();

    await fireEvent.changeText(input, '25,000');
    await fireEvent.press(screen.getAllByText('Save')[0]);
    expect(p.onBudgetSave).toHaveBeenCalledWith(2_500_000);
  });

  it('asks for notifications only when tapped, and reports the result', async () => {
    const p = props({ onRequestNotifications: jest.fn(async () => false) });
    await render(<WelcomeGuide {...p} />);
    await goToSlide(5);
    expect(p.onRequestNotifications).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByText('Allow notifications'));
    expect(p.onRequestNotifications).toHaveBeenCalledTimes(1);
    expect(await screen.findByText('Not allowed. You can turn them on later in Settings.')).toBeTruthy();
  });

  it('offers app lock setup, or shows it is already on', async () => {
    const p = props();
    const { rerender } = await render(<WelcomeGuide {...p} />);
    await goToSlide(6);
    await fireEvent.press(screen.getByText('Set up app lock'));
    expect(p.onSetUpLock).toHaveBeenCalled();
    await rerender(<WelcomeGuide {...p} lockEnabled />);
    expect(screen.getByText('App lock is on ✓')).toBeTruthy();
  });

  it('finishes with or without the Home tour', async () => {
    const p = props();
    await render(<WelcomeGuide {...p} />);
    await goToSlide(7);
    expect(screen.queryByText('Skip')).toBeNull();
    await fireEvent.press(screen.getByText('Show me around'));
    expect(p.onFinish).toHaveBeenLastCalledWith({ tour: true });
    await fireEvent.press(screen.getByText('Start using eKosh'));
    expect(p.onFinish).toHaveBeenLastCalledWith({ tour: false });
  });
});
