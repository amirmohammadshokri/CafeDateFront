import { Component, inject, output } from '@angular/core';
import { Router } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { AuthService } from '../../core/auth/auth.service';
import { applyApiError } from '../../shared/models/api-error';
@Component({
  selector: 'app-header',
  imports: [ButtonModule],
  template: `<header class="topbar">
      <div class="topbar-start">
        <p-button
          icon="pi pi-bars"
          [text]="true"
          severity="secondary"
          styleClass="menu-toggle"
          ariaLabel="بازکردن منو"
          (onClick)="menu.emit()"
        /><span class="topbar-label">پنل مدیریت شرکت</span>
      </div>
      <div class="account">
        <span class="avatar">{{ auth.session.user()?.userName?.slice(0, 1)?.toUpperCase() }}</span>
        <div>
          <strong>{{ auth.session.user()?.userName }}</strong
          ><small>حساب کاربری شرکت</small>
        </div>
        <p-button
          icon="pi pi-sign-out"
          [text]="true"
          severity="secondary"
          ariaLabel="خروج از حساب"
          [disabled]="busy"
          (onClick)="logout()"
        />
      </div>
    </header>
    @if (error) {
      <div class="alert error" role="alert">{{ error }}</div>
    }`,
})
export class Header {
  readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  readonly menu = output<void>();
  busy = false;
  error = '';
  logout(): void {
    this.busy = true;
    this.auth.logout().subscribe({
      next: () => {
        void this.router.navigate(['/login']);
      },
      error: (error) => {
        this.error = applyApiError(error);
        this.busy = false;
      },
    });
  }
}
