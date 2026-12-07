/// <reference types="jest" />

import React from 'react';
import type { View } from 'react-native';
import { act, fireEvent, render, screen } from '@testing-library/react-native';

jest.mock('react-native-reanimated', () => {
  const { View: RNView } = require('react-native');
  return {
    __esModule: true,
    default: { View: RNView },
    useAnimatedStyle: () => ({}),
    useReducedMotion: () => false,
    useSharedValue: (v: number) => ({ value: v }),
    withTiming: (v: number) => v,
  };
});

import { SafeAreaProvider } from 'react-native-safe-area-context';

import { HOME_TOUR_STEPS } from '@/domain/onboarding/content';
import { HomeTour as Tour } from './HomeTour';

const METRICS = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } };
const HomeTour = (p: React.ComponentProps<typeof Tour>) => (
  <SafeAreaProvider initialMetrics={METRICS}>
    <Tour {...p} />
  </SafeAreaProvider>
);

const target = (box = { x: 16, y: 40, width: 48, height: 48 }) => ({
  current: {
    measureInWindow: (cb: (x: number, y: number, w: number, h: number) => void) => cb(box.x, box.y, box.width, box.height),
  } as unknown as View,
});

describe('HomeTour', () => {
  it('walks through every step and reports done', async () => {
    const onDone = jest.fn();
    await render(
      <HomeTour visible steps={HOME_TOUR_STEPS} targets={{ menu: target(), bell: target() }} language="en" onDone={onDone} />,
    );
    // Let the delayed measurement run so the cut-out path is exercised too.
    await act(async () => new Promise((r) => setTimeout(r, 300)));
    expect(screen.getByText('Menu')).toBeTruthy();
    expect(screen.getByText(`1 of ${HOME_TOUR_STEPS.length}`)).toBeTruthy();
    for (let i = 0; i < HOME_TOUR_STEPS.length - 1; i += 1) await fireEvent.press(screen.getByText('Next'));
    expect(screen.getByText('Tabs below')).toBeTruthy();
    await fireEvent.press(screen.getByText('Done'));
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('can be skipped and speaks Nepali', async () => {
    const onDone = jest.fn();
    await render(<HomeTour visible steps={HOME_TOUR_STEPS} targets={{}} language="ne" onDone={onDone} />);
    expect(screen.getByText('मेनु')).toBeTruthy();
    await fireEvent.press(screen.getByText('छोड्नुहोस्'));
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('renders nothing when hidden', async () => {
    await render(<HomeTour visible={false} steps={HOME_TOUR_STEPS} targets={{}} language="en" onDone={jest.fn()} />);
    expect(screen.queryByText('Menu')).toBeNull();
  });
});
