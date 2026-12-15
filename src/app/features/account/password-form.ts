import { Component, DestroyRef, inject, input, output, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { FormActions } from '../../shared/components/form-actions';
import { InputTextModule } from 'primeng/inputtext';
import { Router } from '@angular/router';
import { AccountApi } from './services/account-api';
import { SessionStore } from '../../core/auth/session.store';
import { FieldError } from '../../shared/components/field-error';
import { applyApiError } from '../../shared/models/api-error';

@Component({
  selector: 'app-password-form',
  imports: [ReactiveFormsModule, FormActions, InputTextModule, FieldError],
  templateUrl: './password-form.html',
})
export class PasswordForm {
  readonly targetUser = input<{ publicId: string; userName: string } | null>(null);
  readonly completed = output<void>();
  readonly busyChange = output<boolean>();
  readonly busy = signal(false);
  readonly error = signal('');
  readonly showPasswords = signal(false);
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(AccountApi);
  private readonly session = inject(SessionStore);
  private readonly router = inject(Router);
  private readonly destroy = inject(DestroyRef);
  readonly form = this.fb.nonNullable.group({
    currentPassword: ['', [Validators.required, Validators.maxLength(128)]],
    newPassword: ['', [Validators.required, Validators.minLength(12), Validators.maxLength(128)]],
    confirmPassword: ['', Validators.required],
    twoFactorCode: ['', Validators.maxLength(20)],
  });

  submit(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.busy()) {
      return;
    }
    const value = this.form.getRawValue();
    this.error.set('');
    if (value.newPassword !== value.confirmPassword) {
      this.error.set('رمز جدید و تکرار آن یکسان نیستند.');
      return;
    }
    if (
      !/[A-Z]/.test(value.newPassword) ||
      !/[a-z]/.test(value.newPassword) ||
      !/[0-9]/.test(value.newPassword) ||
      !/[^a-zA-Z0-9]/.test(value.newPassword)
    ) {
      this.error.set('رمز جدید باید شامل حروف بزرگ و کوچک انگلیسی، عدد و نشانه باشد.');
      return;
    }
    if (value.newPassword === value.currentPassword) {
      this.error.set('رمز جدید باید با رمز فعلی متفاوت باشد.');
      return;
    }
    this.busy.set(true);
    this.busyChange.emit(true);
    const input = {
      currentPassword: value.currentPassword,
      newPassword: value.newPassword,
      twoFactorCode: value.twoFactorCode || null,
    };
    const target = this.targetUser();
    const request = target
      ? this.api.resetUserPassword(target.publicId, input)
      : this.api.changePassword(input);
    request
      .pipe(
        finalize(() => {
          this.busy.set(false);
          this.busyChange.emit(false);
        }),
        takeUntilDestroyed(this.destroy),
      )
      .subscribe({
        next: () => {
          this.form.reset();
          this.showPasswords.set(false);
          if (target) {
            this.completed.emit();
          } else {
            this.session.clear();
            void this.router.navigate(['/login'], { queryParams: { passwordChanged: true } });
          }
        },
        error: (error) => {
          this.error.set(applyApiError(error, this.form));
          this.form.controls.currentPassword.reset();
          this.form.controls.twoFactorCode.reset();
        },
      });
  }
}
