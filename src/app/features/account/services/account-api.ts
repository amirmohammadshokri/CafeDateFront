import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API } from '../../../core/configuration/api';

export interface ChangePasswordInput {
  currentPassword: string;
  newPassword: string;
  twoFactorCode: string | null;
}

@Injectable({ providedIn: 'root' })
export class AccountApi {
  private readonly http = inject(HttpClient);

  changePassword(input: ChangePasswordInput): Observable<void> {
    return this.http.post<void>(`${API}/auth/password`, input);
  }

  resetUserPassword(publicId: string, input: ChangePasswordInput): Observable<void> {
    return this.http.post<void>(`${API}/admin/users/${encodeURIComponent(publicId)}/password`, {
      adminPassword: input.currentPassword,
      newPassword: input.newPassword,
      twoFactorCode: input.twoFactorCode,
    });
  }
}
