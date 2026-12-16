import { Component, computed, effect, inject, input, output, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { filter, map } from 'rxjs';
import { AccountActions } from '../account-actions';
import { NgTemplateOutlet } from '@angular/common';
import { DrawerModule } from 'primeng/drawer';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { SessionStore } from '../../core/auth/session.store';
import { canManage } from '../../core/guards/auth.guard';
import { adminGroups } from '../../features/administration/admin-navigation';
@Component({
  selector: 'app-sidebar',
  imports: [RouterLink, RouterLinkActive, DrawerModule, NgTemplateOutlet],
  templateUrl: './sidebar.html',
})
export class Sidebar {
  private readonly session = inject(SessionStore);
  private readonly router = inject(Router);
  private readonly url = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      map((event) => event.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );
  readonly expandedGroup = signal<string | null>(null);
  readonly groups = computed(() =>
    adminGroups
      .map((group) => ({
        ...group,
        destinations: group.destinations.filter((item) =>
          canManage(item, (permission) => this.session.has(permission)),
        ),
      }))
      .filter((group) => group.destinations.length > 0),
  );
  readonly actions = inject(AccountActions);
  readonly opened = input(false);
  readonly mobile = input(false);
  readonly closed = output<void>();

  constructor() {
    effect(() => {
      const path = this.url().split(/[?#]/, 1)[0];
      const group = this.groups().find((item) =>
        item.destinations.some((link) => '/' + link.path === path),
      );
      this.expandedGroup.set(group?.title ?? null);
    });
  }

  toggleGroup(title: string): void {
    this.expandedGroup.update((current) => (current === title ? null : title));
  }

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
