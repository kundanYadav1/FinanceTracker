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

import { PatternPad } from './PatternPad';

// 300px pad: cells are 100px, dot n sits at ((n % 3) * 100 + 50, floor(n / 3) * 100 + 50).
const at = (n: number) => ({ nativeEvent: { locationX: (n % 3) * 100 + 50, locationY: Math.floor(n / 3) * 100 + 50 } });

async function setup(props: Partial<React.ComponentProps<typeof PatternPad>> = {}) {
  const onComplete = jest.fn();
  await render(<PatternPad onComplete={onComplete} {...props} />);
  const pad = screen.getByLabelText(/Pattern pad/);
  // The outer wrapper measures the available width.
  await fireEvent(pad.parent!, 'layout', { nativeEvent: { layout: { width: 300, height: 300 } } });
  return { pad: screen.getByLabelText(/Pattern pad/), onComplete };
}

describe('PatternPad', () => {
  it('reports the dots joined, in order', async () => {
    const { pad, onComplete } = await setup();
    await fireEvent(pad, 'responderGrant', at(0));
    for (const n of [3, 6, 7]) await fireEvent(pad, 'responderMove', at(n));
    await fireEvent(pad, 'responderRelease', at(7));
    expect(onComplete).toHaveBeenCalledWith('0367');
  });

  it('joins a dot passed over in a straight line', async () => {
    const { pad, onComplete } = await setup();
    await fireEvent(pad, 'responderGrant', at(0));
    await fireEvent(pad, 'responderMove', at(2)); // passes over 1
    await fireEvent(pad, 'responderMove', at(8)); // passes over 5
    await fireEvent(pad, 'responderRelease', at(8));
    expect(onComplete).toHaveBeenCalledWith('0125' + '8');
  });

  it('ignores touches between dots and dots already used', async () => {
    const { pad, onComplete } = await setup();
    await fireEvent(pad, 'responderGrant', at(4));
    await fireEvent(pad, 'responderMove', { nativeEvent: { locationX: 100, locationY: 100 } }); // a cell corner
    await fireEvent(pad, 'responderMove', at(4));
    await fireEvent(pad, 'responderMove', at(5));
    await fireEvent(pad, 'responderRelease', at(5));
    expect(onComplete).toHaveBeenCalledWith('45');
  });

  it('does not start a pattern while disabled', async () => {
    const { pad } = await setup({ disabled: true });
    expect(pad.props.onStartShouldSetResponder()).toBe(false);
  });
});
