# طرح معماری و برنامه پیاده‌سازی MVP (`implementation-plan.md`)

این سند معماری نرم‌افزار، طراحی دیتابیس محلی (SQLite)، ساختار پوشه‌ها، موتور پیشنهادهای مبتنی بر قاعده (**Rule-based Engine**) و مراحل گام‌به‌گام پیاده‌سازی و آزمایش مستقل MVP را بر پایه تمام مستندات و ۱۲ اصل ثابت پروژه تعریف می‌کند.

---

## ۱. محدوده MVP و مرزهای پروژه

### ۱.۱. امکانات ضروری داخل محدوده MVP
1. **ایجاد و ویرایش اهداف:** تعریف هدف (عنوان، چرایی اختیاری، افق زمانی نرم)، ویرایش و تغییر وضعیت (`فعال`، `در حالت مکث`، `تکمیل‌شده`، `بسته‌شده آگاهانه`).
2. **طراحی قدم‌ها و بررسی امکان‌پذیری:** ساخت قدم کوچک و مشخص، بررسی تک‌سوالی اطمینان (Error Prevention) و ساده‌سازی اختیاری پیش از ثبت.
3. **زمان‌بندی:** انتخاب زمان (`امروز`، `فردا`، `این هفته` یا تاریخ/ساعت دلخواه) + اتصال اختیاری به یک عادت روزانه.
4. **یادآوری محلی:** زمان‌بندی اعلان محلی با `expo-notifications` و انتقال خودکار یادآور بی‌پاسخ به وضعیت خنثی `awaiting_checkin` (هرگز `not_completed`).
5. **مشاهده برنامه روزانه (`امروز`):** برجسته‌سازی مهم‌ترین قدم بعدی (Hero Card)، انتخابگر انرژی امروز، نمایش حداکثر ۳ قدم اصلی، کارت آرام قدم‌های منتظر تصمیم، و تایمر تمرکز آرام.
6. **ثبت نتیجه فعالیت:** دقیقاً ۳ گزینه (`انجام دادم`، `بخشی از آن را انجام دادم`، `نتوانستم انجام دهم`).
7. **شناسایی اختیاری موانع:** انتخاب اختیاری مانع (۴ دسته ← ۱۱ مانع دقیق) با امکان رد کردن مستقیم (`Skip`).
8. **بازطراحی قدم‌ها (Rule-based):** تولید حداکثر ۳ پیشنهاد عملی بدون AI برای هر ۱۱ مانع، پیش‌نمایش «قبل ← بعد» و پروتکل صریح `قبول / ویرایش / رد` (بدون تغییر خودکار).
9. **تاریخچه تغییرات:** ثبت و نمایش تاریخچه تمام تغییرات، زمان‌بندی‌های مجدد و بازطراحی‌های هر قدم.
10. **نمایش پیشرفت (`پیشرفت`):** نمایش بدون قضاوت روزهای حرکت واقعی، تعداد قدم‌های انجام‌شده، بخشی انجام‌شده، بازطراحی‌های هوشمندانه، روند اهداف و بینش تکرار مانع (با تأیید کاربر).
11. **پشتیبانی دوزبانه (فارسی RTL و انگلیسی LTR):** امکان تغییر زبان در هر لحظه بین فارسی (`fa`) و انگلیسی (`en`) همراه با تغییر جهت چیدمان (RTL/LTR)، فرمت اعداد و تاریخ، و نمایش تمام پیشنهادهای Rule-based به زبان انتخابی کاربر (ذخیره‌شده در `user_preferences`).

### ۱.۲. موارد صراحتاً خارج از محدوده MVP (عدم افزودن)
- ثبت‌نام، ورود، سرور ابری یا همگام‌سازی آنلاین (۱۰۰٪ محلی و آفلاین).
- هرگونه API هوش مصنوعی یا مدل زبانی (۱۰۰٪ Rule-based و قطعی).
- رقابت، رتبه‌بندی، Streak تنبیهی، گیمیفیکیشن پیچیده و شبکه‌های اجتماعی.
- نمودارهای تحلیلی پیچیده، تم‌های متعدد یا ویجت‌های سیستم‌عامل.

