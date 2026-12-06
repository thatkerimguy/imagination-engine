// OVERHAUL-08A: Web / Playwright stub. No Play Store on Web, so everything stays open and
// `pnpm writer:export` + writer-shots keep exercising Pro exports, DNA Studio and the Cue Picker.
import type { PlayBillingAdapter } from './billing-types.ts';
import { FALLBACK_STUDIO_PRICE } from './entitlement.ts';

export const playBilling: PlayBillingAdapter = {
  defaultUnlocked: true,
  initConnection: () => Promise.resolve({ ok: true }),
  fetchProduct: (sku) => Promise.resolve({ ok: true, sku, formattedPrice: FALLBACK_STUDIO_PRICE }),
  requestPurchase: () => Promise.resolve({ status: 'unavailable', message: 'No store on web' }),
  restorePurchases: () => Promise.resolve({ status: 'unavailable', owned: false }),
};
