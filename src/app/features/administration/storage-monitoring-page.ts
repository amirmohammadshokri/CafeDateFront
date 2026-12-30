import { HttpClient } from '@angular/common/http';
import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { EMPTY, Subject, catchError, defer, exhaustMap, finalize, merge, switchMap, tap, timeout, timer } from 'rxjs';
import { SessionStore } from '../../core/auth/session.store';

const categories = {
  'user-profile-photos': 'عکس پروفایل',
  'venue-photos': 'عکس محل قرار',
  'venue-documents': 'مدارک محل قرار',
  'chat-audio': 'صوت چت',
} as const;

const operations = {
  write: 'نوشتن',
  read: 'خواندن',
  verify: 'تطبیق محتوا',
  delete: 'حذف',
} as const;

interface FileCategoryStatus {
  category: keyof typeof categories;
  bucket: string | null;
  healthy: boolean | null;
  stale: boolean;
  failedOperation: keyof typeof operations | null;
  checkedAt: string | null;
  lastSuccessAt: string | null;
  durationMilliseconds: number | null;
  consecutiveFailures: number;
  usage: {
    fileCount: number | null;
    totalBytes: number | null;
    measuredAt: string | null;
    failed: boolean;
  };
}

interface FileStorageStatus {
  provider: 'Local' | 'S3';
  probeIntervalSeconds: number;
  categories: FileCategoryStatus[];
}

interface FileListRequest {
  category: keyof typeof categories;
  cursor: string | null;
  previous: (string | null)[];
}

interface StoredFilePage {
  files: { key: string; sizeBytes: number; modifiedAt: string | null; previewRef: string | null }[];
  nextCursor: string | null;
}

interface FilePreviewRequest {
  category: keyof typeof categories;
  key: string;
  reference: string;
}

interface FilePreview {
  kind: 'image' | 'pdf' | 'audio';
  url: string;
  pdfSource?: SafeResourceUrl;
}

const imageContentTypes = ['image/jpeg', 'image/png', 'image/webp'];

