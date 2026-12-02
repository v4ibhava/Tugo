import * as SQLite from 'expo-sqlite';

export type HabitType = 'build' | 'quit';
export type GoalFocus = 'build' | 'quit' | 'both';

export type Habit = {
  id: number;
  name: string;
  type: HabitType;
  color: string;
  reminder_time: string | null;
  target_label: string | null;
  frequency: string;
  motivation: string | null;
  start_date: string | null;
  cycle_start_at: string | null;
  best_streak: number;
  created_at: string;
};

export type UserProfile = {
  id: number;
  name: string;
  goal_focus: GoalFocus;
  challenge: string;
  reminder_enabled: number;
  reminder_time: string | null;
  reminder_interval_minutes: number | null;
  discreet_notifications: number;
  onboarding_completed: number;
};

const db = SQLite.openDatabaseSync('tugo.db');

function ensureColumn(table: string, column: string, definition: string) {
  const cols = db.getAllSync<{ name: string }>(`PRAGMA table_info(${table})`);
  if (!cols.some((c) => c.name === column)) {
    db.execSync(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
}

export function initDb() {
  db.execSync(`
    PRAGMA journal_mode = WAL;

    CREATE TABLE IF NOT EXISTS habits (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      type TEXT NOT NULL DEFAULT 'build',
      color TEXT NOT NULL DEFAULT '#4CAF50',
      reminder_time TEXT,
      target_label TEXT,
      frequency TEXT NOT NULL DEFAULT 'daily',
      motivation TEXT,
      start_date TEXT,
      cycle_start_at TEXT,
      best_streak INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS completions (
      habit_id INTEGER NOT NULL,
      date TEXT NOT NULL,
      PRIMARY KEY (habit_id, date),
      FOREIGN KEY (habit_id) REFERENCES habits(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS relapses (
      habit_id INTEGER NOT NULL,
      date TEXT NOT NULL,
      trigger TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (habit_id, date),
      FOREIGN KEY (habit_id) REFERENCES habits(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS user_profile (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      name TEXT NOT NULL DEFAULT '',
      goal_focus TEXT NOT NULL DEFAULT 'both',
      challenge TEXT NOT NULL DEFAULT '',
      reminder_enabled INTEGER NOT NULL DEFAULT 0,
      reminder_time TEXT,
      reminder_interval_minutes INTEGER,
      discreet_notifications INTEGER NOT NULL DEFAULT 1,
      onboarding_completed INTEGER NOT NULL DEFAULT 0
    );

    INSERT OR IGNORE INTO user_profile (id) VALUES (1);
  `);

  // Safe migrations for existing databases created before onboarding fields
  ensureColumn('habits', 'target_label', 'TEXT');
  ensureColumn('habits', 'frequency', "TEXT NOT NULL DEFAULT 'daily'");
  ensureColumn('habits', 'motivation', 'TEXT');
  ensureColumn('habits', 'start_date', 'TEXT');
  ensureColumn('habits', 'cycle_start_at', 'TEXT');
  ensureColumn('habits', 'best_streak', 'INTEGER NOT NULL DEFAULT 0');
  ensureColumn('user_profile', 'reminder_interval_minutes', 'INTEGER');
}

export function getUserProfile(): UserProfile {
  const row = db.getFirstSync<UserProfile>('SELECT * FROM user_profile WHERE id = 1');
  return (
    row ?? {
      id: 1,
      name: '',
      goal_focus: 'both',
      challenge: '',
      reminder_enabled: 0,
      reminder_time: null,
      reminder_interval_minutes: null,
      discreet_notifications: 1,
      onboarding_completed: 0,
    }
  );
}

export function saveUserProfile(updates: Partial<Omit<UserProfile, 'id'>>) {
  const current = getUserProfile();
  const next = { ...current, ...updates };
  db.runSync(
    `UPDATE user_profile
     SET name = ?, goal_focus = ?, challenge = ?, reminder_enabled = ?,
         reminder_time = ?, reminder_interval_minutes = ?, discreet_notifications = ?,
         onboarding_completed = ?
     WHERE id = 1`,
    [
      next.name,
      next.goal_focus,
      next.challenge,
      next.reminder_enabled,
      next.reminder_time,
      next.reminder_interval_minutes,
      next.discreet_notifications,
      next.onboarding_completed,
    ]
  );
}

export function getHabits(): Habit[] {
  return db.getAllSync<Habit>('SELECT * FROM habits ORDER BY created_at ASC');
}

export function addHabit(
  name: string,
  type: HabitType,
  color: string,
  reminderTime: string | null = null,
  options?: {
    targetLabel?: string | null;
    frequency?: string;
    motivation?: string | null;
    startDate?: string | null;
    cycleStartAt?: string | null;
  }
) {
  db.runSync(
    `INSERT INTO habits (name, type, color, reminder_time, target_label, frequency, motivation, start_date, cycle_start_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      name,
      type,
      color,
      reminderTime,
      options?.targetLabel ?? null,
      options?.frequency ?? 'daily',
      options?.motivation ?? null,
      options?.startDate ?? null,
      options?.cycleStartAt ?? new Date().toISOString(),
    ]
  );
}

export function resetHabitStartDate(id: number, startDate: string) {
  db.runSync('UPDATE habits SET start_date = ?, cycle_start_at = ? WHERE id = ?', [
    startDate,
    new Date().toISOString(),
    id,
  ]);
}

export function recordRelapse(
  habitId: number,
  date: string,
  previousStreak: number,
  trigger: string | null = null
) {
  const current = db.getFirstSync<Habit>('SELECT * FROM habits WHERE id = ?', [habitId]);
  const nextBest = Math.max(current?.best_streak ?? 0, previousStreak);

  db.runSync(
    'UPDATE habits SET start_date = ?, cycle_start_at = ?, best_streak = ? WHERE id = ?',
    [date, new Date().toISOString(), nextBest, habitId]
  );
  db.runSync('DELETE FROM completions WHERE habit_id = ? AND date = ?', [habitId, date]);
  db.runSync(
    'INSERT OR REPLACE INTO relapses (habit_id, date, trigger) VALUES (?, ?, ?)',
    [habitId, date, trigger]
  );
}

export function getRelapseDates(habitId: number): string[] {
  const rows = db.getAllSync<{ date: string }>(
    'SELECT date FROM relapses WHERE habit_id = ? ORDER BY date DESC',
    [habitId]
  );
  return rows.map((r) => r.date);
}

export function updateHabit(
  id: number,
  updates: {
    name?: string;
    target_label?: string | null;
    motivation?: string | null;
    start_date?: string | null;
    cycle_start_at?: string | null;
  }
) {
  const current = db.getFirstSync<Habit>('SELECT * FROM habits WHERE id = ?', [id]);
  if (!current) return;
  db.runSync(
    'UPDATE habits SET name = ?, target_label = ?, motivation = ?, start_date = ?, cycle_start_at = ? WHERE id = ?',
    [
      updates.name ?? current.name,
      updates.target_label !== undefined ? updates.target_label : current.target_label,
      updates.motivation !== undefined ? updates.motivation : current.motivation,
      updates.start_date !== undefined ? updates.start_date : current.start_date,
      updates.cycle_start_at !== undefined ? updates.cycle_start_at : current.cycle_start_at,
      id,
    ]
  );
}

export function deleteHabit(id: number) {
  db.runSync('DELETE FROM completions WHERE habit_id = ?', [id]);
  db.runSync('DELETE FROM habits WHERE id = ?', [id]);
}

// date format: 'YYYY-MM-DD'
export function getCompletionsForDate(date: string): number[] {
  const rows = db.getAllSync<{ habit_id: number }>(
    'SELECT habit_id FROM completions WHERE date = ?',
    [date]
  );
  return rows.map((r) => r.habit_id);
}

export function toggleCompletion(habitId: number, date: string) {
  const existing = db.getFirstSync(
    'SELECT 1 FROM completions WHERE habit_id = ? AND date = ?',
    [habitId, date]
  );
  if (existing) {
    db.runSync('DELETE FROM completions WHERE habit_id = ? AND date = ?', [habitId, date]);
  } else {
    db.runSync('INSERT INTO completions (habit_id, date) VALUES (?, ?)', [habitId, date]);
  }
}

export function getCompletionDates(habitId: number): string[] {
  const rows = db.getAllSync<{ date: string }>(
    'SELECT date FROM completions WHERE habit_id = ? ORDER BY date DESC',
    [habitId]
  );
  return rows.map((r) => r.date);
}
