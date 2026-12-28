import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { API } from '../../../core/configuration/api';
import { Page } from '../../../shared/models/page';
import { SaveUser, UserViewModel } from '../models/user';
@Injectable({ providedIn: 'root' })
export class UsersApi {
  private readonly http = inject(HttpClient);
  list(search: string, skip: number, take: number, scope = 'staff') {
    return this.http.get<Page<UserViewModel>>(`${API}/admin/users`, {
      params: { search, skip, take, scope },
    });
  }
  delete(user: UserViewModel) {
    return this.http.delete<void>(`${API}/admin/users/${encodeURIComponent(user.publicId)}`, {
      params: { version: user.version },
    });
  }
  save(id: string | null, input: SaveUser) {
    if (id) {
      return this.http.put<UserViewModel>(`${API}/admin/users/${encodeURIComponent(id)}`, input);
    }
    return this.http.post<UserViewModel>(`${API}/admin/users`, input);
  }
}
