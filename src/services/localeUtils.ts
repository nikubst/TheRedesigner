import type { AppVariant } from '../config/appVariant';

const FA_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];

export function formatNumber(value: number | string, variant: AppVariant): string {
  const str = String(value);
  if (variant !== 'fa') return str;
  return str.replace(/\d/g, (d) => FA_DIGITS[Number(d)] ?? d);
}

export function formatMinutes(minutes: number, variant: AppVariant): string {
  const num = formatNumber(minutes, variant);
  return variant === 'fa' ? `${num} دقیقه` : `${num} min`;
}

export function getTodayIsoDate(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function addDaysIso(baseIso: string, days: number): string {
  const date = new Date(`${baseIso}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function formatDisplayDate(isoDate: string | null, variant: AppVariant): string {
  if (!isoDate) {
    return variant === 'fa' ? 'منعطف این هفته' : 'Flexible this week';
  }
  const today = getTodayIsoDate();
  const tomorrow = addDaysIso(today, 1);
  if (isoDate === today) return variant === 'fa' ? 'امروز' : 'Today';
  if (isoDate === tomorrow) return variant === 'fa' ? 'فردا' : 'Tomorrow';
  return formatNumber(isoDate, variant);
}
