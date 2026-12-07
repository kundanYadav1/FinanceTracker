import {
  defaultGuideLanguage,
  GUIDE_SLIDES,
  GUIDE_TEXT,
  GUIDE_VERSION,
  HOME_TOUR_STEPS,
  shouldShowGuide,
  stepOf,
  type Bilingual,
} from './content';

const DEVANAGARI = /[ऀ-ॿ]/;

function expectBilingual(label: string, text: Bilingual | undefined) {
  if (!text) return;
  expect({ label, en: text.en.trim().length > 0 }).toEqual({ label, en: true });
  expect({ label, ne: DEVANAGARI.test(text.ne) }).toEqual({ label, ne: true });
}

describe('guide content', () => {
  it('has English and Nepali text for every slide', () => {
    for (const s of GUIDE_SLIDES) {
      expectBilingual(`${s.id}.title`, s.title);
      expectBilingual(`${s.id}.body`, s.body);
      expectBilingual(`${s.id}.where`, s.where);
      expectBilingual(`${s.id}.why`, s.why);
    }
  });

  it('has English and Nepali text for every tour step and label', () => {
    for (const step of HOME_TOUR_STEPS) {
      expectBilingual(`${step.target}.title`, step.title);
      expectBilingual(`${step.target}.body`, step.body);
    }
    for (const [key, text] of Object.entries(GUIDE_TEXT)) expectBilingual(key, text);
  });

  it('offers every setup step once, starting with language and ending with finish', () => {
    const setups = GUIDE_SLIDES.map((s) => s.setup).filter(Boolean);
    expect(setups).toEqual(['language', 'profile', 'budget', 'notifications', 'lock', 'finish']);
    expect(new Set(GUIDE_SLIDES.map((s) => s.id)).size).toBe(GUIDE_SLIDES.length);
  });

  it('shows the guide until the current version has been seen', () => {
    expect(shouldShowGuide(0)).toBe(true);
    expect(shouldShowGuide(GUIDE_VERSION - 1)).toBe(true);
    expect(shouldShowGuide(GUIDE_VERSION)).toBe(false);
    expect(shouldShowGuide(GUIDE_VERSION + 1)).toBe(false);
  });

  it('defaults to Nepali only on Nepali devices', () => {
    expect(defaultGuideLanguage('ne')).toBe('ne');
    expect(defaultGuideLanguage('ne-NP')).toBe('ne');
    expect(defaultGuideLanguage('en')).toBe('en');
    expect(defaultGuideLanguage(null)).toBe('en');
  });

  it('formats step counters', () => {
    expect(stepOf(1, 6, 'en')).toBe('2 of 6');
    expect(stepOf(1, 6, 'ne')).toBe('6 मध्ये 2');
  });
});
