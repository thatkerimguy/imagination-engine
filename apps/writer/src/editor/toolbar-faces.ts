// Glyphs, labels and grouping for the docked formatting bar's buttons (pure data).
import type { ToolId } from '../store/writer-prefs.ts';
import type { GlyphName } from '../ui/Glyph.tsx';

export type FaceMark = 'strike' | 'highlight' | 'fgColor' | 'quote';
/** `mark` = drawn typographic face; `text` = plain letters (`badge` sets the compact H1/H2/H3 size). */
export type Face = { icon: GlyphName } | { mark: FaceMark } | { text: string; badge?: boolean };

export const FACES: Readonly<Record<ToolId, Face>> = {
  tab: { icon: 'chevrons-right' },
  bold: { icon: 'bold' },
  italic: { icon: 'italic' },
  underline: { icon: 'underline' },
  strike: { mark: 'strike' },
  highlight: { mark: 'highlight' },
  h1: { text: 'H1', badge: true },
  h2: { text: 'H2', badge: true },
  h3: { text: 'H3', badge: true },
  align: { icon: 'align-left' },
  quote: { mark: 'quote' },
  bullet: { icon: 'list' },
  fgColor: { mark: 'fgColor' },
  bgColor: { icon: 'droplet' },
  comment: { icon: 'message-circle' },
  separator: { icon: 'minus' },
  addProse: { icon: 'plus' },
  addDialogue: { icon: 'message-square' },
  addScene: { icon: 'more-horizontal' },
  addGimmick: { icon: 'zap' },
};

/** Add-block tools live in the pinned `+ Insert` popover, not in the scrolling strip. */
export const ADD_TOOLS: ReadonlySet<ToolId> = new Set<ToolId>([
  'addProse',
  'addDialogue',
  'addScene',
  'addGimmick',
]);

export const LABELS: Readonly<Record<ToolId, string>> = {
  tab: 'Tab',
  bold: 'Bold',
  italic: 'Italic',
  underline: 'Underline',
  strike: 'Strikethrough',
  highlight: 'Highlight',
  h1: 'Heading 1',
  h2: 'Heading 2',
  h3: 'Heading 3',
  align: 'Alignment',
  quote: 'Quote',
  bullet: 'Bulleted list',
  fgColor: 'Text colour',
  bgColor: 'Background colour',
  comment: 'Comment',
  separator: 'Separator',
  addProse: 'Add prose block',
  addDialogue: 'Add dialogue block',
  addScene: 'Add scene break',
  addGimmick: 'Add gimmick',
};

export const TEXT_TOOLS: ReadonlySet<ToolId> = new Set<ToolId>([
  'tab',
  'bold',
  'italic',
  'underline',
  'strike',
  'highlight',
  'h1',
  'h2',
  'h3',
  'align',
  'quote',
  'bullet',
  'fgColor',
  'bgColor',
  'comment',
  'separator',
]);

const HEADINGS: readonly ToolId[] = ['h1', 'h2', 'h3'];

/** One `H` button replaces h1/h2/h3: it cycles H1 → H2 → H3 → off using the same tool handlers. */
export function nextHeadingTool(active: Partial<Record<ToolId, boolean>>): ToolId {
  const at = HEADINGS.findIndex((h) => active[h]);
  return at < 0 ? 'h1' : (HEADINGS[at + 1] ?? 'h3');
}

export const isHeadingTool = (id: ToolId): boolean => HEADINGS.includes(id);

/** Strip order: the Author's order, one `H` where the first heading sat, `@` right after quote. */
export function stripTools(
  order: readonly ToolId[],
  hidden: readonly ToolId[],
  withMention: boolean,
): (ToolId | 'heading' | 'mention')[] {
  const out: (ToolId | 'heading' | 'mention')[] = [];
  let heading = false;
  for (const id of order) {
    if (id === 'tab' || hidden.includes(id) || ADD_TOOLS.has(id)) continue;
    if (isHeadingTool(id)) {
      if (!heading) out.push('heading');
      heading = true;
      continue;
    }
    out.push(id);
    if (id === 'quote' && withMention) out.push('mention');
  }
  if (withMention && !out.includes('mention')) out.push('mention');
  return out;
}
