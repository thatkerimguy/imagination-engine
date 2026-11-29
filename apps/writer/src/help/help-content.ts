// Pure copy + data for Help & Legal (100% offline).
import type { StringKey } from '../i18n/i18n.ts';
import type { GlyphName } from '../ui/Glyph.tsx';

export interface HelpCard {
  icon: GlyphName;
  titleKey: StringKey;
  bodyKey: StringKey;
}

export const MARKUP_ROWS: readonly { syntax: string; resultKey: StringKey }[] = [
  { syntax: '**bold**', resultKey: 'help.body.fmt.bold' },
  { syntax: '*italic*', resultKey: 'help.body.fmt.italic' },
  { syntax: '++underline++', resultKey: 'help.body.fmt.underline' },
  { syntax: '~~strike~~', resultKey: 'help.body.fmt.strike' },
  { syntax: '==highlight==', resultKey: 'help.body.fmt.highlight' },
];

export const MARKUP_NOTE_KEY: StringKey = 'help.body.markupNote';

export const BACKUP_CARDS: readonly HelpCard[] = [
  {
    icon: 'hard-drive',
    titleKey: 'help.body.backup.folder.title',
    bodyKey: 'help.body.backup.folder.body',
  },
  {
    icon: 'trash-2',
    titleKey: 'help.body.backup.trash.title',
    bodyKey: 'help.body.backup.trash.body',
  },
  {
    icon: 'book-open',
    titleKey: 'help.body.backup.epub.title',
    bodyKey: 'help.body.backup.epub.body',
  },
  { icon: 'globe', titleKey: 'help.body.backup.web.title', bodyKey: 'help.body.backup.web.body' },
];

export const WHATS_NEW_KEYS: readonly StringKey[] = [
  'help.body.new.1',
  'help.body.new.2',
  'help.body.new.3',
  'help.body.new.4',
];

export interface LicenseEntry {
  /** Proper names / copyright lines stay verbatim; a key replaces the text where it is prose. */
  name: string;
  nameKey?: StringKey;
  license: string;
  notice: string;
  noticeKey?: StringKey;
}

export const OFL_KEY: StringKey = 'help.body.ofl';

export const LICENSES: readonly LicenseEntry[] = [
  {
    name: 'Lora, Merriweather, Literata, Crimson Pro, EB Garamond, Source Serif 4, Inter, Source Sans 3, Atkinson Hyperlegible, JetBrains Mono',
    license: 'SIL OFL 1.1',
    notice: 'Copyright their respective authors, distributed via Google Fonts.',
    noticeKey: 'help.body.lic.fontsNotice',
  },
  {
    name: 'React Native, React',
    license: 'MIT',
    notice: 'Copyright Meta Platforms, Inc. and affiliates.',
  },
  { name: 'Expo and Expo modules', license: 'MIT', notice: 'Copyright 650 Industries, Inc.' },
  { name: 'Feather Icons', license: 'MIT', notice: 'Copyright Cole Bemis.' },
  { name: 'fflate', license: 'MIT', notice: 'Copyright Arjun Barrett.' },
  { name: 'zod', license: 'MIT', notice: 'Copyright Colin McDonnell.' },
  {
    name: 'Three.js (web reader only)',
    nameKey: 'help.body.lic.threeName',
    license: 'MIT',
    notice: 'Copyright three.js authors.',
  },
];

export const MIT_KEY: StringKey = 'help.body.mit';
export const PRIVACY_KEY: StringKey = 'help.body.privacy';
export const TERMS_KEY: StringKey = 'help.body.terms';

export type LegalPage = 'terms' | 'privacy' | 'takedown';

/** `<base>/legal/<page>`, or '' when no (valid) API base URL is configured. */
/** Fallback host for the legal pages when no Publish API URL is configured (launch domain). */
export const DEFAULT_LEGAL_BASE = 'https://read.imaginationengine.app';

export function legalUrl(base: string, page: LegalPage): string {
  const trimmed = base.trim().replace(/\/+$/, '');
  return /^https?:\/\/[^/\s]+/i.test(trimmed) ? `${trimmed}/legal/${page}` : '';
}
