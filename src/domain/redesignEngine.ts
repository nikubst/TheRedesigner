import type { AppVariant } from '../config/appVariant';
import type { ObstacleCode, RedesignProposal, Step } from './types';

function addDays(isoDate: string | null, days: number): string {
  const base = isoDate ? new Date(`${isoDate}T12:00:00Z`) : new Date();
  base.setUTCDate(base.getUTCDate() + days);
  return base.toISOString().slice(0, 10);
}

/**
 * Pure Rule-based Redesign Engine (Zero AI dependencies).
 * Guarantees 1 to 3 concrete, actionable proposals for every single one of the 11 obstacles.
 * Never mutates the input step; changes apply only after explicit user confirmation.
 */
export function generateRedesignProposals(
  step: Step,
  obstacle: ObstacleCode,
  variant: AppVariant
): RedesignProposal[] {
  const isFa = variant === 'fa';
  const shorter = Math.max(5, Math.min(10, Math.floor(step.estimatedMinutes / 2) || 5));
  const tomorrow = addDays(step.scheduledDate, 1);
  const inTwoDays = addDays(step.scheduledDate, 2);

  switch (obstacle) {
    case 'lack_of_time':
      return [
        {
          id: 'lot-shorten',
          label: isFa ? `کوتاه کردن به ${shorter} دقیقه` : `Shorten to ${shorter} minutes`,
          description: isFa ? 'انجام بخش کوچک‌تر متناسب با زمان آزاد' : 'Fit the step into a smaller time window',
          previewSummary: isFa ? `${step.title} (${shorter} دقیقه)` : `${step.title} (${shorter} min)`,
          patch: { estimatedMinutes: shorter, status: 'scheduled', scheduledDate: tomorrow },
        },
        {
          id: 'lot-reschedule',
          label: isFa ? 'انتقال آرام به فردا' : 'Move gently to tomorrow',
          description: isFa ? 'جابه‌جایی به روز خلوت‌تر بدون حس عقب‌افتادگی' : 'Shift to a lighter day without pressure',
          previewSummary: isFa ? `${step.title} · فردا (${tomorrow})` : `${step.title} · Tomorrow (${tomorrow})`,
          patch: { scheduledDate: tomorrow, status: 'scheduled' },
        },
        {
          id: 'lot-flexible',
          label: isFa ? 'قرار دادن در بازه منعطف این هفته' : 'Move to flexible this week',
          description: isFa ? 'انجام در هر پنجره خالی این هفته' : 'Do it in any open pocket this week',
          previewSummary: isFa ? `${step.title} · منعطف این هفته` : `${step.title} · Flexible this week`,
          patch: { scheduledDate: null, timeSlot: 'flexible', status: 'scheduled' },
        },
      ];

    case 'fear_of_failure':
      return [
        {
          id: 'fof-draft',
          label: isFa ? 'نسخه تمرینی/پیش‌نویس ساده' : 'Turn into a rough practice draft',
          description: isFa ? 'انجام بدون انتظار کیفیت بالا، فقط به عنوان آزمایش' : 'Do a no-pressure practice run',
          previewSummary: isFa ? `پیش‌نویس ساده: ${step.title}` : `Rough draft: ${step.title}`,
          patch: {
            title: isFa ? `پیش‌نویس ساده: ${step.title}` : `Rough draft: ${step.title}`,
            estimatedMinutes: Math.min(step.estimatedMinutes, 10),
            scheduledDate: tomorrow,
            status: 'scheduled',
          },
        },
        {
          id: 'fof-tiny-2m',
          label: isFa ? 'آزمایش ۲ دقیقه‌ای بی‌ریسک' : '2-minute zero-stakes experiment',
          description: isFa ? 'انجام فقط ۲ دقیقه اول برای شکستن ترس شروع' : 'Try just 2 minutes to lower the stakes',
          previewSummary: isFa ? `آزمایش ۲ دقیقه‌ای: ${step.title}` : `2-min experiment: ${step.title}`,
          patch: {
            title: isFa ? `آزمایش ۲ دقیقه‌ای: ${step.title}` : `2-min experiment: ${step.title}`,
            estimatedMinutes: 2,
            scheduledDate: tomorrow,
            status: 'scheduled',
          },
        },
        {
          id: 'fof-example',
          label: isFa ? 'فقط دیدن یک نمونه آماده' : 'Just review one example first',
          description: isFa ? 'کاهش ابهام قبل از انجام نسخه اصلی' : 'Reduce uncertainty before trying the main step',
          previewSummary: isFa ? `بررسی ۱ نمونه برای: ${step.title}` : `Review 1 example for: ${step.title}`,
          patch: {
            title: isFa ? `بررسی ۱ نمونه برای: ${step.title}` : `Review 1 example for: ${step.title}`,
            estimatedMinutes: 5,
            scheduledDate: tomorrow,
            status: 'scheduled',
          },
        },
      ];

    case 'lack_of_skill':
      return [
        {
          id: 'los-learn-10m',
          label: isFa ? 'طراحی قدم مقدماتی یادگیری (۱۰ دقیقه)' : 'Add a 10-min learning prerequisite',
          description: isFa ? 'دیدن یک آموزش کوتاه یا خواندن یک راهنما قبل از اجرا' : 'Watch a short tutorial or read a quick guide first',
          previewSummary: isFa ? `قدم مقدماتی: ۱۰ دقیقه یادگیری برای ${step.title}` : `Prep step: 10-min guide for ${step.title}`,
          patch: {
            title: isFa ? `قدم مقدماتی: یادگیری کوتاه برای ${step.title}` : `Prerequisite: quick guide for ${step.title}`,
            estimatedMinutes: 10,
            scheduledDate: tomorrow,
            status: 'scheduled',
          },
        },
        {
          id: 'los-find-sample',
          label: isFa ? 'پیدا کردن یک الگو یا مثال آماده' : 'Find one ready template or sample',
          description: isFa ? 'شروع با یک نمونه به جای ساختن از صفر' : 'Start from a sample instead of a blank slate',
          previewSummary: isFa ? `پیدا کردن الگو برای: ${step.title}` : `Find template for: ${step.title}`,
          patch: {
            title: isFa ? `پیدا کردن الگو برای: ${step.title}` : `Find template for: ${step.title}`,
            estimatedMinutes: 5,
            scheduledDate: tomorrow,
            status: 'scheduled',
          },
        },
        {
          id: 'los-basic-level',
          label: isFa ? 'ساده‌سازی به تمرین سطح پایه' : 'Simplify to a beginner version',
          description: isFa ? 'انجام بخش ساده‌تر و مقدماتی‌تر همین فعالیت' : 'Do a gentler foundational version first',
          previewSummary: isFa ? `نسخه مقدماتی: ${step.title}` : `Beginner version: ${step.title}`,
          patch: {
            title: isFa ? `نسخه مقدماتی: ${step.title}` : `Beginner version: ${step.title}`,
            estimatedMinutes: shorter,
            scheduledDate: tomorrow,
            status: 'scheduled',
          },
        },
      ];

    case 'procrastination':
      return [
        {
          id: 'pro-prep',
          label: isFa ? 'فقط اقدام اولیه آماده‌سازی (۲ دقیقه)' : '2-minute setup action only',
          description: isFa ? 'فقط باز کردن فایل یا آماده کردن وسایل بدون اجبار به ادامه' : 'Just open the file or lay out tools—nothing more',
          previewSummary: isFa ? `آماده‌سازی شروع: ${step.title}` : `Setup to start: ${step.title}`,
          patch: {
            title: isFa ? `آماده‌سازی شروع: ${step.title}` : `Setup to start: ${step.title}`,
            estimatedMinutes: 2,
            scheduledDate: tomorrow,
            status: 'scheduled',
          },
        },
        {
          id: 'pro-5min',
          label: isFa ? 'شروع ۵ دقیقه‌ای بدون فشار ادامه' : 'Just 5 minutes (free to stop after)',
          description: isFa ? 'تعهد فقط به ۵ دقیقه اول برای شکستن سکون' : 'Commit to 5 minutes only to break inertia',
          previewSummary: isFa ? `فقط ۵ دقیقه: ${step.title}` : `Just 5 min: ${step.title}`,
          patch: {
            title: isFa ? `فقط ۵ دقیقه: ${step.title}` : `Just 5 min: ${step.title}`,
            estimatedMinutes: 5,
            scheduledDate: tomorrow,
            status: 'scheduled',
          },
        },
        {
          id: 'pro-easiest',
          label: isFa ? 'شروع از ساده‌ترین جزء همین قدم' : 'Start with the easiest tiny piece',
          description: isFa ? 'انتخاب کم‌اصطکاک‌ترین بخش کار' : 'Pick the lowest-friction part of this step',
          previewSummary: isFa ? `ساده‌ترین بخش: ${step.title}` : `Easiest part: ${step.title}`,
          patch: {
            title: isFa ? `ساده‌ترین بخش: ${step.title}` : `Easiest part: ${step.title}`,
            estimatedMinutes: shorter,
            scheduledDate: tomorrow,
            status: 'scheduled',
          },
        },
      ];

    case 'lack_of_focus':
      return [
        {
          id: 'lof-sprint-10',
          label: isFa ? 'کاهش مدت به اسپرینت آرام ۱۰ دقیقه‌ای' : 'Shorten to a calm 10-min focus sprint',
          description: isFa ? 'بازه کوتاه تک‌کاری برای حفظ تمرکز' : 'Short single-task window to protect focus',
          previewSummary: isFa ? `${step.title} (۱۰ دقیقه تک‌کاری)` : `${step.title} (10-min focus sprint)`,
          patch: { estimatedMinutes: Math.min(step.estimatedMinutes, 10), scheduledDate: tomorrow, status: 'scheduled' },
        },
        {
          id: 'lof-env',
          label: isFa ? 'تغییر محیط + ۲ دقیقه آماده‌سازی آرام' : 'Change environment + 2-min reset',
          description: isFa ? 'بی‌صدا کردن گوشی و انتخاب مکان خلوت‌تر' : 'Silence notifications and pick a quieter spot',
          previewSummary: isFa ? `در محیط آرام: ${step.title}` : `In a quiet spot: ${step.title}`,
          patch: {
            title: isFa ? `در محیط آرام: ${step.title}` : `In a quiet spot: ${step.title}`,
            estimatedMinutes: shorter,
            scheduledDate: tomorrow,
            status: 'scheduled',
          },
        },
        {
          id: 'lof-morning',
          label: isFa ? 'انتقال به بازه آرام‌تر (صبح)' : 'Move to a quieter time (morning)',
          description: isFa ? 'انجام در ساعتی که حواس‌پرتی کمتر است' : 'Schedule when interruptions are lower',
          previewSummary: isFa ? `${step.title} · فردا صبح` : `${step.title} · Tomorrow morning`,
          patch: { scheduledDate: tomorrow, timeSlot: 'morning', status: 'scheduled' },
        },
      ];

    case 'lack_of_resources':
      return [
        {
          id: 'lor-alt',
          label: isFa ? 'روش جایگزین با امکانات فعلی' : 'Alternative method with current tools',
          description: isFa ? 'انجام نسخه ساده‌تر با ابزارهایی که الان در دسترس است' : 'Use a simpler version with what you already have',
          previewSummary: isFa ? `روش جایگزین: ${step.title}` : `Alternative method: ${step.title}`,
          patch: {
            title: isFa ? `روش جایگزین: ${step.title}` : `Alternative method: ${step.title}`,
            estimatedMinutes: shorter,
            scheduledDate: tomorrow,
            status: 'scheduled',
          },
        },
        {
          id: 'lor-acquire',
          label: isFa ? 'تبدیل به قدم «آماده کردن منبع لازم»' : 'Make a small step to get the resource',
          description: isFa ? 'فقط تهیه یا آماده کردن ابزار مورد نیاز' : 'Focus first on preparing the missing tool',
          previewSummary: isFa ? `آماده کردن ابزار برای: ${step.title}` : `Prepare tools for: ${step.title}`,
          patch: {
            title: isFa ? `آماده کردن ابزار برای: ${step.title}` : `Prepare tools for: ${step.title}`,
            estimatedMinutes: 5,
            scheduledDate: tomorrow,
            status: 'scheduled',
          },
        },
        {
          id: 'lor-pause',
          label: isFa ? 'توقف موقت تا فراهم شدن منبع' : 'Pause gently until tools are ready',
          description: isFa ? 'نگه‌داشتن آرام در حالت مکث بدون فشار روزانه' : 'Keep paused without daily pressure',
          previewSummary: isFa ? `در حالت مکث: ${step.title}` : `Paused: ${step.title}`,
          patch: { status: 'paused' },
        },
      ];

    case 'unexpected_events':
      return [
        {
          id: 'ue-tomorrow',
          label: isFa ? 'زمان‌بندی مجدد برای فردا' : 'Reschedule calmly to tomorrow',
          description: isFa ? 'انتقال آرام بدون هیچ برچسب عقب‌افتادگی' : 'Move to tomorrow with zero guilt',
          previewSummary: isFa ? `${step.title} · فردا (${tomorrow})` : `${step.title} · Tomorrow (${tomorrow})`,
          patch: { scheduledDate: tomorrow, status: 'scheduled' },
        },
        {
          id: 'ue-flexible',
          label: isFa ? 'انتقال به بازه منعطف این هفته' : 'Move to flexible this week',
          description: isFa ? 'انجام هر زمان که شرایط آرام‌تر شد' : 'Do it whenever things settle down',
          previewSummary: isFa ? `${step.title} · منعطف` : `${step.title} · Flexible`,
          patch: { scheduledDate: null, timeSlot: 'flexible', status: 'scheduled' },
        },
        {
          id: 'ue-micro-2m',
          label: isFa ? 'نسخه اضطراری ۲ دقیقه‌ای برای حفظ ریتم' : '2-minute rhythm-keeper version',
          description: isFa ? 'یک اقدام خیلی کوچک صرفاً برای حفظ تداوم' : 'A tiny action just to keep gentle rhythm',
          previewSummary: isFa ? `نسخه ۲ دقیقه‌ای: ${step.title}` : `2-min version: ${step.title}`,
          patch: { estimatedMinutes: 2, scheduledDate: tomorrow, status: 'scheduled' },
        },
      ];

    case 'lack_of_motivation':
      return [
        {
          id: 'lom-light',
          label: isFa ? 'تغییر روش به نسخه سبک‌تر و لذت‌بخش‌تر' : 'Switch to a lighter, more enjoyable version',
          description: isFa ? 'کاهش فشار تا با انرژی کم هم قابل انجام باشد' : 'Lower the energy needed so it feels inviting',
          previewSummary: isFa ? `نسخه سبک: ${step.title} (${shorter} دقیقه)` : `Lighter version: ${step.title} (${shorter} min)`,
          patch: {
            title: isFa ? `نسخه سبک: ${step.title}` : `Lighter version: ${step.title}`,
            estimatedMinutes: shorter,
            scheduledDate: tomorrow,
            status: 'scheduled',
          },
        },
        {
          id: 'lom-revisit-why',
          label: isFa ? 'قدم ۲ دقیقه‌ای بازبینی اهمیت هدف' : '2-min check-in on why this goal matters',
          description: isFa ? 'بررسی آرام اینکه آیا این هدف هنوز برایت مهم است' : 'Gently check if this goal still fits your priorities',
          previewSummary: isFa ? `بازبینی چرایی هدف: ${step.title}` : `Revisit why: ${step.title}`,
          patch: {
            title: isFa ? `بازبینی اهمیت این هدف` : `Revisit why this goal matters`,
            estimatedMinutes: 2,
            scheduledDate: tomorrow,
            status: 'scheduled',
          },
        },
        {
          id: 'lom-rest',
          label: isFa ? 'استراحت آگاهانه (انتقال به ۲ روز بعد)' : 'Conscious rest (move 2 days ahead)',
          description: isFa ? 'فاصله گرفتن آرام بدون عذاب وجدان' : 'Take a guilt-free breather',
          previewSummary: isFa ? `${step.title} · ${inTwoDays}` : `${step.title} · ${inTwoDays}`,
          patch: { scheduledDate: inTwoDays, status: 'scheduled' },
        },
      ];

    case 'poor_prioritization':
      return [
        {
          id: 'pp-top-tomorrow',
          label: isFa ? 'تبدیل به اولویت اول فردا' : 'Make it tomorrow’s #1 priority',
          description: isFa ? 'قرار گرفتن در بالاترین جایگاه برنامه فردا' : 'Place it at the very top of tomorrow’s plan',
          previewSummary: isFa ? `اولویت اول فردا: ${step.title}` : `Tomorrow’s #1: ${step.title}`,
          patch: { scheduledDate: tomorrow, sortOrder: 0, status: 'scheduled' },
        },
        {
          id: 'pp-later-order',
          label: isFa ? 'جابه‌جایی به بعد از قدم‌های مهم‌تر' : 'Move after higher-priority steps',
          description: isFa ? 'تنظیم مجدد ترتیب قدم‌ها بدون حذف' : 'Reorder calmly without deleting',
          previewSummary: isFa ? `${step.title} · ترتیب پایین‌تر` : `${step.title} · Later in order`,
          patch: { scheduledDate: inTwoDays, sortOrder: 10, status: 'scheduled' },
        },
        {
          id: 'pp-pause-backlog',
          label: isFa ? 'انتقال به حالت مکث (بعداً)' : 'Move to paused backlog for later',
          description: isFa ? 'خلوت کردن این هفته برای تمرکز روی کارهای مهم‌تر' : 'Clear this week to focus on what matters most',
          previewSummary: isFa ? `در انتظار (مکث): ${step.title}` : `Paused for later: ${step.title}`,
          patch: { status: 'paused' },
        },
      ];

    case 'poor_time_management':
      return [
        {
          id: 'ptm-slot',
          label: isFa ? 'انتخاب بازه مشخص (صبح فردا)' : 'Set a clear window (tomorrow morning)',
          description: isFa ? 'تعیین زمان مشخص و واقع‌بینانه به جای زمان مبهم' : 'Replace a vague plan with one specific slot',
          previewSummary: isFa ? `${step.title} · فردا صبح` : `${step.title} · Tomorrow morning`,
          patch: { scheduledDate: tomorrow, timeSlot: 'morning', status: 'scheduled' },
        },
        {
          id: 'ptm-anchor',
          label: isFa ? 'اتصال به یک عادت روزانه (بعد از صبحانه)' : 'Anchor to a daily habit (after breakfast)',
          description: isFa ? 'اتصال شروع قدم به یک نشانه ثابت روزانه' : 'Attach the step to an existing daily cue',
          previewSummary: isFa ? `${step.title} · بعد از صبحانه` : `${step.title} · After breakfast`,
          patch: {
            scheduledDate: tomorrow,
            habitAnchor: isFa ? 'بعد از صبحانه' : 'After breakfast',
            status: 'scheduled',
          },
        },
        {
          id: 'ptm-realistic',
          label: isFa ? `واقع‌بینانه‌تر کردن مدت (${shorter} دقیقه)` : `Make duration realistic (${shorter} min)`,
          description: isFa ? 'اصلاح تخمین زمان برای قابل اجرا شدن' : 'Adjust time estimate so it fits realistically',
          previewSummary: isFa ? `${step.title} (${shorter} دقیقه)` : `${step.title} (${shorter} min)`,
          patch: { estimatedMinutes: shorter, scheduledDate: tomorrow, status: 'scheduled' },
        },
      ];

    case 'decision_difficulty':
      return [
        {
          id: 'dd-quickest',
          label: isFa ? 'انتخاب سریع‌ترین نسخه (۵ دقیقه)' : 'Pick the quickest 5-minute version',
          description: isFa ? 'حذف تردید با انتخاب کم‌هزینه‌ترین شروع' : 'Remove hesitation with the fastest option',
          previewSummary: isFa ? `شروع سریع ۵ دقیقه‌ای: ${step.title}` : `Quick 5-min start: ${step.title}`,
          patch: { estimatedMinutes: 5, scheduledDate: tomorrow, status: 'scheduled' },
        },
        {
          id: 'dd-clarify-3m',
          label: isFa ? 'قدم ۳ دقیقه‌ای: نوشتن فقط ۲ گزینه' : '3-minute step: write down just 2 options',
          description: isFa ? 'تبدیل تصمیم سخت به یک قدم شفاف‌سازی کوچک' : 'Turn a hard choice into a tiny clarifying action',
          previewSummary: isFa ? `نوشتن ۲ گزینه ساده برای: ${step.title}` : `List 2 simple choices for: ${step.title}`,
          patch: {
            title: isFa ? `نوشتن ۲ گزینه ساده برای: ${step.title}` : `List 2 simple choices for: ${step.title}`,
            estimatedMinutes: 3,
            scheduledDate: tomorrow,
            status: 'scheduled',
          },
        },
        {
          id: 'dd-tomorrow',
          label: isFa ? 'تصمیم‌گیری با ذهن آرام‌تر در فردا' : 'Decide with a fresh mind tomorrow',
          description: isFa ? 'انتقال به فردا صبح برای کاهش خستگی تصمیم‌گیری' : 'Move to tomorrow morning to reduce decision fatigue',
          previewSummary: isFa ? `${step.title} · فردا صبح` : `${step.title} · Tomorrow morning`,
          patch: { scheduledDate: tomorrow, timeSlot: 'morning', status: 'scheduled' },
        },
      ];
  }
}
