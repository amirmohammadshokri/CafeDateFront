import { DecimalPipe } from '@angular/common';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule, NgForm } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { finalize, Observable } from 'rxjs';
import { SessionStore } from '../../core/auth/session.store';
import { BaseModal } from '../../shared/components/base-modal';
import { FormActions } from '../../shared/components/form-actions';
import { applyApiError } from '../../shared/models/api-error';
import {
  AdminData,
  AppFeature,
  SubscriptionDraft,
  SubscriptionFeature,
  SubscriptionPlan,
  SubscriptionPlanAction,
} from './admin-data';

interface PriceInput {
  period: number;
  label: string;
  previousPrice: boolean;
  price: number | null;
  giftBoostCount: number | null;
}

interface FeatureInput extends SubscriptionFeature {
  label: string;
  enabled: boolean;
}

const periods = [
  { period: 1, label: 'هفتگی' },
  { period: 2, label: 'ماهانه' },
  { period: 3, label: 'سالانه' },
];

@Component({
  selector: 'app-subscription-plans-page',
  imports: [DecimalPipe, FormsModule, ButtonModule, BaseModal, FormActions],
  templateUrl: './subscription-plans-page.html',
  styleUrls: ['./admin-resource-page.scss', './subscription-plans-page.scss'],
})
export class SubscriptionPlansPage {
  private readonly api = inject(AdminData);
  private readonly destroy = inject(DestroyRef);
  private readonly session = inject(SessionStore);
  readonly plans = signal<SubscriptionPlan[]>([]);
  readonly loading = signal(false);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly editorError = signal('');
  readonly featureError = signal('');
  readonly success = signal('');
  private features: AppFeature[] = [];
  readonly featuresLoading = signal(false);
  editing: SubscriptionPlan | null = null;
  confirmation: { plan: SubscriptionPlan; action: 'publish' | 'delete' } | null = null;
  prices: PriceInput[] = [];
  draftFeatures: FeatureInput[] = [];

  constructor() {
    this.load();
    if (this.session.has('Features.Read')) this.loadFeatures();
  }

  load() {
    if (this.loading() || this.busy()) return;
    this.loading.set(true);
    this.error.set('');
    this.api
      .subscriptionPlans()
      .pipe(
        finalize(() => this.loading.set(false)),
        takeUntilDestroyed(this.destroy),
      )
      .subscribe({
        next: (plans) => this.plans.set(plans),
        error: (error) => this.error.set(applyApiError(error)),
      });
  }

  private loadFeatures() {
    this.featuresLoading.set(true);
    this.api
      .subscriptionFeatures()
      .pipe(
        finalize(() => this.featuresLoading.set(false)),
        takeUntilDestroyed(this.destroy),
      )
      .subscribe({
        next: (features) => {
          this.features = features;
        },
        error: (error) => this.featureError.set(applyApiError(error)),
      });
  }

  planTitle(plan: SubscriptionPlan) {
    return (
      ({ 1: 'رایگان', 2: 'پلاس', 3: 'پرو' } as Record<number, string>)[plan.code] ?? plan.title
    );
  }

  featureTitle(id: string) {
    return this.features.find(feature => feature.publicId === id)?.title ?? 'قابلیت ثبت‌شده';
  }
  periodTitle(period: number) {
    return periods.find(item => item.period === period)?.label ?? 'نامشخص';
  }

  canPublish(plan: SubscriptionPlan) {
    const draft = plan.draft;
    return (
      !!draft &&
      (plan.code === 1 ||
        periods.every(({ period }) => draft.prices.some((price) => price.period === period)))
    );
  }

