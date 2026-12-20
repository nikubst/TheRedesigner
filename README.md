# Redesigning Steps / بازطراحی قدم‌ها

اپلیکیشن موبایل (React Native + Expo + TypeScript + SQLite + Expo Notifications) برای **تعیین اهداف، طراحی قدم‌های کوچک عملی، اجرا و بازطراحی بدون قضاوت قدم‌های انجام‌نشده** — با کدبیس مشترک و **دو خروجی اپلیکیشن کاملاً مستقل (نسخه فارسی RTL و نسخه انگلیسی LTR)**.

## دو اپلیکیشن مستقل (Independent App Variants)

| ویژگی | نسخه فارسی (`fa`) | نسخه انگلیسی (`en`) |
| :--- | :--- | :--- |
| **نام اپلیکیشن** | `بازطراحی قدم‌ها` | `Redesigning Steps` |
| **جهت چیدمان** | `RTL` (راست‌به‌چپ) | `LTR` (چپ‌به‌راست) |
| **شناسه پکیج (Bundle ID / Package)** | `com.redesigning.fa` | `com.redesigning.en` |
| **دیتابیس محلی SQLite** | `redesigning_fa.db` | `redesigning_en.db` |

## نحوه اجرا

```bash
npm install

# اجرای نسخه فارسی (RTL)
npm run start:fa
# یا روی iOS / Android:
npm run ios:fa
npm run android:fa

# اجرای نسخه انگلیسی (LTR)
npm run start:en
# یا روی iOS / Android:
npm run ios:en
npm run android:en
```

## بررسی کیفیت و تست‌ها

```bash
npm run typecheck
npm test
```

## اصول کلیدی پیاده‌سازی‌شده در MVP
- **۱۰۰٪ محلی و آفلاین:** ذخیره‌سازی با `expo-sqlite` و موتور پیشنهادهای **Rule-based** (بدون وابستگی به سرویس‌های هوش مصنوعی).
- **۳ گزینه ثابت ثبت نتیجه:** `انجام دادم` / `بخشی از آن را انجام دادم` / `نتوانستم انجام دهم` (`I did it` / `I did part of it` / `I couldn’t do it`).
- **شناسایی اختیاری ۱۱ مانع و بازطراحی حداکثر ۳ پیشنهادی** با پروتکل صریح `قبول / ویرایش / رد` (بدون هیچ تغییر خودکار بدون تأیید کاربر).
- **بی‌طرفی عدم پاسخ به یادآوری:** یادآورهای بی‌پاسخ هرگز به عنوان انجام‌نشده ثبت نمی‌شوند و در وضعیت خنثی `awaiting_checkin` باقی می‌مانند.
- **تاریخچه تغییرات (`step_history`) و نمایش پیشرفت بدون قضاوت** (بدون رنگ قرمز تنبیهی و بدون Streak شکننده).
