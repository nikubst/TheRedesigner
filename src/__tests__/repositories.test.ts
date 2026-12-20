import { runMigrations, type SQLiteExecutor } from '../data/migrations';
import { AppRepository } from '../data/repositories';

/**
 * Lightweight in-memory SQLite mock executor to verify repository contracts
 * and step_history recording independently of the native Expo runtime.
 */
class InMemorySQLite implements SQLiteExecutor {
  public goals = new Map<string, Record<string, unknown>>();
  public steps = new Map<string, Record<string, unknown>>();
  public logs: Array<Record<string, unknown>> = [];
  public history: Array<Record<string, unknown>> = [];
  public prefs = new Map<string, string>();
  public migrationsRun = false;

  async execAsync(_source: string): Promise<void> {
    this.migrationsRun = true;
  }

  async runAsync(source: string, ...params: unknown[]): Promise<{ changes: number }> {
    const sql = source.replace(/\s+/g, ' ').trim();
    if (sql.startsWith('INSERT INTO goals')) {
      const [id, title, why_note, horizon, status, created_at, updated_at] = params;
      this.goals.set(String(id), { id, title, why_note, horizon, status, created_at, updated_at });
      return { changes: 1 };
    }
    if (sql.startsWith('UPDATE goals')) {
      const [title, why_note, horizon, status, updated_at, id] = params;
      const prev = this.goals.get(String(id));
      if (prev) this.goals.set(String(id), { ...prev, title, why_note, horizon, status, updated_at });
      return { changes: prev ? 1 : 0 };
    }
    if (sql.startsWith('INSERT INTO steps')) {
      const [
        id, goal_id, title, done_criteria, estimated_minutes, status,
        scheduled_date, time_slot, habit_anchor, reminder_at, notification_id,
        confidence_level, sort_order, created_at, updated_at,
      ] = params;
      this.steps.set(String(id), {
        id, goal_id, title, done_criteria, estimated_minutes, status,
        scheduled_date, time_slot, habit_anchor, reminder_at, notification_id,
        confidence_level, sort_order, created_at, updated_at,
      });
      return { changes: 1 };
    }
    if (sql.startsWith('UPDATE steps')) {
      const [
        title, estimated_minutes, scheduled_date, time_slot,
        habit_anchor, status, sort_order, reminder_at,
        notification_id, updated_at, id,
      ] = params;
      const prev = this.steps.get(String(id));
      if (prev) {
        this.steps.set(String(id), {
          ...prev, title, estimated_minutes, scheduled_date, time_slot,
          habit_anchor, status, sort_order, reminder_at, notification_id, updated_at,
        });
      }
      return { changes: prev ? 1 : 0 };
    }
    if (sql.startsWith('INSERT INTO activity_logs')) {
      const [id, step_id, outcome, obstacle_category, obstacle_code, note, logged_at] = params;
      this.logs.push({ id, step_id, outcome, obstacle_category, obstacle_code, note, logged_at });
      return { changes: 1 };
    }
    if (sql.startsWith('INSERT INTO step_history')) {
      const [id, step_id, change_type, obstacle_code, previous_snapshot, new_snapshot, proposal_action, created_at] = params;
      this.history.push({ id, step_id, change_type, obstacle_code, previous_snapshot, new_snapshot, proposal_action, created_at });
      return { changes: 1 };
    }
    if (sql.startsWith('INSERT INTO user_preferences')) {
      const [key, value] = params;
      this.prefs.set(String(key), String(value));
      return { changes: 1 };
    }
    return { changes: 0 };
  }

  async getFirstAsync<T>(source: string, ...params: unknown[]): Promise<T | null> {
    const sql = source.replace(/\s+/g, ' ').trim();
    if (sql.includes('FROM goals WHERE id = ?')) {
      return (this.goals.get(String(params[0])) as T) ?? null;
    }
    if (sql.includes('FROM steps WHERE id = ?')) {
      return (this.steps.get(String(params[0])) as T) ?? null;
    }
    if (sql.includes('FROM user_preferences WHERE key = ?')) {
      const val = this.prefs.get(String(params[0]));
      return val !== undefined ? ({ value: val } as T) : null;
    }
    if (sql.includes('COUNT(*) as cnt FROM step_history')) {
      const cnt = this.history.filter((h) => h.change_type === 'redesigned').length;
      return { cnt } as T;
    }
    return null;
  }

  async getAllAsync<T>(source: string, ...params: unknown[]): Promise<T[]> {
    const sql = source.replace(/\s+/g, ' ').trim();
    if (sql.includes('FROM goals')) return Array.from(this.goals.values()) as T[];
    if (sql.includes('FROM steps')) return Array.from(this.steps.values()) as T[];
    if (sql.includes('FROM activity_logs')) return this.logs as T[];
    if (sql.includes('FROM step_history WHERE step_id = ?')) {
      return this.history.filter((h) => h.step_id === params[0]).reverse() as T[];
    }
    return [];
  }
}

describe('AppRepository & Step History Persistence', () => {
  it('runs migrations and persists goals, steps, logs, and redesign history', async () => {
    const db = new InMemorySQLite();
    await runMigrations(db);
    expect(db.migrationsRun).toBe(true);

    const repo = new AppRepository(db);
    const goal = await repo.createGoal({ title: 'سلامت و انرژی بیشتر', horizon: 'this_month' });
    const step = await repo.createStep({
      goalId: goal.id,
      title: '۲۰ دقیقه پیاده‌روی',
      estimatedMinutes: 20,
      scheduledDate: '2026-12-20',
    });

    await repo.logActivityOutcome({
      stepId: step.id,
      outcome: 'not_completed',
      obstacleCategory: 'time_schedule',
      obstacleCode: 'lack_of_time',
    });

    const redesigned = await repo.applyConfirmedStepChange(
      step.id,
      { estimatedMinutes: 5, scheduledDate: '2026-12-21', status: 'scheduled' },
      { changeType: 'redesigned', obstacleCode: 'lack_of_time', proposalAction: 'accepted' }
    );

    expect(redesigned?.estimatedMinutes).toBe(5);
    expect(redesigned?.status).toBe('scheduled');

    const history = await repo.listStepHistory(step.id);
    expect(history).toHaveLength(3); // created -> status_changed -> redesigned
    expect(history[0].changeType).toBe('redesigned');
    expect(history[0].previousSnapshot?.estimatedMinutes).toBe(20);
    expect(history[0].newSnapshot.estimatedMinutes).toBe(5);

    expect(await repo.countRecentRedesigns(7)).toBe(1);
  });
});