@Component({
  selector: 'app-storage-monitoring-page',
  imports: [ButtonModule, DialogModule],
  templateUrl: './storage-monitoring-page.html',
  styleUrl: './storage-monitoring-page.scss',
})
export class StorageMonitoringPage {
  private readonly http = inject(HttpClient);
  private readonly session = inject(SessionStore);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly fileRequests = new Subject<FileListRequest>();
  private readonly previewRequests = new Subject<FilePreviewRequest | null>();
  private readonly dateFormat = new Intl.DateTimeFormat('fa-IR', { dateStyle: 'short', timeStyle: 'medium' });
  readonly description = categories;
  readonly operations = operations;
  readonly numberFormat = new Intl.NumberFormat('fa-IR');
  private readonly sizeFormat = new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 2 });
  readonly status = signal<FileStorageStatus | null>(null);
  readonly loading = signal(false);
  readonly failed = signal(false);
  readonly refresh = new Subject<void>();
  readonly canListFiles = computed(() => this.session.has('StorageMonitoring.ListFiles'));
  readonly filesVisible = signal(false);
  readonly fileRequest = signal<FileListRequest | null>(null);
  readonly files = signal<StoredFilePage | null>(null);
  readonly fileListFailed = signal(false);
  readonly previewRequest = signal<FilePreviewRequest | null>(null);
  readonly preview = signal<FilePreview | null>(null);
  readonly previewError = signal<string | null>(null);
  readonly chartMode = signal<'bytes' | 'count'>('bytes');
  readonly overview = computed(() => {
    const categories = this.status()?.categories ?? [];
    const measured = categories.filter(({ usage }) => usage.measuredAt !== null);
    return {
      healthy: categories.filter((category) => category.healthy === true && !category.stale).length,
      count: measured.reduce((sum, { usage }) => sum + (usage.fileCount ?? 0), 0),
      bytes: measured.reduce((sum, { usage }) => sum + (usage.totalBytes ?? 0), 0),
      complete: categories.length > 0 && measured.length === categories.length,
      outdated: categories.some(({ usage }) => usage.failed),
    };
  });
  readonly chartRows = computed(() => {
    const showSize = this.chartMode() === 'bytes';
    const total = showSize ? this.overview().bytes : this.overview().count;
    return (this.status()?.categories ?? []).map(({ category, usage }) => {
      const value = showSize ? usage.totalBytes : usage.fileCount;
      return {
        category,
        label: categories[category],
        value: showSize ? this.size(value) : value === null ? '—' : this.numberFormat.format(value),
        share: value !== null && total > 0 ? 100 * value / total : 0,
      };
    });
  });

  constructor() {
    inject(DestroyRef).onDestroy(() => this.releasePreview());
    merge(timer(0, 30_000), this.refresh)
      .pipe(
        exhaustMap(() => defer(() => {
          this.loading.set(true);
          return this.http.get<FileStorageStatus>('/api/admin/storage-monitoring').pipe(
            timeout(12_000),
            tap((status) => {
              this.status.set(status);
              this.failed.set(false);
            }),
            catchError(() => {
              this.failed.set(true);
              return EMPTY;
            }),
            finalize(() => this.loading.set(false)),
          );
        })),
        takeUntilDestroyed(),
      )
      .subscribe();

    this.fileRequests.pipe(
      switchMap(({ category, cursor }) => this.http.get<StoredFilePage>(
        `/api/admin/storage-monitoring/${category}/files`, { params: cursor === null ? {} : { cursor } },
      ).pipe(
        timeout(12_000),
        tap((page) => this.files.set(page)),
        catchError(() => {
          this.fileListFailed.set(true);
          return EMPTY;
        }),
      )),
      takeUntilDestroyed(),
    ).subscribe();

    this.previewRequests.pipe(
      switchMap((request) => request === null ? EMPTY : this.http.get(
        `/api/admin/storage-monitoring/${request.category}/files/content`,
        { params: { reference: request.reference }, responseType: 'blob' },
      ).pipe(
        timeout(30_000),
        tap((blob) => this.displayPreview(blob)),
        catchError((error: { status?: number }) => {
          this.previewError.set(error.status === 403 ? 'مجوز مشاهدهٔ محتوای این فایل را نداری.'
            : error.status === 415 ? 'پیش‌نمایش این فرمت در پنل در دسترس نیست.'
            : error.status === 404 ? 'فایل در ذخیره‌ساز پیدا نشد.'
            : 'نمایش محتوا ممکن نشد. دوباره تلاش کن.');
          return EMPTY;
        }),
      )),
      takeUntilDestroyed(),
    ).subscribe();
  }

  openPreview(category: keyof typeof categories, key: string, reference: string): void {
    this.releasePreview();
    const request = { category, key, reference };
    this.previewRequest.set(request);
    this.previewRequests.next(request);
  }

  closePreview(): void {
    this.previewRequests.next(null);
    this.previewRequest.set(null);
    this.releasePreview();
  }

  private displayPreview(blob: Blob): void {
    if (imageContentTypes.includes(blob.type)) {
      this.preview.set({ kind: 'image', url: URL.createObjectURL(blob) });
      return;
    }
    if (blob.type === 'audio/wav') {
      this.preview.set({ kind: 'audio', url: URL.createObjectURL(blob) });
      return;
    }
    if (blob.type === 'application/pdf') {
      const url = URL.createObjectURL(blob);
      this.preview.set({ kind: 'pdf', url, pdfSource: this.sanitizer.bypassSecurityTrustResourceUrl(url) });
      return;
    }
    this.previewError.set('پیش‌نمایش این فرمت در پنل در دسترس نیست.');
  }

  private releasePreview(): void {
    const preview = this.preview();
    if (preview) URL.revokeObjectURL(preview.url);
    this.preview.set(null);
    this.previewError.set(null);
  }

  showFiles(category: keyof typeof categories): void {
    this.filesVisible.set(true);
    this.loadFiles({ category, cursor: null, previous: [] });
  }

  nextFiles(): void {
    const request = this.fileRequest();
    const cursor = this.files()?.nextCursor;
    if (request && cursor)
      this.loadFiles({ ...request, cursor, previous: [...request.previous, request.cursor] });
  }

  previousFiles(): void {
    const request = this.fileRequest();
    if (request && request.previous.length > 0) {
      const previous = request.previous.slice(0, -1);
      this.loadFiles({ ...request, previous, cursor: request.previous.at(-1) ?? null });
    }
  }

  refreshFiles(): void {
    const request = this.fileRequest();
    if (request) this.loadFiles(request);
  }

  private loadFiles(request: FileListRequest): void {
    this.closePreview();
    this.fileRequest.set(request);
    this.files.set(null);
    this.fileListFailed.set(false);
    this.fileRequests.next(request);
  }

  date(value: string | null): string {
    return value ? this.dateFormat.format(new Date(value)) : '—';
  }

  size(bytes: number | null): string {
    if (bytes === null) return '—';
    const units = ['بایت', 'کیلوبایت', 'مگابایت', 'گیگابایت', 'ترابایت'];
    let unit = 0;
    while (bytes >= 1000 && unit < units.length - 1) {
      bytes /= 1000;
      unit++;
    }
    return this.sizeFormat.format(bytes) + ' ' + units[unit];
  }

  label(category: FileCategoryStatus): string {
    if (category.stale) return 'نتیجه قدیمی است';
    if (category.healthy === null) return 'در انتظار نخستین بررسی';
    return category.healthy ? 'سالم' : 'دارای خطا';
  }
}
