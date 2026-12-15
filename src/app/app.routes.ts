import { Routes } from '@angular/router';
import { authGuard, permissionGuard } from './core/guards/auth.guard';
import { adminResourceRoutes } from './features/administration/admin-navigation';
export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () => import('./features/authentication/login-page').then((m) => m.LoginPage),
  },
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () => import('./layout/admin-layout/admin-layout').then((m) => m.AdminLayout),
    children: [
      ...adminResourceRoutes,
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      {
        path: 'dashboard',
        loadChildren: () => import('./features/dashboard/dashboard.routes').then((m) => m.routes),
      },
      {
        path: 'users',
        canActivate: [permissionGuard],
        data: { permission: 'Users.Read' },
        loadChildren: () => import('./features/users/users.routes').then((m) => m.routes),
      },
      {
        path: 'roles',
        canActivate: [permissionGuard],
        data: { permission: 'Roles.Read' },
        loadChildren: () => import('./features/roles/roles.routes').then((m) => m.routes),
      },
      {
        path: 'account/password',
        redirectTo: 'account',
        pathMatch: 'full',
      },
      {
        path: 'account',
        loadComponent: () => import('./features/account/account-page').then((m) => m.AccountPage),
      },
      {
        path: 'forbidden',
        loadComponent: () => import('./shared/components/status-page').then((m) => m.StatusPage),
        data: { forbidden: true },
      },
      {
        path: '**',
        loadComponent: () => import('./shared/components/status-page').then((m) => m.StatusPage),
      },
    ],
  },
];
