import { describe, expect, it } from 'vitest';
import { en } from '../i18n/strings-en.ts';
import { es } from '../i18n/strings-es.ts';
import { tr } from '../i18n/strings-tr.ts';
import { BACKUP_CARDS, LICENSES, legalUrl, MARKUP_ROWS, WHATS_NEW_KEYS } from './help-content.ts';

describe('legalUrl', () => {
  it('joins base and page', () => {
    expect(legalUrl('https://api.example.com', 'terms')).toBe(
      'https://api.example.com/legal/terms',
    );
    expect(legalUrl(' https://api.example.com/// ', 'privacy')).toBe(
      'https://api.example.com/legal/privacy',
    );
  });
  it('is empty without a valid base', () => {
    expect(legalUrl('', 'takedown')).toBe('');
    expect(legalUrl('ftp://x', 'terms')).toBe('');
    expect(legalUrl('nonsense', 'terms')).toBe('');
  });
});

describe('help content is localized', () => {
  const bodyKeys = Object.keys(en).filter((k) => k.startsWith('help.body.')) as (keyof typeof en)[];
  const ALLOWED_SAME = new Set<string>(); // brand-only strings could be listed here

  it('every help.body key differs from English in tr and es', () => {
    expect(bodyKeys.length).toBeGreaterThan(25);
    for (const k of bodyKeys) {
      if (ALLOWED_SAME.has(k)) continue;
      expect(tr[k], `tr ${k}`).not.toBe(en[k]);
      expect(es[k], `es ${k}`).not.toBe(en[k]);
    }
  });

  it('help-content references only existing body keys', () => {
    const used = [
      ...MARKUP_ROWS.map((r) => r.resultKey),
      ...BACKUP_CARDS.flatMap((c) => [c.titleKey, c.bodyKey]),
      ...WHATS_NEW_KEYS,
      ...LICENSES.flatMap((l) => [l.nameKey, l.noticeKey]),
    ].filter((k): k is NonNullable<typeof k> => k !== undefined);
    for (const k of used) expect(en[k], k).toBeTruthy();
  });
});
