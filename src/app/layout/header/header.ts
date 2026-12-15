import { Component, computed, inject, input, output, signal } from '@angular/core';
import { ButtonModule } from 'primeng/button';
import { MenuModule } from 'primeng/menu';
import { DrawerModule } from 'primeng/drawer';
import { MenuItem } from 'primeng/api';
import { AuthService } from '../../core/auth/auth.service';
import { AccountActions } from '../account-actions';

@Component({
  selector: 'app-header',
  imports: [ButtonModule, MenuModule, DrawerModule],
  templateUrl: './header.html',
})
export class Header {
  readonly auth = inject(AuthService);
  readonly actions = inject(AccountActions);
  readonly menu = output<void>();
  readonly menuOpened = input(false);
  readonly accountMenuOpened = signal(false);
  readonly notificationsOpened = signal(false);
  readonly accountItems = computed<MenuItem[]>(() => [
    { label: 'تغییر رمز عبور', icon: 'pi pi-key', routerLink: '/account/password' },
    { separator: true },
    {
      label: 'خروج از حساب',
      icon: 'pi pi-sign-out',
      styleClass: 'account-logout-item',
      disabled: this.actions.busy(),
      command: () => {
        this.actions.logout();
      },
    },
  ]);
}
