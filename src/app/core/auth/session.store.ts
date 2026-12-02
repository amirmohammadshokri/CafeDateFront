import { Injectable, signal } from '@angular/core';
export interface CurrentUser {
  publicId: string;
  userName: string;
  roles: string[];
  permissions: string[];
}
@Injectable({ providedIn: 'root' })
export class SessionStore {
  readonly user = signal<CurrentUser | null>(null);
  csrfToken: string | null = null;
  has(permission: string): boolean {
    return this.user()?.permissions.includes(permission) ?? false;
  }
  clear(): void {
    this.user.set(null);
    this.csrfToken = null;
  }
}
