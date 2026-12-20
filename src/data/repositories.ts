import type {
  ActivityLog,
  ActivityOutcome,
  ConfidenceLevel,
  EnergyLevel,
  Goal,
  GoalHorizon,
  GoalStatus,
  ObstacleCategory,
  ObstacleCode,
  ProposalAction,
  Step,
  StepChangeType,
  StepHistoryEntry,
  StepPatch,
  StepSnapshot,
  StepStatus,
  TimeSlot,
} from '../domain/types';
import type { SQLiteExecutor } from './migrations';

function generateId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

interface GoalRow {
  id: string;
  title: string;
  why_note: string | null;
  horizon: GoalHorizon;
  status: GoalStatus;
  created_at: string;
  updated_at: string;
}

interface StepRow {
  id: string;
  goal_id: string;
  title: string;
  done_criteria: string | null;
  estimated_minutes: number;
  status: StepStatus;
  scheduled_date: string | null;
  time_slot: TimeSlot;
  habit_anchor: string | null;
  reminder_at: string | null;
  notification_id: string | null;
  confidence_level: ConfidenceLevel | null;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

interface ActivityLogRow {
  id: string;
  step_id: string;
  outcome: ActivityOutcome;
  obstacle_category: ObstacleCategory | null;
  obstacle_code: ObstacleCode | null;
  note: string | null;
  logged_at: string;
}

interface StepHistoryRow {
  id: string;
  step_id: string;
  change_type: StepChangeType;
  obstacle_code: ObstacleCode | null;
  previous_snapshot: string | null;
  new_snapshot: string;
  proposal_action: ProposalAction;
  created_at: string;
}

function mapGoal(row: GoalRow): Goal {
  return {
    id: row.id,
    title: row.title,
    whyNote: row.why_note,
    horizon: row.horizon,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapStep(row: StepRow): Step {
  return {
    id: row.id,
    goalId: row.goal_id,
    title: row.title,
    doneCriteria: row.done_criteria,
    estimatedMinutes: row.estimated_minutes,
    status: row.status,
    scheduledDate: row.scheduled_date,
    timeSlot: row.time_slot,
    habitAnchor: row.habit_anchor,
    reminderAt: row.reminder_at,
    notificationId: row.notification_id,
    confidenceLevel: row.confidence_level,
    sortOrder: row.sort_order,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function snapshotOf(step: Step): StepSnapshot {
  return {
    title: step.title,
    estimatedMinutes: step.estimatedMinutes,
    scheduledDate: step.scheduledDate,
    timeSlot: step.timeSlot,
    status: step.status,
    habitAnchor: step.habitAnchor,
  };
}

export class AppRepository {
  constructor(private readonly db: SQLiteExecutor) {}

  // --- Goals ---
  async listGoals(): Promise<Goal[]> {
    const rows = await this.db.getAllAsync<GoalRow>(
      'SELECT * FROM goals ORDER BY created_at DESC'
    );
    return rows.map(mapGoal);
  }

  async createGoal(input: {
    title: string;
    whyNote?: string | null;
    horizon?: GoalHorizon;
  }): Promise<Goal> {
    const now = new Date().toISOString();
    const goal: Goal = {
      id: generateId('goal'),
      title: input.title.trim(),
      whyNote: input.whyNote?.trim() || null,
      horizon: input.horizon ?? 'ongoing',
      status: 'active',
      createdAt: now,
      updatedAt: now,
    };
    await this.db.runAsync(
      `INSERT INTO goals (id, title, why_note, horizon, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      goal.id,
      goal.title,
      goal.whyNote,
      goal.horizon,
      goal.status,
      goal.createdAt,
      goal.updatedAt
    );
    return goal;
  }

  async updateGoal(
    id: string,
    patch: Partial<Pick<Goal, 'title' | 'whyNote' | 'horizon' | 'status'>>
  ): Promise<void> {
    const existing = await this.db.getFirstAsync<GoalRow>('SELECT * FROM goals WHERE id = ?', id);
    if (!existing) return;
    const now = new Date().toISOString();
    await this.db.runAsync(
      `UPDATE goals SET title = ?, why_note = ?, horizon = ?, status = ?, updated_at = ? WHERE id = ?`,
      patch.title !== undefined ? patch.title.trim() : existing.title,
      patch.whyNote !== undefined ? patch.whyNote : existing.why_note,
      patch.horizon ?? existing.horizon,
      patch.status ?? existing.status,
      now,
      id
    );
  }

  // --- Steps ---
  async listSteps(): Promise<Step[]> {
    const rows = await this.db.getAllAsync<StepRow>(
      'SELECT * FROM steps ORDER BY sort_order ASC, created_at DESC'
    );
    return rows.map(mapStep);
  }

  async getStepById(id: string): Promise<Step | null> {
    const row = await this.db.getFirstAsync<StepRow>('SELECT * FROM steps WHERE id = ?', id);
    return row ? mapStep(row) : null;
  }

  async createStep(input: {
    goalId: string;
    title: string;
    doneCriteria?: string | null;
    estimatedMinutes?: number;
    scheduledDate?: string | null;
    timeSlot?: TimeSlot;
    habitAnchor?: string | null;
    reminderAt?: string | null;
    notificationId?: string | null;
    confidenceLevel?: ConfidenceLevel | null;
  }): Promise<Step> {
    const now = new Date().toISOString();
    const step: Step = {
      id: generateId('step'),
      goalId: input.goalId,
      title: input.title.trim(),
      doneCriteria: input.doneCriteria?.trim() || null,
      estimatedMinutes: input.estimatedMinutes ?? 10,
      status: 'scheduled',
      scheduledDate: input.scheduledDate ?? null,
      timeSlot: input.timeSlot ?? 'flexible',
      habitAnchor: input.habitAnchor?.trim() || null,
      reminderAt: input.reminderAt ?? null,
      notificationId: input.notificationId ?? null,
      confidenceLevel: input.confidenceLevel ?? 'high',
      sortOrder: 0,
      createdAt: now,
      updatedAt: now,
    };
    await this.db.runAsync(
      `INSERT INTO steps (
        id, goal_id, title, done_criteria, estimated_minutes, status,
        scheduled_date, time_slot, habit_anchor, reminder_at, notification_id,
        confidence_level, sort_order, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      step.id,
      step.goalId,
      step.title,
      step.doneCriteria,
      step.estimatedMinutes,
      step.status,
      step.scheduledDate,
      step.timeSlot,
      step.habitAnchor,
      step.reminderAt,
      step.notificationId,
      step.confidenceLevel,
      step.sortOrder,
      step.createdAt,
      step.updatedAt
    );

    await this.recordHistory({
      stepId: step.id,
      changeType: 'created',
      obstacleCode: null,
      previousSnapshot: null,
      newSnapshot: snapshotOf(step),
      proposalAction: 'manual',
    });

    return step;
  }

  /**
   * Applies an explicitly user-confirmed update or redesign to a step and records step_history.
   */
  async applyConfirmedStepChange(
    stepId: string,
    patch: StepPatch & { reminderAt?: string | null; notificationId?: string | null },
    meta: {
      changeType: StepChangeType;
      obstacleCode?: ObstacleCode | null;
      proposalAction: ProposalAction;
    }
  ): Promise<Step | null> {
    const existing = await this.getStepById(stepId);
    if (!existing) return null;

    const now = new Date().toISOString();
    const updated: Step = {
      ...existing,
      title: patch.title !== undefined ? patch.title.trim() : existing.title,
      estimatedMinutes: patch.estimatedMinutes ?? existing.estimatedMinutes,
      scheduledDate: patch.scheduledDate !== undefined ? patch.scheduledDate : existing.scheduledDate,
      timeSlot: patch.timeSlot ?? existing.timeSlot,
      habitAnchor: patch.habitAnchor !== undefined ? patch.habitAnchor : existing.habitAnchor,
      status: patch.status ?? existing.status,
      sortOrder: patch.sortOrder ?? existing.sortOrder,
      reminderAt: patch.reminderAt !== undefined ? patch.reminderAt : existing.reminderAt,
      notificationId:
        patch.notificationId !== undefined ? patch.notificationId : existing.notificationId,
      updatedAt: now,
    };

    await this.db.runAsync(
      `UPDATE steps SET
        title = ?, estimated_minutes = ?, scheduled_date = ?, time_slot = ?,
        habit_anchor = ?, status = ?, sort_order = ?, reminder_at = ?,
        notification_id = ?, updated_at = ?
       WHERE id = ?`,
      updated.title,
      updated.estimatedMinutes,
      updated.scheduledDate,
      updated.timeSlot,
      updated.habitAnchor,
      updated.status,
      updated.sortOrder,
      updated.reminderAt,
      updated.notificationId,
      updated.updatedAt,
      stepId
    );

    await this.recordHistory({
      stepId,
      changeType: meta.changeType,
      obstacleCode: meta.obstacleCode ?? null,
      previousSnapshot: snapshotOf(existing),
      newSnapshot: snapshotOf(updated),
      proposalAction: meta.proposalAction,
    });

    return updated;
  }

  // --- Activity Logs ---
  async logActivityOutcome(input: {
    stepId: string;
    outcome: ActivityOutcome;
    obstacleCategory?: ObstacleCategory | null;
    obstacleCode?: ObstacleCode | null;
    note?: string | null;
  }): Promise<ActivityLog> {
    const now = new Date().toISOString();
    const log: ActivityLog = {
      id: generateId('log'),
      stepId: input.stepId,
      outcome: input.outcome,
      obstacleCategory: input.obstacleCategory ?? null,
      obstacleCode: input.obstacleCode ?? null,
      note: input.note?.trim() || null,
      loggedAt: now,
    };

    await this.db.runAsync(
      `INSERT INTO activity_logs (id, step_id, outcome, obstacle_category, obstacle_code, note, logged_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      log.id,
      log.stepId,
      log.outcome,
      log.obstacleCategory,
      log.obstacleCode,
      log.note,
      log.loggedAt
    );

    const nextStatus: StepStatus =
      input.outcome === 'completed'
        ? 'completed'
        : input.outcome === 'partially_completed'
          ? 'partially_completed'
          : 'not_completed';

    await this.applyConfirmedStepChange(
      input.stepId,
      { status: nextStatus },
      { changeType: 'status_changed', obstacleCode: log.obstacleCode, proposalAction: 'manual' }
    );

    return log;
  }

  async listRecentActivityLogs(days = 7): Promise<ActivityLog[]> {
    const since = new Date(Date.now() - days * 86400_000).toISOString();
    const rows = await this.db.getAllAsync<ActivityLogRow>(
      'SELECT * FROM activity_logs WHERE logged_at >= ? ORDER BY logged_at DESC',
      since
    );
    return rows.map((row) => ({
      id: row.id,
      stepId: row.step_id,
      outcome: row.outcome,
      obstacleCategory: row.obstacle_category,
      obstacleCode: row.obstacle_code,
      note: row.note,
      loggedAt: row.logged_at,
    }));
  }

  // --- Step History ---
  private async recordHistory(input: {
    stepId: string;
    changeType: StepChangeType;
    obstacleCode: ObstacleCode | null;
    previousSnapshot: StepSnapshot | null;
    newSnapshot: StepSnapshot;
    proposalAction: ProposalAction;
  }): Promise<void> {
    const id = generateId('hist');
    const now = new Date().toISOString();
    await this.db.runAsync(
      `INSERT INTO step_history (id, step_id, change_type, obstacle_code, previous_snapshot, new_snapshot, proposal_action, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      id,
      input.stepId,
      input.changeType,
      input.obstacleCode,
      input.previousSnapshot ? JSON.stringify(input.previousSnapshot) : null,
      JSON.stringify(input.newSnapshot),
      input.proposalAction,
      now
    );
  }

  async listStepHistory(stepId: string): Promise<StepHistoryEntry[]> {
    const rows = await this.db.getAllAsync<StepHistoryRow>(
      'SELECT * FROM step_history WHERE step_id = ? ORDER BY created_at DESC',
      stepId
    );
    return rows.map((row) => ({
      id: row.id,
      stepId: row.step_id,
      changeType: row.change_type,
      obstacleCode: row.obstacle_code,
      previousSnapshot: row.previous_snapshot
        ? (JSON.parse(row.previous_snapshot) as StepSnapshot)
        : null,
      newSnapshot: JSON.parse(row.new_snapshot) as StepSnapshot,
      proposalAction: row.proposal_action,
      createdAt: row.created_at,
    }));
  }

  async countRecentRedesigns(days = 7): Promise<number> {
    const since = new Date(Date.now() - days * 86400_000).toISOString();
    const row = await this.db.getFirstAsync<{ cnt: number }>(
      `SELECT COUNT(*) as cnt FROM step_history WHERE change_type = 'redesigned' AND created_at >= ?`,
      since
    );
    return row?.cnt ?? 0;
  }

  // --- Preferences ---
  async getPreference(key: string): Promise<string | null> {
    const row = await this.db.getFirstAsync<{ value: string }>(
      'SELECT value FROM user_preferences WHERE key = ?',
      key
    );
    return row?.value ?? null;
  }

  async setPreference(key: string, value: string): Promise<void> {
    await this.db.runAsync(
      `INSERT INTO user_preferences (key, value) VALUES (?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
      key,
      value
    );
  }

  async getTodayEnergy(todayIso: string): Promise<EnergyLevel> {
    const savedDate = await this.getPreference('today_energy_date');
    if (savedDate !== todayIso) return 'normal';
    const level = await this.getPreference('today_energy_level');
    if (level === 'low' || level === 'normal' || level === 'high') return level;
    return 'normal';
  }

  async setTodayEnergy(todayIso: string, level: EnergyLevel): Promise<void> {
    await this.setPreference('today_energy_date', todayIso);
    await this.setPreference('today_energy_level', level);
  }
}
