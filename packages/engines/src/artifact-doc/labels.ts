// artifact-doc chrome strings (en / tr / es), keyed by the reader locale. Author text is never translated.
import { readerLocale } from '../shared/i18n-reader.ts';

const T = {
  en: { prev: 'Previous', next: 'Next', page: (n: number, t: number) => `Page ${n} of ${t}` },
  tr: { prev: 'Önceki', next: 'Sonraki', page: (n: number, t: number) => `Sayfa ${n} / ${t}` },
  es: {
    prev: 'Anterior',
    next: 'Siguiente',
    page: (n: number, t: number) => `Página ${n} de ${t}`,
  },
} as const;

export const docLabels = (): (typeof T)['en'] => T[readerLocale()];
