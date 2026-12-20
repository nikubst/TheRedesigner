import type { AppVariant } from '../config/appVariant';
import type { ObstacleCategory, ObstacleCode } from './types';

export interface ObstacleDefinition {
  code: ObstacleCode;
  category: ObstacleCategory;
  isCommonQuickPick?: boolean;
  label: Record<AppVariant, string>;
  supportiveMessage: Record<AppVariant, string>;
}

export const OBSTACLE_CATEGORIES: Array<{
  id: ObstacleCategory;
  label: Record<AppVariant, string>;
}> = [
  { id: 'time_schedule', label: { fa: 'زمان و برنامه', en: 'Time & Schedule' } },
  { id: 'energy_mood', label: { fa: 'انرژی و حس‌وحال', en: 'Energy & Mood' } },
  { id: 'clarity_priority', label: { fa: 'شفافیت و اولویت', en: 'Clarity & Priority' } },
  { id: 'tools_readiness', label: { fa: 'ابزار و آمادگی', en: 'Tools & Readiness' } },
];

export const OBSTACLES: ObstacleDefinition[] = [
  {
    code: 'lack_of_time',
    category: 'time_schedule',
    isCommonQuickPick: true,
    label: { fa: 'کمبود زمان', en: 'Lack of time' },
    supportiveMessage: {
      fa: 'وقتی زمان کم است، قدم را به اندازه زمان موجود کوچک می‌کنیم.',
      en: 'When time is tight, we shrink the step to fit the time you actually have.',
    },
  },
  {
    code: 'poor_time_management',
    category: 'time_schedule',
    label: { fa: 'مدیریت نامناسب زمان', en: 'Time planning gap' },
    supportiveMessage: {
      fa: 'تخمین زمان معمولاً سخت است؛ بیایید یک بازه مشخص و واقع‌بینانه برایش بگذاریم.',
      en: 'Estimating time is tricky—let’s pick one clear, realistic time window.',
    },
  },
  {
    code: 'unexpected_events',
    category: 'time_schedule',
    isCommonQuickPick: true,
    label: { fa: 'اتفاقات غیرمنتظره', en: 'Unexpected events' },
    supportiveMessage: {
      fa: 'زندگی همیشه طبق برنامه پیش نمی‌رود؛ برنامه را با شرایط جدیدت هماهنگ می‌کنیم.',
      en: 'Life rarely goes strictly by plan—let’s reschedule calmly.',
    },
  },
  {
    code: 'procrastination',
    category: 'energy_mood',
    isCommonQuickPick: true,
    label: { fa: 'اهمال‌کاری', en: 'Hard to get started' },
    supportiveMessage: {
      fa: 'شروع کردن سخت‌ترین بخش کار است؛ بیایید فقط قدم اولِ اول را خیلی کوچک کنیم.',
      en: 'Starting is the hardest part—let’s make the very first action tiny.',
    },
  },
  {
    code: 'fear_of_failure',
    category: 'energy_mood',
    label: { fa: 'ترس از شکست', en: 'Fear of failure' },
    supportiveMessage: {
      fa: 'قرار نیست عالی باشد؛ یک اقدام ساده‌تر و بی‌ریسک برای شروع کافی است.',
      en: 'It doesn’t need to be perfect—a simpler, low-stakes step is enough.',
    },
  },
  {
    code: 'lack_of_motivation',
    category: 'energy_mood',
    label: { fa: 'کمبود انگیزه', en: 'Low motivation' },
    supportiveMessage: {
      fa: 'انگیزه همیشه ثابت نیست؛ می‌توانیم اهمیت هدف را مرور کنیم یا روشش را سبک‌تر کنیم.',
      en: 'Motivation fluctuates—we can revisit why this matters or try a lighter approach.',
    },
  },
  {
    code: 'lack_of_focus',
    category: 'energy_mood',
    label: { fa: 'عدم تمرکز', en: 'Difficulty focusing' },
    supportiveMessage: {
      fa: 'تمرکز در محیط شلوغ سخت است؛ می‌توانیم محیط را عوض کنیم یا مدت را کوتاه‌تر کنیم.',
      en: 'Focusing in distraction is tough—let’s shorten the window or adjust your environment.',
    },
  },
  {
    code: 'poor_prioritization',
    category: 'clarity_priority',
    label: { fa: 'اولویت‌بندی نامناسب', en: 'Competing priorities' },
    supportiveMessage: {
      fa: 'قرار نیست همه چیز هم‌زمان انجام شود؛ بیایید ترتیب قدم‌ها را بازبینی کنیم.',
      en: 'Not everything can happen at once—let’s reorder your steps.',
    },
  },
  {
    code: 'decision_difficulty',
    category: 'clarity_priority',
    label: { fa: 'دشواری تصمیم‌گیری', en: 'Hard to decide' },
    supportiveMessage: {
      fa: 'لازم نیست بهترین تصمیم را بگیری؛ فقط یکی از سه انتخاب ساده را بردار.',
      en: 'You don’t need the perfect choice—just pick one of three simple options.',
    },
  },
  {
    code: 'lack_of_skill',
    category: 'tools_readiness',
    label: { fa: 'کمبود مهارت', en: 'Need more skill first' },
    supportiveMessage: {
      fa: 'طبیعی است قبل از اجرا به یک قدم مقدماتی یا راهنمای کوتاه نیاز داشته باشی.',
      en: 'It’s natural to need a small prerequisite learning step first.',
    },
  },
  {
    code: 'lack_of_resources',
    category: 'tools_readiness',
    label: { fa: 'کمبود منابع', en: 'Missing tools or resources' },
    supportiveMessage: {
      fa: 'وقتی ابزارش آماده نیست، می‌توانیم روش جایگزین با امکانات فعلی انتخاب کنیم.',
      en: 'When tools aren’t ready, we can pick an alternative approach with what you have.',
    },
  },
];

export function getObstacleByCode(code: ObstacleCode): ObstacleDefinition {
  const found = OBSTACLES.find((item) => item.code === code);
  if (!found) {
    throw new Error(`Unknown obstacle code: ${code}`);
  }
  return found;
}

export function getQuickPickObstacles(): ObstacleDefinition[] {
  return OBSTACLES.filter((item) => item.isCommonQuickPick).slice(0, 3);
}
