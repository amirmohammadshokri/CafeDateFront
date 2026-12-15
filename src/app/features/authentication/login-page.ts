import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { finalize } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { applyApiError } from '../../shared/models/api-error';
import { FieldError } from '../../shared/components/field-error';
@Component({
  selector: 'app-login-page',
  imports: [ReactiveFormsModule, ButtonModule, InputTextModule, FieldError],
  templateUrl: './login-page.html',
})
export class LoginPage {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly passwordChanged = this.route.snapshot.queryParamMap.get('passwordChanged') === 'true';
  readonly form = this.fb.nonNullable.group({
    userName: ['', [Validators.required, Validators.maxLength(256)]],
    password: ['', [Validators.required, Validators.maxLength(256)]],
    twoFactorCode: [''],
  });
  submit(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.busy()) {
      return;
    }
    this.busy.set(true);
    this.error.set('');
    const value = this.form.getRawValue();
    this.auth
      .login({ ...value, twoFactorCode: value.twoFactorCode || null })
      .pipe(finalize(() => this.busy.set(false)))
      .subscribe({
        next: () => {
          const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
          void this.router.navigateByUrl(
            returnUrl?.startsWith('/') &&
              !returnUrl.startsWith('//') &&
              !returnUrl.startsWith('/login')
              ? returnUrl
              : '/dashboard',
          );
        },
        error: (error) => this.error.set(applyApiError(error, this.form)),
      });
  }
}
