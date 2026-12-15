import { Component, input, output } from '@angular/core';
import { ButtonModule } from 'primeng/button';

@Component({
  selector: 'app-form-actions',
  imports: [ButtonModule],
  template: `<div class="dialog-actions">
    <p-button
      type="submit"
      [label]="submitLabel()"
      [icon]="danger() ? 'pi pi-trash' : 'pi pi-check'"
      [severity]="danger() ? 'danger' : 'primary'"
      [loading]="busy()"
      [disabled]="busy() || disabled()"
    />
    @if (showCancel()) {
      <p-button
        type="button"
        label="انصراف"
        [outlined]="true"
        [disabled]="busy()"
        (onClick)="cancelled.emit()"
      />
    }
  </div>`,
})
export class FormActions {
  readonly submitLabel = input('ذخیره');
  readonly busy = input(false);
  readonly disabled = input(false);
  readonly danger = input(false);
  readonly showCancel = input(true);
  readonly cancelled = output<void>();
}
