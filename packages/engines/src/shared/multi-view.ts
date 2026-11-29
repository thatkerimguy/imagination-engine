// Declarative multi-view windows (OVERHAUL-07B). Authored content only: a reader's tap swaps which
// authored view is visible; nothing it does is remembered or changes later prose (CLAUDE.md §2).
// All three ride on the existing `records` field type, so packages/core needs no schema change.
//   frame-hud     views[]   { label, lines (one per line), badge? }   -> tab bar
//   artifact-doc  pages[]   { heading?, body }                        -> Page 1 of N
//   frame-hud     actions[] { label, reveal }                         -> tap-to-inspect rows
import { propRecords, type BlueprintProps, type BlueprintRecord } from '@kn/core/gimmicks';

export const MAX_VIEWS = 5;
export const MAX_PAGES = 8;
export const MAX_ACTIONS = 4;

export interface HudView {
  label: string;
  lines: string[];
  badge?: string;
}

export interface DocPage {
  heading?: string;
  body: string;
}

export interface HudAction {
  label: string;
  reveal: string;
}

const text = (r: BlueprintRecord, k: string): string => {
  const v = r[k];
  return typeof v === 'string' ? v.trim() : typeof v === 'number' ? String(v) : '';
};

/** `views` records -> tab views. Fewer than 2 usable views means "single view" (returns []). */
export function readViews(props: BlueprintProps): HudView[] {
  const views = propRecords(props, 'views')
    .slice(0, MAX_VIEWS)
    .map((r): HudView => {
      const badge = text(r, 'badge');
      const lines = text(r, 'lines')
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean);
      return badge ? { label: text(r, 'label'), lines, badge } : { label: text(r, 'label'), lines };
    })
    .filter((v) => v.label && v.lines.length);
  return views.length >= 2 ? views : [];
}

/** `pages` records -> document pages. Fewer than 2 usable pages means "single page" ([]). */
export function readPages(props: BlueprintProps): DocPage[] {
  const pages = propRecords(props, 'pages')
    .slice(0, MAX_PAGES)
    .map((r): DocPage => {
      const heading = text(r, 'heading');
      return heading ? { heading, body: text(r, 'body') } : { body: text(r, 'body') };
    })
    .filter((p) => p.body);
  return pages.length >= 2 ? pages : [];
}

/** `actions` records -> tap-to-inspect rows (label + the authored text it reveals). */
export function readActions(props: BlueprintProps): HudAction[] {
  return propRecords(props, 'actions')
    .slice(0, MAX_ACTIONS)
    .map((r) => ({ label: text(r, 'label'), reveal: text(r, 'reveal') }))
    .filter((a) => a.label && a.reveal);
}
