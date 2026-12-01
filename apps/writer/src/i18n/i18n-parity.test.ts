import { describe, expect, it } from 'vitest';
import { formatNumber, resolveLocale, t, tn, type Locale } from './i18n.ts';
import { en, type StringKey } from './strings-en.ts';
import { es } from './strings-es.ts';
import { tr } from './strings-tr.ts';

const dicts: Readonly<Record<Exclude<Locale, 'en'>, Partial<Record<StringKey, string>>>> = {
  tr,
  es,
};
const keys = Object.keys(en) as StringKey[];
const tokens = (s: string): string[] =>
  [...s.matchAll(/\{\{\s*(\w+)\s*\}\}/g)].map((m) => m[1] ?? '').sort();

// tr/es are frozen until 08B's dedicated localization pass: missing keys cleanly fall back to `en`.
describe.each(['tr', 'es'] as const)('%s dictionary (English fallback allowed until 08B)', (loc) => {
  const d = dicts[loc];
  const present = keys.filter((k) => d[k] !== undefined);

  it('keeps the same {{placeholders}} as English on translated keys', () => {
    for (const k of present) expect(tokens(d[k]!), k).toEqual(tokens(en[k]));
  });

  it('has no empty strings on translated keys', () => {
    for (const k of present) expect(d[k]!.trim().length, k).toBeGreaterThan(0);
  });

  it('falls back cleanly to English when a key is omitted', () => {
    expect(t('section.Part', undefined, loc)).toBe(en['section.Part']);
  });
});

describe('layout budgets', () => {
  it('tab labels fit 10 chars in tr/es', () => {
    for (const loc of ['tr', 'es'] as const)
      for (const k of keys.filter((x) => x.startsWith('tab.')))
        expect(t(k, undefined, loc).length, k).toBeLessThanOrEqual(10);
  });

  it('compile.fmt hints fit their grid tile in every locale', () => {
    for (const loc of ['en', 'tr', 'es'] as const)
      for (const k of keys.filter((x) => x.startsWith('compile.fmt.'))) {
        const max = k === 'compile.fmt.royalroad' ? 16 : 22;
        expect(t(k, undefined, loc).length, k).toBeLessThanOrEqual(max);
      }
  });
});

describe('Turkish and plural helpers', () => {
  it('resolves tr/es/fallback locales', () => {
    expect(resolveLocale('system', [{ languageCode: 'tr' }])).toBe('tr');
    expect(resolveLocale('system', ['tr-TR'])).toBe('tr');
    expect(resolveLocale('system', ['tr_TR'])).toBe('tr');
    expect(resolveLocale('system', ['es-MX'])).toBe('es');
    expect(resolveLocale('system', ['fr-FR'])).toBe('en');
    expect(resolveLocale('tr', [{ languageCode: 'en' }])).toBe('tr');
  });

  it('formats Turkish numbers and strings', () => {
    expect(formatNumber(12345, 'tr')).toBe('12.345');
    expect(t('tab.library', undefined, 'tr')).toBe('Kitaplık');
  });

  it('pluralizes per locale', () => {
    expect(tn('time.days', 3, undefined, 'tr')).toBe('3 gün önce');
    expect(tn('time.days', 1, undefined, 'tr')).toBe('1 gün önce');
    expect(tn('time.days', 3, undefined, 'es')).toBe('hace 3 días');
    expect(tn('time.days', 1, undefined, 'es')).toBe('hace 1 día');
    expect(tn('trash.deletesIn', 1)).toBe('Deletes in 1 day');
    expect(tn('backlinks.count', 2)).toBe('Referenced in 2 places');
  });
});
