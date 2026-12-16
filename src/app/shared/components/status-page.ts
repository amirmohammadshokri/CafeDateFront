import { Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
@Component({
  selector: 'app-status-page',
  imports: [RouterLink],
  template: `<div class="status-page">
    <i class="pi pi-shield"></i>
    <h1>{{ forbidden ? 'دسترسی به این صفحه مجاز نیست' : 'صفحه پیدا نشد' }}</h1>
    <a routerLink="/" class="text-link">بازگشت به پنل</a>
  </div>`,
})
export class StatusPage {
  readonly forbidden = inject(ActivatedRoute).snapshot.data['forbidden'];
}
