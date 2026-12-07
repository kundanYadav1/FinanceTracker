/**
 * First-run guide content (docs/specs/onboarding-guide.md). Text lives here as data, in English and Nepali,
 * so components only lay it out. The Nepali copy must be reviewed by a native speaker before release.
 */

export type GuideLanguage = 'en' | 'ne';
export type Bilingual = Record<GuideLanguage, string>;

/** Bump to show the guide again to everyone (e.g. a future "what's new"). */
export const GUIDE_VERSION = 1;

export type GuideIcon = 'plus' | 'calendar' | 'database' | 'shield' | 'bell' | 'lock' | 'user' | 'refresh';

/** A setup card shown on a slide. Every one is optional. */
export type GuideSetup = 'language' | 'profile' | 'budget' | 'notifications' | 'lock' | 'finish';

export type GuideSlide = {
  id: string;
  icon: GuideIcon;
  title: Bilingual;
  body: Bilingual;
  /** Where to find it in the app. */
  where?: Bilingual;
  /** Why it helps. */
  why?: Bilingual;
  setup?: GuideSetup;
};

export const GUIDE_SLIDES: GuideSlide[] = [
  {
    id: 'welcome',
    icon: 'user',
    title: { en: 'Welcome to eKosh', ne: 'eKosh मा स्वागत छ' },
    body: {
      en: 'Track what you spend and earn, and save more each month.',
      ne: 'आफ्नो खर्च र आम्दानी लेख्नुहोस्, र हरेक महिना धेरै बचत गर्नुहोस्।',
    },
    why: {
      en: 'Your data stays on this phone. No account and no internet needed.',
      ne: 'तपाईंको डाटा यही फोनमा मात्र रहन्छ। खाता वा इन्टरनेट चाहिँदैन।',
    },
    setup: 'language',
  },
  {
    id: 'expenses',
    icon: 'plus',
    title: { en: 'Record every expense', ne: 'हरेक खर्च लेख्नुहोस्' },
    body: {
      en: 'Add the amount, pick a category, and note what you bought and where.',
      ne: 'रकम राख्नुहोस्, वर्ग छान्नुहोस्, र के किन्नुभयो र कहाँ भनेर लेख्नुहोस्।',
    },
    where: { en: 'Home → Add expense, or the Expenses tab', ne: 'गृह → Add expense, वा Expenses ट्याब' },
    why: {
      en: 'Knowing where your money goes is the first step to saving.',
      ne: 'पैसा कहाँ गयो थाहा पाउनु नै बचतको पहिलो कदम हो।',
    },
  },
  {
    id: 'calendar',
    icon: 'calendar',
    title: { en: 'Your name and calendar', ne: 'तपाईंको नाम र पात्रो' },
    body: {
      en: 'Choose Nepali (BS) or English (AD) dates. You can change this any time.',
      ne: 'नेपाली (वि.सं.) वा अंग्रेजी (ई.सं.) मिति छान्नुहोस्। जुनसुकै बेला बदल्न सकिन्छ।',
    },
    where: { en: '☰ Menu → Calendar', ne: '☰ मेनु → Calendar' },
    why: {
      en: 'Enter dates the way you think about them, like 15 Poush.',
      ne: 'मिति आफूलाई सजिलो तरिकाले राख्नुहोस्, जस्तै १५ पुस।',
    },
    setup: 'profile',
  },
  {
    id: 'budget',
    icon: 'database',
    title: { en: 'Set a monthly budget', ne: 'मासिक बजेट राख्नुहोस्' },
    body: {
      en: 'Decide how much you want to spend this month.',
      ne: 'यो महिना कति खर्च गर्ने भनेर तय गर्नुहोस्।',
    },
    where: { en: 'Budgets tab', ne: 'Budgets ट्याब' },
    why: {
      en: 'eKosh warns you at 80% and 100%, before you overspend.',
      ne: 'बजेटको ८०% र १००% पुग्दा eKosh ले पहिल्यै सचेत गराउँछ।',
    },
    setup: 'budget',
  },
  {
    id: 'goals',
    icon: 'refresh',
    title: { en: 'Save for your goals', ne: 'लक्ष्यका लागि बचत गर्नुहोस्' },
    body: {
      en: 'Create a goal like a new phone or a trip, and add money to it as you save.',
      ne: 'नयाँ फोन वा घुमाइ जस्ता लक्ष्य बनाउनुहोस्, र बचत गर्दै रकम थप्नुहोस्।',
    },
    where: { en: 'Goals tab', ne: 'Goals ट्याब' },
    why: {
      en: 'Seeing progress toward a target keeps you motivated.',
      ne: 'लक्ष्यतर्फको प्रगति देख्दा बचत गर्ने जोस बढ्छ।',
    },
  },
  {
    id: 'reminders',
    icon: 'bell',
    title: { en: 'Gentle reminders', ne: 'सम्झना गराउने सूचना' },
    body: {
      en: 'A daily nudge to record expenses, and alerts when a budget runs low.',
      ne: 'खर्च लेख्न दैनिक सम्झना, र बजेट सकिन लाग्दा सूचना।',
    },
    where: { en: 'Bell on Home → Notification settings', ne: 'गृहको घण्टी → Notification settings' },
    why: {
      en: 'Small daily habits keep your records complete. Notifications never show amounts.',
      ne: 'सानो दैनिक बानीले हिसाब पूरा राख्छ। सूचनामा रकम कहिल्यै देखिँदैन।',
    },
    setup: 'notifications',
  },
  {
    id: 'privacy',
    icon: 'lock',
    title: { en: 'Keep it private', ne: 'गोप्य राख्नुहोस्' },
    body: {
      en: 'Lock eKosh with a PIN or pattern, and unlock with your fingerprint. Tap the eye to hide amounts.',
      ne: 'PIN वा प्याटर्नले eKosh लक गर्नुहोस्, र औंठाछापले खोल्नुहोस्। रकम लुकाउन आँखा थिच्नुहोस्।',
    },
    where: { en: '☰ Menu → App lock · eye on Home', ne: '☰ मेनु → App lock · गृहको आँखा' },
    why: {
      en: 'Your finances stay personal, even if someone else picks up your phone.',
      ne: 'अरू कसैले फोन चलाए पनि तपाईंको हिसाब गोप्य रहन्छ।',
    },
    setup: 'lock',
  },
  {
    id: 'ready',
    icon: 'shield',
    title: { en: 'You’re ready', ne: 'तपाईं तयार हुनुहुन्छ' },
    body: {
      en: 'Start by adding today’s expenses. Want a quick look around the Home screen?',
      ne: 'आजको खर्च थपेर सुरु गर्नुहोस्। गृह स्क्रिनको छोटो परिचय हेर्ने?',
    },
    setup: 'finish',
  },
];

