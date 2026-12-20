import type { AppVariant } from '../config/appVariant';
import type { ConfidenceLevel, RedesignProposal } from './types';

export interface FeasibilityInput {
  title: string;
  estimatedMinutes: number;
  confidence?: ConfidenceLevel | null;
}

export interface FeasibilityResult {
  needsAttention: boolean;
  reason: 'vague' | 'too_long' | 'low_confidence' | 'ok';
  message: string;
  proposals: RedesignProposal[]; // Always <= 3
}

const VAGUE_PATTERNS_FA = [
  /^ورزش(\s+کنم)?$/i,
  /^مطالعه(\s+کنم)?$/i,
  /^زبان(\s+بخوانم)?$/i,
  /^کار(\s+کنم)?$/i,
  /^پروژه$/i,
];

const VAGUE_PATTERNS_EN = [
  /^work\s*out$/i,
  /^exercise$/i,
  /^study$/i,
  /^read$/i,
  /^work\s+on\s+project$/i,
];

const PERSIAN_DIGITS = '۰۱۲۳۴۵۶۷۸۹';

export function normalizeDigits(input: string): string {
  return input.replace(/[۰-۹]/g, (ch) => String(PERSIAN_DIGITS.indexOf(ch)));
}

export function extractMinutesFromText(text: string): number | null {
  const normalized = normalizeDigits(text);
  const match = normalized.match(/(\d{1,3})\s*(دقیقه|min|mins|minute|minutes)/i);
  if (!match) return null;
  const value = parseInt(match[1], 10);
  if (Number.isNaN(value) || value <= 0) return null;
  return Math.min(value, 180);
}

export function evaluateStepFeasibility(
  input: FeasibilityInput,
  variant: AppVariant
): FeasibilityResult {
  const trimmed = input.title.trim();
  const isFa = variant === 'fa';
  const patterns = isFa ? VAGUE_PATTERNS_FA : VAGUE_PATTERNS_EN;
  const isVague = trimmed.length < 6 || patterns.some((rx) => rx.test(trimmed));
  const isTooLong = input.estimatedMinutes > 25;
  const isLowConfidence = input.confidence === 'low' || input.confidence === 'medium';

  if (isVague) {
    return {
      needsAttention: true,
      reason: 'vague',
      message: isFa
        ? 'این قدم کمی کلی است. یکی از این نسخه‌های مشخص‌تر شروع را خیلی راحت‌تر می‌کند:'
        : 'This step feels a bit broad. Picking a more specific version makes starting much easier:',
      proposals: [
        {
          id: 'feas-specific-5',
          label: isFa ? `۵ دقیقه شروع: ${trimmed}` : `5-minute start: ${trimmed}`,
          description: isFa ? 'تعیین زمان کوتاه ۵ دقیقه‌ای برای شروع فوری' : 'Set a clear 5-minute start window',
          previewSummary: isFa ? `۵ دقیقه ${trimmed}` : `5 min: ${trimmed}`,
          patch: {
            title: isFa ? `۵ دقیقه ${trimmed}` : `5-minute ${trimmed}`,
            estimatedMinutes: 5,
          },
        },
        {
          id: 'feas-prep',
          label: isFa ? `فقط آماده‌سازی برای ${trimmed}` : `Just set up for ${trimmed}`,
          description: isFa ? 'آماده کردن وسایل یا باز کردن فایل در ۲ دقیقه' : 'Prepare tools or open files in 2 minutes',
          previewSummary: isFa ? `آماده‌سازی ۲ دقیقه‌ای: ${trimmed}` : `2-min setup: ${trimmed}`,
          patch: {
            title: isFa ? `آماده‌سازی ۲ دقیقه‌ای برای ${trimmed}` : `2-minute setup for ${trimmed}`,
            estimatedMinutes: 2,
          },
        },
        {
          id: 'feas-keep',
          label: isFa ? 'همین عنوان را نگه دار' : 'Keep my original title',
          description: isFa ? 'ادامه بدون تغییر در عنوان فعلی' : 'Continue without changing the title',
          previewSummary: trimmed,
          patch: {},
        },
      ],
    };
  }

  if (isTooLong || isLowConfidence) {
    const halved = Math.max(5, Math.floor(input.estimatedMinutes / 2));
    return {
      needsAttention: true,
      reason: isTooLong ? 'too_long' : 'low_confidence',
      message: isFa
        ? 'به نظر می‌رسد این قدم کمی سنگین است. می‌خواهی قبل از برنامه‌ریزی ساده‌ترش کنیم؟'
        : 'This step might feel a bit heavy right now. Want to lighten it before scheduling?',
      proposals: [
        {
          id: 'feas-shrink',
          label: isFa ? `کوچک‌ترش کن (${halved} دقیقه)` : `Shrink it to ${halved} minutes`,
          description: isFa ? 'کاهش مدت زمان برای شروع راحت‌تر' : 'Shorter duration to lower starting friction',
          previewSummary: isFa ? `${trimmed} (${halved} دقیقه)` : `${trimmed} (${halved} min)`,
          patch: { estimatedMinutes: halved },
        },
        {
          id: 'feas-start-only',
          label: isFa ? 'فقط مرحله شروع (۵ دقیقه)' : 'Just the first 5 minutes',
          description: isFa ? 'تعهد فقط به ۵ دقیقه اول، بعدش آزاد هستی متوقف کنی' : 'Commit to 5 minutes only—stop anytime after',
          previewSummary: isFa ? `۵ دقیقه شروع: ${trimmed}` : `First 5 min: ${trimmed}`,
          patch: {
            title: isFa ? `۵ دقیقه شروع: ${trimmed}` : `First 5 min: ${trimmed}`,
            estimatedMinutes: 5,
          },
        },
        {
          id: 'feas-keep-original',
          label: isFa ? 'همین‌طوری نگهش دار' : 'Keep as is',
          description: isFa ? 'ثبت قدم بدون تغییر' : 'Keep your original step unchanged',
          previewSummary: trimmed,
          patch: {},
        },
      ],
    };
  }

  return {
    needsAttention: false,
    reason: 'ok',
    message: isFa
      ? 'عالیه! قدمت مشخص، کوچک و قابل اجراست.'
      : 'Great! Your step is clear, small, and realistic.',
    proposals: [],
  };
}
