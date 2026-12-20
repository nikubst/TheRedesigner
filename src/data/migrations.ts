export interface SQLiteExecutor {
  execAsync(source: string): Promise<void>;
  runAsync(source: string, ...params: unknown[]): Promise<{ changes: number }>;
  getFirstAsync<T>(source: string, ...params: unknown[]): Promise<T | null>;
  getAllAsync<T>(source: string, ...params: unknown[]): Promise<T[]>;
}

export const INITIAL_SCHEMA_SQL = `
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS goals (
  id TEXT PRIMARY KEY NOT NULL,
  title TEXT NOT NULL,
  why_note TEXT,
  horizon TEXT NOT NULL DEFAULT 'ongoing',
  status TEXT NOT NULL DEFAULT 'active',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS steps (
  id TEXT PRIMARY KEY NOT NULL,
  goal_id TEXT NOT NULL,
  title TEXT NOT NULL,
  done_criteria TEXT,
  estimated_minutes INTEGER NOT NULL DEFAULT 10,
  status TEXT NOT NULL DEFAULT 'scheduled',
  scheduled_date TEXT,
  time_slot TEXT NOT NULL DEFAULT 'flexible',
  habit_anchor TEXT,
  reminder_at TEXT,
  notification_id TEXT,
  confidence_level TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (goal_id) REFERENCES goals(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS activity_logs (
  id TEXT PRIMARY KEY NOT NULL,
  step_id TEXT NOT NULL,
  outcome TEXT NOT NULL,
  obstacle_category TEXT,
  obstacle_code TEXT,
  note TEXT,
  logged_at TEXT NOT NULL,
  FOREIGN KEY (step_id) REFERENCES steps(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS step_history (
  id TEXT PRIMARY KEY NOT NULL,
  step_id TEXT NOT NULL,
  change_type TEXT NOT NULL,
  obstacle_code TEXT,
  previous_snapshot TEXT,
  new_snapshot TEXT NOT NULL,
  proposal_action TEXT NOT NULL DEFAULT 'manual',
  created_at TEXT NOT NULL,
  FOREIGN KEY (step_id) REFERENCES steps(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS user_preferences (
  key TEXT PRIMARY KEY NOT NULL,
  value TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_steps_goal_id ON steps(goal_id);
CREATE INDEX IF NOT EXISTS idx_steps_scheduled_date ON steps(scheduled_date, status);
CREATE INDEX IF NOT EXISTS idx_activity_logs_step_id ON activity_logs(step_id);
CREATE INDEX IF NOT EXISTS idx_activity_logs_logged_at ON activity_logs(logged_at);
CREATE INDEX IF NOT EXISTS idx_step_history_step_id ON step_history(step_id, created_at);
`;

export async function runMigrations(db: SQLiteExecutor): Promise<void> {
  await db.execAsync(INITIAL_SCHEMA_SQL);
}
