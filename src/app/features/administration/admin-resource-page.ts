import { PersianTimeField } from '../../shared/components/persian-time-field';
import { advertisingPreview, advertisingTemplate, advertisingTemplates } from './advertising-package';
import { PlaceSettingsPanel } from './place-settings-panel';
import { DecimalPipe } from '@angular/common';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule, NgForm } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { MultiSelectModule } from 'primeng/multiselect';
import { finalize, forkJoin, map, Observable, of, Subscription } from 'rxjs';
import { SessionStore } from '../../core/auth/session.store';
import { BaseModal } from '../../shared/components/base-modal';
import { FormActions } from '../../shared/components/form-actions';
import { JalaliDatePicker } from '../../shared/components/jalali-date-picker';
import { applyApiError } from '../../shared/models/api-error';
import { AdminData, AdminRecord, Choice, ProfileOption, SelectionRule } from './admin-data';
import {
  asDraft,
  asRecord,
  Column,
  Draft,
  Field,
  idForNewRecord,
  stringValue,
} from './admin-fields';
import { profileOptionTypes, ResourceKey, resources } from './admin-resources';

@Component({
  selector: 'app-admin-resource-page',
  imports: [
    PersianTimeField,
    PlaceSettingsPanel,
    BaseModal,
    FormActions,
    JalaliDatePicker,
    FormsModule,
    ButtonModule,
    MultiSelectModule,
    RouterLink,
    DecimalPipe,
  ],
  templateUrl: './admin-resource-page.html',
  styleUrl: './admin-resource-page.scss',
})
export class AdminResourcePage {
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(AdminData);
  private readonly session = inject(SessionStore);
  private readonly destroy = inject(DestroyRef);
  readonly key = this.route.snapshot.data['resource'] as ResourceKey;
  readonly config = resources[this.key];
  readonly optionTypes = profileOptionTypes;
  readonly advertisingTemplates = advertisingTemplates;
  advertisingPreview() { return advertisingPreview(this.draft); }
  applyAdvertisingTemplate(id: string) {
    if (this.current || this.saving() || this.editorLoading()) return;
    this.draft = { ...this.draft, ...advertisingTemplate(id) };
  }

  readonly rows = signal<AdminRecord[]>([]);
  readonly total = signal(0);
  readonly offset = signal(0);
  readonly size = signal(20);
  readonly loading = signal(false);
  readonly operating = signal(false);
  readonly error = signal('');
  readonly success = signal('');
  searchInput = '';
  private appliedSearch = '';
  optionType = '';
  private listRequest?: Subscription;
  private editorRequest?: Subscription;
  private cityRequest?: Subscription;

  readonly editorOpen = signal(false);
  readonly editorLoading = signal(false);
  readonly citiesLoading = signal(false);
  readonly saving = signal(false);
  readonly editorError = signal('');
  readonly lookupError = signal('');
  readonly deleteError = signal('');
  settingsPlace: AdminRecord | null = null;
  current: AdminRecord | null = null;
  deleteTarget: AdminRecord | null = null;
  draft: Draft = {};
  lookups: Record<string, Choice[]> = {};
  private rules = new Map<string, SelectionRule>();

  constructor() {
    this.destroy.onDestroy(() => {
      this.listRequest?.unsubscribe();
      this.editorRequest?.unsubscribe();
      this.cityRequest?.unsubscribe();
    });
    this.load();
  }

  allowed(action: string) {
    return this.session.has(this.config.permission + '.' + action);
  }

  load(skip = this.offset()) {
    this.listRequest?.unsubscribe();
    this.loading.set(true);
    this.error.set('');
    const take = this.size();
    const request: Observable<{ items: AdminRecord[]; totalCount: number; skip: number }> =
      this.key === 'selection-rules'
        ? this.api.rules().pipe(
            map((rules) => rules.filter((rule) => !rule.limitsFixed)),
            map((rules) => ({ items: rules.map((rule) => ({ ...rule })), totalCount: rules.length, skip: 0 })),
          )
        : this.api.list(this.config.endpoint, skip, take, this.appliedSearch, this.optionType);
    this.listRequest = request.pipe(finalize(() => this.loading.set(false))).subscribe({
      next: (page) => {
        if (page.items.length === 0 && page.totalCount > 0 && skip >= page.totalCount) {
          queueMicrotask(() => this.load(Math.floor((page.totalCount - 1) / take) * take));
          return;
        }
        this.rows.set(page.items);
        this.total.set(page.totalCount);
        this.offset.set(page.totalCount > 0 ? page.skip : 0);
      },
      error: (error) => this.error.set(applyApiError(error)),
    });
  }

