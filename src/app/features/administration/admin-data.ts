import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { EMPTY, expand, map, Observable, reduce } from 'rxjs';
import { API } from '../../core/configuration/api';
import { Page } from '../../shared/models/page';

export type AdminRecord = Record<string, unknown>;
export type ChoiceValue = string | number;
export interface Choice {
  value: ChoiceValue;
  label: string;
  disabled?: boolean;
}
export interface ProfileOption {
  id: number;
  type: number;
  title: string;
  isActive: boolean;
}
export interface SelectionRule {
  sectionKey: string;
  minSelections: number;
  maxSelections: number;
  maximumAllowed: number;
  limitsFixed: boolean;
}
export interface Location {
  publicId: string;
  name: string;
}

@Injectable({ providedIn: 'root' })
export class AdminData {
  private readonly http = inject(HttpClient);

  list(resource: string, skip: number, take: number, search: string, optionType: string) {
    let params = new HttpParams().set('skip', skip).set('take', take);
    if (search) params = params.set('search', search);
    if (optionType) params = params.set('type', optionType);
    return this.http.get<Page<AdminRecord>>(this.path(resource), { params });
  }

  rules() {
    return this.http.get<SelectionRule[]>(this.path('user-info-settings/selection-rules'));
  }

  get(resource: string, id: string) {
    return this.http.get<AdminRecord>(this.path(resource, id));
  }

  create(resource: string, payload: AdminRecord, id?: string) {
    return this.http.post<AdminRecord>(this.path(resource, id), payload);
  }

  update(resource: string, id: string, payload: AdminRecord) {
    return this.http.put<AdminRecord>(this.path(resource, id), payload);
  }

  toggle(resource: string, id: string, isActive: boolean) {
    return this.http.patch<AdminRecord>(this.path(resource, id) + '/active', { isActive });
  }

  remove(resource: string, id: string) {
    return this.http.delete<void>(this.path(resource, id));
  }

  provinces() {
    return this.http.get<Location[]>(API + '/locations/provinces');
  }

  cities(province: string, useInternalId: boolean): Observable<Choice[]> {
    const id = encodeURIComponent(province);
    if (useInternalId) {
      return this.http
        .get<{ id: number; name: string }[]>(this.path('appointment-places') + '/cities/' + id)
        .pipe(map((cities) => cities.map((city) => ({ value: city.id, label: city.name }))));
    }
    return this.http
      .get<Location[]>(API + '/locations/provinces/' + id + '/cities')
      .pipe(map((cities) => cities.map((city) => ({ value: city.publicId, label: city.name }))));
  }

  profileOptions() {
    const load = (skip: number) =>
      this.http.get<Page<ProfileOption>>(API + '/me/profile/options', {
        params: { skip, take: 100 },
      });
    return load(0).pipe(
      expand((page) => (page.hasNext ? load(page.skip + page.take) : EMPTY)),
      reduce((options, page) => options.concat(page.items), [] as ProfileOption[]),
    );
  }

  placeAdvantages() {
    return this.http.get<{ publicId: string; title: string }[]>(
      API + '/appointment-places/advantages',
    );
  }

  private path(resource: string, id?: string) {
    return API + '/admin/' + resource + (id === undefined ? '' : '/' + encodeURIComponent(id));
  }
}
