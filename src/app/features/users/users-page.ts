import { ActivatedRoute } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { API } from '../../core/configuration/api';
import { Page } from '../../shared/models/page';
import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  Subject,
  EMPTY,
  catchError,
  debounceTime,
  distinctUntilChanged,
  finalize,
  switchMap,
} from 'rxjs';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { TableModule } from 'primeng/table';
import { PaginatorModule, PaginatorState } from 'primeng/paginator';
import { BaseModal } from '../../shared/components/base-modal';
import { FormActions } from '../../shared/components/form-actions';
import { MultiSelectModule } from 'primeng/multiselect';
import { SessionStore } from '../../core/auth/session.store';
import { FieldError } from '../../shared/components/field-error';
import { applyApiError } from '../../shared/models/api-error';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import { AccountStatusBadge } from '../../shared/components/account-status-badge';
import { UserViewModel } from './models/user';
import { PasswordForm } from '../account/password-form';
import { UsersApi } from './services/users-api';
import { RolesApi } from '../roles/services/roles-api';
interface SubscriptionHistoryRow {
  publicId: string; planCode: number; period: number | null; status: number; versionNumber: number;
  createdAt: string; startedAt: string | null; expiresAt: string | null; paidAmount: number | null;
}

@Component({
  selector: 'app-users-page',
  imports: [
    ReactiveFormsModule,
    DecimalPipe,
    ButtonModule,
    InputTextModule,
    TableModule,
    PaginatorModule,
    BaseModal,
    FormActions,
    MultiSelectModule,
    ToggleSwitchModule,
    AccountStatusBadge,
    FieldError,
    PasswordForm,
  ],
  templateUrl: './users-page.html',
})
export class UsersPage implements OnInit {
  private readonly route=inject(ActivatedRoute);
  readonly scope=this.route.snapshot.data['accountScope']??'staff';
  readonly pageTitle=this.scope==='staff'?'کارکنان سایت':this.scope==='owners'?'صاحبان مکان':'کاربران اپلیکیشن';
  private readonly http = inject(HttpClient);
  readonly history = signal<SubscriptionHistoryRow[]>([]);
  readonly historyLoading = signal(false);
  readonly historyError = signal('');
  readonly historyTotal = signal(0);
  historyUser: UserViewModel | null = null;
  historySkip = 0;
  subscriptionHistory(user: UserViewModel, skip = 0): void {
    if (!this.session.has('UserSubscriptions.Read') || this.historyLoading()) return;
    this.historyUser = user; this.historySkip = skip;
    this.history.set([]); this.historyError.set(''); this.historyLoading.set(true);
    this.http.get<Page<SubscriptionHistoryRow>>(`${API}/admin/users/${encodeURIComponent(user.publicId)}/subscriptions`, {params: {skip, take: 20}})
      .pipe(finalize(() => this.historyLoading.set(false)), takeUntilDestroyed(this.destroy))
      .subscribe({next: page => {this.history.set(page.items); this.historyTotal.set(page.totalCount);}, error: err => this.historyError.set(applyApiError(err))});
  }
  historyDate(value: string | null): string {
    return value ? new Intl.DateTimeFormat('fa-IR', {dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Tehran'}).format(new Date(value)) : '—';
  }
  historyPlan(code: number): string { return ({1:'رایگان', 2:'پلاس', 3:'پرو'} as Record<number,string>)[code] ?? 'نامشخص'; }
  historyStatus(code: number): string { return ({1:'در انتظار',2:'فعال',3:'متوقف',4:'منقضی',5:'ارتقایافته'} as Record<number,string>)[code] ?? 'نامشخص'; }
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(UsersApi);
  private readonly rolesApi = inject(RolesApi);
  private readonly destroy = inject(DestroyRef);
  readonly session = inject(SessionStore);
  readonly items = signal<UserViewModel[]>([]);
  readonly total = signal(0);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly error = signal('');
  readonly formError = signal('');
  readonly success = signal('');
  readonly roleOptions = signal<{ label: string; value: string }[]>([]);
  readonly searches = new Subject<string>();
  private readonly requests = new Subject<void>();
  skip = 0;
  take = 20;
  search = '';
  dialogVisible = false;
  editing: UserViewModel | null = null;
  deleteVisible = false;
  deleting: UserViewModel | null = null;
  passwordTarget: UserViewModel | null = null;
  readonly passwordBusy = signal(false);

  canResetPassword(user: UserViewModel): boolean {
    return (
      this.session.has('Users.ResetPassword') &&
      (this.session.user()?.roles.some((role) => role.toLowerCase() === 'admin') ?? false) &&
      user.publicId !== this.session.user()?.publicId
    );
  }

  canDelete(user: UserViewModel): boolean {
    return (
      this.session.has('Users.Delete') &&
      user.publicId !== this.session.user()?.publicId &&
      !user.roles.some((role) => role.toLowerCase() === 'admin')
    );
  }
  confirmDelete(user: UserViewModel): void {
    if (!this.canDelete(user)) {
      return;
    }
    this.deleting = user;
    this.formError.set('');
    this.deleteVisible = true;
  }
  remove(): void {
    if (!this.deleting || this.saving() || !this.canDelete(this.deleting)) {
      return;
    }
    this.saving.set(true);
    this.formError.set('');
    this.api
      .delete(this.deleting)
      .pipe(
        finalize(() => this.saving.set(false)),
        takeUntilDestroyed(this.destroy),
      )
      .subscribe({
        next: () => {
          this.deleteVisible = false;
          this.deleting = null;
          this.success.set('کاربر با موفقیت حذف شد.');
          if (this.items().length === 1 && this.skip > 0) {
            this.skip = Math.max(0, this.skip - this.take);
          }
          this.load();
        },
        error: (error) => this.formError.set(applyApiError(error)),
      });
  }
  passwordReset(): void {
    this.passwordTarget = null;
    this.success.set('رمز کاربر تغییر کرد و نشست‌های قبلی او نامعتبر شدند.');
  }
  readonly form = this.fb.nonNullable.group({
    userName: [
      '',
      [Validators.required, Validators.maxLength(64), Validators.pattern('^[a-zA-Z0-9_.-]+$')],
    ],
    email: ['', [Validators.email, Validators.maxLength(256)]],
    phoneNumber: ['', Validators.maxLength(30)],
    isActive: [true],
    roles: this.fb.nonNullable.control<string[]>([]),
    password: ['', Validators.maxLength(128)],
  });
  constructor() {
    this.requests
      .pipe(
        switchMap(() => {
          this.loading.set(true);
          this.error.set('');
          return this.api.list(this.search, this.skip, this.take, this.scope).pipe(
            catchError((error) => {
              this.error.set(applyApiError(error));
              return EMPTY;
            }),
            finalize(() => this.loading.set(false)),
          );
        }),
        takeUntilDestroyed(this.destroy),
      )
      .subscribe((page) => {
        this.items.set(page.items);
        this.total.set(page.totalCount);
      });
    this.searches
      .pipe(debounceTime(300), distinctUntilChanged(), takeUntilDestroyed(this.destroy))
      .subscribe((search) => {
        this.search = search;
        this.skip = 0;
        this.load();
      });
  }
  ngOnInit(): void {
    this.load();
  }
  load(): void {
    this.requests.next();
  }
  page(event: PaginatorState): void {
    this.skip = event.first ?? 0;
    this.take = event.rows ?? 20;
    this.load();
  }
  open(user: UserViewModel | null): void {
    this.editing = user;
    this.formError.set('');
    this.success.set('');
    this.form.reset({
      userName: user?.userName ?? '',
      email: user?.email ?? '',
      phoneNumber: user?.phoneNumber ?? '',
      isActive: user?.isActive ?? true,
      roles: user?.roles ?? [],
      password: '',
    });
    this.form.controls.password.setValidators(
      user
        ? [Validators.maxLength(128)]
        : [Validators.required, Validators.minLength(12), Validators.maxLength(128)],
    );
    this.form.controls.password.updateValueAndValidity();
    this.dialogVisible = true;
    if (this.session.has('Roles.Read')) {
      this.loadRoleOptions();
    } else {
      this.roleOptions.set(
        (user?.roles ?? []).map((name, index) => ({
          label: user?.roleDisplayNames?.[index] || name,
          value: name,
        })),
      );
    }
  }
  loadRoleOptions(search = ''): void {
    if (!this.session.has('Roles.Read')) {
      return;
    }
    this.rolesApi
      .list(search, 0, 100)
      .pipe(takeUntilDestroyed(this.destroy))
      .subscribe({
        next: (page) => {
          const names = Array.from(
            new Set([...page.items.map((role) => role.name), ...this.form.controls.roles.value]),
          );
          const labels = new Map(page.items.map((role) => [role.name, role.displayName]));
          this.roleOptions.set(
            names.map((name) => ({
              label:
                labels.get(name) ||
                this.roleOptions().find((item) => item.value === name)?.label ||
                name,
              value: name,
            })),
          );
        },
        error: (error) => this.formError.set(applyApiError(error)),
      });
  }
  save(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.saving()) {
      return;
    }
    this.saving.set(true);
    this.formError.set('');
    const value = this.form.getRawValue();
    const input = {
      ...value,
      email: value.email.trim() || null,
      phoneNumber: value.phoneNumber.trim() || null,
      password: this.editing ? null : value.password,
      version: this.editing?.version ?? null,
    };
    this.api
      .save(this.editing?.publicId ?? null, input)
      .pipe(
        finalize(() => this.saving.set(false)),
        takeUntilDestroyed(this.destroy),
      )
      .subscribe({
        next: () => {
          this.dialogVisible = false;
          this.success.set(this.editing ? 'تغییرات کاربر ذخیره شد.' : 'کاربر جدید ایجاد شد.');
          this.load();
        },
        error: (error) => this.formError.set(applyApiError(error, this.form)),
      });
  }
}
