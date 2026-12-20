import * as Notifications from 'expo-notifications';
import type { AppVariant } from '../config/appVariant';
import { transitionStepStatus } from '../domain/stepStateMachine';
import type { Step } from '../domain/types';
import { getTodayIsoDate } from './localeUtils';

/**
 * Pure reconciliation helper (runs on app open / resume):
 * Moves any past reminder or past scheduled day neutrally to 'awaiting_checkin'.
 * NEVER marks an unanswered reminder as 'not_completed'.
 */
export function findStepsNeedingNeutralCheckIn(
  steps: Step[],
  now: Date = new Date()
): Step[] {
  const todayIso = getTodayIsoDate(now);
  const nowMs = now.getTime();

  return steps.filter((step) => {
    if (step.status !== 'scheduled' && step.status !== 'reminder_sent') {
      return false;
    }
    if (step.reminderAt) {
      const reminderMs = new Date(step.reminderAt).getTime();
      if (!Number.isNaN(reminderMs) && reminderMs < nowMs) {
        return true;
      }
    }
    if (step.scheduledDate && step.scheduledDate < todayIso) {
      return true;
    }
    return false;
  });
}

export function computeNeutralCheckInStatus(step: Step) {
  return transitionStepStatus(step.status, 'REMINDER_NO_RESPONSE');
}

export async function requestNotificationPermission(): Promise<boolean> {
  try {
    const existing = await Notifications.getPermissionsAsync();
    if (existing.status === 'granted') return true;
    const requested = await Notifications.requestPermissionsAsync();
    return requested.status === 'granted';
  } catch {
    return false;
  }
}

export async function scheduleGentleStepReminder(
  step: Pick<Step, 'id' | 'title' | 'reminderAt'>,
  variant: AppVariant
): Promise<string | null> {
  if (!step.reminderAt) return null;
  const triggerDate = new Date(step.reminderAt);
  if (Number.isNaN(triggerDate.getTime()) || triggerDate.getTime() <= Date.now()) {
    return null;
  }

  try {
    const granted = await requestNotificationPermission();
    if (!granted) return null;

    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title: variant === 'fa' ? 'یادآور آرام قدمت' : 'Gentle step reminder',
        body:
          variant === 'fa'
            ? `هر وقت آماده بودی: ${step.title}`
            : `Whenever you’re ready: ${step.title}`,
        data: { stepId: step.id },
      },
      trigger: { date: triggerDate },
    });
    return id;
  } catch {
    return null;
  }
}

export async function cancelStepReminder(notificationId: string | null): Promise<void> {
  if (!notificationId) return;
  try {
    await Notifications.cancelScheduledNotificationAsync(notificationId);
  } catch {
    // Ignore if already delivered or cancelled
  }
}
