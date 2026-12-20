import type { AppVariant } from '../config/appVariant';
import { getObstacleByCode } from './obstacles';
import type { ActivityLog, EnergyLevel, ObstacleCode, PatternInsight, Step, TimeSlot } from './types';

function getCurrentTimeSlot(now: Date): TimeSlot {
  const hour = now.getHours();
  if (hour < 12) return 'morning';
  if (hour < 17) return 'afternoon';
  return 'evening';
}

/**
 * Selects the single Next Best Action to highlight on the Today screen.
 * - On low-energy days, prioritizes the shortest micro-action.
 * - Otherwise favors steps matching the current time slot, then sortOrder, then shortest duration.
 */
export function selectNextBestStep(
  todaySteps: Step[],
  energy: EnergyLevel,
  now: Date = new Date()
): Step | null {
  const candidates = todaySteps.filter(
    (s) => s.status === 'scheduled' || s.status === 'reminder_sent'
  );
  if (candidates.length === 0) return null;

  const currentSlot = getCurrentTimeSlot(now);

  const sorted = [...candidates].sort((a, b) => {
    if (energy === 'low') {
      if (a.estimatedMinutes !== b.estimatedMinutes) {
        return a.estimatedMinutes - b.estimatedMinutes;
      }
      return a.sortOrder - b.sortOrder;
    }

    const aSlotMatch = a.timeSlot === currentSlot ? 0 : 1;
    const bSlotMatch = b.timeSlot === currentSlot ? 0 : 1;
    if (aSlotMatch !== bSlotMatch) return aSlotMatch - bSlotMatch;

    if (a.sortOrder !== b.sortOrder) return a.sortOrder - b.sortOrder;
    return a.estimatedMinutes - b.estimatedMinutes;
  });

  return sorted[0];
}

/**
 * Rule-based pattern detector over recent logs (last 7 days).
 * Surfaces at most 1 calm, non-judgmental insight when an obstacle repeats >= 3 times.
 */
export function detectObstaclePattern(
  recentLogs: ActivityLog[],
  variant: AppVariant
): PatternInsight | null {
  const counts = new Map<ObstacleCode, number>();
  for (const log of recentLogs) {
    if (log.obstacleCode) {
      counts.set(log.obstacleCode, (counts.get(log.obstacleCode) ?? 0) + 1);
    }
  }

  let topCode: ObstacleCode | null = null;
  let topCount = 0;
  for (const [code, count] of counts.entries()) {
    if (count > topCount) {
      topCode = code;
      topCount = count;
    }
  }

  if (!topCode || topCount < 3) return null;

  const def = getObstacleByCode(topCode);
  const label = def.label[variant];
  const isFa = variant === 'fa';

  if (topCode === 'lack_of_time') {
    return {
      obstacleCode: topCode,
      count: topCount,
      variant,
      suggestedDefaultMinutes: 10,
      message: isFa
        ? `این هفته «${label}» ${topCount} بار پیش آمد. می‌خواهی مدت پیش‌فرض قدم‌هایت را به ۱۰ دقیقه کاهش بدهیم؟`
        : `“${label}” came up ${topCount} times this week. Want to lower your default step duration to 10 minutes?`,
      actionLabel: isFa ? 'بله، تنظیم کن' : 'Yes, update default',
    };
  }

  return {
    obstacleCode: topCode,
    count: topCount,
    variant,
    suggestedDefaultMinutes: 5,
    message: isFa
      ? `این هفته «${label}» ${topCount} بار تکرار شد. می‌خواهی قدم‌های بعدی را با نسخه کوتاه‌تر ۵ دقیقه‌ای پیشنهاد بدهیم؟`
      : `“${label}” came up ${topCount} times this week. Want us to suggest lighter 5-minute versions by default?`,
    actionLabel: isFa ? 'بله، پیشنهاد سبک‌تر بده' : 'Yes, suggest lighter steps',
  };
}
