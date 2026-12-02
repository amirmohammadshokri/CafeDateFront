import { ApplicationConfig, LOCALE_ID } from '@angular/core';
import { registerLocaleData } from '@angular/common';
import fa from '@angular/common/locales/fa';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { providePrimeNG } from 'primeng/config';
import Aura from '@primeuix/themes/aura';
import { definePreset } from '@primeuix/themes';
import { routes } from './app.routes';
import { sessionInterceptor } from './core/interceptors/session.interceptor';
registerLocaleData(fa);
const theme = definePreset(Aura, {
  semantic: {
    primary: {
      50: '#eef7f3',
      100: '#d4e9de',
      200: '#acd4c1',
      300: '#7eb99f',
      400: '#539b7f',
      500: '#337c64',
      600: '#256350',
      700: '#1b5042',
      800: '#174a40',
      900: '#123a32',
      950: '#09231e',
    },
  },
});
export const appConfig: ApplicationConfig = {
  providers: [
    { provide: LOCALE_ID, useValue: 'fa-IR' },
    provideRouter(routes, withComponentInputBinding()),
    provideHttpClient(withInterceptors([sessionInterceptor])),
    providePrimeNG({
      theme: { preset: theme, options: { darkModeSelector: false } },
      translation: {
        emptyMessage: 'موردی پیدا نشد',
        emptyFilterMessage: 'نتیجه‌ای پیدا نشد',
        accept: 'تأیید',
        reject: 'انصراف',
        choose: 'انتخاب',
        searchMessage: '{0} نتیجه موجود است',
        selectionMessage: '{0} مورد انتخاب شده',
      },
    }),
  ],
};