  search() {
    this.appliedSearch = this.searchInput.trim();
    this.load(0);
  }

  changeSize(size: number) {
    this.size.set(size);
    this.load(0);
  }

  id(row: AdminRecord): string {
    return String(row[this.config.idKey ?? 'publicId']);
  }

  cell(row: AdminRecord, column: Column): string {
    const value = column.value ? column.value(row) : row[column.key ?? ''];
    return value === null || value === undefined || value === '' ? '—' : String(value);
  }

  canEdit(row: AdminRecord) {
    return (
      !!this.config.payload && this.allowed('Update') && !(this.key === 'selection-rules' && row['limitsFixed'] === true)
    );
  }

  canToggle() {
    return !!this.config.toggle && this.allowed('Update');
  }

  open(row: AdminRecord | null) {
    if (
      row === null
        ? !this.config.creatable || !this.allowed('Create')
        : !this.canEdit(row)
    )
      return;
    this.editorRequest?.unsubscribe();
    this.cityRequest?.unsubscribe();
    this.editorOpen.set(true);
    this.editorError.set('');
    this.lookupError.set('');
    this.editorLoading.set(true);
    this.setEditorRecord(row);
    this.lookups = {};
    this.rules.clear();
    const record =
      row && this.config.detail ? this.api.get(this.config.endpoint, this.id(row)) : of(row);
    const locations = this.key === 'appointment-places' || this.key === 'user-info';
    this.editorRequest = forkJoin({
      record,
      provinces: locations ? this.api.provinces() : of([]),
      activeAdvantages: this.key === 'appointment-places' ? this.api.placeAdvantages() : of([]),
      activeProfileOptions: this.key === 'user-info' ? this.api.profileOptions() : of([]),
      facilityIcons: this.key === 'advantages' ? this.api.facilityIconOptions() : of([]),
      profileIcons: this.key === 'profile-options' ? this.api.profileIconOptions() : of([]),
      rules: this.key === 'user-info' ? this.api.rules() : of([]),
    })
      .pipe(finalize(() => this.editorLoading.set(false)))
      .subscribe({
        next: (result) => {
          this.setEditorRecord(result.record);
          this.lookups['facilityIcons'] = result.facilityIcons.map(item => ({value:item.code,label:item.title}));
          this.lookups['profileIcons'] = [{value:'',label:'بدون آیکن اختصاصی'},...result.profileIcons.map(item => ({value:item.code,label:item.title}))];
          this.lookups['provinces'] = result.provinces.map((province) => ({
            value: province.publicId,
            label: province.name,
          }));
          if (this.key === 'appointment-places') {
            const saved = Array.isArray(this.current?.['advantages'])
              ? this.current['advantages'].map(asRecord)
              : [];
            const options = new Map<string, Choice>(
              result.activeAdvantages.map((item) => [
                item.publicId,
                { value: item.publicId, label: item.title },
              ]),
            );
            for (const item of saved) {
              const id = stringValue(item['publicId']);
              if (!options.has(id))
                options.set(id, { value: id, label: stringValue(item['title']) + ' (غیرفعال)' });
            }
            this.lookups['advantages'] = [...options.values()];
          }
          if (this.key === 'user-info') {
            this.rules = new Map(result.rules.map((rule) => [rule.sectionKey, rule]));
            this.setProfileChoices(result.activeProfileOptions);
          }
          if (locations) this.loadCities(false);
        },
        error: (error) => this.lookupError.set(applyApiError(error)),
      });
  }

  private setEditorRecord(record: AdminRecord | null) {
    this.current = record;
    const initial = record
      ? (this.config.prepare?.(record) ?? record)
      : (this.config.initial ?? {});
    this.draft = { ...asDraft(initial, this.config.fields), newRecord: record === null };
  }

  close() {
    if (this.saving()) return;
    this.editorOpen.set(false);
    this.editorRequest?.unsubscribe();
    this.cityRequest?.unsubscribe();
  }

