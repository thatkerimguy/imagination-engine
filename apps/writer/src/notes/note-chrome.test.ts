import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { en } from '../i18n/strings-en.ts';
import { es } from '../i18n/strings-es.ts';
import { tr } from '../i18n/strings-tr.ts';

const src = (f: string): string => readFileSync(join(__dirname, f), 'utf8');

describe('note chrome is localized', () => {
  it('NoteTopBar labels come from i18n keys', () => {
    const code = src('NoteTopBar.tsx');
    for (const key of ['note.undo', 'note.redo', 'note.more', 'common.back', 'note.statsA11y'])
      expect(en[key as keyof typeof en], key).toBeTruthy();
    expect(code).toContain("t('note.undo')");
    expect(code).toContain("t('note.redo')");
    expect(code).toContain("t('note.more')");
    expect(code).not.toMatch(/accessibilityLabel="[A-Z]/);
  });

  it('note keys are translated in tr and es', () => {
    const keys = Object.keys(en).filter((k) => k.startsWith('note.')) as (keyof typeof en)[];
    for (const k of keys) {
      expect(tr[k], `tr ${k}`).not.toBe(en[k]);
      expect(es[k], `es ${k}`).not.toBe(en[k]);
    }
  });
});
