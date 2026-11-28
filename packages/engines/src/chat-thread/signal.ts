// Monochrome 4-bar cellular signal glyph for the sms phone-shell header.
import { svgEl } from '../shared/dom-safe.ts';

export function signalBars(): SVGSVGElement {
  const bars = [0, 1, 2, 3].map((i) =>
    svgEl('rect', {
      x: i * 5,
      y: 12 - (i + 1) * 3,
      width: 3,
      height: (i + 1) * 3,
      rx: 0.6,
      fill: 'currentColor',
    }),
  );
  return svgEl(
    'svg',
    {
      class: 'kn-e-chat-thread__signal',
      viewBox: '0 0 18 12',
      width: 18,
      height: 12,
      'aria-hidden': 'true',
      focusable: 'false',
    },
    ...bars,
  );
}
