import { AdminRecord, Choice } from './admin-data';

export type FieldValue = string | number | boolean | string[] | number[] | null;
export type Draft = Record<string, FieldValue>;
export type FieldKind =
  | 'icon'
  | 'text'
  | 'textarea'
  | 'number'
  | 'select'
  | 'multiple'
  | 'checkbox'
  | 'datetime-local'
  | 'date'
  | 'time';

export interface Field {
  key: string;
  label: string;
  kind?: FieldKind;
  group?: string;
  hint?: string;
  required?: boolean;
  requiredWhen?: (draft: Draft) => boolean;
  maxLength?: number;
  min?: number;
  max?: number;
  step?: string;
  minDateKey?: string;
  maxDateKey?: string;
  choices?: Choice[];
  lookup?: string;
  when?: (draft: Draft) => boolean;
  lockedOnEdit?: boolean;
  ltr?: boolean;
}

export interface Column {
  label: string;
  key?: string;
  value?: (row: AdminRecord) => string;
  ltr?: boolean;
}

export function labelChoices(values: string[], first = 1): Choice[] {
  return values.map((label, index) => ({ value: index + first, label }));
}

export function optionLabel(choices: Choice[], value: unknown) {
  return choices.find((choice) => choice.value === value)?.label || '—';
}

export function stringValue(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

export function nullableText(value: unknown) {
  return stringValue(value).trim() || null;
}

export function idForNewRecord() {
  return btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(16))))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

const tehranClock = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Tehran',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
});
const faClock = new Intl.DateTimeFormat('fa-IR', {
  timeZone: 'Asia/Tehran',
  dateStyle: 'medium',
  timeStyle: 'short',
});

export function localDateTime(value: unknown): string {
  const date = new Date(stringValue(value));
  if (!Number.isFinite(date.getTime())) return '';
  const parts = Object.fromEntries(
    tehranClock.formatToParts(date).map((part) => [part.type, part.value]),
  );
  return (
    parts['year'] +
    '-' +
    parts['month'] +
    '-' +
    parts['day'] +
    'T' +
    parts['hour'] +
    ':' +
    parts['minute'] +
    ':' +
    parts['second']
  );
}

export function tehranDateToUtc(value: unknown): string | null {
  const local = stringValue(value);
  if (!local) return null;
  const wall = Date.parse(local + 'Z');
  if (!Number.isFinite(wall)) return null;
  const offset = Date.parse(localDateTime(new Date(wall).toISOString()) + 'Z') - wall;
  const guess = new Date(wall - offset);
  const projected = Date.parse(localDateTime(guess.toISOString()) + 'Z');
  return new Date(guess.getTime() + wall - projected).toISOString();
}

export function displayDateTime(value: unknown) {
  const date = new Date(stringValue(value));
  return Number.isFinite(date.getTime()) ? faClock.format(date) : '—';
}

export function asDraft(row: AdminRecord, fields: readonly Field[]): Draft {
  return Object.fromEntries(
    fields.map(({ key, kind }) => {
      const value = row[key];
      if (kind === 'multiple') return [key, Array.isArray(value) ? [...value] : []];
      if (kind === 'checkbox') return [key, value === true];
      if (typeof value === 'string' || typeof value === 'number') return [key, value];
      return [key, kind === 'number' || kind === 'select' ? null : ''];
    }),
  );
}

export function asRecord(value: unknown): AdminRecord {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as AdminRecord) : {};
}