---

## ۲. پشته فناوری و معماری نرم‌افزار (Architecture)

### ۲.۱. فناوری‌های انتخاب‌شده
- **Framework:** React Native + Expo (Managed Workflow)
- **Language:** TypeScript (`strict: true`)
- **Local Database:** `expo-sqlite` (ذخیره‌سازی ۱۰۰٪ محلی با Migration نسخه‌بندی‌شده)
- **Local Notifications:** `expo-notifications`
- **Navigation:** `@react-navigation/native` + `@react-navigation/bottom-tabs` + `@react-navigation/native-stack` (پشتیبانی کامل از RTL/LTR و Bottom Sheet / Modal)
- **Localization (i18n):** ماژول تایپ‌شده و ۱۰۰٪ آفلاین (`src/i18n/fa.ts`, `src/i18n/en.ts`, `LocaleContext`) با تغییر پویا بین `fa` (RTL) و `en` (LTR) بدون نیاز به سرویس آنلاین.
- **Testing:** `jest` + `ts-jest` برای تست مستقل منطق دامنه، ماشین وضعیت‌ها، موتور Rule-based و لایه دیتابیس.

### ۲.۲. معماری لایه‌ای (Clean Modular Architecture)

```mermaid
flowchart TD
    UI["لایه رابط کاربری (Screens & Components - RTL)"] --> NAV["ناوبری (۳ تب اصلی + فلوهای متمرکز)"]
    UI --> STATE["لایه مدیریت وضعیت (Custom Hooks / Context)"]
    STATE --> DOMAIN["لایه دامنه و منطق رفتاری (Pure TypeScript)"]
    STATE --> DATA["لایه دیتابیس محلی (SQLite Repositories)"]
    STATE --> NOTIF["سرویس یادآوری (Expo Notifications)"]
    DOMAIN -->|"قواعد قطعی بدون AI"| RULES["Rule-based Engine & State Machine"]
    DATA --> DB[("SQLite Local DB")]
```

1. **لایه دامنه (`src/domain`):** کاملاً خالص (Pure TypeScript بدون وابستگی به React Native یا SQLite). شامل:
   - ماشین وضعیت‌های قدم و یادآوری (`stepStateMachine.ts`) با تضمین انطباق قوانین (مثلاً عدم تبدیل `no_response` به `not_completed`).
   - ارزیاب امکان‌پذیری قدم (`feasibilityEngine.ts`).
   - موتور پیشنهاد بازطراحی برای هر ۱۱ مانع (`redesignEngine.ts`) با سقف قطعی ۳ پیشنهاد.
   - انتخابگر مهم‌ترین قدم بعدی (`nextActionSelector.ts`) و تشخیص الگوی تکرار مانع (`patternDetector.ts`).
2. **لایه داده (`src/data`):** مدیریت اتصال `expo-sqlite`، اسکریپت‌های Migration و Repositoryهای مستقل (`goalRepo`, `stepRepo`, `activityLogRepo`, `stepHistoryRepo`, `preferencesRepo`).
3. **لایه سرویس‌ها (`src/services`):** مدیریت یادآوری‌های محلی (`notificationService.ts`)، ابزار تاریخ و ارقام فارسی (`persianUtils.ts`).
4. **لایه نمایش (`src/theme`, `src/i18n`, `src/components`, `src/screens`):** پیاده‌سازی دقیق توکن‌های `design-system.md` و وایرفریم‌های `wireframes.md` با پشتیبانی پویا از `fa` (RTL) و `en` (LTR) و چیدمان منطقی (`start`/`end`). موتورهای Rule-based کلیدهای ترجمه و پارامترهای ساختاری برمی‌گردانند تا تمام پیشنهادها به هر دو زبان فارسی و انگلیسی رندر شوند.

---

## ۳. طراحی دیتابیس محلی (SQLite Schema)

تمام جداول با `PRAGMA foreign_keys = ON` و کلیدهای UUID/Text ایجاد می‌شوند:

