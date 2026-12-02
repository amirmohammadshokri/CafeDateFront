import { inject } from '@angular/core';
import {
  HttpBackend,
  HttpClient,
  HttpErrorResponse,
  HttpInterceptorFn,
} from '@angular/common/http';
import { Router } from '@angular/router';
import { catchError, of, switchMap, tap, throwError } from 'rxjs';
import { SessionStore } from '../auth/session.store';
export const sessionInterceptor: HttpInterceptorFn = (request, next) => {
  if (!request.url.startsWith('/api/')) {
    return next(request);
  }
  const session = inject(SessionStore);
  const router = inject(Router);
  const backend = inject(HttpBackend);
  const mutation = !['GET', 'HEAD', 'OPTIONS'].includes(request.method);
  const token =
    mutation && !session.csrfToken
      ? new HttpClient(backend)
          .get<{ token: string }>('/api/auth/csrf', { withCredentials: true })
          .pipe(
            tap((result) => {
              session.csrfToken = result.token;
            }),
          )
      : of({ token: session.csrfToken });
  return token.pipe(
    switchMap((result) => {
      const headers =
        mutation && result.token
          ? request.headers.set('X-CSRF-TOKEN', result.token)
          : request.headers;
      return next(request.clone({ withCredentials: true, headers }));
    }),
    catchError((error: HttpErrorResponse) => {
      if (error.status === 401 && !request.url.startsWith('/api/auth/')) {
        session.clear();
        void router.navigate(['/login'], { queryParams: { returnUrl: router.url } });
      }
      return throwError(() => error);
    }),
  );
};
