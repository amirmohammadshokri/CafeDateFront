import { PersianTimeField } from './persian-time-field';
import {
  Component,
  computed,
  ElementRef,
  forwardRef,
  inject,
  input,
  OnChanges,
  signal,
  viewChild,
} from '@angular/core';
import {
  ControlValueAccessor,
  NG_VALIDATORS,
  NG_VALUE_ACCESSOR,
  ValidationErrors,
  Validator,
} from '@angular/forms';
import {
  calendarDays,
  calendarMonth,
  calendarTitle,
  formatDateEntry,
  shiftMonth,
  todayInTehran,
  toGregorianDate,
  toJalaliDate,
} from './jalali-calendar';

const validTime = /^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/;

@Component({
  selector: 'app-jalali-date-picker',
  imports: [PersianTimeField],
  templateUrl: './jalali-date-picker.html',
  styleUrl: './jalali-date-picker.scss',
  host: { '(document:click)': 'closeOutside($event)' },
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => JalaliDatePicker), multi: true },
    { provide: NG_VALIDATORS, useExisting: forwardRef(() => JalaliDatePicker), multi: true },
  ],
})
export class JalaliDatePicker implements ControlValueAccessor, Validator, OnChanges {
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly dateInput = viewChild.required<ElementRef<HTMLInputElement>>('dateInput');
  private readonly today = signal(todayInTehran());
  readonly inputId = input.required<string>();
  readonly required = input(false);
  readonly withTime = input(false);
  readonly limitToToday = input(false);
  readonly minDate = input('');
  readonly maxDate = input('');

  readonly text = signal('');
  readonly time = signal('00:00:00');
  readonly open = signal(false);
  readonly disabled = signal(false);
  readonly currentDay = computed(() => toGregorianDate(this.text()));
  private readonly month = signal(calendarMonth(this.today()));
  readonly title = computed(() => calendarTitle(this.month()));
  readonly days = computed(() => calendarDays(this.month()));

  private onChange: (value: string) => void = () => {};
  private onTouched: () => void = () => {};
  private onValidatorChange: () => void = () => {};

  writeValue(value: unknown): void {
    const iso = typeof value === 'string' ? value : '';
    this.text.set(toJalaliDate(iso.slice(0, 10)));
    this.time.set(iso.slice(11) || '00:00:00');
    const day = this.currentDay();
    if (day) this.month.set(calendarMonth(day));
  }

  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  registerOnValidatorChange(fn: () => void): void {
    this.onValidatorChange = fn;
  }
  ngOnChanges(): void {
    this.onValidatorChange();
  }

  setDisabledState(disabled: boolean): void {
    this.disabled.set(disabled);
    if (disabled) this.open.set(false);
  }

  validate(): ValidationErrors | null {
    if (!this.text()) return this.required() ? { required: true } : null;
    const day = this.currentDay();
    if (!day) return { invalidDate: true };
    if (this.outOfRange(day)) return { dateRange: true };
    return this.withTime() && !validTime.test(this.time()) ? { invalidTime: true } : null;
  }

  toggleCalendar(): void {
    if (this.open()) this.close();
    else this.openCalendar();
  }

  openCalendar(): void {
    if (this.disabled() || this.open()) return;
    this.today.set(todayInTehran());
    this.month.set(calendarMonth(this.currentDay() ?? this.today()));
    this.open.set(true);
  }

  dateChanged(input: HTMLInputElement): void {
    const formatted = formatDateEntry(input.value);
    if (input.value !== formatted) input.value = formatted;
    this.text.set(formatted);
    this.openCalendar();
    const day = this.currentDay();
    if (day) this.month.set(calendarMonth(day));
    this.publishValue();
  }

  timeChanged(value: string): void {
    this.time.set(value);
    this.publishValue();
  }

  changeMonth(amount: -1 | 1): void {
    this.month.update((value) => shiftMonth(value, amount));
  }

  isToday(day: string): boolean {
    return day === this.today();
  }

  outOfRange(day: string): boolean {
    const min = this.minDate().slice(0, 10);
    const max = this.maxDate().slice(0, 10);
    return (
      (!!min && day < min) || (!!max && day > max) || (this.limitToToday() && day > this.today())
    );
  }

  selectDate(day: string): void {
    if (this.disabled() || this.outOfRange(day)) return;
    this.text.set(toJalaliDate(day));
    this.publishValue();
    this.close();
    this.dateInput().nativeElement.focus();
  }

  closeOutside(event: MouseEvent): void {
    if (
      this.open() &&
      event.target instanceof Node &&
      !this.element.nativeElement.contains(event.target)
    ) {
      this.close();
    }
  }

  closeOnEscape(event: Event): void {
    if (!this.open()) return;
    event.preventDefault();
    event.stopPropagation();
    this.close();
    this.dateInput().nativeElement.focus();
  }

  commitInput(event: Event): void {
    if (!this.open()) return;
    event.preventDefault();
    this.close();
  }

  markTouched(): void {
    this.onTouched();
  }

  private close(): void {
    this.open.set(false);
    this.onTouched();
  }

  private publishValue(): void {
    const day = this.currentDay();
    this.onChange(day === null ? '' : this.withTime() ? day + 'T' + this.time() : day);
  }
}
