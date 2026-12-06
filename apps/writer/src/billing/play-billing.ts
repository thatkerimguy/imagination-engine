// OVERHAUL-08A: Android adapter over the local KnPlayBilling native module
// (plugins/android-play-billing.js). Never throws; a missing module reads as 'unavailable'.
import { NativeModules, Platform } from 'react-native';
import type {
  ConnectionInfo,
  PlayBillingAdapter,
  ProductInfo,
  PurchaseResult,
  RestoreResult,
} from './billing-types.ts';

interface KnPlayBillingNative {
  initConnection(): Promise<unknown>;
  fetchProduct(sku: string): Promise<unknown>;
  requestPurchase(sku: string): Promise<unknown>;
  restorePurchases(sku: string): Promise<unknown>;
}

function native(): KnPlayBillingNative | null {
  if (Platform.OS !== 'android') return null;
  const mod = (NativeModules as { KnPlayBilling?: KnPlayBillingNative }).KnPlayBilling;
  return mod && typeof mod.requestPurchase === 'function' ? mod : null;
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;
const num = (v: unknown): number | undefined => (typeof v === 'number' ? v : undefined);
const str = (v: unknown): string | undefined => (typeof v === 'string' ? v : undefined);

const PURCHASE_STATES = new Set(['pending', 'cancelled', 'busy']);

function toPurchase(raw: unknown): PurchaseResult {
  if (!isObj(raw)) return { status: 'unavailable' };
  const token = str(raw.purchaseToken);
  if (raw.status === 'purchased' && token) return { status: 'purchased', purchaseToken: token };
  if (typeof raw.status === 'string' && PURCHASE_STATES.has(raw.status))
    return { status: raw.status as 'pending' | 'cancelled' | 'busy' };
  const detail = { code: num(raw.code), message: str(raw.message) };
  return raw.status === 'error'
    ? { status: 'error', ...detail }
    : { status: 'unavailable', ...detail };
}

function toRestore(raw: unknown): RestoreResult {
  if (!isObj(raw) || raw.status !== 'ok') return { status: 'unavailable', owned: false };
  if (raw.owned === true)
    return { status: 'ok', owned: true, purchaseToken: str(raw.purchaseToken) };
  return { status: 'ok', owned: false, pending: raw.pending === true };
}

function toProduct(raw: unknown, sku: string): ProductInfo {
  if (!isObj(raw) || raw.ok !== true)
    return { ok: false, code: isObj(raw) ? num(raw.code) : undefined };
  return { ok: true, sku, formattedPrice: str(raw.formattedPrice), title: str(raw.title) };
}

async function call<T>(
  run: (m: KnPlayBillingNative) => Promise<unknown>,
  map: (raw: unknown) => T,
  fallback: T,
): Promise<T> {
  const mod = native();
  if (!mod) return fallback;
  try {
    return map(await run(mod));
  } catch {
    return fallback;
  }
}

export const playBilling: PlayBillingAdapter = {
  defaultUnlocked: false,
  initConnection: () =>
    call<ConnectionInfo>(
      (m) => m.initConnection(),
      (r) => ({ ok: isObj(r) && r.ok === true, code: isObj(r) ? num(r.code) : undefined }),
      { ok: false },
    ),
  fetchProduct: (sku) =>
    call(
      (m) => m.fetchProduct(sku),
      (r) => toProduct(r, sku),
      { ok: false },
    ),
  requestPurchase: (sku) =>
    call((m) => m.requestPurchase(sku), toPurchase, { status: 'unavailable' }),
  restorePurchases: (sku) =>
    call((m) => m.restorePurchases(sku), toRestore, { status: 'unavailable', owned: false }),
};
