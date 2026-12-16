import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map } from 'rxjs';
import { AuthService } from '../auth/auth.service';
export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  return auth
    .restore()
    .pipe(
      map((user) =>
        user ? true : router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } }),
      ),
    );
};
export interface ManagementAccess {
  permissionGroup: string;
  actions: readonly string[];
}

export function canManage(access: ManagementAccess, has: (permission: string) => boolean) {
  return (
    has(access.permissionGroup + '.Read') &&
    access.actions.some((action) => has(access.permissionGroup + '.' + action))
  );
}

export const managementGuard: CanActivateFn = (route) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  return auth
    .restore()
    .pipe(
      map((user) =>
        user && canManage(route.data['management'], (permission) => user.permissions.includes(permission))
          ? true
          : router.createUrlTree(['/forbidden']),
      ),
    );
};
