import { Routes } from '@angular/router';
import { permissionGuard } from '../../core/guards/auth.guard';

export const adminDestinations = [
  { path: 'user-info', title: 'پروفایل کاربران', icon: 'pi-id-card', permission: 'Users.Read' },
  {
    path: 'profile-options',
    title: 'تنظیمات پروفایل',
    icon: 'pi-sliders-h',
    permission: 'Users.Read',
  },
  {
    path: 'appointment-places',
    title: 'مکان‌های ملاقات',
    icon: 'pi-map-marker',
    permission: 'AppointmentPlaces.Read',
  },
  { path: 'advantages', title: 'امکانات مکان‌ها', icon: 'pi-list', permission: 'Advantages.Read' },
  {
    path: 'advertising-plans',
    title: 'پلن‌های تبلیغاتی',
    icon: 'pi-megaphone',
    permission: 'AdvertisingPlans.Read',
  },
] as const;

export const adminResourceRoutes: Routes = [
  ...adminDestinations,
  { path: 'selection-rules', permission: 'Users.Read' },
].map(({ path, permission }) => ({
  path,
  canActivate: [permissionGuard],
  data: { permission, resource: path },
  loadComponent: () => import('./admin-resource-page').then((module) => module.AdminResourcePage),
}));
