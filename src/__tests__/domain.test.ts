import { getAppVariantConfig } from '../config/appVariant';
import { evaluateStepFeasibility, extractMinutesFromText } from '../domain/feasibilityEngine';
import { detectObstaclePattern, selectNextBestStep } from '../domain/nextActionSelector';
import { OBSTACLES } from '../domain/obstacles';
import { generateRedesignProposals } from '../domain/redesignEngine';
import { transitionStepStatus } from '../domain/stepStateMachine';
import type { ActivityLog, Step } from '../domain/types';

function makeStep(overrides: Partial<Step> = {}): Step {
  return {
    id: 'step-1',
    goalId: 'goal-1',
    title: '۱۰ دقیقه پیاده‌روی اطراف خانه',
    doneCriteria: null,
    estimatedMinutes: 10,
    status: 'scheduled',
    scheduledDate: '2026-12-20',
    timeSlot: 'morning',
    habitAnchor: null,
    reminderAt: null,
    notificationId: null,
    confidenceLevel: 'high',
    sortOrder: 0,
    createdAt: '2026-12-20T08:00:00Z',
    updatedAt: '2026-12-20T08:00:00Z',
    ...overrides,
  };
}

describe('App Variant Separation (FA RTL vs EN LTR)', () => {
  it('produces completely separate configs for fa and en apps', () => {
    const fa = getAppVariantConfig('fa');
    const en = getAppVariantConfig('en');

    expect(fa.isRTL).toBe(true);
    expect(en.isRTL).toBe(false);
    expect(fa.bundleId).not.toBe(en.bundleId);
    expect(fa.dbName).not.toBe(en.dbName);
    expect(fa.appName).not.toBe(en.appName);
  });
});

describe('Step State Machine Invariants', () => {
  it('never marks a step as not_completed when reminder gets no response', () => {
    expect(transitionStepStatus('scheduled', 'REMINDER_NO_RESPONSE')).toBe('awaiting_checkin');
    expect(transitionStepStatus('reminder_sent', 'REMINDER_NO_RESPONSE')).toBe('awaiting_checkin');
  });

  it('supports all three explicit outcome transitions', () => {
    expect(transitionStepStatus('awaiting_checkin', 'LOG_COMPLETED')).toBe('completed');
    expect(transitionStepStatus('awaiting_checkin', 'LOG_PARTIAL')).toBe('partially_completed');
    expect(transitionStepStatus('awaiting_checkin', 'LOG_NOT_COMPLETED')).toBe('not_completed');
  });

  it('returns to scheduled only after explicit redesign confirmation', () => {
    expect(transitionStepStatus('not_completed', 'CONFIRM_REDESIGN')).toBe('scheduled');
  });
});

describe('Rule-based Feasibility Engine', () => {
  it('extracts minutes from Persian and English text', () => {
    expect(extractMinutesFromText('۱۵ دقیقه مطالعه')).toBe(15);
    expect(extractMinutesFromText('Read for 20 mins')).toBe(20);
    expect(extractMinutesFromText('Stretch gently')).toBeNull();
  });

  it('flags vague steps and provides at most 3 proposals in both fa and en', () => {
    const faRes = evaluateStepFeasibility({ title: 'ورزش کنم', estimatedMinutes: 10 }, 'fa');
    const enRes = evaluateStepFeasibility({ title: 'exercise', estimatedMinutes: 10 }, 'en');

    expect(faRes.needsAttention).toBe(true);
    expect(faRes.proposals.length).toBeLessThanOrEqual(3);
    expect(enRes.needsAttention).toBe(true);
    expect(enRes.proposals.length).toBeLessThanOrEqual(3);
  });

  it('flags oversized steps (>25 min) with a halved option', () => {
    const res = evaluateStepFeasibility(
      { title: 'Read design book chapter', estimatedMinutes: 40, confidence: 'high' },
      'en'
    );
    expect(res.needsAttention).toBe(true);
    expect(res.reason).toBe('too_long');
    expect(res.proposals.length).toBe(3);
    expect(res.proposals[0].patch.estimatedMinutes).toBe(20);
  });
});

describe('Rule-based Redesign Engine (All 11 Obstacles)', () => {
  it('covers all 11 obstacles with 1..3 proposals in both fa and en without mutating input', () => {
    expect(OBSTACLES).toHaveLength(11);
    const original = makeStep({ estimatedMinutes: 20 });
    const snapshotBefore = JSON.stringify(original);

    for (const obs of OBSTACLES) {
      for (const variant of ['fa', 'en'] as const) {
        const proposals = generateRedesignProposals(original, obs.code, variant);
        expect(proposals.length).toBeGreaterThanOrEqual(1);
        expect(proposals.length).toBeLessThanOrEqual(3);
        for (const p of proposals) {
          expect(p.label.trim().length).toBeGreaterThan(0);
          expect(p.previewSummary.trim().length).toBeGreaterThan(0);
        }
      }
    }

    expect(JSON.stringify(original)).toBe(snapshotBefore);
  });
});

describe('Next Best Action Selector & Pattern Detector', () => {
  it('picks the shortest micro-action when daily energy is low', () => {
    const steps = [
      makeStep({ id: 'long', estimatedMinutes: 20, sortOrder: 0 }),
      makeStep({ id: 'tiny', estimatedMinutes: 5, sortOrder: 2 }),
    ];
    const picked = selectNextBestStep(steps, 'low');
    expect(picked?.id).toBe('tiny');
  });

  it('detects a recurring obstacle only when count >= 3', () => {
    const logs: ActivityLog[] = [1, 2, 3].map((i) => ({
      id: `l-${i}`,
      stepId: 'step-1',
      outcome: 'not_completed',
      obstacleCategory: 'time_schedule',
      obstacleCode: 'lack_of_time',
      note: null,
      loggedAt: '2026-12-20T10:00:00Z',
    }));
    const insightFa = detectObstaclePattern(logs, 'fa');
    const insightEn = detectObstaclePattern(logs, 'en');
    expect(insightFa?.obstacleCode).toBe('lack_of_time');
    expect(insightFa?.suggestedDefaultMinutes).toBe(10);
    expect(insightEn?.obstacleCode).toBe('lack_of_time');
    expect(detectObstaclePattern(logs.slice(0, 2), 'en')).toBeNull();
  });
});
