jest.mock('expo-notifications', () => ({
  getPermissionsAsync: jest.fn().mockResolvedValue({ status: 'granted' }),
  requestPermissionsAsync: jest.fn().mockResolvedValue({ status: 'granted' }),
  scheduleNotificationAsync: jest.fn().mockResolvedValue('notif-123'),
  cancelScheduledNotificationAsync: jest.fn().mockResolvedValue(undefined),
}));

import type { Step } from '../domain/types';
import {
  cancelStepReminder,
  computeNeutralCheckInStatus,
  findStepsNeedingNeutralCheckIn,
  scheduleGentleStepReminder,
} from '../services/notificationService';

function makeStep(overrides: Partial<Step> = {}): Step {
  return {
    id: 's1',
    goalId: 'g1',
    title: '5-min stretch',
    doneCriteria: null,
    estimatedMinutes: 5,
    status: 'scheduled',
    scheduledDate: '2026-12-20',
    timeSlot: 'morning',
    habitAnchor: null,
    reminderAt: null,
    notificationId: null,
    confidenceLevel: 'high',
    sortOrder: 0,
    createdAt: '2026-12-19T10:00:00Z',
    updatedAt: '2026-12-19T10:00:00Z',
    ...overrides,
  };
}

describe('Notification Service & Non-Response Neutrality', () => {
  it('reconciles unanswered past reminders to awaiting_checkin (NEVER not_completed)', () => {
    const now = new Date('2026-12-20T15:00:00Z');
    const pastReminder = makeStep({
      id: 'past-rem',
      status: 'reminder_sent',
      reminderAt: '2026-12-20T10:00:00Z',
    });
    const futureReminder = makeStep({
      id: 'future-rem',
      status: 'scheduled',
      reminderAt: '2026-12-20T18:00:00Z',
    });
    const completed = makeStep({
      id: 'done',
      status: 'completed',
      scheduledDate: '2026-12-19',
    });

    const needingCheckIn = findStepsNeedingNeutralCheckIn([pastReminder, futureReminder, completed], now);
    expect(needingCheckIn.map((s) => s.id)).toEqual(['past-rem']);
    expect(computeNeutralCheckInStatus(pastReminder)).toBe('awaiting_checkin');
  });

  it('schedules and cancels local reminders cleanly', async () => {
    const future = new Date(Date.now() + 3600_000).toISOString();
    const id = await scheduleGentleStepReminder({ id: 's1', title: 'Walk 5 min', reminderAt: future }, 'en');
    expect(id).toBe('notif-123');
    await expect(cancelStepReminder(id)).resolves.toBeUndefined();
  });
});
