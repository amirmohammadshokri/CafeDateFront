import { Component, input } from '@angular/core';
import { AbstractControl } from '@angular/forms';
@Component({
  selector: 'app-field-error',
  template: `@if (control()?.invalid && control()?.touched) {
    <small class="field-error" role="alert">{{ message() }}</small>
  }`,
})
export class FieldError {
  readonly control = input<AbstractControl | null>(null);
  message(): string {
    const errors = this.control()?.errors;
    if (errors?.['server']) {
      return errors['server'];
    }
    if (errors?.['required']) {
      return 'تکمیل این فیلد الزامی است.';
    }
    if (errors?.['email']) {
      return 'ایمیل معتبر وارد کنید.';
    }
    if (errors?.['maxlength']) {
      return 'طول مقدار واردشده بیشتر از حد مجاز است.';
    }
    if (errors?.['minlength']) {
      return 'رمز عبور باید حداقل ۱۲ کاراکتر باشد.';
    }
    if (errors?.['pattern']) {
      return 'از حروف انگلیسی، عدد، نقطه، خط تیره و زیرخط استفاده کنید.';
    }
    return 'مقدار واردشده معتبر نیست.';
  }
}