### جدول ۱: `goals` (اهداف)
| ستون | نوع | توضیح |
| :--- | :--- | :--- |
| `id` | `TEXT PRIMARY KEY` | شناسه یکتا |
| `title` | `TEXT NOT NULL` | عنوان هدف |
| `why_note` | `TEXT` | چرایی هدف (اختیاری) |
| `horizon` | `TEXT NOT NULL` | `'this_week' \| 'this_month' \| 'ongoing'` |
| `status` | `TEXT NOT NULL` | `'active' \| 'paused' \| 'completed' \| 'closed_consciously'` |
| `created_at` | `TEXT NOT NULL` | زمان ایجاد (ISO 8601) |
| `updated_at` | `TEXT NOT NULL` | زمان آخرین ویرایش |

### جدول ۲: `steps` (قدم‌های عملی)
| ستون | نوع | توضیح |
| :--- | :--- | :--- |
| `id` | `TEXT PRIMARY KEY` | شناسه یکتا |
| `goal_id` | `TEXT NOT NULL` | کلید خارجی به `goals(id)` با `ON DELETE CASCADE` |
| `title` | `TEXT NOT NULL` | عنوان مشخص و کوچک قدم |
| `done_criteria` | `TEXT` | معیار انجام‌شدن (مثلاً «۱۰ دقیقه» یا «۵ صفحه») |
| `estimated_minutes` | `INTEGER NOT NULL DEFAULT 10` | مدت تخمینی به دقیقه |
| `status` | `TEXT NOT NULL` | `'draft' \| 'scheduled' \| 'reminder_sent' \| 'awaiting_checkin' \| 'completed' \| 'partially_completed' \| 'not_completed' \| 'paused'` |
| `scheduled_date` | `TEXT` | تاریخ پیشنهادی (`YYYY-MM-DD`) یا `NULL` برای منعطف |
| `time_slot` | `TEXT NOT NULL DEFAULT 'flexible'` | `'morning' \| 'afternoon' \| 'evening' \| 'flexible'` |
| `habit_anchor` | `TEXT` | نشانه عادت روزانه (اختیاری، مثلاً «بعد از صبحانه») |
| `reminder_at` | `TEXT` | زمان یادآوری محلی (ISO 8601، اختیاری) |
| `notification_id` | `TEXT` | شناسه اعلان در `expo-notifications` برای لغو/به‌روزرسانی |
| `confidence_level` | `TEXT` | `'high' \| 'medium' \| 'low'` |
| `sort_order` | `INTEGER NOT NULL DEFAULT 0` | ترتیب نمایش و اولویت |
| `created_at` | `TEXT NOT NULL` | زمان ایجاد |
| `updated_at` | `TEXT NOT NULL` | زمان آخرین تغییر |

### جدول ۳: `activity_logs` (ثبت نتایج و موانع)
| ستون | نوع | توضیح |
| :--- | :--- | :--- |
| `id` | `TEXT PRIMARY KEY` | شناسه یکتا |
| `step_id` | `TEXT NOT NULL` | کلید خارجی به `steps(id)` |
| `outcome` | `TEXT NOT NULL` | `'completed' \| 'partially_completed' \| 'not_completed'` |
| `obstacle_category` | `TEXT` | دسته مانع (اختیاری — `NULL` اگر رد شود) |
| `obstacle_code` | `TEXT` | یکی از ۱۱ کد مانع (اختیاری — `NULL` اگر رد شود) |
| `note` | `TEXT` | یادداشت کوتاه اختیاری |
| `logged_at` | `TEXT NOT NULL` | زمان ثبت نتیجه |

### جدول ۴: `step_history` (تاریخچه تغییرات و بازطراحی‌ها)
| ستون | نوع | توضیح |
| :--- | :--- | :--- |
| `id` | `TEXT PRIMARY KEY` | شناسه یکتا |
| `step_id` | `TEXT NOT NULL` | کلید خارجی به `steps(id)` |
| `change_type` | `TEXT NOT NULL` | `'created' \| 'edited' \| 'rescheduled' \| 'redesigned' \| 'status_changed'` |
| `obstacle_code` | `TEXT` | مانع مرتبط با بازطراحی (در صورت وجود) |
| `previous_snapshot` | `TEXT` | JSON وضعیت قبلی (عنوان، مدت، زمان‌بندی، وضعیت) |
| `new_snapshot` | `TEXT NOT NULL` | JSON وضعیت جدید پس از تأیید صریح کاربر |
| `proposal_action` | `TEXT` | `'accepted' \| 'edited' \| 'manual'` |
| `created_at` | `TEXT NOT NULL` | زمان ثبت تغییر |

