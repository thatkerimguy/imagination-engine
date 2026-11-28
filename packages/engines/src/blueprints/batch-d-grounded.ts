// OVERHAUL-04B: grounded 2.5D bespoke-3d spectacles (heirloom coin toss, brass desk compass).
// Pure data. Not in the 28 starter catalog yet: OVERHAUL-05's Batch 3 Historical & Campus
// blueprints build on them; the reader sandbox previews these two today.
import type { GimmickBlueprint } from '@kn/core/gimmicks';
import { base, opts, sound, text } from '../frame-hud/bp-kit.ts';

const visual = (layout: string): GimmickBlueprint['visual'] => ({
  layout,
  ornament: 'inherit',
  accentRole: 'primary',
  borderStyle: 'hairline',
  motionPreset: 'none',
});
const trigger = {
  key: 'trigger',
  label: 'Start',
  type: 'select' as const,
  options: opts('auto', 'tap'),
  optional: true,
};

export const GROUNDED_3D: GimmickBlueprint[] = [
  {
    ...base,
    id: 'heirloom-coin-toss',
    engine: 'bespoke-3d',
    genre: 'historical',
    subgenre: 'family-saga',
    mood: ['fateful', 'quiet'],
    tags: ['coin', 'toss', 'heirloom', 'brass', 'scripted'],
    name: 'Heirloom Coin Toss',
    tagline: 'An old brass coin spins up off the table and lands on the face you chose.',
    fields: [
      {
        key: 'spectacle',
        label: 'Spectacle',
        type: 'select',
        options: [{ value: 'heirloom-coin', label: 'Coin toss' }],
        optional: true,
      },
      { key: 'face', label: 'Lands on', type: 'select', options: opts('heads', 'tails', 'random') },
      text('caption', 'Caption', true),
      text('settledText', 'Calm description', true),
      trigger,
      sound,
    ],
    defaultProps: {
      spectacle: 'heirloom-coin',
      face: 'tails',
      caption: 'Grandfather flipped it once, for the farm.',
      settledText: 'The coin settles on the worn numeral.',
      trigger: 'auto',
      sound: true,
    },
    sampleProps: {
      spectacle: 'heirloom-coin',
      face: 'heads',
      caption: 'Call it before it lands.',
      settledText: 'The laurel side faces up.',
      trigger: 'tap',
      sound: true,
    },
    visual: visual('heirloom-coin'),
    haptics: 'tap',
    exports: {
      transcript: '{{caption}}\n[The coin lands {{face}}.]',
      summary: 'Coin toss: {{face}}',
      epubXhtml:
        '<aside class="kn-coin" role="note"><p><em>{{caption}}</em></p><p><small>{{settledText}}</small></p></aside>',
      royalRoadHtml:
        '<blockquote><p><i>{{caption}}</i></p><p><small>{{settledText}}</small></p></blockquote>',
    },
  },
  {
    ...base,
    id: 'brass-desk-compass',
    engine: 'bespoke-3d',
    genre: 'literary',
    subgenre: 'campus',
    mood: ['searching', 'calm'],
    tags: ['compass', 'brass', 'desk', 'heading', 'expedition'],
    name: 'Brass Desk Compass',
    tagline: 'A brass desk compass swings, overshoots and settles on the heading you set.',
    fields: [
      {
        key: 'spectacle',
        label: 'Spectacle',
        type: 'select',
        options: [{ value: 'desk-compass', label: 'Desk compass' }],
        optional: true,
      },
      { key: 'heading', label: 'Heading', type: 'number', min: 0, max: 359, step: 1, unit: 'deg' },
      text('caption', 'Caption', true),
      text('settledText', 'Calm description', true),
      trigger,
      sound,
    ],
    defaultProps: {
      spectacle: 'desk-compass',
      heading: 42,
      caption: 'The needle found the library before she did.',
      settledText: 'North-east, toward the old stacks.',
      trigger: 'auto',
      sound: true,
    },
    sampleProps: {
      spectacle: 'desk-compass',
      heading: 270,
      caption: 'West, then. Always west.',
      settledText: 'The needle rests due west.',
      trigger: 'tap',
      sound: true,
    },
    visual: visual('desk-compass'),
    haptics: 'tap',
    exports: {
      transcript: '{{caption}}\n[Compass heading {{heading}} degrees.]',
      summary: 'Compass: {{heading}} deg',
      epubXhtml:
        '<aside class="kn-compass" role="note"><p><em>{{caption}}</em></p><p><small>{{settledText}}</small></p></aside>',
      royalRoadHtml:
        '<blockquote><p><i>{{caption}}</i></p><p><small>{{settledText}}</small></p></blockquote>',
    },
  },
];
