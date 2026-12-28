import { Component, DestroyRef, inject, input, OnInit, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule, NgForm } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { finalize, forkJoin, Observable } from 'rxjs';
import { BaseModal } from '../../shared/components/base-modal';
import { FormActions } from '../../shared/components/form-actions';
import { JalaliDatePicker } from '../../shared/components/jalali-date-picker';
import { todayInTehran } from '../../shared/components/jalali-calendar';
import { applyApiError } from '../../shared/models/api-error';
import { AdminData, PlaceOffer, PlaceSchedule } from './admin-data';

@Component({
  selector: 'app-place-settings-panel',
  imports: [FormsModule, ButtonModule, BaseModal, FormActions, JalaliDatePicker],
  templateUrl: './place-settings-panel.html',
  styleUrls: ['./admin-resource-page.scss', './place-settings-panel.scss'],
})
export class PlaceSettingsPanel implements OnInit {
  private readonly api = inject(AdminData);
  private readonly destroy = inject(DestroyRef);
  readonly placeId = input.required<string>();
  readonly placeTitle = input.required<string>();
  readonly canUpdate = input(false);
  readonly closed = output<void>();
  readonly loading = signal(false);
  readonly ready = signal(false);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly success = signal('');
  readonly offers = signal<PlaceOffer[]>([]);
  readonly today = todayInTehran();
  readonly days = [
    { value: 6, title: 'شنبه' }, { value: 0, title: 'یکشنبه' },
    { value: 1, title: 'دوشنبه' }, { value: 2, title: 'سه‌شنبه' },
    { value: 3, title: 'چهارشنبه' }, { value: 4, title: 'پنجشنبه' }, { value: 5, title: 'جمعه' },
  ];
  schedule: PlaceSchedule = { weeklyClosedDays: [], dateOverrides: [] };
  editing: PlaceOffer | null = null;
  title = '';
  description = '';
  visitNumber: number | null = null;

  ngOnInit() { this.load(); }
  load() {
    if (this.busy() || this.loading()) return;
    this.loading.set(true);
    this.ready.set(false);
    this.error.set('');
    forkJoin({ offers: this.api.placeOffers(this.placeId()), schedule: this.api.placeSchedule(this.placeId()) })
      .pipe(finalize(() => this.loading.set(false)), takeUntilDestroyed(this.destroy))
      .subscribe({ next: data => { this.offers.set(data.offers.offers); this.schedule = data.schedule; this.ready.set(true); },
        error: err => this.error.set(applyApiError(err)) });
  }
  edit(offer: PlaceOffer | null) {
    if (this.busy()) return;
    this.editing = offer;
    this.title = offer?.title ?? '';
    this.description = offer?.description ?? '';
    this.visitNumber = offer?.visitNumber ?? null;
  }
  saveOffer(form: NgForm) {
    if (!this.canUpdate() || !this.ready() || this.busy() || this.loading()) return;
    if (form.invalid || !this.title.trim() || (this.visitNumber !== null && (!Number.isInteger(this.visitNumber) || this.visitNumber < 1))) {
      form.control.markAllAsTouched();
      this.error.set('عنوان آفر و شماره مراجعه را به‌درستی وارد کنید.'); return;
    }
    this.mutate(this.api.savePlaceOffer(this.placeId(), this.editing?.publicId ?? null,
      { title: this.title.trim(), description: this.description.trim() || null, visitNumber: this.visitNumber }),
      saved => {
        this.offers.update(rows => this.editing ? rows.map(row => row.publicId === saved.publicId ? saved : row) : [...rows, saved]);
        this.edit(null);
        form.resetForm({ title: '', description: '', visitNumber: null });
      });
  }
  toggle(offer: PlaceOffer) {
    if (!this.canUpdate() || !this.ready() || this.busy() || this.loading()) return;
    this.mutate(this.api.togglePlaceOffer(this.placeId(), offer), saved =>
      this.offers.update(rows => rows.map(row => row.publicId === saved.publicId ? saved : row)));
  }
  setDay(day: number, checked: boolean) {
    this.schedule.weeklyClosedDays = checked ? [...this.schedule.weeklyClosedDays, day] : this.schedule.weeklyClosedDays.filter(value => value !== day);
  }
  addDate() { this.schedule.dateOverrides.push({ date: '', isClosed: true }); }
  saveSchedule(form: NgForm) {
    if (!this.canUpdate() || !this.ready() || this.busy() || this.loading()) return;
    const dates = this.schedule.dateOverrides.map(row => row.date);
    if (form.invalid || dates.some(date => !date || date < this.today) || new Set(dates).size !== dates.length) {
      form.control.markAllAsTouched();
      this.error.set('تاریخ‌ها باید امروز یا آینده و بدون تکرار باشند.'); return;
    }
    this.mutate(this.api.savePlaceSchedule(this.placeId(), this.schedule), saved => { this.schedule = saved; });
  }
  private mutate<T>(request: Observable<T>, apply: (saved: T) => void) {
    this.busy.set(true); this.error.set(''); this.success.set('');
    request.pipe(finalize(() => this.busy.set(false)), takeUntilDestroyed(this.destroy))
      .subscribe({ next: saved => { this.busy.set(false); apply(saved); this.success.set('تغییرات ذخیره شد.'); },
        error: err => this.error.set(applyApiError(err)) });
  }
}
