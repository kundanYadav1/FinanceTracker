import { useRef, useState } from 'react';
import { StyleSheet, View, type GestureResponderEvent, type LayoutChangeEvent } from 'react-native';
import Svg, { Circle, Line } from 'react-native-svg';

import { patternMidpoint } from '@/domain/lock/policy';
import { useTheme } from '@/hooks/use-theme';

type Props = {
  /** Called with the dots joined, as digits 0–8 in drawing order, when the finger lifts. */
  onComplete: (pattern: string) => void;
  disabled?: boolean;
  /** Show the last drawn pattern in the error colour (e.g. wrong pattern). */
  error?: boolean;
  /** Largest side in px; the pad is square. */
  maxSize?: number;
};

type Point = { x: number; y: number };

/** Dot hit radius as a fraction of one cell; generous enough for thumbs, small enough to pass between diagonals. */
const HIT = 0.32;

/**
 * 3×3 pattern lock. Passing straight over an unused dot joins it too (as on Android).
 * Uses the core touch responder, so it works inside Modals without a gesture-handler root view.
 */
export function PatternPad({ onComplete, disabled, error, maxSize = 300 }: Props) {
  const theme = useTheme();
  const [size, setSize] = useState(0);
  const [nodes, setNodes] = useState<number[]>([]);
  const [finger, setFinger] = useState<Point | null>(null);

  // Dots joined so far in the current gesture. A ref (only touched in event handlers) because several
  // move events can arrive before React re-renders with the new state.
  const drawing = useRef<number[]>([]);

  const cell = size / 3;
  const center = (n: number): Point => ({ x: (n % 3) * cell + cell / 2, y: Math.floor(n / 3) * cell + cell / 2 });

  const track = (e: GestureResponderEvent) => {
    if (!size) return;
    const { locationX: x, locationY: y } = e.nativeEvent;
    const col = Math.floor(x / cell);
    const row = Math.floor(y / cell);
    if (col >= 0 && col < 3 && row >= 0 && row < 3) {
      const dx = x - (col * cell + cell / 2);
      const dy = y - (row * cell + cell / 2);
      const hit = row * 3 + col;
      const picked = drawing.current;
      if (Math.hypot(dx, dy) <= cell * HIT && !picked.includes(hit)) {
        const last = picked[picked.length - 1];
        const mid = last === undefined ? null : patternMidpoint(last, hit);
        const next = mid !== null && !picked.includes(mid) ? [...picked, mid, hit] : [...picked, hit];
        drawing.current = next;
        setNodes(next);
      }
    }
    setFinger({ x, y });
  };

  const finish = () => {
    const drawn = drawing.current;
    setFinger(null);
    if (drawn.length > 0) onComplete(drawn.join(''));
    // Leave the drawing up briefly so the user sees what they drew.
    setTimeout(() => {
      if (drawing.current === drawn) {
        drawing.current = [];
        setNodes([]);
      }
    }, 400);
  };

  const onLayout = (e: LayoutChangeEvent) => setSize(Math.min(e.nativeEvent.layout.width, maxSize));

  const stroke = error ? theme.negative : theme.brand;
  const last = nodes.length ? center(nodes[nodes.length - 1]) : null;

  return (
    <View style={styles.wrap} onLayout={onLayout}>
      <View
        accessible
        accessibilityLabel="Pattern pad. Draw your pattern by joining at least 4 dots."
        style={{ width: size, height: size, opacity: disabled ? 0.4 : 1 }}
        onStartShouldSetResponder={() => !disabled}
        onMoveShouldSetResponder={() => !disabled}
        // Keep the gesture even if a parent ScrollView wants it.
        onResponderTerminationRequest={() => false}
        onResponderGrant={(e) => {
          drawing.current = [];
          track(e);
        }}
        onResponderMove={track}
        onResponderRelease={finish}
        onResponderTerminate={finish}>
        {/* pointerEvents none: every touch lands on the container, so locationX/Y are pad coordinates. */}
        <Svg width={size} height={size} pointerEvents="none">
          {nodes.slice(1).map((n, i) => {
            const a = center(nodes[i]);
            const b = center(n);
            return <Line key={`${nodes[i]}-${n}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={stroke} strokeWidth={6} strokeLinecap="round" />;
          })}
          {last && finger ? (
            <Line x1={last.x} y1={last.y} x2={finger.x} y2={finger.y} stroke={stroke} strokeWidth={6} strokeLinecap="round" strokeOpacity={0.5} />
          ) : null}
          {Array.from({ length: 9 }, (_, n) => {
            const p = center(n);
            const on = nodes.includes(n);
            return (
              <Circle
                key={n}
                cx={p.x}
                cy={p.y}
                r={on ? 14 : 9}
                fill={on ? stroke : theme.inkMuted}
                stroke={on ? theme.surface100 : 'none'}
                strokeWidth={on ? 3 : 0}
              />
            );
          })}
        </Svg>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { width: '100%', alignItems: 'center' },
});
