import { advertisingTypes, advertisingRanking } from './advertising-package';
import { AdminRecord, Choice } from './admin-data';
import {
  asRecord,
  Column,
  displayDateTime,
  Draft,
  Field,
  labelChoices,
  localDateTime,
  nullableText,
  optionLabel,
  stringValue,
  tehranDateToUtc,
} from './admin-fields';

export type ResourceKey =
  | 'advantages'
  | 'advertising-plans'
  | 'appointment-places'
  | 'user-info'
  | 'profile-options'
  | 'selection-rules'
  | 'features'
  | 'boost-packages';

export interface Resource {
  title: string;
  singular: string;
  icon: string;
  endpoint: string;
  permission: string;
  idKey?: string;
  generateId?: boolean;
  searchable?: boolean;
  detail?: boolean;
  creatable?: boolean;
  deletable?: boolean;
  toggle?: 'active' | 'activate-deactivate';
  columns: Column[];
  fields: Field[];
  initial?: AdminRecord;
  prepare?: (row: AdminRecord) => AdminRecord;
  payload?: (draft: Draft, current: AdminRecord | null) => AdminRecord;
}

const types = advertisingTypes;
const ranking = advertisingRanking;
const placeTypes = labelChoices(['کافه', 'سینما', 'رستوران', 'کافه‌بازی', 'کافه‌رستوران']);
const relationship = labelChoices([
  'آشنایی',
  'همکاری',
  'رابطه بلندمدت',
  'تفریحی',
  'همسر زندگی',
  'دوستی ساده',
]);
export const profileOptionTypes = labelChoices([
  'شخصیت',
  'ویژگی فردی',
  'علاقه',
  'زبان',
  'رنگ چشم',
  'رنگ پوست',
]);
export const profileSections: Record<string, string> = {
  RelationshipGoal: 'هدف رابطه',
  EyeColor: 'رنگ چشم',
  SkinColor: 'رنگ پوست',
  Personality: 'شخصیت',
  SelfTraits: 'ویژگی‌های خودم',
  PreferredPartnerTraits: 'ویژگی‌های دلخواه طرف مقابل',
  Interests: 'علایق',
  Languages: 'زبان‌ها',
};

const profileDetails = [
  'relationshipGoal',
  'heightCm',
  'weightKg',
  'education',
  'showEducation',
  'university',
  'showUniversity',
  'showJob',
  'workplace',
  'showWorkplace',
] as const;
export const selectionSections = [
  'EyeColor',
  'SkinColor',
  'Personality',
  'SelfTraits',
  'PreferredPartnerTraits',
  'Interests',
  'Languages',
] as const;

const empty = '—';
const status: Column = { label: 'وضعیت', key: 'isActive' };
const name = (key: string): Column => ({ label: 'عنوان', key });
const lookupField = (key: string, label: string, lookup: string, group?: string): Field => ({
  key,
  label,
  kind: 'select',
  lookup,
  required: true,
  group,
});
const nullableFields = (draft: Draft, fields: readonly string[]) =>
  Object.fromEntries(fields.map((key) => [key, nullableText(draft[key])]));
const convertPhoneDigits = (value: string) =>
  value.replace(/[۰-۹٠-٩]/g, (digit) => String(digit.charCodeAt(0) - (digit >= '۰' ? 1776 : 1632)));

