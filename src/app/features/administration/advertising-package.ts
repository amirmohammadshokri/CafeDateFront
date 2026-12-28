import { Draft, displayDateTime, localDateTime, stringValue, tehranDateToUtc } from './admin-fields';

export const advertisingTypes = [
  { value: 1, label: 'بوست — مدت از زمان فعال‌سازی' },
  { value: 2, label: 'پروموشن — بازهٔ شروع و پایان مشخص' },
];
export const advertisingRanking = [
  { value: 1, label: 'چرخشی (پیشنهادی)' },
  { value: 2, label: 'افت زمانی — تبلیغ تازه‌تر امتیاز بیشتری دارد' },
];
export const advertisingTemplates = [
  { id: 'boost-short', title: 'بوست سریع ۳ساعته' },
  { id: 'boost-day', title: 'بوست روزانه' },
  { id: 'promotion-week', title: 'پروموشن هفتگی' },
  { id: 'promotion-event', title: 'پروموشن مناسبتی' },
];

export function advertisingTemplate(id: string, now = new Date()): Draft {
  const campaign = id.startsWith('promotion-');
  const days = id === 'promotion-week' ? 7 : 3;
  const title = advertisingTemplates.find(item => item.id === id)?.title ?? '';
  return {
    title, type: campaign ? 2 : 1, rankingStrategy: 1, priority: 0,
    description: campaign
      ? 'مکان شما در بازهٔ تعیین‌شده، به‌صورت چرخشی در فهرست مکان‌های مرتبط نمایش داده می‌شود.'
      : 'فرصت بیشتر برای دیده‌شدن مکان شما در فهرست مکان‌های مرتبط؛ نمایش به‌صورت چرخشی میان تبلیغ‌دهندگان انجام می‌شود.',
    durationInMinutes: campaign ? null : id === 'boost-day' ? 1440 : 180,
    startDate: campaign ? localDateTime(now.toISOString()) : '',
    endDate: campaign ? localDateTime(new Date(now.getTime() + days * 86400000).toISOString()) : '',
    saleStartDate: campaign ? localDateTime(now.toISOString()) : '',
    saleEndDate: campaign ? localDateTime(new Date(now.getTime() + days * 86400000).toISOString()) : '',
  };
}

export function advertisingPreview(draft: Draft) {
  const campaign = draft['type'] === 2;
  const minutes = Number(draft['durationInMinutes']);
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  const duration = minutes > 0 ? [hours ? hours.toLocaleString('fa-IR') + ' ساعت' : '', rest ? rest.toLocaleString('fa-IR') + ' دقیقه' : ''].filter(Boolean).join(' و ') : 'مدت را وارد کنید';
  const start = stringValue(draft['startDate']);
  const end = stringValue(draft['endDate']);
  const price = draft['price'] === null || draft['price'] === '' || !Number.isFinite(Number(draft['price']))
    ? 'قیمت را وارد کنید' : Number(draft['price']) === 0 ? 'رایگان' : Number(draft['price']).toLocaleString('fa-IR') + ' تومان';
  return {
    title: stringValue(draft['title']).trim() || (campaign ? 'پروموشن مکان' : 'بوست مکان'),
    type: campaign ? 'پروموشن' : 'بوست', price,
    description: stringValue(draft['description']).trim() || (campaign ? 'حضور تبلیغاتی مکان در یک بازهٔ برنامه‌ریزی‌شده.' : 'فرصت بیشتر برای دیده‌شدن مکان در یک بازهٔ کوتاه.'),
    timing: campaign ? (start && end ? 'از ' + displayDateTime(tehranDateToUtc(start)) + ' تا ' + displayDateTime(tehranDateToUtc(end)) : 'تاریخ شروع و پایان را وارد کنید.') : duration,
    activation: campaign ? 'نمایش در بازهٔ تعیین‌شده و پس از فعال‌سازی انجام می‌شود.' : 'مدت بسته از زمان فعال‌سازی محاسبه می‌شود.',
    ranking: draft['rankingStrategy'] === 2 ? 'تبلیغ تازه‌تر امتیاز بیشتری دارد؛ امتیاز با گذشت زمان کاهش می‌یابد.' : 'ترتیب مکان‌های تبلیغاتی در بازه‌های پنج‌دقیقه‌ای جابه‌جا می‌شود؛ جایگاه اول دائمی تضمین نمی‌شود.',
  };
}
