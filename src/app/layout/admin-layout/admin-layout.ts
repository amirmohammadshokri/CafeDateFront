import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Sidebar } from '../sidebar/sidebar';
import { Header } from '../header/header';
@Component({
  selector: 'app-admin-layout',
  imports: [RouterOutlet, Sidebar, Header],
  template: `<app-sidebar [opened]="menuOpen()" (closed)="menuOpen.set(false)" />
    <div class="workspace">
      <app-header (menu)="menuOpen.set(!menuOpen())" />
      <main id="main-content"><router-outlet /></main>
      <footer class="page-footer">کافه‌دیت<span>پنل مدیریت شرکت</span></footer>
    </div>`,
})
export class AdminLayout {
  readonly menuOpen = signal(false);
}
