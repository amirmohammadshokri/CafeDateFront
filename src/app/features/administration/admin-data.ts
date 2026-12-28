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

export interface SubscriptionPrice {
  period: number;
  price: number;
  giftBoostCount: number;
}

export interface SubscriptionFeature {
  featurePublicId: string;
  isUnlimited: boolean;
  hourlyLimit: number | null;
  dailyLimit: number | null;
}

export interface SubscriptionDraft {
  prices: SubscriptionPrice[];
  features: SubscriptionFeature[];
}

export interface SubscriptionVersion extends SubscriptionDraft {
  versionNumber: number;
}

export interface SubscriptionPlan {
  publicId: string;
  code: number;
  title: string;
  isActive: boolean;
  draft: SubscriptionVersion | null;
  published: SubscriptionVersion | null;
}

export interface AppFeature {
  publicId: string;
  title: string;
  isActive: boolean;
}

export interface PlaceOffer {
  publicId: string;
  title: string;
  description: string | null;
  visitNumber: number | null;
  isActive: boolean;
}
export interface PlaceSchedule {
  weeklyClosedDays: number[];
  dateOverrides: { date: string; isClosed: boolean }[];
}

export type SubscriptionPlanAction = 'create' | 'delete' | 'publish' | 'activate' | 'deactivate';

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

  toggle(resource: string, id: string, isActive: boolean, mode: 'active' | 'activate-deactivate') {
    const url = this.path(resource, id);
    if (mode === 'active') return this.http.patch<AdminRecord>(url + '/active', { isActive });
    return this.http.patch<AdminRecord>(url + (isActive ? '/activate' : '/deactivate'), null);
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

  facilityIconOptions() { return this.http.get<{code:string;title:string}[]>(API + '/admin/advantages/icon-options'); }

  profileIconOptions() {
    return this.http.get<{code:string;title:string}[]>(API + '/admin/user-info-settings/icon-options');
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

  subscriptionPlans() {
    return this.http.get<SubscriptionPlan[]>(this.path('subscription-plans'));
  }

  subscriptionFeatures() {
    const load = (skip: number) => this.http.get<Page<AppFeature>>(this.path('features'), {
      params: { skip, take: 100 },
    });
    return load(0).pipe(
      expand((page) => page.hasNext ? load(page.skip + page.take) : EMPTY),
      reduce((features, page) => features.concat(page.items), [] as AppFeature[]),
    );
  }

  changeSubscriptionPlan(id: string, action: SubscriptionPlanAction) {
    const url = this.path('subscription-plans', id);
    switch (action) {
      case 'create': return this.http.post<SubscriptionPlan>(url + '/draft', null);
      case 'delete': return this.http.delete<SubscriptionPlan>(url + '/draft');
      case 'publish': return this.http.post<SubscriptionPlan>(url + '/draft/publish', null);
      default: return this.http.patch<SubscriptionPlan>(url + '/' + action, null);
    }
  }

  saveSubscriptionDraft(id: string, draft: SubscriptionDraft) {
    return this.http.put<SubscriptionPlan>(this.path('subscription-plans', id) + '/draft', draft);
  }

  boostDuration() {
    return this.http.get<number>(this.path('boost-settings'));
  }

  saveBoostDuration(durationInMinutes: number) {
    return this.http.put<number>(this.path('boost-settings'), { durationInMinutes });
  }

  placeOffers(id: string) {
    return this.http.get<{ offers: PlaceOffer[] }>(this.path('appointment-places', id) + '/settings/offers');
  }
  savePlaceOffer(id: string, offerId: string | null, input: Pick<PlaceOffer, 'title' | 'description' | 'visitNumber'>) {
    const url = this.path('appointment-places', id) + '/settings/offers';
    return offerId === null ? this.http.post<PlaceOffer>(url, input)
      : this.http.put<PlaceOffer>(url + '/' + encodeURIComponent(offerId), input);
  }
  togglePlaceOffer(id: string, offer: PlaceOffer) {
    return this.http.patch<PlaceOffer>(this.path('appointment-places', id) + '/settings/offers/' + encodeURIComponent(offer.publicId) + '/active', { isActive: !offer.isActive });
  }
  placeSchedule(id: string) {
    return this.http.get<PlaceSchedule>(this.path('appointment-places', id) + '/settings/schedule');
  }
  savePlaceSchedule(id: string, input: PlaceSchedule) {
    return this.http.put<PlaceSchedule>(this.path('appointment-places', id) + '/settings/schedule', input);
  }

  private path(resource: string, id?: string) {
    return API + '/admin/' + resource + (id === undefined ? '' : '/' + encodeURIComponent(id));
  }
}
