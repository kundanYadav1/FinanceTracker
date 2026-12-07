import { create } from 'zustand';
import * as SettingsDB from '@/db/appSettings';
import * as ProfileDB from '@/db/profile';
import type { CalendarKind } from '@/domain/calendar/format';
import { defaultGuideLanguage, GUIDE_VERSION, type GuideLanguage } from '@/domain/onboarding/content';
import { getLocales } from 'expo-localization';
import type { Category, PaymentMethod } from '@/db/seed';
import * as BudgetDB from '@/db/budgets';
import type { BudgetScope, BudgetVersion } from '@/domain/budget';
import { DEFAULT_CURRENCY, monthKey } from '@/domain/overview';
import type { SavingsGoal, SavingsGoalInput } from '@/db/goals';
import * as GoalDB from '@/db/goals';
import type { Transaction, TransactionInput, TransactionFilters } from '@/db/transactions';
import * as TransactionDB from '@/db/transactions';
import * as SeedDB from '@/db/seed';
import * as NotificationDB from '@/db/notificationSettings';
import {
  DEFAULT_NOTIFICATION_SETTINGS,
  type NotificationSettings,
} from '@/domain/notifications/types';
import { refreshNotifications } from '@/services/notifications/scheduler';
import type { Money } from '@/utils/money';

function deviceLanguage(): string | null {
  try {
    return getLocales()[0]?.languageCode ?? null;
  } catch {
    return null;
  }
}

/** Re-evaluates notifications after data changes; fire-and-forget and never throws. */
function notifyChanged(): void {
  void refreshNotifications();
}

export type { Profile } from '@/db/profile';
type Profile = ProfileDB.Profile;

type AppState = {
  profile: Profile | null;
  categories: Category[];
  paymentMethods: PaymentMethod[];
  transactions: Transaction[];
  budgetVersions: BudgetVersion[];
  goals: SavingsGoal[];
  notificationSettings: NotificationSettings;
  isLoaded: boolean;
  /** Calendar for entering and showing dates; storage is always AD (ADR-0016). */
  calendar: CalendarKind;
  setCalendar: (calendar: CalendarKind) => Promise<void>;
  /** First-run guide progress (persisted). */
  guide: SettingsDB.GuideState;
  /** The user asked to see the guide again from the menu (session only). */
  guideReplay: boolean;
  /** Show the Home tour now (session only). */
  tourRequested: boolean;
  setGuideLanguage: (language: GuideLanguage) => Promise<void>;
  /** Close the slides; `tour` starts the Home tour, otherwise the tour is marked as declined. */
  finishGuide: (options: { tour: boolean }) => Promise<void>;
  completeTour: () => Promise<void>;
  replayGuide: () => void;
  /** Session-only privacy mask for amounts. */
  hideAmounts: boolean;
  toggleHideAmounts: () => void;

  load: () => Promise<void>;
  updateNotificationSettings: (partial: Partial<NotificationSettings>) => Promise<void>;
  reloadTransactions: (filters?: TransactionFilters) => Promise<void>;
  reloadBudgets: () => Promise<void>;
  reloadGoals: () => Promise<void>;
  setProfile: (profile: Partial<Profile>) => Promise<void>;
  addTransaction: (input: TransactionInput) => Promise<Transaction>;
  updateTransaction: (id: string, input: Partial<TransactionInput>) => Promise<void>;
  removeTransaction: (id: string) => Promise<void>;
  /** Create or change a budget from the current month onward. */
  setBudget: (scope: BudgetScope, categoryId: string | null, amountCents: number) => Promise<void>;
  /** Remove a budget from the current month onward; earlier months keep their amount. */
  removeBudget: (scope: BudgetScope, categoryId: string | null) => Promise<void>;
  addGoal: (input: SavingsGoalInput) => Promise<SavingsGoal>;
  updateGoal: (id: string, input: Partial<SavingsGoalInput>) => Promise<void>;
  removeGoal: (id: string) => Promise<void>;
  getTotals: (type: 'income' | 'expense', startDate?: string, endDate?: string) => Money;
  getCategoryTotals: (
    type: 'income' | 'expense',
    startDate?: string,
    endDate?: string
  ) => { categoryId: string; categoryName: string; amount: Money }[];
};