### جدول ۵: `user_preferences` (تنظیمات محلی سبک)
| ستون | نوع | توضیح |
| :--- | :--- | :--- |
| `key` | `TEXT PRIMARY KEY` | کلید تنظیم (مثل `language` با مقدار `'fa' \| 'en'`، `default_step_minutes`، `today_energy`، `reminders_enabled`) |
| `value` | `TEXT NOT NULL` | مقدار ذخیره شده |

**ایندکس‌ها:**
- `idx_steps_goal_id ON steps(goal_id)`
- `idx_steps_scheduled_date ON steps(scheduled_date, status)`
- `idx_activity_logs_step_id ON activity_logs(step_id)`
- `idx_activity_logs_logged_at ON activity_logs(logged_at)`
- `idx_step_history_step_id ON step_history(step_id, created_at)`

---

## ۴. طراحی موتور پیشنهادهای Rule-based (بدون هوش مصنوعی)

تمام پیشنهادها به‌صورت قطعی، شفاف و آفلاین تولید می‌شوند و خروجی آن‌ها همواره آرایه‌ای با **حداکثر ۳ شیء `Proposal`** است:

1. **قواعد ارزیابی امکان‌پذیری (`feasibilityEngine.ts`):**
   - تشخیص مدت طولانی (`estimatedMinutes > 25`) ← پیشنهاد نصف کردن زمان یا نسخه ۵ دقیقه‌ای.
   - تشخیص عبارت کلی/مبهم (لیست واژگان کلی فارسی مثل «ورزش کنم»، «بخوانم»، «کار کنم» بدون عدد/مقدار) ← پیشنهاد ۳ قالب شفاف‌تر.
   - در حالت `confidence === 'low' | 'medium'` ← پیشنهاد (۱) کاهش مدت به نصف/۵ دقیقه، (۲) تبدیل به قدم آماده‌سازی شروع، (۳) نگه‌داشتن نسخه فعلی.
2. **قواعد بازطراحی بر اساس ۱۱ مانع (`redesignEngine.ts`):**
   - هر یک از ۱۱ کد مانع (`lack_of_time`, `fear_of_failure`, `lack_of_skill`, `procrastination`, `lack_of_focus`, `lack_of_resources`, `unexpected_events`, `lack_of_motivation`, `poor_prioritization`, `poor_time_management`, `decision_difficulty`) به یک تابع تولیدکننده قطعی متصل است که از داده‌های واقعی همان قدم (عنوان، مدت فعلی، تاریخ، بازه زمانی) استفاده می‌کند و **دقیقاً ۳ پیشنهاد مشخص** به همراه شیء `patch` (تغییر پیشنهادی) می‌سازد.
   - هیچ `patch`ای تا زمانی که کاربر **`قبول`** یا **`ویرایش و تأیید`** را لمس نکند، به `stepRepo` ارسال نمی‌شود.
3. **قواعد انتخاب مهم‌ترین قدم بعدی (`nextActionSelector.ts`):**
   - اولویت با قدم‌های `scheduled` امروز که متناسب با بازه فعلی روز (صبح/ظهر/شب) هستند.
   - در حالت انرژی `low`: کوتاه‌ترین قدم (`estimatedMinutes` کمتر) به عنوان Hero Card انتخاب می‌شود.
4. **قواعد تشخیص الگوی موانع (`patternDetector.ts`):**
   - شمارش `obstacle_code` در ۷ روز گذشته؛ اگر مانعی `>= 3` بار تکرار شده باشد، یک پیشنهاد آرام متناسب با آن مانع (مثلاً کاهش مدت پیش‌فرض قدم‌ها به ۱۰ دقیقه در صورت تکرار `lack_of_time`) برای صفحه پیشرفت تولید می‌کند.