export type TourTarget = 'menu' | 'hero' | 'add' | 'bell' | 'eye' | 'tabs';

export type TourStep = { target: TourTarget; title: Bilingual; body: Bilingual };

/** Home tour steps, in order. `tabs` has no on-screen target (native tabs cannot be measured). */
export const HOME_TOUR_STEPS: TourStep[] = [
  {
    target: 'menu',
    title: { en: 'Menu', ne: 'मेनु' },
    body: {
      en: 'Your profile, app lock, calendar and all settings live here.',
      ne: 'प्रोफाइल, एप लक, पात्रो र सबै सेटिङ यहीँ छन्।',
    },
  },
  {
    target: 'hero',
    title: { en: 'This month at a glance', ne: 'यो महिनाको झलक' },
    body: {
      en: 'How much you can still spend, or how much you have saved.',
      ne: 'अझै कति खर्च गर्न मिल्छ, वा कति बचत भयो।',
    },
  },
  {
    target: 'add',
    title: { en: 'Add expense', ne: 'खर्च थप्नुहोस्' },
    body: {
      en: 'Tap here whenever you spend. It takes a few seconds.',
      ne: 'खर्च गर्नेबित्तिकै यहाँ थिच्नुहोस्। केही सेकेन्ड मात्र लाग्छ।',
    },
  },
  {
    target: 'bell',
    title: { en: 'Reminders', ne: 'सम्झना' },
    body: { en: 'Choose which reminders and alerts you get.', ne: 'कुन सम्झना र सूचना पाउने छान्नुहोस्।' },
  },
  {
    target: 'eye',
    title: { en: 'Hide amounts', ne: 'रकम लुकाउनुहोस्' },
    body: {
      en: 'In public? Tap to hide every amount on screen.',
      ne: 'भीडमा हुनुहुन्छ? स्क्रिनका सबै रकम लुकाउन थिच्नुहोस्।',
    },
  },
  {
    target: 'tabs',
    title: { en: 'Tabs below', ne: 'तलका ट्याबहरू' },
    body: {
      en: 'Expenses, Budgets and Goals are one tap away at the bottom of the screen.',
      ne: 'Expenses, Budgets र Goals स्क्रिनको तल एक थिचाइमै छन्।',
    },
  },
];

