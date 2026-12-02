import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SessionStore } from '../../core/auth/session.store';
@Component({
  selector: 'app-dashboard-page',
  imports: [RouterLink],
  template: `<div class="page-heading">
      <div>
        <div class="eyebrow">داشبورد مدیریت</div>
        <h1>سلام، {{ session.user()?.userName }} <span class="hello-dot">✦</span></h1>
        <p>به فضای مدیریت کافه‌دیت خوش آمدید.</p>
      </div>
      <span class="environment-badge"><span class="connection-dot"></span>نشست فعال</span>
    </div>
    <section class="welcome-card">
      <div>
        <span class="eyebrow">همه‌چیز از یک تجربهٔ خوب شروع می‌شود</span>
        <h2>مدیریت ساده‌تر.<br />تمرکز روی آدم‌ها.</h2>
        <p>کاربران، نقش‌ها و دسترسی‌های شرکت را<br />از یک فضای یکپارچه مدیریت کنید.</p>
      </div>
      <div class="welcome-illustration" aria-hidden="true">
        <i class="pi pi-sparkles"></i
        ><img src="icons/logo.svg" width="110" height="110" alt="" /><span
          class="illustration-dot"
        ></span>
      </div>
    </section>
    <h2 class="section-title">دسترسی سریع</h2>
    <div class="quick-grid">
      @if (session.has('Users.Read')) {
        <a class="quick-card" routerLink="/users"
          ><span class="card-icon"><i class="pi pi-users"></i></span>
          <h3>مدیریت کاربران</h3>
          <p>حساب‌ها، وضعیت فعالیت و نقش‌های کاربران</p>
          <span class="quick-link">مشاهده کاربران <i class="pi pi-arrow-left"></i></span
        ></a>
      }
      @if (session.has('Roles.Read')) {
        <a class="quick-card" routerLink="/roles"
          ><span class="card-icon amber"><i class="pi pi-shield"></i></span>
          <h3>نقش‌ها و دسترسی‌ها</h3>
          <p>تعریف مسئولیت‌ها و سطح دسترسی اعضای شرکت</p>
          <span class="quick-link">مدیریت نقش‌ها <i class="pi pi-arrow-left"></i></span
        ></a>
      }
      <article class="quick-card account-summary">
        <span class="card-icon neutral"><i class="pi pi-id-card"></i></span>
        <h3>دسترسی حساب شما</h3>
        <p>{{ session.user()?.roles?.join('، ') || 'نقشی اختصاص داده نشده است.' }}</p>
        <span class="summary-note">{{ session.user()?.permissions?.length }} مجوز فعال</span>
      </article>
    </div>`,
})
export class DashboardPage {
  readonly session = inject(SessionStore);
}
