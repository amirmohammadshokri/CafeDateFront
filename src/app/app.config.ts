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
      50: '#fff8eb',
      100: '#ffedcc',
      200: '#ffdb9a',
      300: '#ffb343',
      400: '#db9a39',
      500: '#b37e2e',
      600: '#946623',
      700: '#78511e',
      800: '#614419',
      900: '#4a3314',
      950: '#291c0c',
    },
    focusRing: { color: '{primary.600}' },
    colorScheme: {
      light: {
        surface: {
          0: '#fffefd',
          50: '#fffaf2',
          100: '#f7f0e5',
          200: '#e9dfcf',
          300: '#d7c6ad',
          400: '#a48b6a',
          500: '#75634c',
          600: '#67543d',
          700: '#514027',
          800: '#352b1e',
          900: '#271f14',
          950: '#191208',
        },
        primary: {
          color: '{primary.800}',
          inverseColor: '#fffefd',
          hoverColor: '{primary.900}',
          activeColor: '{primary.950}',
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
          focusBorderColor: '{primary.600}',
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
