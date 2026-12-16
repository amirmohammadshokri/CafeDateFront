const dayInMs = 86_400_000;
const persian = new Intl.DateTimeFormat('en-u-ca-persian-nu-latn', {
  timeZone: 'UTC',
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
});
const label = new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
  timeZone: 'UTC',
  year: 'numeric',
  month: 'long',
  day: 'numeric',
});
const tehran = new Intl.DateTimeFormat('en-CA', {
  calendar: 'gregory',
  numberingSystem: 'latn',
  timeZone: 'Asia/Tehran',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});
const months = [
  'فروردین',
  'اردیبهشت',
  'خرداد',
  'تیر',
  'مرداد',
  'شهریور',
  'مهر',
  'آبان',
  'آذر',
  'دی',
  'بهمن',
  'اسفند',
];
const formatNumber = new Intl.NumberFormat('fa-IR', { useGrouping: false });

interface PersianDate {
  year: number;
  month: number;
  day: number;
}
export interface CalendarMonth {
  year: number;
  month: number;
}
export interface CalendarDay {
  iso: string;
  number: string;
  label: string;
  inMonth: boolean;
}

function parts(format: Intl.DateTimeFormat, value: number | Date) {
  return Object.fromEntries(format.formatToParts(value).map(({ type, value }) => [type, value]));
}

function persianDate(stamp: number): PersianDate {
  const value = parts(persian, stamp);
  return { year: Number(value['year']), month: Number(value['month']), day: Number(value['day']) };
}

const pad = (value: number, width = 2) => String(value).padStart(width, '0');
const isoOf = (stamp: number) => new Date(stamp).toISOString().slice(0, 10);
const lastPersianYear = 9377;

function findGregorianStamp(year: number, month: number, day: number): number | null {
  if (year < 1 || year > lastPersianYear || month < 1 || month > 12 || day < 1 || day > 31)
    return null;
  const target = year * 10000 + month * 100 + day;
  // The Iranian year starts around March 20 of Gregorian year + 621.
  let left = Date.UTC(year + 621, 2, 15) / dayInMs;
  let right = Date.UTC(year + 622, 2, 25) / dayInMs;
  while (left <= right) {
    const middle = Math.floor((left + right) / 2);
    const stamp = middle * dayInMs;
    const current = persianDate(stamp);
    const number = current.year * 10000 + current.month * 100 + current.day;
    if (number === target) return stamp;
    if (number < target) left = middle + 1;
    else right = middle - 1;
  }
  return null;
}

export function todayInTehran(now = new Date()): string {
  const value = parts(tehran, now);
  return [value['year'], value['month'], value['day']].join('-');
}

export function formatDateEntry(text: string): string {
  const digits = text
    .replace(/[۰-۹٠-٩]/g, (digit) => String(digit.charCodeAt(0) - (digit >= '۰' ? 0x06f0 : 0x0660)))
    .replace(/\D/g, '')
    .slice(0, 8);
  return [digits.slice(0, 4), digits.slice(4, 6), digits.slice(6)].filter(Boolean).join('/');
}

export function toGregorianDate(text: string): string | null {
  if (!/^\d{4}\/\d{2}\/\d{2}$/.test(text)) return null;
  const [year, month, day] = text.split('/').map(Number);
  const stamp = findGregorianStamp(year, month, day);
  return stamp === null ? null : isoOf(stamp);
}

export function toJalaliDate(iso: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return '';
  const stamp = Date.parse(iso + 'T00:00:00Z');
  if (!Number.isFinite(stamp) || isoOf(stamp) !== iso) return '';
  const date = persianDate(stamp);
  return [pad(date.year, 4), pad(date.month), pad(date.day)].join('/');
}

export function calendarMonth(iso: string): CalendarMonth {
  const date = persianDate(Date.parse(iso + 'T00:00:00Z'));
  return { year: date.year, month: date.month };
}

export function shiftMonth(current: CalendarMonth, by: -1 | 1): CalendarMonth {
  const index = (current.year - 1) * 12 + current.month - 1 + by;
  if (index < 0 || index >= lastPersianYear * 12) return current;
  return { year: Math.floor(index / 12) + 1, month: (index % 12) + 1 };
}

export function calendarTitle({ month, year }: CalendarMonth): string {
  return months[month - 1] + ' ' + formatNumber.format(year);
}

export function calendarDays({ year, month }: CalendarMonth): CalendarDay[] {
  const first = findGregorianStamp(year, month, 1);
  if (first === null) return [];
  const saturday = first - ((new Date(first).getUTCDay() + 1) % 7) * dayInMs;
  return Array.from({ length: 42 }, (_, index) => {
    const stamp = saturday + index * dayInMs;
    const day = persianDate(stamp);
    return {
      iso: isoOf(stamp),
      number: formatNumber.format(day.day),
      label: label.format(stamp),
      inMonth: day.month === month,
    };
  });
}