export const useAppStore = create<AppState>((set, get) => ({
  profile: null,
  categories: [],
  paymentMethods: [],
  transactions: [],
  budgetVersions: [],
  goals: [],
  notificationSettings: DEFAULT_NOTIFICATION_SETTINGS,
  isLoaded: false,
  calendar: 'AD',
  guide: { version: GUIDE_VERSION, language: 'en', tourDone: true },
  guideReplay: false,
  tourRequested: false,
  hideAmounts: false,
  toggleHideAmounts: () => set((state) => ({ hideAmounts: !state.hideAmounts })),

  load: async () => {
    await SeedDB.seedDefaultData();
    const [categories, paymentMethods, transactions, budgetVersions, goals, notificationSettings, profile, calendar, storedGuide] =
      await Promise.all([
        SeedDB.getCategories(),
        SeedDB.getPaymentMethods(),
        TransactionDB.listTransactions(),
        BudgetDB.getBudgetVersions(),
        GoalDB.getGoals(),
        NotificationDB.getNotificationSettings(),
        ProfileDB.getProfile(),
        SettingsDB.getCalendar(),
        SettingsDB.getGuideState(),
      ]);
    // Before the guide has ever been finished, a Nepali phone starts the guide in Nepali.
    const guide =
      storedGuide.version === 0 && storedGuide.language === 'en'
        ? { ...storedGuide, language: defaultGuideLanguage(deviceLanguage()) }
        : storedGuide;
    set({
      categories,
      paymentMethods,
      transactions,
      budgetVersions,
      goals,
      notificationSettings,
      profile,
      calendar,
      guide,
      isLoaded: true,
    });
  },

  setGuideLanguage: async (language) => {
    const guide = { ...get().guide, language };
    set({ guide });
    await SettingsDB.saveGuideState(guide);
  },

  finishGuide: async ({ tour }) => {
    const guide = { ...get().guide, version: GUIDE_VERSION, tourDone: tour ? get().guide.tourDone : true };
    set({ guide, guideReplay: false, tourRequested: tour });
    await SettingsDB.saveGuideState(guide);
  },

  completeTour: async () => {
    const guide = { ...get().guide, tourDone: true };
    set({ guide, tourRequested: false });
    await SettingsDB.saveGuideState(guide);
  },

  replayGuide: () => set({ guideReplay: true }),

  setCalendar: async (calendar) => {
    set({ calendar });
    await SettingsDB.saveCalendar(calendar);
  },

  updateNotificationSettings: async (partial) => {
    const next = { ...get().notificationSettings, ...partial };
    await NotificationDB.saveNotificationSettings(next);
    set({ notificationSettings: next });
    notifyChanged();
  },

  reloadTransactions: async (filters) => {
    const transactions = await TransactionDB.listTransactions(filters);
    set({ transactions });
  },

  reloadBudgets: async () => {
    const budgetVersions = await BudgetDB.getBudgetVersions();
    set({ budgetVersions });
  },

  reloadGoals: async () => {
    const goals = await GoalDB.getGoals();
    set({ goals });
  },

  setProfile: async (partial) => {
    const { profile } = get();
    const next: Profile = profile
      ? { ...profile, ...partial }
      : { id: 'default', name: partial.name ?? '', currency: partial.currency ?? 'INR' };
    await ProfileDB.saveProfile(next);
    set({ profile: next });
  },

  addTransaction: async (input) => {
    const transaction = await TransactionDB.createTransaction(input);
    set((state) => ({ transactions: [transaction, ...state.transactions] }));
    notifyChanged();
    return transaction;
  },

  updateTransaction: async (id, input) => {
    const transaction = await TransactionDB.updateTransaction(id, input);
    if (!transaction) return;
    set((state) => ({
      transactions: state.transactions.map((t) => (t.id === id ? transaction : t)),
    }));
    notifyChanged();
  },

  removeTransaction: async (id) => {
    const ok = await TransactionDB.deleteTransaction(id);
    if (!ok) return;
    set((state) => ({ transactions: state.transactions.filter((t) => t.id !== id) }));
    notifyChanged();
  },

  setBudget: async (scope, categoryId, amountCents) => {
    await BudgetDB.setBudgetVersion({
      scope,
      categoryId,
      month: monthKey(new Date()),
      amountCents,
      currency: get().profile?.currency ?? DEFAULT_CURRENCY,
    });
    await get().reloadBudgets();
    notifyChanged();
  },

  removeBudget: async (scope, categoryId) => {
    await BudgetDB.removeBudgetVersion(
      scope,
      categoryId,
      monthKey(new Date()),
      get().profile?.currency ?? DEFAULT_CURRENCY,
    );
    await get().reloadBudgets();
  },

  addGoal: async (input) => {
    const goal = await GoalDB.createGoal(input);
    set((state) => ({ goals: [...state.goals, goal] }));
    notifyChanged();
    return goal;
  },

  updateGoal: async (id, input) => {
    const goal = await GoalDB.updateGoal(id, input);
    if (!goal) return;
    set((state) => ({
      goals: state.goals.map((g) => (g.id === id ? goal : g)),
    }));
    notifyChanged();
  },

  removeGoal: async (id) => {
    const ok = await GoalDB.deleteGoal(id);
    if (!ok) return;
    set((state) => ({ goals: state.goals.filter((g) => g.id !== id) }));
  },

  getTotals: (type, startDate, endDate) => {
    const { transactions } = get();
    const cents = transactions
      .filter((t) => t.type === type)
      .filter((t) => (!startDate || t.date >= startDate) && (!endDate || t.date <= endDate))
      .reduce((sum, t) => sum + t.amount.cents, 0);
    return { currency: 'INR', cents };
  },

  getCategoryTotals: (type, startDate, endDate) => {
    const { transactions, categories } = get();
    const byCat = new Map<string, { name: string; cents: number }>();
    for (const t of transactions) {
      if (t.type !== type) continue;
      if (startDate && t.date < startDate) continue;
      if (endDate && t.date > endDate) continue;
      const category = categories.find((c) => c.id === t.categoryId);
      const name = category ? category.name : t.categoryId;
      if (!byCat.has(t.categoryId)) {
        byCat.set(t.categoryId, { name, cents: 0 });
      }
      byCat.get(t.categoryId)!.cents += t.amount.cents;
    }
    return Array.from(byCat.entries()).map(([categoryId, value]) => ({
      categoryId,
      categoryName: value.name,
      amount: { currency: 'INR', cents: value.cents },
    }));
  },
}));
