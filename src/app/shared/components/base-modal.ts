import { Component, computed, input, model } from '@angular/core';
import { DialogModule } from 'primeng/dialog';

@Component({
  selector: 'app-base-modal',
  imports: [DialogModule],
  template: `<p-dialog
    [visible]="visible()"
    (visibleChange)="changeVisibility($event)"
    [header]="title()"
    [modal]="true"
    [draggable]="true"
    [resizable]="false"
    [keepInViewport]="true"
    [blockScroll]="true"
    [dismissableMask]="false"
    [closable]="!busy()"
    [closeOnEscape]="!busy()"
    appendTo="body"
    [style]="dialogStyle()"
    [breakpoints]="breakpoints"
    styleClass="app-modal"
  >
    <ng-content />
  </p-dialog>`,
})
export class BaseModal {
  readonly visible = model(false);
  readonly title = input.required<string>();
  readonly busy = input(false);
  readonly size = input<'small' | 'medium' | 'large' | 'wide'>('medium');
  readonly breakpoints = { '760px': '94vw' };
  readonly dialogStyle = computed(() => {
    const widths = { small: '440px', medium: '560px', large: '640px', wide: '960px' };
    return { width: widths[this.size()], maxWidth: '94vw' };
  });

  changeVisibility(visible: boolean): void {
    if (!this.busy()) {
      this.visible.set(visible);
    }
  }
}
