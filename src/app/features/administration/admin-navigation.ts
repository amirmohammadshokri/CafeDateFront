import { Routes } from '@angular/router';
import { managementGuard, ManagementAccess } from '../../core/guards/auth.guard';

interface Destination extends ManagementAccess {
  path: string;
  title: string;
  icon: string;
}

export const usersManagement: Destination = {
  path: 'users',
  title: 'کارکنان سایت',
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

const appAccounts: Destination = {path:'app-users',title:'حساب‌های کاربران اپلیکیشن',icon:'pi-users',permissionGroup:'Users',actions:['Read']};
const venueOwners: Destination = {path:'venue-owners',title:'حساب‌های صاحبان مکان',icon:'pi-briefcase',permissionGroup:'Users',actions:['Read']};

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

const venueReviews: Destination = {path:'venue-reviews',title:'بررسی هویت مکان‌ها',icon:'pi-verified',permissionGroup:'VenueReviews',actions:['Read']};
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

const financeResources: Destination[] = [
  {path:'finance', title:'گزارش مالی سایت', icon:'pi-chart-bar', permissionGroup:'Finance', actions:['Read']},
  {path:'finance-users', title:'مالی کاربران اپلیکیشن', icon:'pi-wallet', permissionGroup:'Finance', actions:['Read']},
  {path:'finance-venues', title:'مالی محل‌های قرار', icon:'pi-building', permissionGroup:'Finance', actions:['Read']},
];

const storageMonitoring: Destination = {
  path: 'storage-monitoring',
  title: 'وضعیت ذخیره‌سازی',
  icon: 'pi-database',
  permissionGroup: 'StorageMonitoring',
  actions: ['Read'],
};

const grafanaDashboard: Destination = {
  path: 'grafana-dashboard',
  title: 'داشبورد Grafana',
  icon: 'pi-chart-line',
  permissionGroup: 'GrafanaDashboard',
  actions: ['Read'],
};

export const adminGroups = [
  {title:'مدیریت مالی', destinations:financeResources},
  { title: 'کاربران اپلیکیشن', destinations: [appAccounts, ...userResources, subscriptionPlans, features] },
  { title: 'مکان‌های ملاقات (Appointment Place)', destinations: [venueOwners,venueReviews,...appointmentPlaceResources] },
  { title: 'تبلیغات کاربران اپلیکیشن', destinations: [boostPackages, boostSettings] },
  { title: 'تبلیغات مکان‌ها', destinations: [advertisingPlans] },
  { title: 'پایش سامانه', destinations: [storageMonitoring, grafanaDashboard] },
  { title: 'دسترسی‌های مدیریتی', destinations: [usersManagement, rolesManagement] },
];
export const adminDestinations = adminGroups.flatMap((group) => group.destinations);

export const adminResourceRoutes: Routes = [
  {
    path: grafanaDashboard.path,
    canActivate: [managementGuard],
    data: { management: grafanaDashboard },
    loadComponent: () => import('./grafana-dashboard-page').then((module) => module.GrafanaDashboardPage),
  },
  {
    path: storageMonitoring.path,
    canActivate: [managementGuard],
    data: { management: storageMonitoring },
    loadComponent: () => import('./storage-monitoring-page').then((module) => module.StorageMonitoringPage),
  },
  {path:venueReviews.path,canActivate:[managementGuard],data:{management:venueReviews,operation:venueReviews.path},loadComponent:()=>import('./operations-page').then(m=>m.OperationsPage)},
  ...[appAccounts,venueOwners].map(management=>({path:management.path,canActivate:[managementGuard],data:{management,accountScope:management.path==='app-users'?'app':'owners'},loadComponent:()=>import('../users/users-page').then(m=>m.UsersPage)})),
  ...financeResources.map(management => ({path:management.path, canActivate:[managementGuard], data:{management,operation:management.path}, loadComponent:()=>import('./operations-page').then(m=>m.OperationsPage)})),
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
