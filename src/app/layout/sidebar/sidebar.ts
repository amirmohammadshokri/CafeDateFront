import { Component, inject, input, output } from '@angular/core';
import { AccountActions } from '../account-actions';
import { NgTemplateOutlet } from '@angular/common';
import { DrawerModule } from 'primeng/drawer';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { SessionStore } from '../../core/auth/session.store';
import { adminDestinations } from '../../features/administration/admin-navigation';
@Component({
  selector: 'app-sidebar',
  imports: [RouterLink, RouterLinkActive, DrawerModule, NgTemplateOutlet],
  templateUrl: './sidebar.html',
})
export class Sidebar {
  readonly destinations = adminDestinations;
  readonly session = inject(SessionStore);
  readonly actions = inject(AccountActions);
  readonly opened = input(false);
  readonly mobile = input(false);
  readonly closed = output<void>();

  onNavigate(): void {
    if (this.mobile()) {
      this.closed.emit();
    }
  }

  onVisibilityChange(visible: boolean): void {
    if (!visible) {
      this.closed.emit();
    }
  }
}