export const resources: Record<ResourceKey, Resource> = {
  features: {
    title: 'قابلیت‌های اپلیکیشن',
    singular: 'قابلیت',
    icon: 'pi-sliders-h',
    endpoint: 'features',
    permission: 'Features',
    toggle: 'activate-deactivate',
    columns: [name('title'), { label: 'کد', key: 'code', ltr: true }, { label: 'توضیحات', key: 'description' }, status],
    fields: [],
  },
  'boost-packages': {
    title: 'بسته‌های بوست پروفایل',
    singular: 'بسته بوست پروفایل',
    icon: 'pi-box',
    endpoint: 'boost-packages',
    permission: 'BoostPackages',
    detail: true,
    creatable: true,
    deletable: true,
    toggle: 'activate-deactivate',
    columns: [
      name('title'),
      { label: 'تعداد بوست', key: 'boostCount' },
      { label: 'قیمت (تومان)', value: (row) => Number(row['priceInTomans']).toLocaleString('fa-IR') },
      status,
    ],
    fields: [
      { key: 'title', label: 'عنوان', required: true, maxLength: 200 },
      { key: 'description', label: 'توضیحات', kind: 'textarea', maxLength: 1000 },
      { key: 'boostCount', label: 'تعداد بوست', kind: 'number', required: true, min: 1, max: 2147483647 },
      { key: 'priceInTomans', label: 'قیمت (تومان)', kind: 'number', required: true, min: 0.1, max: 999999999999999.9, step: '0.1' },
    ],
    initial: { boostCount: 1 },
    payload: (draft) => {
      const count = Number(draft['boostCount']);
      const price = Number(draft['priceInTomans']);
      if (!Number.isInteger(count) || count < 1 || count > 2147483647) throw new Error('تعداد بوست باید عدد صحیح مثبت باشد.');
      if (!(price > 0) || !Number.isInteger(price * 10)) throw new Error('قیمت تومان باید مثبت و حداکثر یک رقم اعشار باشد.');
      return { title: stringValue(draft['title']).trim(), description: nullableText(draft['description']), boostCount: count, priceInTomans: price };
    },
  },
  advantages: {
    title: 'امکانات مکان‌ها',
    singular: 'امکان',
    icon: 'pi-list-check',
    endpoint: 'advantages',
    permission: 'Advantages',
    generateId: true,
    searchable: true,
    detail: true,
    creatable: true,
    deletable: true,
    toggle: 'active',
    columns: [{label:'آیکن',key:'icon'}, name('title'), { label: 'توضیحات', key: 'description' }, status],
    fields: [
      { key: 'title', label: 'عنوان', required: true, maxLength: 100 },
      { key: 'description', label: 'توضیحات', kind: 'textarea', maxLength: 500 },
      { key: 'icon', label: 'آیکن استاندارد', kind: 'icon', lookup: 'facilityIcons' },
    ],
    payload: (draft) => ({
      title: stringValue(draft['title']).trim(),
      ...nullableFields(draft, ['description', 'icon']),
    }),
  },
  'advertising-plans': {
    title: 'پلن‌های تبلیغات مکان‌ها',
    singular: 'پلن تبلیغات مکان',
    icon: 'pi-megaphone',
    endpoint: 'advertising-plans',
    permission: 'AdvertisingPlans',
    generateId: true,
    searchable: true,
    detail: true,
    creatable: true,
    toggle: 'active',
    columns: [
      name('title'),
      { label: 'نوع', value: (row) => optionLabel(types, row['type']) },
      { label: 'قیمت (تومان)', value: (row) => Number(row['price']).toLocaleString('fa-IR') },
      { label: 'مدت / بازهٔ نمایش', value: (row) => stringValue(row['durationLabel']) || '—' },
      { label: 'روش نمایش', value: (row) => stringValue(row['rankingLabel']) || optionLabel(ranking, row['rankingStrategy']) },
      { label: 'پایان عرضه', value: (row) => displayDateTime(row['saleEndDate']) },
      status,
    ],
    fields: [
      { key: 'title', label: 'عنوان بسته', required: true, maxLength: 100, hint: 'نام روشن برای صاحب مکان؛ مثلاً بوست سریع ۳ساعته یا پروموشن آخر هفته' },
      { key: 'type', label: 'خانوادهٔ تبلیغ', kind: 'select', choices: types, required: true, hint: 'بوست از زمان فعال‌سازی محاسبه می‌شود؛ پروموشن تاریخ شروع و پایان مشخص دارد.' },
      { key: 'description', label: 'مزیت بسته برای صاحب مکان', kind: 'textarea', maxLength: 500, hint: 'محل نمایش و مزیت واقعی را بنویسید؛ رتبهٔ اول دائمی یا مشتری تضمینی وعده داده نشود.' },
      { key: 'price', label: 'قیمت بسته (تومان)', kind: 'number', required: true, min: 0, step: '0.01' },
      {
        key: 'durationInMinutes',
        label: 'مدت بوست (دقیقه)',
        kind: 'number',
        required: true,
        min: 1,
        max: 2147483647,
        step: '1',
        hint: '۱۸۰ دقیقه = ۳ ساعت؛ ۱۴۴۰ دقیقه = یک روز',
        when: (d) => d['type'] === 1,
      },
      { key: 'priority', label: 'اولویت', kind: 'number', required: true, min: 0, max: 2147483647, step: '1', when: (d) => d['rankingStrategy'] === 2, hint: 'فقط در افت زمانی مؤثر است؛ در نمایش چرخشی اثری ندارد.' },
      {
        key: 'capacity',
        label: 'سقف خرید',
        kind: 'number',
        min: 1,
        hint: 'خالی برای عرضه بدون سقف',
      },
      {
        key: 'rankingStrategy',
        label: 'روش رتبه‌بندی',
        kind: 'select',
        choices: ranking,
        required: true,
        hint: 'چرخشی پیشنهاد می‌شود؛ افت زمانی به تبلیغ تازه‌تر امتیاز بیشتری می‌دهد.',
      },
      {
        key: 'startDate',
        maxDateKey: 'endDate',
        label: 'شروع نمایش پروموشن',
        kind: 'datetime-local',
        required: true,
        group: 'زمان‌بندی تهران',
        when: (d) => d['type'] === 2,
      },
      {
        key: 'endDate',
        minDateKey: 'startDate',
        label: 'پایان نمایش پروموشن',
        kind: 'datetime-local',
        required: true,
        group: 'زمان‌بندی تهران',
        when: (d) => d['type'] === 2,
      },
      {
        key: 'saleStartDate',
        maxDateKey: 'saleEndDate',
        label: 'شروع عرضهٔ بسته',
        requiredWhen: (d) => d['type'] === 2,
        kind: 'datetime-local',
        group: 'زمان‌بندی تهران',
      },
      {
        key: 'saleEndDate',
        minDateKey: 'saleStartDate',
        label: 'پایان عرضهٔ بسته',
        requiredWhen: (d) => d['type'] === 2,
        kind: 'datetime-local',
        group: 'زمان‌بندی تهران',
      },
    ],
    initial: { type: 1, price: 0, priority: 0, rankingStrategy: 1 },
    prepare: (row) => ({
      ...row,
      ...Object.fromEntries(
        ['startDate', 'endDate', 'saleStartDate', 'saleEndDate'].map((key) => [
          key,
          localDateTime(row[key]),
        ]),
      ),
    }),
    payload: (draft) => {
      const campaign = draft['type'] === 2;
      const startDate = campaign ? tehranDateToUtc(draft['startDate']) : null;
      const endDate = campaign ? tehranDateToUtc(draft['endDate']) : null;
      const saleStartDate = tehranDateToUtc(draft['saleStartDate']);
      const saleEndDate = tehranDateToUtc(draft['saleEndDate']);
      if (campaign && (!saleStartDate || !saleEndDate))
        throw new Error('برای پروموشن، شروع و پایان عرضه را وارد کنید.');
      if (saleStartDate && saleEndDate && saleStartDate >= saleEndDate)
        throw new Error('پایان فروش باید بعد از شروع فروش باشد.');
      if (startDate && endDate && startDate >= endDate)
        throw new Error('پایان نمایش باید بعد از شروع نمایش باشد.');
      if (![1, 2].includes(Number(draft['rankingStrategy'])))
        throw new Error('یکی از روش‌های نمایش قابل ارائه را انتخاب کنید.');
      if (!campaign && (!Number.isInteger(Number(draft['durationInMinutes'])) || Number(draft['durationInMinutes']) < 1))
        throw new Error('مدت بوست باید تعداد دقیقهٔ صحیح و مثبت باشد.');
      if (campaign && saleEndDate && endDate && saleEndDate > endDate)
        throw new Error('پایان عرضه نباید پس از پایان نمایش پروموشن باشد.');
      return {
        ...draft,
        title: stringValue(draft['title']).trim(),
        description: nullableText(draft['description']),
        startDate,
        endDate,
        saleStartDate,
        saleEndDate,
        durationInMinutes: campaign ? null : draft['durationInMinutes'],
      };
    },
  },
  'appointment-places': {
    title: 'مکان‌های ملاقات',
    singular: 'مکان ملاقات',
    icon: 'pi-map-marker',
    endpoint: 'appointment-places',
    permission: 'AppointmentPlaces',
    searchable: true,
    detail: true,
    deletable: true,
    columns: [
      name('title'),
      { label: 'نوع', value: (row) => optionLabel(placeTypes, row['placeType']) },
      { label: 'شهر', key: 'cityName' },
      {
        label: 'وضعیت',
        value: (row) =>
          row['isManuallyClosed'] ? 'بسته دستی' : row['isClosed'] ? 'خارج از ساعات کار' : 'باز',
      },
    ],
    fields: [
      { key: 'title', label: 'نام مکان', required: true, maxLength: 200 },
      { key: 'placeType', label: 'نوع مکان', kind: 'select', choices: placeTypes, required: true },
      { key: 'businessPhone', label: 'تلفن مکان', ltr: true, maxLength: 16 },
      lookupField('provincePublicId', 'استان', 'provinces', 'آدرس و موقعیت'),
      lookupField('cityId', 'شهر', 'cities', 'آدرس و موقعیت'),
      {
        key: 'address',
        label: 'آدرس',
        kind: 'textarea',
        maxLength: 1000,
        required: true,
        group: 'آدرس و موقعیت',
      },
      {
        key: 'latitude',
        when: () => false,
        label: 'عرض جغرافیایی',
        kind: 'number',
        min: -90,
        max: 90,
        step: '0.000001',
        required: true,
        group: 'آدرس و موقعیت',
      },
      {
        key: 'longitude',
        when: () => false,
        label: 'طول جغرافیایی',
        kind: 'number',
        min: -180,
        max: 180,
        step: '0.000001',
        required: true,
        group: 'آدرس و موقعیت',
      },
      {
        key: 'openingTime',
        label: 'زمان شروع کار',
        kind: 'time',
        required: true,
        group: 'ساعات کار و امکانات',
      },
      {
        key: 'closingTime',
        label: 'زمان پایان کار',
        kind: 'time',
        required: true,
        group: 'ساعات کار و امکانات',
      },
      {
        key: 'isManuallyClosed',
        label: 'بسته به‌صورت دستی',
        kind: 'checkbox',
        group: 'ساعات کار و امکانات',
      },
      {
        key: 'mobilePhones',
        label: 'شماره‌های موبایل',
        kind: 'textarea',
        hint: 'حداکثر سه شماره، هر شماره در یک خط',
        ltr: true,
        group: 'ساعات کار و امکانات',
      },
      {
        key: 'advantagePublicIds',
        label: 'امکانات',
        kind: 'multiple',
        lookup: 'advantages',
        group: 'ساعات کار و امکانات',
      },
    ],
    initial: { placeType: 1, openingTime: '09:00', closingTime: '22:00' },
    prepare: (row) => ({
      ...row,
      mobilePhones: Array.isArray(row['mobilePhones']) ? row['mobilePhones'].join('\n') : '',
      advantagePublicIds: Array.isArray(row['advantages'])
        ? row['advantages'].map((entry) => asRecord(entry)['publicId'])
        : [],
    }),
    payload: (draft) => {
      const mobilePhones = convertPhoneDigits(stringValue(draft['mobilePhones']))
        .split(/[\s،,]+/)
        .filter(Boolean);
      if (
        mobilePhones.length > 3 ||
        new Set(mobilePhones).size !== mobilePhones.length ||
        mobilePhones.some((phone) => !/^09\d{9}$/.test(phone))
      ) {
        throw new Error('حداکثر سه شماره موبایل معتبر و متفاوت وارد کنید.');
      }
      if (draft['openingTime'] === draft['closingTime'])
        throw new Error('ساعت شروع و پایان کار باید متفاوت باشند.');
      return {
        placeType: draft['placeType'],
        cityId: draft['cityId'],
        title: stringValue(draft['title']).trim(),
        address: stringValue(draft['address']).trim(),
        latitude: draft['latitude'],
        longitude: draft['longitude'],
        businessPhone: nullableText(draft['businessPhone']),
        isClosed: draft['isManuallyClosed'],
        openingTime: draft['openingTime'],
        closingTime: draft['closingTime'],
        mobilePhones,
        advantagePublicIds: draft['advantagePublicIds'],
      };
    },
  },
  'user-info': {
    title: 'کاربران اپلیکیشن',
    singular: 'پروفایل',
    icon: 'pi-id-card',
    endpoint: 'user-info',
    permission: 'Users',
    searchable: true,
    detail: true,
    deletable: true,
    columns: [
      {
        label: 'نام و نام خانوادگی',
        value: (row) => stringValue(row['firstName']) + ' ' + stringValue(row['lastName']),
      },
      { label: 'نام نمایشی', key: 'nickName' },
      { label: 'سن', key: 'age' },
      {
        label: 'هدف رابطه',
        value: (row) =>
          optionLabel(relationship, asRecord(row['profileDetails'])['relationshipGoal']),
      },
    ],
    fields: [
      { key: 'firstName', label: 'نام', required: true },
      { key: 'lastName', label: 'نام خانوادگی', required: true },
      { key: 'nickName', label: 'نام نمایشی' },
      { key: 'birthDate', label: 'تاریخ تولد', kind: 'date', required: true },
      {
        key: 'gender',
        label: 'جنسیت',
        kind: 'select',
        choices: labelChoices(['مرد', 'زن', 'سایر'], 0),
        required: true,
      },
      {
        key: 'marriageStatus',
        label: 'وضعیت تأهل',
        kind: 'select',
        choices: labelChoices(['مجرد', 'در رابطه'], 0),
        required: true,
      },
      { key: 'profileImageGuid', label: 'شناسه تصویر پروفایل', ltr: true },
      { key: 'bio', label: 'درباره کاربر', kind: 'textarea' },
      lookupField('provincePublicId', 'استان', 'provinces', 'موقعیت'),
      lookupField('cityPublicId', 'شهر', 'cities', 'موقعیت'),
      {
        key: 'latitude',
        when: () => false,
        label: 'عرض جغرافیایی',
        kind: 'number',
        min: -90,
        max: 90,
        step: '0.000001',
        required: true,
        group: 'موقعیت',
      },
      {
        key: 'longitude',
        when: () => false,
        label: 'طول جغرافیایی',
        kind: 'number',
        min: -180,
        max: 180,
        step: '0.000001',
        required: true,
        group: 'موقعیت',
      },
      {
        key: 'relationshipGoal',
        label: 'هدف اصلی رابطه',
        kind: 'select',
        choices: relationship,
        group: 'اطلاعات تکمیلی',
      },
      { key: 'heightCm', label: 'قد (سانتی‌متر)', kind: 'number', min: 1, group: 'اطلاعات تکمیلی' },
      {
        key: 'weightKg',
        label: 'وزن (کیلوگرم)',
        kind: 'number',
        min: 0.01,
        max: 999.99,
        step: '0.01',
        group: 'اطلاعات تکمیلی',
      },
      { key: 'education', label: 'تحصیلات', maxLength: 200, group: 'اطلاعات تکمیلی' },
      {
        key: 'showEducation',
        label: 'نمایش عمومی تحصیلات',
        kind: 'checkbox',
        group: 'اطلاعات تکمیلی',
      },
      { key: 'university', label: 'دانشگاه', maxLength: 200, group: 'اطلاعات تکمیلی' },
      {
        key: 'showUniversity',
        label: 'نمایش عمومی دانشگاه',
        kind: 'checkbox',
        group: 'اطلاعات تکمیلی',
      },
      { key: 'job', label: 'عنوان شغلی', group: 'اطلاعات تکمیلی' },
      {
        key: 'showJob',
        label: 'نمایش عمومی عنوان شغلی',
        kind: 'checkbox',
        group: 'اطلاعات تکمیلی',
      },
      { key: 'workplace', label: 'محل کار', maxLength: 200, group: 'اطلاعات تکمیلی' },
      {
        key: 'showWorkplace',
        label: 'نمایش عمومی محل کار',
        kind: 'checkbox',
        group: 'اطلاعات تکمیلی',
      },
      ...selectionSections.map(
        (key): Field => ({
          key,
          label: profileSections[key]!,
          kind: 'multiple',
          lookup: key,
          group: 'ویژگی‌ها و علایق',
        }),
      ),
    ],
    prepare: (row) => ({
      ...row,
      ...asRecord(row['profileDetails']),
      birthDate: stringValue(row['birthDate']).slice(0, 10),
      ...profileSelectionDraft(row),
    }),
    payload: (draft, row) => {
      const goal = draft['relationshipGoal'];
      if (!goal && profileDetails.slice(1).some((key) => !!draft[key])) {
        throw new Error('برای ذخیره اطلاعات تکمیلی، هدف اصلی رابطه را انتخاب کنید.');
      }
      if (!goal && row?.['profileDetails']) throw new Error('یک هدف اصلی رابطه انتخاب کنید.');
      const old = profileSelectionDraft(row ?? {});
      const selections = Object.fromEntries(
        selectionSections
          .filter((section) => JSON.stringify(draft[section]) !== JSON.stringify(old[section]))
          .map((section) => [section, draft[section]]),
      );
      return {
        firstName: stringValue(draft['firstName']).trim(),
        lastName: stringValue(draft['lastName']).trim(),
        ...nullableFields(draft, ['nickName', 'profileImageGuid', 'bio', 'job']),
        birthDate: draft['birthDate'],
        gender: draft['gender'],
        marriageStatus: draft['marriageStatus'],
        provincePublicId: draft['provincePublicId'],
        cityPublicId: draft['cityPublicId'],
        latitude: draft['latitude'],
        longitude: draft['longitude'],
        profileDetails: goal
          ? {
              ...Object.fromEntries(profileDetails.map((key) => [key, draft[key]])),
              ...nullableFields(draft, ['education', 'university', 'workplace']),
            }
          : null,
        selections,
      };
    },
  },
  'profile-options': {
    title: 'گزینه‌های پروفایل',
    singular: 'گزینه پروفایل',
    icon: 'pi-tags',
    endpoint: 'user-info-settings/options',
    permission: 'Users',
    idKey: 'publicId',
    creatable: true,
    columns: [
      name('title'),
      { label: 'دسته', value: (row) => optionLabel(profileOptionTypes, row['type']) },
      status,
    ],
    fields: [
      {
        key: 'type',
        label: 'دسته',
        kind: 'select',
        required: true,
        choices: profileOptionTypes,
        lockedOnEdit: true,
      },
      { key: 'title', label: 'عنوان', required: true, maxLength: 100 },
      { key: 'iconCode', label: 'آیکن گزینه', kind: 'icon', lookup: 'profileIcons' },
      {
        key: 'isActive',
        label: 'فعال برای انتخاب کاربران',
        kind: 'checkbox',
        when: (d) => d['newRecord'] === false,
      },
    ],
    initial: { type: 1, isActive: true },
    payload: (draft) => ({
      title: stringValue(draft['title']).trim(),
      iconCode: stringValue(draft['iconCode']).trim() || null,
      type: draft['type'],
      isActive: draft['isActive'],
    }),
  },
  'selection-rules': {
    title: 'قوانین انتخاب پروفایل',
    singular: 'قانون انتخاب',
    icon: 'pi-sliders-h',
    endpoint: 'user-info-settings/selection-rules',
    permission: 'Users',
    idKey: 'sectionKey',
    columns: [
      {
        label: 'بخش',
        value: (row) =>
          profileSections[stringValue(row['sectionKey'])] ?? stringValue(row['sectionKey']),
      },
      { label: 'حداقل', key: 'minSelections' },
      { label: 'حداکثر', key: 'maxSelections' },
      { label: 'نوع قانون', value: (row) => (row['limitsFixed'] === true ? 'ثابت' : 'قابل تنظیم') },
    ],
    fields: [
      { key: 'sectionTitle', label: 'بخش', lockedOnEdit: true },
      { key: 'minSelections', label: 'حداقل تعداد انتخاب', kind: 'number', required: true, min: 0 },
      {
        key: 'maxSelections',
        label: 'حداکثر تعداد انتخاب',
        kind: 'number',
        required: true,
        min: 0,
      },
    ],
    prepare: (row) => ({
      ...row,
      sectionTitle: profileSections[stringValue(row['sectionKey'])] ?? row['sectionKey'],
    }),
    payload: (draft) => {
      if (Number(draft['minSelections']) > Number(draft['maxSelections'])) {
        throw new Error('حداقل انتخاب نباید بیشتر از حداکثر باشد.');
      }
      return { minSelections: draft['minSelections'], maxSelections: draft['maxSelections'] };
    },
  },
};

export function profileSelectionDraft(row: AdminRecord): Record<string, number[]> {
  const saved = Array.isArray(row['selections']) ? row['selections'].map(asRecord) : [];
  return Object.fromEntries(
    selectionSections.map((section) => [
      section,
      saved
        .filter((selection) => selection['sectionKey'] === section)
        .map((selection) => Number(selection['optionId'])),
    ]),
  );
}
