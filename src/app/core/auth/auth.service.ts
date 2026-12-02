import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of, catchError, tap, map } from 'rxjs';
import { API } from '../configuration/api';
import { CurrentUser, SessionStore } from './session.store';
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  readonly session = inject(SessionStore);
  restore(): Observable<CurrentUser | null> {
    if (this.session.user()) {
      return of(this.session.user());
    }
    return this.http.get<CurrentUser>(`${API}/auth/me`).pipe(
      tap((user) => this.session.user.set(user)),
      catchError(() => {
        this.session.clear();
        return of(null);
      }),
    );
  }
  login(input: {
    userName: string;
    password: string;
    twoFactorCode: string | null;
  }): Observable<CurrentUser> {
    this.session.csrfToken = null;
    return this.http.post<CurrentUser>(`${API}/auth/login`, input).pipe(
      tap((user) => {
        this.session.user.set(user);
        this.session.csrfToken = null;
      }),
    );
  }
  logout(): Observable<void> {
    return this.http.post<void>(`${API}/auth/logout`, {}).pipe(tap(() => this.session.clear()));
  }
}
