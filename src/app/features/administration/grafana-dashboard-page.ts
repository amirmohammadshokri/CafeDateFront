import { HttpClient } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DomSanitizer } from '@angular/platform-browser';
import { timeout } from 'rxjs';

@Component({
  selector: 'app-grafana-dashboard-page',
  template: `
    <section dir="rtl" aria-labelledby="grafana-title">
      <header class="page-heading">
        <h1 id="grafana-title">داشبورد Grafana</h1>
        @if (dashboard(); as address) {
          <a [href]="address" target="_blank" rel="noopener noreferrer">باز کردن در Grafana</a>
        }
      </header>

      @if (frame(); as source) {
        <iframe [src]="source" title="داشبورد پایش کافه‌دیت در Grafana"
          referrerpolicy="no-referrer" sandbox="allow-scripts allow-same-origin allow-forms"></iframe>
      } @else if (failed()) {
        <p role="alert">دریافت داشبورد Grafana ممکن نشد.</p>
        <button type="button" class="p-button p-component p-button-sm" (click)="load()">تلاش دوباره</button>
      } @else if (dashboard() === null) {
        <p role="status">آدرس Grafana برای این محیط تنظیم نشده است.</p>
      } @else {
        <p role="status">در حال دریافت آدرس Grafana…</p>
      }
    </section>
  `,
  styles: `
    .page-heading { align-items: center; flex-wrap: wrap; gap: 12px; }
    iframe {
      display: block;
      width: 100%;
      height: clamp(440px, 76dvh, 1050px);
      border: 1px solid var(--border);
      border-radius: 12px;
      background: var(--surface);
    }
  `,
})
export class GrafanaDashboardPage {
  private readonly http = inject(HttpClient);
  private readonly sanitizer = inject(DomSanitizer);
  readonly dashboard = signal<string | null | undefined>(undefined);
  readonly failed = signal(false);
  readonly frame = computed(() => {
    const url = this.dashboard();
    return url ? this.sanitizer.bypassSecurityTrustResourceUrl(url) : null;
  });

  constructor() {
    this.load();
  }

  load(): void {
    this.failed.set(false);
    this.http.get<{ url: string | null }>('/api/admin/grafana-dashboard').pipe(timeout(12_000), takeUntilDestroyed()).subscribe({
      next: (result) => this.dashboard.set(result.url),
      error: () => this.failed.set(true),
    });
  }
}