---

## ۵. ساختار پوشه‌های پروژه (Folder Structure)

```text
goal-action-app/
├── AGENTS.md
├── GEMINI.md
├── user-experience.md
├── behavioral-design.md
├── design-system.md
├── wireframes.md
├── implementation-plan.md
├── app.json
├── package.json
├── tsconfig.json
├── App.tsx
└── src/
    ├── domain/
    │   ├── types.ts                  # تمام مدل‌ها، وضعیت‌ها و ۱۱ کد مانع
    │   ├── obstacles.ts              # تعریف ۴ دسته و ۱۱ مانع + پیام‌های حمایتی
    │   ├── stepStateMachine.ts       # قوانین مجاز انتقال وضعیت (و بی‌طرفی عدم پاسخ)
    │   ├── feasibilityEngine.ts      # قواعد بررسی امکان‌پذیری (Error Prevention)
    │   ├── redesignEngine.ts         # موتور پیشنهاد بازطراحی برای ۱۱ مانع (حداکثر ۳ پیشنهاد)
    │   ├── nextActionSelector.ts     # انتخاب مهم‌ترین قدم بعدی امروز
    │   └── patternDetector.ts        # تشخیص الگوی تکرار موانع برای صفحه پیشرفت
    ├── data/
    │   ├── database.ts               # راه‌اندازی expo-sqlite و اجرای Migrationها
    │   ├── migrations.ts             # تعریف جداول و ایندکس‌ها
    │   ├── goalRepository.ts         # CRUD اهداف
    │   ├── stepRepository.ts         # CRUD قدم‌ها، جابه‌جایی، اعمال بازطراحی
    │   ├── activityLogRepository.ts  # ثبت نتایج و گزارش پیشرفت
    │   ├── stepHistoryRepository.ts  # ثبت و خواندن تاریخچه تغییرات قدم
    │   └── preferencesRepository.ts  # ذخیره تنظیمات محلی و انرژی روز
    ├── i18n/
    │   ├── index.ts                  # LocaleContext، هوک useTranslation و تغییر پویا RTL/LTR
    │   ├── fa.ts                     # فرهنگ واژگان و میکروکپی فارسی (RTL)
    │   └── en.ts                     # فرهنگ واژگان و میکروکپی انگلیسی (LTR)
    ├── services/
    │   ├── notificationService.ts    # Expo Notifications (زمان‌بندی، لغو، مدیریت بی‌پاسخی)
    │   └── localeUtils.ts            # فرمت اعداد و تاریخ متناسب با زبان (فارسی / انگلیسی)
    ├── theme/
    │   └── tokens.ts                 # دقیقاً توکن‌های design-system.md (بدون قرمز تنبیهی)
    ├── components/
    │   ├── Button.tsx                # Primary / Secondary / Ghost (۴۸-۵۲px)
    │   ├── Card.tsx                  # Surface & Hero Card
    │   ├── StatusBadge.tsx           # برچسب وضعیت با آیکون + متن + رنگ ملایم
    │   ├── FocusedSheetLayout.tsx    # الگوی واحد صفحات تک‌تصمیمی
    │   ├── EnergySelector.tsx        # انتخابگر انرژی روز (کم / معمولی / زیاد)
    │   └── ProposalCompareCard.tsx   # کارت مقایسه قبل←بعد با قبول/ویرایش/رد
    ├── screens/
    │   ├── TodayScreen.tsx           # صفحه امروز + کارت قدم بعدی + تمرکز آرام
    │   ├── FocusTimerScreen.tsx      # صفحه تمرکز آرام
    │   ├── GoalsScreen.tsx           # صفحه اهداف من
    │   ├── GoalFormScreen.tsx        # فلو تک‌تصمیمی تعریف و ویرایش هدف
    │   ├── StepFormScreen.tsx        # فلو طراحی قدم + بررسی امکان‌پذیری + زمان‌بندی
    │   ├── OutcomeFlowScreen.tsx     # ثبت نتیجه ۳گزینه‌ای + مانع اختیاری + بازطراحی
    │   ├── StepHistoryScreen.tsx     # تاریخچه تغییرات و بازطراحی‌های یک قدم
    │   └── ProgressScreen.tsx        # صفحه پیشرفت بدون قضاوت + بینش موانع
    ├── navigation/
    │   └── RootNavigator.tsx         # ۳ تب پایین (امروز، اهداف من، پیشرفت) + Stack فلوها
    └── __tests__/
        ├── stepStateMachine.test.ts
        ├── feasibilityEngine.test.ts
        ├── redesignEngine.test.ts
        ├── nextActionSelector.test.ts
        └── repositories.test.ts
```

