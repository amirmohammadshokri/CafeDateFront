import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule, NgForm } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { finalize } from 'rxjs';
import { FormActions } from '../../shared/components/form-actions';
import { applyApiError } from '../../shared/models/api-error';
import { AdminData } from './admin-data';

@Component({
  selector: 'app-boost-settings-page',
  imports: [FormsModule, ButtonModule, FormActions],
  styleUrl: './admin-resource-page.scss',
  templateUrl: './boost-settings-page.html',
})
export class BoostSettingsPage {
  private readonly api = inject(AdminData);
  private readonly destroy = inject(DestroyRef);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly error = signal('');
  readonly success = signal('');
  savedDuration: number | null = null;
  duration: number | null = null;

  constructor() {
    this.load();
  }

  load() {
    if (this.loading() || this.saving()) return;
    this.loading.set(true);
    this.error.set('');
    this.api
      .boostDuration()
      .pipe(
        finalize(() => this.loading.set(false)),
        takeUntilDestroyed(this.destroy),
      )
      .subscribe({
        next: (duration) => {
          this.savedDuration = this.duration = duration;
        },
        error: (error) => this.error.set(applyApiError(error)),
      });
  }

  save(form: NgForm) {
    const duration = this.duration;
    if (
      this.loading() ||
      this.saving() ||
      this.savedDuration === null ||
      duration === this.savedDuration
    )
      return;
    if (
      form.invalid ||
      duration === null ||
      !Number.isInteger(duration) ||
      duration < 1 ||
      duration > 525600
    ) {
      form.control.markAllAsTouched();
      this.error.set('مدت بوست باید عدد صحیح بین ۱ تا ۵۲۵٬۶۰۰ دقیقه باشد.');
      return;
    }
    this.saving.set(true);
    this.error.set('');
    this.success.set('');
    this.api
      .saveBoostDuration(duration)
      .pipe(
        finalize(() => this.saving.set(false)),
        takeUntilDestroyed(this.destroy),
      )
      .subscribe({
        next: (saved) => {
          this.savedDuration = this.duration = saved;
          this.success.set('مدت بوست ذخیره شد.');
        },
        error: (error) => this.error.set(applyApiError(error, form.form)),
      });
  }
}
