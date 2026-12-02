import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import type { Habit, UserProfile } from '../db/database';

export const CHECKIN_CATEGORY_ID = 'HABIT_CHECKIN';
export const ACTION_STILL_GOING = 'STILL_GOING';
export const ACTION_SLIPPED = 'SLIPPED';

const DAILY_CHANNEL_ID = 'daily-reminders';
const UPDATES_CHANNEL_ID = 'app-updates';

const MOTIVATIONAL_QUOTES = [
  'Discipline is choosing between what you want now and what you want most.',
  'Small daily wins compound into unstoppable momentum.',
  'You are stronger than a temporary urge. Keep your streak alive.',
  'Every day you stay consistent, you rewire your future.',
  'Do not trade long-term peace for short-term impulse.',
];

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function setupNotifications() {
  if (Platform.OS === 'web') return;

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(DAILY_CHANNEL_ID, {
      name: 'Daily Habit Reminders',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 200, 120, 200],
    });
    await Notifications.setNotificationChannelAsync(UPDATES_CHANNEL_ID, {
      name: 'App Updates',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }

  await Notifications.setNotificationCategoryAsync(CHECKIN_CATEGORY_ID, [
    {
      identifier: ACTION_STILL_GOING,
      buttonTitle: 'Still Going',
      options: { opensAppToForeground: true },
    },
    {
      identifier: ACTION_SLIPPED,
      buttonTitle: 'Slipped',
      options: { opensAppToForeground: true, isDestructive: true },
    },
  ]);
}

export async function requestNotificationPermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  const { status: existing } = await Notifications.getPermissionsAsync();
  if (existing === 'granted') return true;
  const { status } = await Notifications.requestPermissionsAsync();
  return status === 'granted';
}

function pickQuote(): string {
  const idx = new Date().getDate() % MOTIVATIONAL_QUOTES.length;
  return MOTIVATIONAL_QUOTES[idx];
}

function buildReminderContent(
  profile: UserProfile,
  habits: Habit[]
): Notifications.NotificationContentInput {
  const quote = pickQuote();
  const primaryHabit = habits[0];
  const discreet = Boolean(profile.discreet_notifications);

  const title =
    discreet || !primaryHabit
      ? 'Tugo · Daily Check-in'
      : `Still going on ${primaryHabit.name}?`;

  return {
    title,
    body: `"${quote}" — Tap Still Going to log today.`,
    categoryIdentifier: CHECKIN_CATEGORY_ID,
    data: {
      type: 'daily_checkin',
      habitId: primaryHabit?.id ?? null,
    },
  };
}

export async function syncDailyReminder(profile: UserProfile, habits: Habit[]) {
  if (Platform.OS === 'web') return;

  await Notifications.cancelAllScheduledNotificationsAsync();

  if (!profile.reminder_enabled || !profile.reminder_time) return;
  const granted = await requestNotificationPermission();
  if (!granted) return;

  const [hourStr, minStr] = profile.reminder_time.split(':');
  const hour = Number(hourStr);
  const minute = Number(minStr);
  if (Number.isNaN(hour) || Number.isNaN(minute)) return;

  await Notifications.scheduleNotificationAsync({
    content: buildReminderContent(profile, habits),
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour,
      minute,
      channelId: Platform.OS === 'android' ? DAILY_CHANNEL_ID : undefined,
    },
  });
}

export async function sendTestCheckInNotification(
  profile: UserProfile,
  habits: Habit[]
) {
  if (Platform.OS === 'web') return;
  const granted = await requestNotificationPermission();
  if (!granted) return;

  await Notifications.scheduleNotificationAsync({
    content: buildReminderContent(profile, habits),
    trigger: null,
  });
}

export const MIN_REMINDER_MINUTES = 15;
export const MAX_REMINDER_MINUTES = 1440;
export const REMINDER_PRESETS = [30, 60, 120, 240, 480];

export function formatInterval(minutes: number): string {
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  const rem = minutes % 60;
  return rem === 0 ? `${hours}h` : `${hours}h ${rem}m`;
}

export async function scheduleIntervalReminder(
  minutes: number,
  options?: { habitName?: string; discreet?: boolean }
): Promise<{ ok: boolean; reason?: string }> {
  if (Platform.OS === 'web') {
    return { ok: false, reason: 'Notifications are not supported on web.' };
  }
  const granted = await requestNotificationPermission();
  if (!granted) {
    return { ok: false, reason: 'Notification permission not granted.' };
  }

  await Notifications.cancelAllScheduledNotificationsAsync();
  const quote = pickQuote();
  const title =
    options?.discreet || !options?.habitName
      ? 'Tugo · Daily Check-in'
      : `Still going on ${options.habitName}?`;

  await Notifications.scheduleNotificationAsync({
    content: {
      title,
      body: `"${quote}" — Tap Still Going to log today.`,
      categoryIdentifier: CHECKIN_CATEGORY_ID,
      data: { type: 'daily_checkin' },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: Math.max(60, Math.round(minutes * 60)),
      repeats: true,
      channelId: Platform.OS === 'android' ? DAILY_CHANNEL_ID : undefined,
    },
  });

  return { ok: true };
}

export async function cancelIntervalReminder(): Promise<void> {
  if (Platform.OS === 'web') return;
  await Notifications.cancelAllScheduledNotificationsAsync();
}

export async function notifyUpdateAvailable(logSummary: string) {
  if (Platform.OS === 'web') return;
  const granted = await requestNotificationPermission();
  if (!granted) return;

  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Tugo Update Available',
      body: logSummary || 'A new update is ready to download in Profile.',
      data: { type: 'ota_update' },
    },
    trigger: null,
  });
}
