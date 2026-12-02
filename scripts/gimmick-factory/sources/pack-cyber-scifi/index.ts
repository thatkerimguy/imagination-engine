// Cyber & Sci-Fi: seven new blueprints (terminal, O2 meter, intercom, redaction, bridge bed,
// red-alert pulse, boarding pass).
import { base, look } from '../kit.ts';
import type { GimmickBlueprint } from '../kit.ts';
import { SCIFI_B } from './part-b.ts';
import {
  ALCHEMY_FIELDS,
  CHAT_FIELDS,
  HUD_FIELDS,
  METER_FIELDS,
  alchemyExports,
  chatExports,
  hudExports,
  meterExports,
  msgs,
} from '../speculative-kit.ts';

const SCIFI_A: GimmickBlueprint[] = [
  {
    ...base,
    id: 'orbital-burn-advisory',
    engine: 'frame-hud',
    genre: 'scifi',
    subgenre: 'flight-terminal',
    mood: ['clinical', 'tense'],
    tags: ['burn', 'orbit', 'delta-v', 'terminal'],
    name: 'Orbital Burn Advisory',
    tagline: 'A flight-computer printout counting down to an engine burn.',
    fields: HUD_FIELDS,
    defaultProps: {
      header: 'NAV ADVISORY 0417',
      title: 'Plane change burn at periapsis',
      badge: 'T-00:09:40',
      lines: [
        'Delta-v required: 412 m/s',
        'Propellant margin: 3.1 percent',
        'Attitude: retrograde, hold 0.4 deg',
        'Abort window closes at T-00:02:00',
      ],
      footer: 'Crew acknowledgement required.',
      sound: true,
    },
    sampleProps: {
      header: 'NAV ADVISORY 0422',
      title: 'Debris cone, bearing 214',
      badge: 'T-00:01:15',
      lines: ['Closing at 6.8 km/s', 'Thruster pulse 2 s advised'],
      footer: 'Computer recommends: duck.',
      accentRole: 'warning',
    },
    visual: look('terminal', { borderStyle: 'hairline', motionPreset: 'type' }),
    sound: { patch: 'beep', gain: 0.45 },
    haptics: 'tap',
    exports: hudExports('> '),
  },
  {
    ...base,
    id: 'airlock-o2-telemetry',
    engine: 'telemetry-meter',
    genre: 'scifi',
    subgenre: 'eva-survival',
    mood: ['claustrophobic', 'urgent'],
    tags: ['oxygen', 'airlock', 'eva', 'countdown'],
    name: 'Airlock O2 Telemetry',
    tagline: 'An oxygen gauge draining while the airlock cycles.',
    fields: METER_FIELDS,
    defaultProps: {
      label: 'Suit O2 reserve',
      unit: 'min',
      value: 11,
      max: 45,
      threshold: 15,
      items: [
        { name: 'Cabin pressure', value: 38, max: 101 },
        { name: 'Suit CO2', value: 6, max: 10 },
      ],
      style: 'countdown',
      sound: true,
    },
    sampleProps: {
      label: 'Lock cycle',
      unit: 's',
      value: 74,
      max: 180,
      items: [{ name: 'Outer door seal', value: 20, max: 100 }],
    },
    visual: look('countdown', {
      borderStyle: 'hairline',
      motionPreset: 'pulse',
      accentRole: 'warning',
    }),
    sound: { patch: 'beep', gain: 0.4 },
    exports: meterExports,
  },
  {
    ...base,
    id: 'crew-intercom-chat',
    engine: 'chat-thread',
    genre: 'scifi',
    subgenre: 'ship-intercom',
    mood: ['tense', 'terse'],
    tags: ['intercom', 'crew', 'bridge', 'comms'],
    name: 'Crew Intercom',
    tagline: 'Short intercom calls between bulkheads as the hull creaks.',
    fields: CHAT_FIELDS,
    defaultProps: {
      channel: 'Deck 4 to Bridge',
      encryption: 'open',
      messages: msgs(
        ['Okafor', 'Bridge, Deck 4. Frame 22 is singing.', 'left', '03:12'],
        ['Bridge', 'Singing how?', 'right', '03:12'],
        ['Okafor', 'Like a wet finger on a glass.', 'left', '03:13'],
        ['Bridge', 'Everyone off 4. Now.', 'right', '03:13'],
      ),
      lineDelay: 1.2,
      sound: true,
    },
    sampleProps: {
      channel: 'Galley to Engineering',
      encryption: 'open',
      messages: msgs(
        ['Galley', 'Who sealed the cold store?', 'left'],
        ['Engineering', 'Not me. Not anyone.', 'right'],
      ),
      lineDelay: 1.4,
    },
    visual: look('intercom', { borderStyle: 'hairline', motionPreset: 'rise' }),
    sound: { patch: 'click', gain: 0.35 },
    haptics: 'tap',
    exports: chatExports('[INTERCOM] '),
  },
  {
    ...base,
    id: 'black-box-redaction',
    engine: 'text-alchemy',
    genre: 'scifi',
    subgenre: 'flight-recorder',
    mood: ['clinical', 'ominous'],
    tags: ['black-box', 'recorder', 'redact', 'inquiry'],
    name: 'Redacted Black-Box Log',
    tagline: 'A flight-recorder transcript with the last forty seconds blacked out.',
    fields: ALCHEMY_FIELDS,
    defaultProps: {
      mode: 'redact',
      initialText:
        'T+212 Captain: Hold her steady. T+231 [[First Officer: the thing is in the cargo bay]]. T+244 [[Captain: seal the door]]. T+252 Recording ends.',
      alteredText: 'Inquiry board: sections withheld under Charter 9.',
      hint: 'Tap a bar to read it.',
    },
    sampleProps: {
      mode: 'redact',
      initialText:
        'Telemetry stops at 41 km. [[Pilot pulse was 38 beats per minute]]. No distress call.',
      alteredText: 'Withheld.',
      hint: '',
    },
    visual: look('redact', {
      borderStyle: 'hairline',
      motionPreset: 'fade',
      accentRole: 'neutral',
    }),
    exports: alchemyExports,
  },
];

const CURATED = new Set(['crew-intercom-chat']);
export const NEW_BLUEPRINTS: GimmickBlueprint[] = [...SCIFI_A, ...SCIFI_B].filter((b) =>
  CURATED.has(b.id),
);
