import { differenceInCalendarDays, format, parseISO, subDays } from 'date-fns';
import { create } from 'zustand';
import {
  addHabit,
  deleteHabit,
  getCompletionsForDate,
  getHabits,
  getUserProfile,
  Habit,
  HabitType,
  initDb,
  recordRelapse,
  saveUserProfile,
  toggleCompletion,
  updateHabit,
  UserProfile,
} from '../db/database';
import type { OnboardingHabitDraft } from './onboarding';

type CompleteOnboardingPayload = {
  name: string;
  goalFocus: UserProfile['goal_focus'];
  challenge: string;
  habits: OnboardingHabitDraft[];
  reminderEnabled: boolean;
  reminderTime: string;
  discreetNotifications: boolean;
};

type State = {
  habits: Habit[];
  doneToday: number[];
  today: string;
  profile: UserProfile | null;
  initialized: boolean;
  load: () => void;
  add: (
    name: string,
    type: HabitType,
    color: string,
    options?: {
      targetLabel?: string | null;
      frequency?: string;
      motivation?: string | null;
      startDate?: string | null;
    }
  ) => void;
  remove: (id: number) => void;
  toggle: (id: number) => void;
  checkInDay: (id: number) => void;
  toggleForDate: (id: number, date: string) => void;
  update: (
    id: number,
    updates: {
      name?: string;
      target_label?: string | null;
      motivation?: string | null;
      start_date?: string | null;
      cycle_start_at?: string | null;
    }
  ) => void;
  resetQuitStreak: (id: number, trigger?: string | null) => void;
  updateProfile: (updates: Partial<Omit<UserProfile, 'id'>>) => void;
  /** Re-reads the calendar day; the app can outlive midnight. */
  refreshToday: () => void;
  completeOnboarding: (payload: CompleteOnboardingPayload) => void;
};

const todayStr = () => format(new Date(), 'yyyy-MM-dd');

export const useHabits = create<State>((set, get) => ({
  habits: [],
  doneToday: [],
  today: todayStr(),
  profile: null,
  initialized: false,

  load: () => {
    initDb();
    const today = todayStr();
    set({
      today,
      habits: getHabits(),
      doneToday: getCompletionsForDate(today),
      profile: getUserProfile(),
      initialized: true,
    });
  },

  add: (name, type, color, options) => {
    const startDate = options?.startDate ?? todayStr();
    addHabit(name, type, color, null, { ...options, startDate });
    set({ habits: getHabits() });
  },

  remove: (id) => {
    deleteHabit(id);
    set({
      habits: getHabits(),
      doneToday: getCompletionsForDate(get().today),
    });
  },

  // The day is read at call time, never from state: an app left open past
  // midnight would otherwise write the check-in onto yesterday.
  toggle: (id) => {
    const today = todayStr();
    toggleCompletion(id, today);
    set({ today, doneToday: getCompletionsForDate(today) });
  },

  checkInDay: (id) => {
    const today = todayStr();
    const currentDone = getCompletionsForDate(today);
    if (!currentDone.includes(id)) {
      toggleCompletion(id, today);
    }
    updateHabit(id, { cycle_start_at: new Date().toISOString() });
    set({
      today,
      habits: getHabits(),
      doneToday: getCompletionsForDate(today),
    });
  },

  toggleForDate: (id, date) => {
    toggleCompletion(id, date);
    const today = todayStr();
    set({ today, doneToday: getCompletionsForDate(today) });
  },

  refreshToday: () => {
    const today = todayStr();
    if (today === get().today) return;
    set({ today, doneToday: getCompletionsForDate(today) });
  },

  update: (id, updates) => {
    updateHabit(id, updates);
    set({ habits: getHabits() });
  },

  resetQuitStreak: (id, trigger = null) => {
    const today = todayStr();
    const habit = get().habits.find((h) => h.id === id);
    const startStr = habit?.start_date ?? habit?.created_at?.slice(0, 10) ?? today;
    let currentStreak = 0;
    try {
      currentStreak = Math.max(0, differenceInCalendarDays(new Date(), parseISO(startStr)));
    } catch {
      currentStreak = 0;
    }
    recordRelapse(id, today, currentStreak, trigger);
    set({
      today,
      habits: getHabits(),
      doneToday: getCompletionsForDate(today),
    });
  },

  updateProfile: (updates) => {
    saveUserProfile(updates);
    set({ profile: getUserProfile() });
  },

  completeOnboarding: (payload) => {
    initDb();
    const reminderTime = payload.reminderEnabled ? payload.reminderTime : null;

    for (const h of payload.habits) {
      const daysAgo = Math.max(0, h.type === 'quit' ? h.startDaysAgo : 0);
      const startMoment = subDays(new Date(), daysAgo);
      const startDate = format(startMoment, 'yyyy-MM-dd');
      addHabit(h.name, h.type, h.color, reminderTime, {
        targetLabel: h.targetLabel || null,
        frequency: h.frequency || 'daily',
        motivation: h.motivation.trim() || null,
        startDate,
        cycleStartAt: startMoment.toISOString(),
      });
    }

    saveUserProfile({
      name: payload.name.trim(),
      goal_focus: payload.goalFocus,
      challenge: payload.challenge,
      reminder_enabled: payload.reminderEnabled ? 1 : 0,
      reminder_time: reminderTime,
      discreet_notifications: payload.discreetNotifications ? 1 : 0,
      onboarding_completed: 1,
    });

    const today = todayStr();
    set({
      today,
      habits: getHabits(),
      doneToday: getCompletionsForDate(today),
      profile: getUserProfile(),
      initialized: true,
    });
  },
}));