---

## ۶. مراحل پیاده‌سازی و آزمایش مستقل (Phased Implementation Plan)

پس از تأیید شما، هر مرحله به‌صورت مستقل پیاده‌سازی و پیش از رفتن به مرحله بعد آزمایش می‌شود:

| مرحله | هدف و بخش‌های پیاده‌سازی | معیار آزمایش و تأیید مستقل |
| :--- | :--- | :--- |
| **مرحله ۱** | راه‌اندازی پروژه Expo + TypeScript (`strict`) + پیکربندی دوزبانه (`src/i18n` برای فارسی RTL و انگلیسی LTR) + نصب `expo-sqlite`, `expo-notifications`, React Navigation, Jest + ساخت `src/theme/tokens.ts` | اجرای موفق `tsc --noEmit`، اجرای Jest بدون خطا و تست تغییر زبان `fa ↔ en` |
| **مرحله ۲** | پیاده‌سازی لایه دامنه (`src/domain`): انواع داده، ماشین وضعیت‌ها، ارزیاب امکان‌پذیری، موتور Rule-based برای ۱۱ مانع، انتخابگر قدم بعدی و تشخیص الگو | پاس شدن کامل تست‌های واحد (Unit Tests): سقف ۳ پیشنهاد، پوشش هر ۱۱ مانع، عدم تبدیل بی‌پاسخی به `not_completed` |
| **مرحله ۳** | پیاده‌سازی دیتابیس SQLite (`src/data`): جداول، ایندکس‌ها، Migration و ۵ Repository (شامل `stepHistoryRepository`) | پاس شدن تست‌های CRUD، ذخیره تاریخچه تغییرات و تداوم داده محلی |
| **مرحله ۴** | پیاده‌سازی سرویس یادآوری (`expo-notifications`) و مدیریت عدم پاسخ به یادآوری (`reminder_sent` ← `awaiting_checkin`) | تست زمان‌بندی، لغو هنگام ویرایش/حذف و بررسی انتقال خنثی در صورت عدم پاسخ |
| **مرحله ۵** | ساخت کامپوننت‌های پایه Design System (`src/components`) و ناوبری ۳تبی (`امروز`، `اهداف من`، `پیشرفت`) | بررسی بصری کنتراست، RTL، اندازه دکمه‌ها (`>= 48px`) و نبودن رنگ قرمز تنبیهی |
| **مرحله ۶** | پیاده‌سازی فلوهای اهداف و قدم‌ها (`GoalsScreen`, `GoalFormScreen`, `StepFormScreen`, `StepHistoryScreen`) | تست کامل مسیر تعریف/ویرایش هدف، بررسی امکان‌پذیری، زمان‌بندی و نمایش تاریخچه تغییرات |
| **مرحله ۷** | پیاده‌سازی اجرای روزانه، ثبت نتیجه، بازطراحی و پیشرفت (`TodayScreen`, `FocusTimerScreen`, `OutcomeFlowScreen`, `ProgressScreen`) + تست نهایی End-to-End تمام فلوها | تایید `tsc --noEmit`، پاس شدن تمام تست‌ها و بررسی کامل چرخه هدف ← قدم ← اجرا ← مانع اختیاری ← بازطراحی با تأیید صریح ← تاریخچه ← پیشرفت |

---

> **وضعیت فعلی:** این برنامه آماده بررسی و تأیید شماست. پس از تأیید، پیاده‌سازی از **مرحله ۱** آغاز می‌شود و هر مرحله پس از پیاده‌سازی به‌صورت مستقل آزمایش خواهد شد.
