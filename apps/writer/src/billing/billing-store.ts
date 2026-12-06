// OVERHAUL-08A: offline-first Studio Unlock cache in the SQLite settings table (zero react-native
// imports). Raw Google Play purchase tokens never reach SQLite or logs: only a 16-hex digest.
// A Play outage ('unavailable') never wipes a cached unlock; only a reachable Play can revoke.
import { keys } from '../store/documents.ts';
import type { NovelRepository } from '../store/repository.ts';
import type { RestoreResult } from './billing-types.ts';

export interface BillingState {
  unlocked: boolean;
  purchaseTokenHash?: string;
  verifiedAt?: number;
  /** Only honoured when __DEV__ is true; ignored in release builds. */
  devOverride?: boolean;
}

export type RemoteEntitlement =
  { status: 'ok'; owned: boolean; purchaseToken?: string } | { status: 'unavailable' };

export const DEFAULT_BILLING_STATE: BillingState = { unlocked: false };

const KEY = keys.setting('billing');
const HASH_RE = /^[0-9a-f]{16}$/;

function fnv1a(input: string, seed: number, prime: number): number {
  let h = seed >>> 0;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, prime) >>> 0;
  }
  // Murmur3 fmix32 avalanche so close tokens never share digest prefixes.
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b) >>> 0;
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35) >>> 0;
  h ^= h >>> 16;
  return h >>> 0;
}

/** Deterministic, non-reversible 64-bit digest (two independent 32-bit passes) as 16 hex chars. */
export function hashPurchaseToken(token: string): string {
  const a = fnv1a(token, 0x811c9dc5, 0x01000193);
  const b = fnv1a(token, 0x050c5d1f, 0x01000197);
  return a.toString(16).padStart(8, '0') + b.toString(16).padStart(8, '0');
}

export function sanitizeBillingState(raw: unknown): BillingState {
  if (typeof raw !== 'object' || raw === null) return { ...DEFAULT_BILLING_STATE };
  const r = raw as Record<string, unknown>;
  const out: BillingState = { unlocked: r.unlocked === true };
  if (typeof r.purchaseTokenHash === 'string' && HASH_RE.test(r.purchaseTokenHash))
    out.purchaseTokenHash = r.purchaseTokenHash;
  if (typeof r.verifiedAt === 'number' && Number.isFinite(r.verifiedAt) && r.verifiedAt >= 0)
    out.verifiedAt = r.verifiedAt;
  if (typeof r.devOverride === 'boolean') out.devOverride = r.devOverride;
  return out;
}

export async function loadBillingState(repo: NovelRepository): Promise<BillingState> {
  try {
    return sanitizeBillingState((await repo.docs.read<unknown>(KEY))?.data);
  } catch {
    return { ...DEFAULT_BILLING_STATE };
  }
}

export async function saveBillingState(repo: NovelRepository, next: BillingState): Promise<void> {
  await repo.docs.write(KEY, sanitizeBillingState(next));
}

const withDev = (next: BillingState, prev: BillingState): BillingState =>
  typeof prev.devOverride === 'boolean' ? { ...next, devOverride: prev.devOverride } : next;

export async function applyVerifiedPurchase(
  repo: NovelRepository,
  purchaseToken: string,
  now?: number,
): Promise<BillingState> {
  const prev = await loadBillingState(repo);
  const next = withDev(
    {
      unlocked: true,
      purchaseTokenHash: hashPurchaseToken(purchaseToken),
      verifiedAt: now ?? Date.now(),
    },
    prev,
  );
  await saveBillingState(repo, next);
  return next;
}

export async function reconcileRemoteEntitlement(
  repo: NovelRepository,
  result: RemoteEntitlement,
  now?: number,
): Promise<BillingState> {
  const prev = await loadBillingState(repo);
  if (result.status === 'unavailable') return prev;
  const verifiedAt = now ?? Date.now();
  let next: BillingState;
  if (result.owned) {
    const hash = result.purchaseToken
      ? hashPurchaseToken(result.purchaseToken)
      : prev.purchaseTokenHash;
    next = withDev(
      { unlocked: true, ...(hash ? { purchaseTokenHash: hash } : {}), verifiedAt },
      prev,
    );
  } else {
    next = withDev({ unlocked: false, verifiedAt }, prev);
  }
  await saveBillingState(repo, next);
  return next;
}

export function effectiveUnlocked(state: BillingState, isDev: boolean): boolean {
  if (isDev && typeof state.devOverride === 'boolean') return state.devOverride;
  return state.unlocked;
}

/** Web (defaultUnlocked) stays open unless a dev override is set; Android follows the cache. */
export function resolveUnlocked(
  state: BillingState,
  defaultUnlocked: boolean,
  isDev: boolean,
): boolean {
  const dev = isDev && typeof state.devOverride === 'boolean';
  return defaultUnlocked && !dev ? true : effectiveUnlocked(state, isDev);
}

export function withDevOverride(state: BillingState, next: boolean | undefined): BillingState {
  const out: BillingState = { ...state };
  if (next === undefined) delete out.devOverride;
  else out.devOverride = next;
  return out;
}

export function remoteFromRestore(r: RestoreResult): RemoteEntitlement {
  if (r.status === 'unavailable') return { status: 'unavailable' };
  if (!r.owned) return { status: 'ok', owned: false };
  return r.purchaseToken
    ? { status: 'ok', owned: true, purchaseToken: r.purchaseToken }
    : { status: 'ok', owned: true };
}
