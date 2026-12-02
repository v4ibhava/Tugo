import { create } from 'zustand';
import type { GoalFocus, HabitType } from '../db/database';

export type OnboardingHabitDraft = {
  key: string;
  name: string;
  type: HabitType;
  color: string;
  targetLabel: string;
  frequency: string;
  motivation: string;
  startDaysAgo: number;
};

type OnboardingState = {
  name: string;
  goalFocus: GoalFocus;
  challenge: string;
  selectedHabits: OnboardingHabitDraft[];
  reminderEnabled: boolean;
  reminderTime: string;
  discreetNotifications: boolean;

  setName: (name: string) => void;
  setGoalFocus: (goalFocus: GoalFocus) => void;
  setChallenge: (challenge: string) => void;
  toggleHabit: (habit: OnboardingHabitDraft) => void;
  addCustomHabit: (name: string, type: HabitType) => void;
  updateHabitDraft: (key: string, patch: Partial<OnboardingHabitDraft>) => void;
  setReminderEnabled: (enabled: boolean) => void;
  setReminderTime: (time: string) => void;
  setDiscreetNotifications: (discreet: boolean) => void;
  reset: () => void;
};

const initialState = {
  name: '',
  goalFocus: 'both' as GoalFocus,
  challenge: '',
  selectedHabits: [] as OnboardingHabitDraft[],
  reminderEnabled: true,
  reminderTime: '09:00',
  discreetNotifications: true,
};

export const useOnboarding = create<OnboardingState>((set, get) => ({
  ...initialState,

  setName: (name) => set({ name }),
  setGoalFocus: (goalFocus) => set({ goalFocus }),
  setChallenge: (challenge) => set({ challenge }),

  toggleHabit: (habit) => {
    const current = get().selectedHabits;
    const exists = current.some((h) => h.key === habit.key);
    set({
      selectedHabits: exists
        ? current.filter((h) => h.key !== habit.key)
        : [...current, habit],
    });
  },

  addCustomHabit: (name, type) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    const key = `custom-${type}-${Date.now()}`;
    const draft: OnboardingHabitDraft = {
      key,
      name: trimmed,
      type,
      color: type === 'build' ? '#22C55E' : '#6366F1',
      targetLabel: '30 day goal',
      frequency: 'daily',
      motivation: '',
      startDaysAgo: 0,
    };
    set({ selectedHabits: [...get().selectedHabits, draft] });
  },

  updateHabitDraft: (key, patch) => {
    set({
      selectedHabits: get().selectedHabits.map((h) =>
        h.key === key ? { ...h, ...patch } : h
      ),
    });
  },

  setReminderEnabled: (reminderEnabled) => set({ reminderEnabled }),
  setReminderTime: (reminderTime) => set({ reminderTime }),
  setDiscreetNotifications: (discreetNotifications) => set({ discreetNotifications }),

  reset: () => set(initialState),
}));