  editDraft(plan: SubscriptionPlan) {
    const draft = plan.draft;
    if (!draft || this.busy() || this.featuresLoading()) return;
    this.editorError.set('');
    this.prices =
      plan.code === 1
        ? []
        : periods.map((period) => {
            const price = draft.prices.find((row) => row.period === period.period);
            return {
              ...period,
              previousPrice: !!price,
              price: price?.price ?? null,
              giftBoostCount: price?.giftBoostCount ?? 0,
            };
          });
    const choices = new Map(
      this.features.map((feature) => [
        feature.publicId,
        feature.title + (feature.isActive ? '' : ' (غیرفعال)'),
      ]),
    );
    const selected = new Map(draft.features.map((feature) => [feature.featurePublicId, feature]));
    for (const id of selected.keys()) {
      if (!choices.has(id)) choices.set(id, id);
    }
    this.draftFeatures = [...choices].map(([featurePublicId, label]) => ({
      featurePublicId,
      label,
      enabled: selected.has(featurePublicId),
      isUnlimited: selected.get(featurePublicId)?.isUnlimited ?? true,
      hourlyLimit: selected.get(featurePublicId)?.hourlyLimit ?? null,
      dailyLimit: selected.get(featurePublicId)?.dailyLimit ?? null,
    }));
    this.editing = plan;
  }

  saveDraft(form: NgForm) {
    const plan = this.editing;
    if (!plan || this.busy()) return;
    const priceFieldsValid = this.prices.every(({ price, giftBoostCount, previousPrice }) =>
      price === null
        ? !previousPrice && (giftBoostCount === 0 || giftBoostCount === null)
        : Number.isFinite(price) && price > 0 && this.isInteger(giftBoostCount, 0),
    );
    const featuresValid = this.draftFeatures.every(
      (feature) =>
        !feature.enabled ||
        feature.isUnlimited ||
        ((feature.hourlyLimit !== null || feature.dailyLimit !== null) &&
          (feature.hourlyLimit === null || this.isInteger(feature.hourlyLimit, 1)) &&
          (feature.dailyLimit === null || this.isInteger(feature.dailyLimit, 1))),
    );
    if (form.invalid || !priceFieldsValid || !featuresValid) {
      form.control.markAllAsTouched();
      this.editorError.set(
        'قیمت باید مثبت و تعداد هدیه صحیح و نامنفی باشد. برای هر قابلیت محدود، حداقل یک سقف صحیح و مثبت وارد کنید.',
      );
      return;
    }
    const payload: SubscriptionDraft = {
      prices: this.prices.flatMap(({ period, price, giftBoostCount }) =>
        price === null ? [] : [{ period, price, giftBoostCount: giftBoostCount ?? 0 }],
      ),
      features: this.draftFeatures
        .filter((feature) => feature.enabled)
        .map((feature) => ({
          featurePublicId: feature.featurePublicId,
          isUnlimited: feature.isUnlimited,
          hourlyLimit: feature.isUnlimited ? null : feature.hourlyLimit,
          dailyLimit: feature.isUnlimited ? null : feature.dailyLimit,
        })),
    };
    this.run(this.api.saveSubscriptionDraft(plan.publicId, payload), 'پیش‌نویس ذخیره شد.', true);
  }

  change(plan: SubscriptionPlan, action: SubscriptionPlanAction) {
    if (this.busy()) return;
    const messages: Record<SubscriptionPlanAction, string> = {
      create: 'پیش‌نویس ایجاد شد.',
      delete: 'پیش‌نویس حذف شد.',
      publish: 'نسخهٔ جدید منتشر شد.',
      activate: 'فروش پلن فعال شد.',
      deactivate: 'فروش پلن متوقف شد.',
    };
    this.run(this.api.changeSubscriptionPlan(plan.publicId, action), messages[action]);
  }

  private isInteger(value: number | null, min: number) {
    return value !== null && Number.isInteger(value) && value >= min && value <= 2147483647;
  }

  private run(request: Observable<SubscriptionPlan>, message: string, editor = false) {
    this.busy.set(true);
    this.error.set('');
    this.editorError.set('');
    this.success.set('');
    request
      .pipe(
        finalize(() => this.busy.set(false)),
        takeUntilDestroyed(this.destroy),
      )
      .subscribe({
        next: (updated) => {
          this.plans.update((plans) =>
            plans.map((plan) => (plan.publicId === updated.publicId ? updated : plan)),
          );
          this.confirmation = null;
          this.editing = null;
          this.success.set(message);
        },
        error: (error) => {
          this.confirmation = null;
          (editor ? this.editorError : this.error).set(applyApiError(error));
        },
      });
  }
}
