// Live Preview quality-tier segments (Auto / Full / Light / Calm; internal tiers unchanged).
import type { SegmentOption } from '../ui/SegmentControl.tsx';
import { PREVIEW_TIERS, type PreviewTier } from './protocol.ts';

const TIER_LABEL: Record<PreviewTier, string> = {
  auto: 'Auto',
  high: 'Full',
  lite: 'Light',
  reduced: 'Calm',
};

export const TIER_SEGMENTS: readonly SegmentOption<PreviewTier>[] = PREVIEW_TIERS.map((t) => ({
  value: t,
  label: TIER_LABEL[t],
  testID: `preview-tier-${t}`,
}));
