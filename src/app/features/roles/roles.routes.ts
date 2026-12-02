import { Routes } from '@angular/router';
export const routes: Routes = [
  { path: '', loadComponent: () => import('./roles-page').then((m) => m.RolesPage) },
];
