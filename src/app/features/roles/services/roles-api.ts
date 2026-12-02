import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { API } from '../../../core/configuration/api';
import { Page } from '../../../shared/models/page';
import { RoleViewModel, SaveRole } from '../models/role';
@Injectable({ providedIn: 'root' })
export class RolesApi {
  private readonly http = inject(HttpClient);
  list(search: string, skip: number, take: number) {
    return this.http.get<Page<RoleViewModel>>(`${API}/admin/roles`, {
      params: { search, skip, take },
    });
  }
  permissions() {
    return this.http.get<string[]>(`${API}/admin/roles/permissions`);
  }
  save(id: string | null, input: SaveRole) {
    if (id) {
      return this.http.put<RoleViewModel>(`${API}/admin/roles/${encodeURIComponent(id)}`, input);
    }
    return this.http.post<RoleViewModel>(`${API}/admin/roles`, input);
  }
  delete(role: RoleViewModel) {
    return this.http.delete<void>(`${API}/admin/roles/${encodeURIComponent(role.publicId)}`, {
      params: { version: role.version },
    });
  }
}
