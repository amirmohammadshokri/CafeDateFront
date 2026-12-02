import { HttpErrorResponse } from '@angular/common/http';
import { FormGroup } from '@angular/forms';
export function applyApiError(error: unknown, form?: FormGroup): string {
  if (!(error instanceof HttpErrorResponse)) {
    return 'خطایی رخ داد. دوباره تلاش کنید.';
  }
  const errors = error.error?.errors as Record<string, string[]> | undefined;
  if (errors && form) {
    for (const [path, messages] of Object.entries(errors)) {
      const part = (path.split('.').pop() || path).replace(/\[\d+\]/g, '');
      const name = part.charAt(0).toLowerCase() + part.slice(1);
      form.get(name)?.setErrors({ server: messages.join('، ') });
      form.get(name)?.markAsTouched();
    }
  }
  if (error.status === 0) {
    return 'ارتباط با سامانه برقرار نشد. دوباره تلاش کنید.';
  }
  if (error.status === 403) {
    return 'برای این عملیات دسترسی کافی ندارید.';
  }
  if (error.status === 409) {
    return 'اطلاعات تغییر کرده است. صفحه را تازه‌سازی و دوباره تلاش کنید.';
  }
  if (error.status === 429) {
    return 'تعداد درخواست‌ها زیاد است. کمی بعد دوباره تلاش کنید.';
  }
  return error.error?.title || 'انجام عملیات ممکن نشد.';
}
