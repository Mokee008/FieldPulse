import { en, type TranslationKey } from './en.ts';
import { ta } from './ta.ts';
import type { Language } from '../types/fieldpulse.ts';

const DICTS: Record<Language, Record<TranslationKey, string>> = { en, ta };

export type { TranslationKey };

export function tr(
  lang: Language,
  key: TranslationKey,
  params?: Record<string, string | number>
): string {
  const template = DICTS[lang]?.[key] ?? DICTS.en[key] ?? key;
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (_, k) =>
    params[k] !== undefined ? String(params[k]) : `{${k}}`
  );
}

export function pick(lang: Language, enText: string, taText: string): string {
  return lang === 'ta' ? taText : enText;
}

export function formatNumber(lang: Language, num: number, maxFrac = 0): string {
  const locale = lang === 'ta' ? 'ta-IN' : 'en-IN';
  return num.toLocaleString(locale, { maximumFractionDigits: maxFrac });
}

export function formatInr(lang: Language, amount: number): string {
  const locale = lang === 'ta' ? 'ta-IN' : 'en-IN';
  return `₹${Math.round(amount).toLocaleString(locale)}`;
}
