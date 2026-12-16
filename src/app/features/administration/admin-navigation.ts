import { Routes } from '@angular/router';
import { managementGuard, ManagementAccess } from '../../core/guards/auth.guard';

interface Destination extends ManagementAccess {
  path: string;
  title: string;
  icon: string;
}

export const usersManagement: Destination = {
  path: 'users',
  title: 'حساب‌های کاربری',
  icon: 'pi-users',
  permissionGroup: 'Users',
  actions: ['Create', 'Update', 'Delete', 'ResetPassword'],
};
export const rolesManagement: Destination = {
  path: 'roles',
  title: 'نقش‌ها و دسترسی‌ها',
  icon: 'pi-shield',
  permissionGroup: 'Roles',
  actions: ['Create', 'Update', 'Delete'],
};

const userResources: Destination[] = [
  {
    path: 'user-info',
    title: 'پروفایل کاربران',
    icon: 'pi-id-card',
    permissionGroup: 'Users',
    actions: ['Update', 'Delete'],
  },
  {
    path: 'profile-options',
    title: 'تنظیمات پروفایل',
    icon: 'pi-sliders-h',
    permissionGroup: 'Users',
    actions: ['Create', 'Update'],
  },
];

const appointmentPlaceResources: Destination[] = [
  {
    path: 'appointment-places',
    title: 'فهرست مکان‌های ملاقات',
    icon: 'pi-map-marker',
    permissionGroup: 'AppointmentPlaces',
    actions: ['Update', 'Delete'],
  },
  {
    path: 'advantages',
    title: 'امکانات مکان‌ها',
    icon: 'pi-list',
    permissionGroup: 'Advantages',
    actions: ['Create', 'Update', 'Delete'],
  },
];

const advertisingPlans: Destination = {
  path: 'advertising-plans',
  title: 'پلن‌های تبلیغات مکان‌ها',
  icon: 'pi-megaphone',
  permissionGroup: 'AdvertisingPlans',
  actions: ['Create', 'Update'],
};
const features: Destination = {
  path: 'features',
  title: 'قابلیت‌های اپلیکیشن',
  icon: 'pi-sliders-h',
  permissionGroup: 'Features',
  actions: ['Update'],
};
const boostPackages: Destination = {
  path: 'boost-packages',
  title: 'بسته‌های بوست پروفایل',
  icon: 'pi-box',
  permissionGroup: 'BoostPackages',
  actions: ['Create', 'Update', 'Delete'],
};

const subscriptionPlans: Destination = {
  path: 'subscription-plans',
  title: 'پلن‌های اشتراک',
  icon: 'pi-credit-card',
  permissionGroup: 'SubscriptionPlans',
  actions: ['Update'],
};
const boostSettings: Destination = {
  path: 'boost-settings',
  title: 'مدت بوست پروفایل',
  icon: 'pi-clock',
  permissionGroup: 'BoostSettings',
  actions: ['Update'],
};
const selectionRules: ManagementAccess & { path: string } = {
  path: 'selection-rules',
  permissionGroup: 'Users',
  actions: ['Update'],
};

export const adminGroups = [
  { title: 'کاربران اپلیکیشن', destinations: [...userResources, subscriptionPlans, features] },
  { title: 'مکان‌های ملاقات (Appointment Place)', destinations: appointmentPlaceResources },
  { title: 'تبلیغات کاربران اپلیکیشن', destinations: [boostPackages, boostSettings] },
  { title: 'تبلیغات مکان‌ها', destinations: [advertisingPlans] },
  { title: 'دسترسی‌های مدیریتی', destinations: [usersManagement, rolesManagement] },
];
export const adminDestinations = adminGroups.flatMap((group) => group.destinations);

export const adminResourceRoutes: Routes = [
  ...[
    ...userResources,
    ...appointmentPlaceResources,
    advertisingPlans,
    features,
    boostPackages,
    selectionRules,
  ].map((management) => ({
    path: management.path,
    canActivate: [managementGuard],
    data: { management, resource: management.path },
    loadComponent: () => import('./admin-resource-page').then((module) => module.AdminResourcePage),
  })),
  {
    path: subscriptionPlans.path,
    canActivate: [managementGuard],
    data: { management: subscriptionPlans },
    loadComponent: () =>
      import('./subscription-plans-page').then((module) => module.SubscriptionPlansPage),
  },
  {
    path: boostSettings.path,
    canActivate: [managementGuard],
    data: { management: boostSettings },
    loadComponent: () => import('./boost-settings-page').then((module) => module.BoostSettingsPage),
  },
];
