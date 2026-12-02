import {
  differenceInCalendarDays,
  format,
  isValid,
  parseISO,
  subDays,
} from 'date-fns';
import type { Habit } from '../db/database';

/** Used when a habit has no day-based milestone (older rows, free-text targets). */
export const DEFAULT_MILESTONE_DAYS = 30;

export type Streaks = { current: number; best: number };

/** Reads the day count out of a milestone label such as "7 day goal". */
export function parseMilestoneDays(targetLabel: string | null): number {
  const days = Number(targetLabel?.match(/(\d+)\s*day/i)?.[1]);
  return Number.isFinite(days) && days > 0 ? days : DEFAULT_MILESTONE_DAYS;
}

export function getEffectiveStartDate(
  startDate: string | null,
  createdAt: string
): string {
  if (startDate) return startDate;
  return createdAt ? createdAt.slice(0, 10) : format(new Date(), 'yyyy-MM-dd');
}

export function formatStartDate(dateStr: string): string {
  const parsed = parseISO(dateStr);
  return isValid(parsed) ? format(parsed, 'MMM d, yyyy') : dateStr;
}

export function getDaysSinceStart(startDate: string): number {
  const parsed = parseISO(startDate);
  if (!isValid(parsed)) return 0;
  return Math.max(0, differenceInCalendarDays(new Date(), parsed));
}

export function computeStreaks(dates: string[]): Streaks {
  if (dates.length === 0) return { current: 0, best: 0 };
  const uniqueSorted = Array.from(new Set(dates)).sort();

  let best = 1;
  let run = 1;
  for (let i = 1; i < uniqueSorted.length; i++) {
    const diff = differenceInCalendarDays(
      parseISO(uniqueSorted[i]),
      parseISO(uniqueSorted[i - 1])
    );
    if (diff === 1) {
      run += 1;
      if (run > best) best = run;
    } else {
      run = 1;
    }
  }

  const set = new Set(uniqueSorted);
  const today = new Date();
  let cursor = set.has(format(today, 'yyyy-MM-dd')) ? today : subDays(today, 1);
  let current = 0;
  while (set.has(format(cursor, 'yyyy-MM-dd'))) {
    current += 1;
    cursor = subDays(cursor, 1);
  }

  return { current, best };
}

export type HabitProgress = {
  startDate: string;
  formattedStartDate: string;
  daysSinceStart: number;
  /** 1-based day of the journey: "Day 1" on the day the habit started. */
  journeyDay: number;
  milestoneDays: number;
  /** 0–1, how much of the outer ring is filled. */
  progress: number;
  /** Days left before the milestone. */
  left: number;
  streaks: Streaks;
};

/**
 * The single source of truth for a habit's counters. The home screen and the
 * habit detail screen both call this, so their numbers cannot drift apart.
 */
export const DAY_CYCLE_MS = 24 * 60 * 60 * 1000;

export type DayCycleProgress = {
  /** 0–1, how much of the current 24-hour day has elapsed since start / last check-in. */
  dayProgress: number;
  /** True only once a full 24-hour day has completed since start / last check-in. */
  canCheckIn: boolean;
  /** Formatted remaining time (e.g. "23h 45m") until check-in unlocks. */
  remainingLabel: string;
  /** Formatted timestamp of when the next check-in unlocks (e.g. "Dec 3, 2:49 PM"). */
  nextCheckInLabel: string;
};

function parseTimestamp(raw: string | null | undefined): Date | null {
  if (!raw) return null;
  // SQLite datetime('now') uses 'YYYY-MM-DD HH:MM:SS' in UTC
  const normalized =
    raw.includes(' ') && !raw.includes('T') ? raw.replace(' ', 'T') + 'Z' : raw;
  const d = new Date(normalized);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function getDayCycleProgress(
  habit: Habit,
  now: Date = new Date()
): DayCycleProgress {
  const start =
    parseTimestamp(habit.cycle_start_at) ??
    parseTimestamp(habit.created_at) ??
    now;

  const elapsedMs = Math.max(0, now.getTime() - start.getTime());
  const dayProgress = Math.min(1, elapsedMs / DAY_CYCLE_MS);
  const canCheckIn = elapsedMs >= DAY_CYCLE_MS;
  const remainingMs = Math.max(0, DAY_CYCLE_MS - elapsedMs);

  const totalMinutes = Math.ceil(remainingMs / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  const remainingLabel =
    hours > 0 ? `${hours}h ${mins}m` : mins > 0 ? `${mins}m` : '< 1m';

  const unlockDate = new Date(start.getTime() + DAY_CYCLE_MS);
  const nextCheckInLabel = format(unlockDate, 'MMM d, h:mm a');

  return {
    dayProgress,
    canCheckIn,
    remainingLabel,
    nextCheckInLabel,
  };
}

export function getHabitProgress(
  habit: Habit,
  completedDates: string[]
): HabitProgress {
  const startDate = getEffectiveStartDate(habit.start_date, habit.created_at);
  const daysSinceStart = getDaysSinceStart(startDate);
  const journeyDay = Math.max(1, daysSinceStart + 1);
  const milestoneDays = parseMilestoneDays(habit.target_label);
  const streakStats = computeStreaks(completedDates);
  const streaks =
    habit.type === 'quit'
      ? {
          current: daysSinceStart,
          best: Math.max(habit.best_streak ?? 0, daysSinceStart, streakStats.best),
        }
      : {
          current: streakStats.current,
          best: Math.max(habit.best_streak ?? 0, streakStats.best),
        };

  return {
    startDate,
    formattedStartDate: formatStartDate(startDate),
    daysSinceStart,
    journeyDay,
    milestoneDays,
    progress: Math.min(1, journeyDay / milestoneDays),
    left: Math.max(0, milestoneDays - journeyDay),
    streaks,
  };
}
