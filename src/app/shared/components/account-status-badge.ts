import { Component, input } from '@angular/core';

@Component({
  selector: 'app-account-status-badge',
  template: `<span class="account-status-badge" [class.is-active]="active()">
    <i [class]="active() ? 'pi pi-check-circle' : 'pi pi-minus-circle'" aria-hidden="true"></i>
    <span>{{ active() ? 'فعال' : 'غیرفعال' }}</span>
  </span>`,
  styles: `
    :host {
      display: inline-flex;
      vertical-align: middle;
    }
    .account-status-badge {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 7px;
      min-width: 90px;
      min-height: 30px;
      padding: 4px 11px;
      border: 1px solid var(--border);
      border-radius: 8px;
      background: var(--status-neutral-soft);
      color: var(--status-neutral);
      font-size: 12px;
      font-weight: 500;
      line-height: 1.6;
      white-space: nowrap;
    }
    .account-status-badge.is-active {
      background: var(--accent-soft);
      color: var(--accent-dark);
      border-color: var(--accent-border);
    }
    .account-status-badge i {
      font-size: 13px;
    }
  `,
})
export class AccountStatusBadge {
  readonly active = input.required<boolean>();
}
