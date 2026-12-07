import { useEffect, useState, type RefObject } from 'react';
import { Modal, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, Mask, Rect } from 'react-native-svg';

import { Button, Card, KText } from '@/components/kosh/kosh';
import { Radius, Space } from '@/constants/theme';
import {
  GUIDE_TEXT,
  stepOf,
  type GuideLanguage,
  type TourStep,
  type TourTarget,
} from '@/domain/onboarding/content';
import { useTheme } from '@/hooks/use-theme';

type Box = { x: number; y: number; width: number; height: number };

export type TourTargets = Partial<Record<TourTarget, RefObject<View | null>>>;

type Props = {
  visible: boolean;
  steps: TourStep[];
  targets: TourTargets;
  language: GuideLanguage;
  /** Finished or skipped. */
  onDone: () => void;
};

/** Space between the highlighted control and its cut-out edge. */
const PAD = 8;
/** Rough tooltip height used to decide whether it fits below the target. */
const CARD_ESTIMATE = 190;

/**
 * Coach-mark tour: dims the screen, cuts a hole around one control at a time and explains it.
 * Steps whose target is missing (e.g. the native tab bar) show the card at the bottom with no cut-out.
 */
export function HomeTour({ visible, steps, targets, language, onDone }: Props) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { width: screenW, height: screenH } = useWindowDimensions();
  const [index, setIndex] = useState(0);
  const [rect, setRect] = useState<Box | null>(null);

  const step = steps[index];
  const ne = language === 'ne';
  const script = ne ? 'devanagari' : 'latin';

  // Measure the current target once the tour is shown or the step changes.
  useEffect(() => {
    if (!visible || !step) return;
    // Right after the guide closes, Home may not have laid out yet: measure a moment later.
    const id = setTimeout(() => {
      const node = targets[step.target]?.current;
      if (!node) {
        setRect(null);
        return;
      }
      node.measureInWindow((x, y, width, height) => {
        setRect(width > 0 && height > 0 ? { x, y, width, height } : null);
      });
    }, 250);
    return () => clearTimeout(id);
  }, [visible, step, targets]);

  if (!visible || !step) return null;

  const isLast = index === steps.length - 1;
  const next = () => (isLast ? finish() : setIndex(index + 1));
  const finish = () => {
    setIndex(0);
    onDone();
  };

  const hole = rect
    ? { x: rect.x - PAD, y: rect.y - PAD, width: rect.width + PAD * 2, height: rect.height + PAD * 2 }
    : null;
  const below = hole ? hole.y + hole.height + CARD_ESTIMATE < screenH - insets.bottom : false;
  const cardPosition = !hole
    ? { bottom: insets.bottom + Space.s8 }
    : below
      ? { top: hole.y + hole.height + Space.s3 }
      : { bottom: screenH - hole.y + Space.s3 };

  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={finish}>
      <View style={StyleSheet.absoluteFill}>
        <Svg width={screenW} height={screenH} style={StyleSheet.absoluteFill}>
          <Defs>
            <Mask id="tour-hole" x={0} y={0} width={screenW} height={screenH}>
              <Rect x={0} y={0} width={screenW} height={screenH} fill="white" />
              {hole ? (
                <Rect x={hole.x} y={hole.y} width={hole.width} height={hole.height} rx={Radius.md} fill="black" />
              ) : null}
            </Mask>
          </Defs>
          <Rect x={0} y={0} width={screenW} height={screenH} fill="#000000" opacity={0.62} mask="url(#tour-hole)" />
          {hole ? (
            <Rect
              x={hole.x}
              y={hole.y}
              width={hole.width}
              height={hole.height}
              rx={Radius.md}
              fill="none"
              stroke={theme.accent}
              strokeWidth={3}
            />
          ) : null}
        </Svg>

        <View style={[styles.card, cardPosition]}>
          <Card style={{ gap: Space.s2 }}>
            <KText variant="caption" script={script}>
              {stepOf(index, steps.length, language)}
            </KText>
            <KText variant="heading" script={script} accessibilityRole="header" accessibilityLiveRegion="polite">
              {step.title[language]}
            </KText>
            <KText variant="body" script={script}>
              {step.body[language]}
            </KText>
            <View style={styles.actions}>
              {!isLast ? (
                <Button variant="ghost" onPress={finish} script={script}>
                  {GUIDE_TEXT.skip[language]}
                </Button>
              ) : null}
              <Button onPress={next} script={script}>
                {isLast ? GUIDE_TEXT.done[language] : GUIDE_TEXT.next[language]}
              </Button>
            </View>
          </Card>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  card: { position: 'absolute', left: Space.s4, right: Space.s4 },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: Space.s2, marginTop: Space.s1 },
});
