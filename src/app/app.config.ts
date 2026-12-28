import { MessageService, ConfirmationService } from 'primeng/api';
import { feedbackInterceptor } from './core/interceptors/feedback.interceptor';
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
      50: '#fff4f4',
      100: '#fde7e7',
      200: '#fbcfcf',
      300: '#f9b4b4',
      400: '#f88989',
      500: '#f47777',
      600: '#f06a6a',
      700: '#e15a5e',
      800: '#a63b48',
      900: '#812b38',
      950: '#531a27',
    },
    focusRing: { color: '{primary.800}' },
    colorScheme: {
      light: {
        surface: {
          0: '#ffffff',
          50: '#fafbfc',
          100: '#f4f6f8',
          200: '#dce2e7',
          300: '#c5cfd7',
          400: '#95a3af',
          500: '#54636e',
          600: '#475864',
          700: '#3e4e5b',
          800: '#26343e',
          900: '#1d2931',
          950: '#111b23',
        },
        primary: {
          color: '{primary.600}',
          contrastColor: 'var(--brand-primary-text)',
          hoverColor: '{primary.700}',
          activeColor: '#df585c',
        },
        highlight: {
          background: '{primary.100}',
          focusBackground: '{primary.200}',
          color: '{primary.800}',
          focusColor: '{primary.900}',
        },
        text: {
          color: '{surface.800}',
          hoverColor: '{surface.900}',
          mutedColor: '{surface.500}',
          hoverMutedColor: '{surface.700}',
        },
        formField: {
          background: '{surface.0}',
          borderColor: '{surface.300}',
          hoverBorderColor: '{primary.400}',
          focusBorderColor: '{primary.800}',
          color: '{surface.800}',
          placeholderColor: '{surface.500}',
          disabledBackground: '{surface.100}',
          disabledColor: '{surface.500}',
        },
        content: {
          background: '{surface.0}',
          hoverBackground: '{surface.100}',
          borderColor: '{surface.200}',
          color: '{surface.800}',
          hoverColor: '{surface.900}',
        },
      },
    },
  },
});
export const appConfig: ApplicationConfig = {
  providers: [
    MessageService, ConfirmationService,
    { provide: LOCALE_ID, useValue: 'fa-IR' },
    provideRouter(routes, withComponentInputBinding()),
    provideHttpClient(withInterceptors([feedbackInterceptor, sessionInterceptor])),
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
