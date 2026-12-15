import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AccountStatusBadge } from '../../shared/components/account-status-badge';
import { ButtonModule } from 'primeng/button';
import { SessionStore } from '../../core/auth/session.store';
import { UsersApi } from '../users/services/users-api';
import { RolesApi } from '../roles/services/roles-api';
import { UserViewModel } from '../users/models/user';
import { RoleViewModel } from '../roles/models/role';
import { applyApiError } from '../../shared/models/api-error';

@Component({
  selector: 'app-dashboard-page',
  imports: [RouterLink, DatePipe, DecimalPipe, ButtonModule, AccountStatusBadge],
  templateUrl: './dashboard-page.html',
  styleUrl: './dashboard-page.scss',
})
export class DashboardPage implements OnInit {
  readonly session = inject(SessionStore);
  private readonly usersApi = inject(UsersApi);
  private readonly rolesApi = inject(RolesApi);
  private readonly destroy = inject(DestroyRef);
  readonly users = signal<UserViewModel[]>([]);
  readonly roles = signal<RoleViewModel[]>([]);
  readonly totalUsers = signal<number | null>(null);
  readonly totalRoles = signal<number | null>(null);
  readonly usersLoading = signal(false);
  readonly rolesLoading = signal(false);
  readonly usersError = signal('');
  readonly rolesError = signal('');
  readonly updatedAt = signal<Date | null>(null);

  ngOnInit(): void {
    this.refresh();
  }

  refresh(): void {
    if (this.usersLoading() || this.rolesLoading()) {
      return;
    }
    if (this.session.has('Users.Read')) {
      this.usersLoading.set(true);
      this.usersError.set('');
      this.usersApi
        .list('', 0, 5)
        .pipe(
          finalize(() => this.usersLoading.set(false)),
          takeUntilDestroyed(this.destroy),
        )
        .subscribe({
          next: (page) => {
            this.users.set(page.items);
            this.totalUsers.set(page.totalCount);
            this.updatedAt.set(new Date());
          },
          error: (error) => {
            this.usersError.set(applyApiError(error));
          },
        });
    }
    if (this.session.has('Roles.Read')) {
      this.rolesLoading.set(true);
      this.rolesError.set('');
      this.rolesApi
        .list('', 0, 5)
        .pipe(
          finalize(() => this.rolesLoading.set(false)),
          takeUntilDestroyed(this.destroy),
        )
        .subscribe({
          next: (page) => {
            this.roles.set(page.items);
            this.totalRoles.set(page.totalCount);
            this.updatedAt.set(new Date());
          },
          error: (error) => {
            this.rolesError.set(applyApiError(error));
          },
        });
    }
  }
}
