import { inject } from '@angular/core';
import { RedirectFunction, Router, Routes } from '@angular/router';
import { map } from 'rxjs';
import { AuthService } from './core/auth/auth.service';
import { authGuard, canManage, managementGuard } from './core/guards/auth.guard';
import { adminDestinations, adminResourceRoutes, rolesManagement, usersManagement } from './features/administration/admin-navigation';

const managementHome: RedirectFunction = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  return auth.restore().pipe(map((user) => {
    if (!user) return router.createUrlTree(['/login']);
    const destination = adminDestinations.find((item) =>
      canManage(item, (permission) => user.permissions.includes(permission)),
    );
    return router.createUrlTree(['/', destination?.path ?? 'account']);
  }));
};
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
      { path: '', pathMatch: 'full', redirectTo: managementHome },
      { path: 'dashboard', pathMatch: 'full', redirectTo: managementHome },
      {
        path: 'users',
        canActivate: [managementGuard],
        data: { management: usersManagement },
        loadChildren: () => import('./features/users/users.routes').then((m) => m.routes),
      },
      {
        path: 'roles',
        canActivate: [managementGuard],
        data: { management: rolesManagement },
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
