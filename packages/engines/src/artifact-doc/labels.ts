// artifact-doc chrome strings (en / tr / es), keyed by the reader locale. Author text is never translated.
import { readerLocale } from '../shared/i18n-reader.ts';

interface DocLabels {
  prev: string;
  next: string;
  page: (n: number, t: number) => string;
}

const T: Record<'en' | 'tr' | 'es', DocLabels> = {
  en: { prev: 'Previous', next: 'Next', page: (n: number, t: number) => `Page ${n} of ${t}` },
  tr: { prev: 'Önceki', next: 'Sonraki', page: (n: number, t: number) => `Sayfa ${n} / ${t}` },
  es: {
    prev: 'Anterior',
    next: 'Siguiente',
    page: (n: number, t: number) => `Página ${n} de ${t}`,
  },
};

export const docLabels = (): DocLabels => T[readerLocale()];
