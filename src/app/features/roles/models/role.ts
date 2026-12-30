export interface RoleViewModel {
  publicId: string;
  name: string;
  displayName: string;
  permissions: string[];
  version: string;
}
export interface SaveRole {
  name: string;
  displayName: string;
  permissions: string[];
  version: string | null;
}
export const permissionLabels: Record<string, string> = {
  'Users.Read': 'نمایش کاربران',
  'Users.Create': 'ایجاد کاربر',
  'Users.Delete': 'حذف کاربر',
  'Users.Update': 'ویرایش کاربر',
  'Users.ResetPassword': 'تغییر رمز کاربران',
  'Roles.Read': 'نمایش نقش‌ها',
  'Roles.Create': 'ایجاد نقش',
  'Roles.Update': 'ویرایش نقش و مجوزها',
  'Roles.Delete': 'حذف نقش',
  'Advantages.Read': 'نمایش امکانات',
  'Advantages.Create': 'ایجاد امکان',
  'Advantages.Update': 'ویرایش و تغییر وضعیت امکانات',
  'Advantages.Delete': 'حذف امکان',
  'AdvertisingPlans.Read': 'نمایش پلن‌های تبلیغاتی',
  'AdvertisingPlans.Create': 'ایجاد پلن تبلیغاتی',
  'AdvertisingPlans.Update': 'ویرایش و تغییر وضعیت پلن تبلیغاتی',
  'AppointmentPlaces.Read': 'نمایش مکان‌های ملاقات',
  'AppointmentPlaces.Update': 'ویرایش مکان ملاقات',
  'AppointmentPlaces.Delete': 'حذف مکان ملاقات',
  'Features.Read': 'نمایش قابلیت‌ها',
  'Features.Update': 'فعال یا غیرفعال کردن قابلیت‌ها',
  'SubscriptionPlans.Read': 'نمایش پلن‌های اشتراک',
  'SubscriptionPlans.Update': 'مدیریت نسخه و وضعیت پلن اشتراک',
  'UserSubscriptions.Read': 'نمایش تاریخچه اشتراک کاربران',
  'BoostPackages.Read': 'نمایش بسته‌های بوست',
  'BoostPackages.Create': 'ایجاد بسته بوست',
  'BoostPackages.Update': 'ویرایش و تغییر وضعیت بسته بوست',
  'BoostPackages.Delete': 'حذف بسته بوست',
  'BoostSettings.Read': 'نمایش مدت بوست',
  'BoostSettings.Update': 'تغییر مدت بوست',
  'StorageMonitoring.Read': 'نمایش سلامت و حجم ذخیره‌سازی',
  'StorageMonitoring.ListFiles': 'نمایش فهرست فایل‌های ذخیره‌شده',
  'StorageMonitoring.ViewContent': 'مشاهدهٔ محتوای فایل‌ها و پخش صوت چت',
  'GrafanaDashboard.Read': 'مشاهدهٔ داشبورد Grafana',
};

export const permissionGroupLabels: Record<string, string> = {
  Users: 'مدیریت کاربران، پروفایل و تنظیمات پروفایل',
  Roles: 'مدیریت نقش‌ها',
  Advantages: 'امکانات مکان‌ها',
  AdvertisingPlans: 'پلن‌های تبلیغاتی',
  AppointmentPlaces: 'مکان‌های ملاقات',
  Features: 'قابلیت‌های اپلیکیشن',
  SubscriptionPlans: 'پلن‌های اشتراک',
  UserSubscriptions: 'اشتراک کاربران',
  BoostPackages: 'بسته‌های بوست',
  BoostSettings: 'مدت بوست',
  StorageMonitoring: 'پایش ذخیره‌سازی',
  GrafanaDashboard: 'داشبورد Grafana',
};