  private setProfileChoices(options: ProfileOption[]) {
    const categories: Record<string, number[]> = {
      Personality: [1],
      SelfTraits: [2],
      PreferredPartnerTraits: [1, 2],
      Interests: [3],
      Languages: [4],
      EyeColor: [5],
      SkinColor: [6],
    };
    const saved = Array.isArray(this.current?.['selections'])
      ? this.current['selections'].map(asRecord)
      : [];
    for (const [section, types] of Object.entries(categories)) {
      const current = new Map<number, Choice>(
        options
          .filter((item) => types.includes(item.type))
          .map((item) => [item.id, { value: item.id, label: item.title }]),
      );
      for (const item of saved.filter((selection) => selection['sectionKey'] === section)) {
        const id = Number(item['optionId']);
        if (!current.has(id))
          current.set(id, { value: id, label: stringValue(item['title']) + ' (غیرفعال)' });
      }
      this.lookups[section] = [...current.values()];
    }
  }

  loadCities(clear: boolean) {
    this.cityRequest?.unsubscribe();
    this.lookups['cities'] = [];
    const key = this.key === 'appointment-places' ? 'cityId' : 'cityPublicId';
    if (clear) this.draft[key] = null;
    const province = stringValue(this.draft['provincePublicId']);
    if (!province) return;
    this.citiesLoading.set(true);
    this.lookupError.set('');
    this.cityRequest = this.api
      .cities(province, this.key === 'appointment-places')
      .pipe(finalize(() => this.citiesLoading.set(false)))
      .subscribe({
        next: (cities) => (this.lookups['cities'] = cities),
        error: (error) => this.lookupError.set(applyApiError(error)),
      });
  }

  groups() {
    const groups = new Map<string, Field[]>();
    for (const field of this.config.fields) {
      if (field.key === 'latitude' || field.key === 'longitude') continue;
      if (field.when && !field.when(this.draft)) continue;
      const group = field.group ?? '';
      if (!groups.has(group)) groups.set(group, []);
      groups.get(group)!.push(field);
    }
    return [...groups].map(([title, fields]) => ({ title, fields }));
  }

  dateBound(key: string | undefined) {
    return key ? stringValue(this.draft[key]) : '';
  }

  iconClass(value: unknown): string {
    if (typeof value === 'string' && /^pi-[a-z0-9-]+$/.test(value)) return 'pi ' + value;
    const icons: Record<string,string> = {
      local_cafe_outlined:'pi pi-shop',menu_book_outlined:'pi pi-book',movie_outlined:'pi pi-video',music_note_outlined:'pi pi-volume-up',flight_outlined:'pi pi-send',location_city_outlined:'pi pi-building',forest_outlined:'pi pi-map',cake_outlined:'pi pi-gift',restaurant_outlined:'pi pi-shopping-bag',mic_external_on_outlined:'pi pi-microphone',self_improvement_outlined:'pi pi-sparkles',fitness_center_outlined:'pi pi-bolt',camera_alt_outlined:'pi pi-camera',park_outlined:'pi pi-map',hiking_outlined:'pi pi-compass',casino_outlined:'pi pi-th-large',palette_outlined:'pi pi-palette',museum_outlined:'pi pi-building-columns',edit_note_outlined:'pi pi-pencil',yard_outlined:'pi pi-sun',downhill_skiing_outlined:'pi pi-compass',sports_tennis_outlined:'pi pi-circle',pets_outlined:'pi pi-heart',person_outline:'pi pi-user',favorite_outline:'pi pi-heart',smile:'pi pi-face-smile',handshake_outlined:'pi pi-users',volunteer_activism_outlined:'pi pi-heart-fill',verified_user_outlined:'pi pi-shield',explore_outlined:'pi pi-compass',trending_up_outlined:'pi pi-chart-line',psychology_outlined:'pi pi-lightbulb',card_giftcard_outlined:'pi pi-gift',spa_outlined:'pi pi-sparkles',groups_outlined:'pi pi-users',wb_sunny_outlined:'pi pi-sun',lightbulb_outline:'pi pi-lightbulb',celebration_outlined:'pi pi-star',people_outline:'pi pi-users',language_outlined:'pi pi-globe',visibility_outlined:'pi pi-eye',interests_outlined:'pi pi-star',
    };
    return typeof value === 'string' && value ? icons[value] ?? 'pi pi-tag' : 'pi pi-ban';
  }
  choices(field: Field) {
    return field.choices ?? this.lookups[field.lookup ?? ''] ?? [];
  }

  isRequired(field: Field) {
    return field.required === true || field.requiredWhen?.(this.draft) === true;
  }

