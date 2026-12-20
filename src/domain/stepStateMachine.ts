import type { StepStatus } from './types';

export type StepEvent =
  | 'SCHEDULE'
  | 'SEND_REMINDER'
  | 'REMINDER_NO_RESPONSE'
  | 'LOG_COMPLETED'
  | 'LOG_PARTIAL'
  | 'LOG_NOT_COMPLETED'
  | 'CONFIRM_REDESIGN'
  | 'PAUSE'
  | 'RESUME';

/**
 * Pure state machine enforcing project behavioral invariants:
 * - REMINDER_NO_RESPONSE ALWAYS transitions to 'awaiting_checkin' (NEVER 'not_completed').
 * - Completed steps stay completed unless explicitly resumed/recreated.
 */
export function transitionStepStatus(current: StepStatus, event: StepEvent): StepStatus {
  switch (event) {
    case 'SCHEDULE':
      if (current === 'draft' || current === 'paused' || current === 'awaiting_checkin' || current === 'not_completed') {
        return 'scheduled';
      }
      return current;

    case 'SEND_REMINDER':
      return current === 'scheduled' ? 'reminder_sent' : current;

    case 'REMINDER_NO_RESPONSE':
      // Crucial invariant: non-response to a reminder is NEVER treated as failure / not_completed.
      if (current === 'scheduled' || current === 'reminder_sent') {
        return 'awaiting_checkin';
      }
      return current;

    case 'LOG_COMPLETED':
      return 'completed';

    case 'LOG_PARTIAL':
      return 'partially_completed';

    case 'LOG_NOT_COMPLETED':
      return 'not_completed';

    case 'CONFIRM_REDESIGN':
      return 'scheduled';

    case 'PAUSE':
      return current === 'completed' ? 'completed' : 'paused';

    case 'RESUME':
      return current === 'paused' ? 'scheduled' : current;

    default:
      return current;
  }
}

export function isCheckInPending(status: StepStatus): boolean {
  return status === 'scheduled' || status === 'reminder_sent' || status === 'awaiting_checkin';
}
