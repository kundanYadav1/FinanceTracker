import { useRef, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  TextInput,
  useWindowDimensions,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Icon } from '@/components/kosh/icons';
import { Button, Card, KText, Segmented } from '@/components/kosh/kosh';
import { FontFamily, MaxContentWidth, Radius, Space, TapMin } from '@/constants/theme';
import { validateBudgetAmount } from '@/domain/budget';
import type { CalendarKind } from '@/domain/calendar/format';
import {
  GUIDE_SLIDES,
  GUIDE_TEXT,
  type Bilingual,
  type GuideLanguage,
  type GuideSlide,
} from '@/domain/onboarding/content';
import { useTheme } from '@/hooks/use-theme';
import { formatRupees, toCents } from '@/utils/money';

export type NotificationStatus = 'unknown' | 'allowed' | 'denied';

export type WelcomeGuideProps = {
  language: GuideLanguage;
  onLanguageChange: (language: GuideLanguage) => void;
  name: string;
  onNameSave: (name: string) => Promise<void> | void;
  calendar: CalendarKind;
  onCalendarChange: (calendar: CalendarKind) => void;
  /** The overall budget already set for this month, if any (minor units). */
  budgetCents: number | null;
  currency: string;
  onBudgetSave: (cents: number) => Promise<void>;
  notificationStatus: NotificationStatus;
  /** Asks for permission; resolves to whether it was granted. */
  onRequestNotifications: () => Promise<boolean>;
  lockEnabled: boolean;
  onSetUpLock: () => void;
  /** Closes the guide. `tour` = the user wants the Home tour. */
  onFinish: (options: { tour: boolean }) => void;
};

/**
 * First-run guide: one slide per feature saying what it is, where it lives and why it helps,
 * with optional setup on some slides. Swipe or use Back / Next; Skip closes it any time.
 */
export function WelcomeGuide(props: WelcomeGuideProps) {
  const { language, onFinish } = props;
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const pager = useRef<ScrollView>(null);
  const [index, setIndex] = useState(0);
  // The name is saved when the user leaves its slide, so typing then swiping never loses it.
  const [name, setName] = useState(props.name);
  const savedName = useRef(props.name);

  const ne = language === 'ne';
  const script = ne ? 'devanagari' : 'latin';
  const t = (text: Bilingual) => text[language];
  const last = GUIDE_SLIDES.length - 1;

  const commitName = () => {
    const trimmed = name.trim();
    if (trimmed !== savedName.current) {
      savedName.current = trimmed;
      void props.onNameSave(trimmed);
    }
  };

  const goTo = (next: number) => {
    const clamped = Math.max(0, Math.min(last, next));
    commitName();
    setIndex(clamped);
    pager.current?.scrollTo({ x: clamped * width, animated: true });
  };

  const onSwipeEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const next = Math.round(e.nativeEvent.contentOffset.x / width);
    if (next !== index) {
      commitName();
      setIndex(next);
    }
  };

  const finish = (tour: boolean) => {
    commitName();
    onFinish({ tour });
  };

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: theme.surface100 }]}>
      <View style={styles.topBar}>
        <KText variant="caption" script={script}>
          {`${index + 1} / ${GUIDE_SLIDES.length}`}
        </KText>
        {index < last ? (
          <Button variant="ghost" onPress={() => finish(false)} script={script}>
            {t(GUIDE_TEXT.skip)}
          </Button>
        ) : (
          <View style={{ height: TapMin }} />
        )}
      </View>

      <ScrollView
        ref={pager}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        onMomentumScrollEnd={onSwipeEnd}
        style={{ flex: 1 }}>
        {GUIDE_SLIDES.map((slide, i) => (
          <ScrollView
            key={slide.id}
            style={{ width }}
            contentContainerStyle={styles.page}
            keyboardShouldPersistTaps="handled"
            accessibilityElementsHidden={i !== index}
            importantForAccessibility={i === index ? 'auto' : 'no-hide-descendants'}>
            <View style={styles.column}>
              <View style={[styles.badge, { backgroundColor: theme.brandTint }]}>
                <Icon name={slide.icon} color={theme.brand} size={44} />
              </View>
              <KText variant={ne ? 'title' : 'displayLg'} script={script} accessibilityRole="header">
                {t(slide.title)}
              </KText>
              <KText variant="body" script={script}>
                {t(slide.body)}
              </KText>

              {slide.where ? <InfoLine label={t(GUIDE_TEXT.where)} text={t(slide.where)} script={script} /> : null}
              {slide.why ? <InfoLine label={t(GUIDE_TEXT.why)} text={t(slide.why)} script={script} /> : null}

              <SetupCard slide={slide} {...props} name={name} onNameChange={setName} onFinishPress={finish} />
            </View>
          </ScrollView>
        ))}
      </ScrollView>

      <View style={styles.footer}>
        <View style={styles.dots} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {GUIDE_SLIDES.map((s, i) => (
            <View
              key={s.id}
              style={[styles.dot, { backgroundColor: i === index ? theme.brand : theme.line, width: i === index ? 20 : 8 }]}
            />
          ))}
        </View>
        {index < last ? (
          <View style={styles.nav}>
            <View style={{ flex: 1 }}>
              {index > 0 ? (
                <Button variant="secondary" block onPress={() => goTo(index - 1)} script={script}>
                  {t(GUIDE_TEXT.back)}
                </Button>
              ) : null}
            </View>
            <View style={{ flex: 1 }}>
              <Button block onPress={() => goTo(index + 1)} script={script}>
                {t(GUIDE_TEXT.next)}
              </Button>
            </View>
          </View>
        ) : null}
      </View>
    </SafeAreaView>
  );
}

