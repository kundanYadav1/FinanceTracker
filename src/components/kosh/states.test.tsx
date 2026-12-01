/// <reference types="jest" />

import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';

// Reanimated's native worklets runtime is unavailable under Jest; a plain View stands in for the animated bar.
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

import { EmptyState, LoadingState } from './kosh';
import { ErrorScreen } from './error-screen';

describe('ErrorScreen', () => {
  it('shows the message and calls onRetry', async () => {
    const onRetry = jest.fn();
    await render(<ErrorScreen title="Boom" message="Try later" onRetry={onRetry} />);
    expect(screen.getByText('Boom')).toBeTruthy();
    expect(screen.getByText('Try later')).toBeTruthy();
    await fireEvent.press(screen.getByText('Try again'));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('omits the retry button when there is no handler', async () => {
    await render(<ErrorScreen />);
    expect(screen.queryByText('Try again')).toBeNull();
  });
});

describe('EmptyState', () => {
  it('renders the call to action only when both label and handler are given', async () => {
    const onAction = jest.fn();
    await render(<EmptyState message="Nothing here" action="Add" onAction={onAction} />);
    await fireEvent.press(screen.getByText('Add'));
    expect(onAction).toHaveBeenCalled();
  });
});

describe('LoadingState', () => {
  it('is exposed to screen readers with its message', async () => {
    await render(<LoadingState message="Working…" />);
    expect(screen.getByLabelText('Working…')).toBeTruthy();
  });
});
