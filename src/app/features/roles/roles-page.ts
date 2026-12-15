import { Component, DestroyRef, inject, OnInit, signal, computed } from '@angular/core';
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
import { CheckboxModule } from 'primeng/checkbox';
import { SessionStore } from '../../core/auth/session.store';
import { FieldError } from '../../shared/components/field-error';
import { applyApiError } from '../../shared/models/api-error';
import { RoleViewModel, permissionLabels, permissionGroupLabels } from './models/role';
import { RolesApi } from './services/roles-api';
@Component({
  selector: 'app-roles-page',
  imports: [
    ReactiveFormsModule,
    DecimalPipe,
    ButtonModule,
    InputTextModule,
    TableModule,
    PaginatorModule,
    BaseModal,
    FormActions,
    CheckboxModule,
    FieldError,
  ],
  templateUrl: './roles-page.html',
  styleUrl: './roles-page.scss',
})
export class RolesPage implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(RolesApi);
  private readonly destroy = inject(DestroyRef);
  readonly session = inject(SessionStore);
  readonly permissionLabels = permissionLabels;
  readonly items = signal<RoleViewModel[]>([]);
  readonly total = signal(0);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly error = signal('');
  readonly formError = signal('');
  readonly success = signal('');
  readonly permissionsLoading = signal(true);
  readonly permissionsError = signal('');
  readonly permissionOptions = signal<{ label: string; value: string }[]>([]);
  readonly permissionGroups = computed(() => {
    const groups = new Map<string, { label: string; value: string }[]>();
    for (const permission of this.permissionOptions()) {
      const key = permission.value.split('.')[0];
      const items = groups.get(key) ?? [];
      items.push(permission);
      groups.set(key, items);
    }
    return Array.from(groups, ([key, permissions]) => ({
      key,
      label: permissionGroupLabels[key] || key,
      permissions,
    }));
  });
  readonly searches = new Subject<string>();
  private readonly requests = new Subject<void>();
  skip = 0;
  take = 20;
  search = '';
  dialogVisible = false;
  deleteVisible = false;
  editing: RoleViewModel | null = null;
  deleting: RoleViewModel | null = null;
  readonly form = this.fb.nonNullable.group({
    displayName: ['', [Validators.required, Validators.maxLength(100)]],
    name: [
      '',
      [
        Validators.required,
        Validators.maxLength(64),
        Validators.pattern('^[a-zA-Z][a-zA-Z0-9_.-]*$'),
      ],
    ],
    permissions: this.fb.nonNullable.control<string[]>([]),
  });
  constructor() {
    this.requests
      .pipe(
        switchMap(() => {
          this.loading.set(true);
          this.error.set('');
          return this.api.list(this.search, this.skip, this.take).pipe(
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
    this.loadPermissions();
  }
  loadPermissions(): void {
    this.permissionsLoading.set(true);
    this.permissionsError.set('');
    this.api
      .permissions()
      .pipe(
        finalize(() => this.permissionsLoading.set(false)),
        takeUntilDestroyed(this.destroy),
      )
      .subscribe({
        next: (permissions) => {
          this.permissionOptions.set(
            permissions.map((value) => ({ label: permissionLabels[value] || value, value })),
          );
        },
        error: (error) => {
          this.permissionsError.set(applyApiError(error));
        },
      });
  }

  load(): void {
    this.requests.next();
  }
  page(event: PaginatorState): void {
    this.skip = event.first ?? 0;
    this.take = event.rows ?? 20;
    this.load();
  }
  open(role: RoleViewModel | null): void {
    this.editing = role;
    this.formError.set('');
    this.success.set('');
    this.form.reset({
      name: role?.name ?? '',
      displayName: role?.displayName ?? '',
      permissions: role?.permissions ?? [],
    });
    this.dialogVisible = true;
  }
  save(): void {
    this.form.markAllAsTouched();
    if (
      this.form.invalid ||
      this.saving() ||
      this.permissionsLoading() ||
      this.permissionsError()
    ) {
      return;
    }
    this.saving.set(true);
    this.formError.set('');
    this.api
      .save(this.editing?.publicId ?? null, {
        ...this.form.getRawValue(),
        version: this.editing?.version ?? null,
      })
      .pipe(
        finalize(() => this.saving.set(false)),
        takeUntilDestroyed(this.destroy),
      )
      .subscribe({
        next: () => {
          this.dialogVisible = false;
          this.success.set('نقش با موفقیت ذخیره شد.');
          this.load();
        },
        error: (error) => this.formError.set(applyApiError(error, this.form)),
      });
  }
  confirmDelete(role: RoleViewModel): void {
    this.deleting = role;
    this.formError.set('');
    this.deleteVisible = true;
  }
  remove(): void {
    if (!this.deleting || this.saving()) {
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
          this.success.set('نقش حذف شد.');
          if (this.items().length === 1 && this.skip > 0) {
            this.skip = Math.max(0, this.skip - this.take);
          }
          this.load();
        },
        error: (error) => this.formError.set(applyApiError(error)),
      });
  }
}