function InfoLine({ label, text, script }: { label: string; text: string; script: 'latin' | 'devanagari' }) {
  return (
    <View style={{ gap: 2 }}>
      <KText variant="overline" script={script}>
        {label}
      </KText>
      <KText variant="bodyStrong" script={script}>
        {text}
      </KText>
    </View>
  );
}

function SetupCard({
  slide,
  language,
  onLanguageChange,
  name,
  onNameChange,
  calendar,
  onCalendarChange,
  budgetCents,
  currency,
  onBudgetSave,
  notificationStatus,
  onRequestNotifications,
  lockEnabled,
  onSetUpLock,
  onFinishPress,
}: WelcomeGuideProps & {
  slide: GuideSlide;
  onNameChange: (name: string) => void;
  onFinishPress: (tour: boolean) => void;
}) {
  const theme = useTheme();
  const script = language === 'ne' ? 'devanagari' : 'latin';
  const t = (text: Bilingual) => text[language];
  const [amount, setAmount] = useState('');
  const [budgetError, setBudgetError] = useState(false);
  const [notif, setNotif] = useState<NotificationStatus>(notificationStatus);

  const inputStyle = [styles.input, { backgroundColor: theme.surface200, borderColor: theme.lineStrong, color: theme.ink }];

  switch (slide.setup) {
    case 'language':
      return (
        <Card style={{ gap: Space.s2 }}>
          <KText variant="overline" script={script}>
            {t(GUIDE_TEXT.language)}
          </KText>
          <Segmented
            value={language}
            onChange={onLanguageChange}
            options={[
              { value: 'en', label: 'English' },
              { value: 'ne', label: 'नेपाली' },
            ]}
          />
        </Card>
      );

    case 'profile':
      return (
        <Card style={{ gap: Space.s3 }}>
          <KText variant="overline" script={script}>
            {t(GUIDE_TEXT.nameLabel)}
          </KText>
          <TextInput
            accessibilityLabel={t(GUIDE_TEXT.nameLabel)}
            value={name}
            onChangeText={onNameChange}
            placeholder={t(GUIDE_TEXT.namePlaceholder)}
            placeholderTextColor={theme.inkMuted}
            maxLength={60}
            style={inputStyle}
          />
          <KText variant="overline" script={script}>
            {t(GUIDE_TEXT.calendarLabel)}
          </KText>
          <Segmented
            value={calendar}
            onChange={onCalendarChange}
            options={[
              { value: 'BS', label: language === 'ne' ? 'वि.सं. (नेपाली)' : 'BS (Nepali)' },
              { value: 'AD', label: language === 'ne' ? 'ई.सं. (अंग्रेजी)' : 'AD (English)' },
            ]}
          />
        </Card>
      );

    case 'budget': {
      const save = async () => {
        let cents: number;
        try {
          cents = toCents(amount.replace(/,/g, ''));
        } catch {
          setBudgetError(true);
          return;
        }
        if (cents <= 0 || validateBudgetAmount(cents)) {
          setBudgetError(true);
          return;
        }
        setBudgetError(false);
        await onBudgetSave(cents);
        setAmount('');
      };
      return (
        <Card style={{ gap: Space.s3 }}>
          <KText variant="overline" script={script}>
            {t(GUIDE_TEXT.budgetLabel)}
          </KText>
          {budgetCents !== null ? (
            <KText variant="bodyStrong" color="positive" script={script}>
              {`${t(GUIDE_TEXT.saved)} ${formatRupees({ currency, cents: budgetCents })}`}
            </KText>
          ) : null}
          <View style={{ flexDirection: 'row', gap: Space.s2 }}>
            <TextInput
              accessibilityLabel={t(GUIDE_TEXT.budgetLabel)}
              value={amount}
              onChangeText={setAmount}
              keyboardType="decimal-pad"
              placeholder="25000"
              placeholderTextColor={theme.inkMuted}
              style={[inputStyle, { flex: 1 }]}
            />
            <Button onPress={() => void save()} disabled={!amount.trim()} script={script}>
              {t(GUIDE_TEXT.save)}
            </Button>
          </View>
          {budgetError ? (
            <KText variant="caption" color="negative" script={script} accessibilityLiveRegion="polite">
              {t(GUIDE_TEXT.budgetInvalid)}
            </KText>
          ) : (
            <KText variant="caption" script={script}>
              {t(GUIDE_TEXT.later)}
            </KText>
          )}
        </Card>
      );
    }

    case 'notifications':
      return (
        <Card style={{ gap: Space.s3 }}>
          {notif === 'allowed' ? (
            <KText variant="bodyStrong" color="positive" script={script}>
              {t(GUIDE_TEXT.notificationsAllowed)}
            </KText>
          ) : (
            <>
              <Button block onPress={() => void onRequestNotifications().then((ok) => setNotif(ok ? 'allowed' : 'denied'))} script={script}>
                {t(GUIDE_TEXT.allowNotifications)}
              </Button>
              <KText variant="caption" script={script} accessibilityLiveRegion="polite">
                {notif === 'denied' ? t(GUIDE_TEXT.notificationsDenied) : t(GUIDE_TEXT.later)}
              </KText>
            </>
          )}
        </Card>
      );

    case 'lock':
      return (
        <Card style={{ gap: Space.s3 }}>
          {lockEnabled ? (
            <KText variant="bodyStrong" color="positive" script={script}>
              {t(GUIDE_TEXT.lockOn)}
            </KText>
          ) : (
            <>
              <Button block onPress={onSetUpLock} script={script}>
                {t(GUIDE_TEXT.setUpLock)}
              </Button>
              <KText variant="caption" script={script}>
                {t(GUIDE_TEXT.later)}
              </KText>
            </>
          )}
        </Card>
      );

    case 'finish':
      return (
        <View style={{ gap: Space.s2 }}>
          <Button block onPress={() => onFinishPress(true)} script={script}>
            {t(GUIDE_TEXT.showAround)}
          </Button>
          <Button block variant="secondary" onPress={() => onFinishPress(false)} script={script}>
            {t(GUIDE_TEXT.startUsing)}
          </Button>
        </View>
      );

    default:
      return null;
  }
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Space.s4,
  },
  page: { padding: Space.s4, paddingTop: Space.s2, flexGrow: 1 },
  column: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center', gap: Space.s4 },
  badge: { width: 88, height: 88, borderRadius: Radius.full, alignItems: 'center', justifyContent: 'center' },
  input: {
    minHeight: TapMin,
    borderWidth: 2,
    borderRadius: Radius.sm,
    paddingHorizontal: Space.s3,
    fontFamily: FontFamily.sans500,
    fontSize: 15,
  },
  footer: { padding: Space.s4, gap: Space.s3 },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: Space.s1 },
  dot: { height: 8, borderRadius: Radius.full },
  nav: { flexDirection: 'row', gap: Space.s3 },
});
