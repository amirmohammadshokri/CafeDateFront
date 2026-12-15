import { Component, DestroyRef, inject, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { BreakpointObserver } from '@angular/cdk/layout';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Sidebar } from '../sidebar/sidebar';
import { Header } from '../header/header';

@Component({
  selector: 'app-admin-layout',
  imports: [RouterOutlet, Sidebar, Header],
  template: `<app-sidebar
      [opened]="menuOpen()"
      [mobile]="mobile()"
      (closed)="menuOpen.set(false)"
    />
    <div class="workspace" [class.sidebar-visible]="menuOpen() && !mobile()">
      <app-header [menuOpened]="menuOpen()" (menu)="menuOpen.set(!menuOpen())" />
      <main id="main-content"><router-outlet /></main>
      <footer class="page-footer">کافه‌دیت<span>پنل مدیریت شرکت</span></footer>
    </div>`,
})
export class AdminLayout {
  readonly menuOpen = signal(true);
  readonly mobile = signal(false);
  private readonly breakpoints = inject(BreakpointObserver);
  private readonly destroy = inject(DestroyRef);

  constructor() {
    this.breakpoints
      .observe('(max-width: 800px)')
      .pipe(takeUntilDestroyed(this.destroy))
      .subscribe((state) => {
        this.mobile.set(state.matches);
        this.menuOpen.set(!state.matches);
      });
  }
}