/** Short interface labels used by the guide and tour. */
export const GUIDE_TEXT = {
  skip: { en: 'Skip', ne: 'छोड्नुहोस्' },
  next: { en: 'Next', ne: 'अर्को' },
  back: { en: 'Back', ne: 'पछाडि' },
  done: { en: 'Done', ne: 'सकियो' },
  where: { en: 'Where', ne: 'कहाँ' },
  why: { en: 'Why it helps', ne: 'किन उपयोगी' },
  language: { en: 'Language', ne: 'भाषा' },
  nameLabel: { en: 'Your name (optional)', ne: 'तपाईंको नाम (ऐच्छिक)' },
  namePlaceholder: { en: 'e.g. Sita', ne: 'जस्तै: सीता' },
  calendarLabel: { en: 'Dates in', ne: 'मिति' },
  save: { en: 'Save', ne: 'सेभ गर्नुहोस्' },
  saved: { en: 'Saved ✓', ne: 'सेभ भयो ✓' },
  budgetLabel: { en: 'Monthly budget (Rs, optional)', ne: 'मासिक बजेट (रु, ऐच्छिक)' },
  budgetInvalid: {
    en: 'Enter an amount like 25000 or 25000.50.',
    ne: '२५००० वा २५०००.५० जस्तो रकम लेख्नुहोस्।',
  },
  allowNotifications: { en: 'Allow notifications', ne: 'सूचना अनुमति दिनुहोस्' },
  notificationsAllowed: { en: 'Notifications are on ✓', ne: 'सूचना खुला छ ✓' },
  notificationsDenied: {
    en: 'Not allowed. You can turn them on later in Settings.',
    ne: 'अनुमति छैन। पछि सेटिङबाट खोल्न सकिन्छ।',
  },
  setUpLock: { en: 'Set up app lock', ne: 'एप लक राख्नुहोस्' },
  lockOn: { en: 'App lock is on ✓', ne: 'एप लक खुला छ ✓' },
  showAround: { en: 'Show me around', ne: 'परिचय हेर्नुहोस्' },
  startUsing: { en: 'Start using eKosh', ne: 'eKosh चलाउन सुरु गर्नुहोस्' },
  later: { en: 'You can do this later.', ne: 'यो पछि पनि गर्न सकिन्छ।' },
} satisfies Record<string, Bilingual>;

export function stepOf(index: number, total: number, language: GuideLanguage): string {
  return language === 'ne' ? `${total} मध्ये ${index + 1}` : `${index + 1} of ${total}`;
}

export function shouldShowGuide(seenVersion: number): boolean {
  return seenVersion < GUIDE_VERSION;
}

/** Nepali for devices set to Nepali; English otherwise. */
export function defaultGuideLanguage(languageCode: string | null | undefined): GuideLanguage {
  return languageCode?.toLowerCase().startsWith('ne') ? 'ne' : 'en';
}
