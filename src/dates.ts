// Date helpers. All dates are local-time strings ("YYYY-MM-DD", "HH:MM")
// so a dose confirmed at 23:30 never slips into the next day via UTC.
import type { Lang } from './types';

const pad = (n: number) => String(n).padStart(2, '0');

export function dateKey(d: Date = new Date()): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function parseDateKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/** Local Date for a date key + "HH:MM". */
export function toDate(key: string, time: string): Date {
  const d = parseDateKey(key);
  const [h, m] = time.split(':').map(Number);
  d.setHours(h, m, 0, 0);
  return d;
}

export function addDays(key: string, days: number): string {
  const d = parseDateKey(key);
  d.setDate(d.getDate() + days);
  return dateKey(d);
}

export function nowTime(d: Date = new Date()): string {
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function isValidDateKey(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  return dateKey(parseDateKey(s)) === s;
}

/** Accepts "8:00", "08:00" or "8" and returns "08:00", or null. */
export function normalizeTime(s: string): string | null {
  const m = s.trim().match(/^(\d{1,2})(?::(\d{2}))?$/);
  if (!m) return null;
  const h = Number(m[1]);
  const min = m[2] ? Number(m[2]) : 0;
  if (h > 23 || min > 59) return null;
  return `${pad(h)}:${pad(min)}`;
}

const NAMES = {
  ar: {
    days: ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'],
    months: ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'],
    today: 'اليوم', tomorrow: 'غداً', yesterday: 'أمس', am: 'ص', pm: 'م', comma: '،',
  },
  en: {
    days: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    months: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
    today: 'Today', tomorrow: 'Tomorrow', yesterday: 'Yesterday', am: 'AM', pm: 'PM', comma: ',',
  },
};

export function formatDate(key: string, lang: Lang, withDay = true): string {
  const n = NAMES[lang];
  const d = parseDateKey(key);
  const base =
    lang === 'ar'
      ? `${d.getDate()} ${n.months[d.getMonth()]} ${d.getFullYear()}`
      : `${n.months[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
  return withDay ? `${n.days[d.getDay()]}${n.comma} ${base}` : base;
}

/** Today / Tomorrow / Yesterday, or the full date. */
export function relativeDay(key: string, lang: Lang): string {
  const n = NAMES[lang];
  const today = dateKey();
  if (key === today) return n.today;
  if (key === addDays(today, 1)) return n.tomorrow;
  if (key === addDays(today, -1)) return n.yesterday;
  return formatDate(key, lang);
}

/** "08:30" -> "8:30 AM" / "8:30 ص" */
export function formatTime(t: string, lang: Lang): string {
  const [h, m] = t.split(':').map(Number);
  const n = NAMES[lang];
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${pad(m)} ${h < 12 ? n.am : n.pm}`;
}

export function formatTimestamp(iso: string, lang: Lang): string {
  const d = new Date(iso);
  return `${relativeDay(dateKey(d), lang)} ${formatTime(nowTime(d), lang)}`;
}

/** Saturday-based week start, as is common in Arab countries. */
export function weekStart(key: string = dateKey()): string {
  const d = parseDateKey(key);
  const offset = (d.getDay() + 1) % 7; // Sat=0 … Fri=6
  return addDays(key, -offset);
}

/** Whole weeks since a fixed epoch Saturday; stable across years. */
export function weekIndex(key: string = dateKey()): number {
  const epoch = parseDateKey('2000-01-01'); // a Saturday
  const ws = parseDateKey(weekStart(key));
  return Math.round((ws.getTime() - epoch.getTime()) / (7 * 86400000));
}