  disabled(field: Field) {
    return (
      this.editorLoading() ||
      this.saving() ||
      (field.lockedOnEdit === true && this.current !== null) ||
      (field.lookup === 'cities' && (this.citiesLoading() || !this.draft['provincePublicId'])) ||
      (this.key === 'selection-rules' &&
        field.key === 'maxSelections' &&
        this.current?.['maximumAllowed'] === 1)
    );
  }

  limit(field: Field) {
    return this.rules.get(field.key)?.maxSelections;
  }

  hint(field: Field) {
    const rule = this.rules.get(field.key);
    if (this.key === 'advertising-plans' && (field.key === 'saleStartDate' || field.key === 'saleEndDate'))
      return this.draft['type'] === 2 ? 'بازهٔ عرضه الزامی است؛ پس از پایان نمایش، بسته قابل انتخاب نیست.' : 'اختیاری؛ خالی باشد تا عرضه از نظر این تاریخ محدود نشود.';
    if (!rule) return field.hint;
    return rule.minSelections > 0
      ? 'حداقل ' + rule.minSelections + ' و حداکثر ' + rule.maxSelections + ' انتخاب'
      : 'حداکثر ' + rule.maxSelections + ' انتخاب';
  }

  maximum(field: Field) {
    if (this.key === 'selection-rules' && field.kind === 'number')
      return Number(this.current?.['maximumAllowed'] ?? 100);
    return field.max;
  }

  save(form: NgForm) {
    if (
      this.editorLoading() ||
      this.saving() ||
      this.lookupError() ||
      this.citiesLoading()
    )
      return;
    if (form.invalid) {
      form.control.markAllAsTouched();
      this.editorError.set('اطلاعات مشخص‌شده را بررسی کنید.');
      return;
    }
    const current = this.current;
    const buildPayload = this.config.payload;
    if (!buildPayload) return;
    if (current ? !this.canEdit(current) : !this.config.creatable || !this.allowed('Create'))
      return;
    let payload: AdminRecord;
    let id: string | undefined;
    try {
      payload = buildPayload(this.draft, current);
      if (!current && this.config.generateId) {
        id = idForNewRecord();
      }
    } catch (error) {
      this.editorError.set(error instanceof Error ? error.message : 'اطلاعات فرم معتبر نیست.');
      return;
    }
    this.saving.set(true);
    this.editorError.set('');
    const request = current
      ? this.api.update(this.config.endpoint, this.id(current), payload)
      : this.api.create(this.config.endpoint, payload, id);
    request
      .pipe(
        finalize(() => this.saving.set(false)),
        takeUntilDestroyed(this.destroy),
      )
      .subscribe({
        next: () => {
          this.editorOpen.set(false);
          this.success.set(current ? 'تغییرات ذخیره شد.' : 'رکورد جدید ثبت شد.');
          this.load(current ? this.offset() : 0);
        },
        error: (error) => this.editorError.set(applyApiError(error, form.form)),
      });
  }

  toggle(row: AdminRecord) {
    const mode = this.config.toggle;
    if (!mode || !this.canToggle() || this.operating()) return;
    const active = !row['isActive'];
    this.operating.set(true);
    this.error.set('');
    this.api
      .toggle(this.config.endpoint, this.id(row), active, mode)
      .pipe(
        finalize(() => this.operating.set(false)),
        takeUntilDestroyed(this.destroy),
      )
      .subscribe({
        next: () => {
          this.success.set(active ? 'رکورد فعال شد.' : 'رکورد غیرفعال شد.');
          this.load();
        },
        error: (error) => this.error.set(applyApiError(error)),
      });
  }

  confirmDelete(row: AdminRecord) {
    if (!this.allowed('Delete')) return;
    this.deleteError.set('');
    this.deleteTarget = row;
  }

  deleteName(row: AdminRecord) {
    return (
      stringValue(row['title']) ||
      [stringValue(row['firstName']), stringValue(row['lastName'])].join(' ').trim() ||
      this.id(row)
    );
  }

  remove() {
    if (!this.deleteTarget || !this.allowed('Delete') || this.operating()) return;
    this.operating.set(true);
    this.deleteError.set('');
    this.api
      .remove(this.config.endpoint, this.id(this.deleteTarget))
      .pipe(
        finalize(() => this.operating.set(false)),
        takeUntilDestroyed(this.destroy),
      )
      .subscribe({
        next: () => {
          this.deleteTarget = null;
          this.success.set('رکورد حذف شد.');
          this.load();
        },
        error: (error) => this.deleteError.set(applyApiError(error)),
      });
  }
}
