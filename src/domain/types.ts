import type { AppVariant } from '../config/appVariant';

export type GoalHorizon = 'this_week' | 'this_month' | 'ongoing';
export type GoalStatus = 'active' | 'paused' | 'completed' | 'closed_consciously';

export interface Goal {
  id: string;
  title: string;
  whyNote: string | null;
  horizon: GoalHorizon;
  status: GoalStatus;
  createdAt: string;
  updatedAt: string;
}

export type StepStatus =
  | 'draft'
  | 'scheduled'
  | 'reminder_sent'
  | 'awaiting_checkin'
  | 'completed'
  | 'partially_completed'
  | 'not_completed'
  | 'paused';

export type TimeSlot = 'morning' | 'afternoon' | 'evening' | 'flexible';
export type ConfidenceLevel = 'high' | 'medium' | 'low';
export type EnergyLevel = 'low' | 'normal' | 'high';

export interface Step {
  id: string;
  goalId: string;
  title: string;
  doneCriteria: string | null;
  estimatedMinutes: number;
  status: StepStatus;
  scheduledDate: string | null; // YYYY-MM-DD or null for flexible
  timeSlot: TimeSlot;
  habitAnchor: string | null;
  reminderAt: string | null; // ISO 8601
  notificationId: string | null;
  confidenceLevel: ConfidenceLevel | null;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export type ActivityOutcome = 'completed' | 'partially_completed' | 'not_completed';

export type ObstacleCategory =
  | 'time_schedule'
  | 'energy_mood'
  | 'clarity_priority'
  | 'tools_readiness';

export type ObstacleCode =
  | 'lack_of_time'
  | 'fear_of_failure'
  | 'lack_of_skill'
  | 'procrastination'
  | 'lack_of_focus'
  | 'lack_of_resources'
  | 'unexpected_events'
  | 'lack_of_motivation'
  | 'poor_prioritization'
  | 'poor_time_management'
  | 'decision_difficulty';

export interface ActivityLog {
  id: string;
  stepId: string;
  outcome: ActivityOutcome;
  obstacleCategory: ObstacleCategory | null;
  obstacleCode: ObstacleCode | null;
  note: string | null;
  loggedAt: string;
}

export type StepChangeType =
  | 'created'
  | 'edited'
  | 'rescheduled'
  | 'redesigned'
  | 'status_changed';

export type ProposalAction = 'accepted' | 'edited' | 'manual';

export interface StepSnapshot {
  title: string;
  estimatedMinutes: number;
  scheduledDate: string | null;
  timeSlot: TimeSlot;
  status: StepStatus;
  habitAnchor?: string | null;
}

export interface StepHistoryEntry {
  id: string;
  stepId: string;
  changeType: StepChangeType;
  obstacleCode: ObstacleCode | null;
  previousSnapshot: StepSnapshot | null;
  newSnapshot: StepSnapshot;
  proposalAction: ProposalAction;
  createdAt: string;
}

export interface StepPatch {
  title?: string;
  estimatedMinutes?: number;
  scheduledDate?: string | null;
  timeSlot?: TimeSlot;
  habitAnchor?: string | null;
  status?: StepStatus;
  sortOrder?: number;
}

export interface RedesignProposal {
  id: string;
  label: string;
  description: string;
  previewSummary: string;
  patch: StepPatch;
}

export interface PatternInsight {
  obstacleCode: ObstacleCode;
  count: number;
  message: string;
  actionLabel: string;
  suggestedDefaultMinutes?: number;
  variant: AppVariant;
}
