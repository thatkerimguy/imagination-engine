import { describe, expect, it } from 'vitest';
import { createMemoryDatabase } from '../db/memory-driver.ts';
import { keys } from '../store/documents.ts';
import { NovelRepository } from '../store/repository.ts';
import {
  DEFAULT_BILLING_STATE,
  applyVerifiedPurchase,
  effectiveUnlocked,
  hashPurchaseToken,
  loadBillingState,
  reconcileRemoteEntitlement,
  remoteFromRestore,
  resolveUnlocked,
  sanitizeBillingState,
  saveBillingState,
  withDevOverride,
} from './billing-store.ts';

const TOKEN = 'gplay.purchase.token.ABCDEF0123456789-secret';
const repo = (): NovelRepository => new NovelRepository(createMemoryDatabase());
const rawRow = async (r: NovelRepository): Promise<string> =>
  JSON.stringify(await r.docs.read<unknown>(keys.setting('billing')));

describe('billing store', () => {
  it('loads the locked default when nothing is stored', async () => {
    expect(await loadBillingState(repo())).toEqual(DEFAULT_BILLING_STATE);
  });

  it('falls back to defaults for corrupt rows', async () => {
    const r = repo();
    await r.docs.write(keys.setting('billing'), 'garbage');
    expect(await loadBillingState(r)).toEqual(DEFAULT_BILLING_STATE);
    expect(sanitizeBillingState({ unlocked: 'yes', purchaseTokenHash: TOKEN })).toEqual({
      unlocked: false,
    });
  });

  it('hashes tokens deterministically to 16 hex chars', () => {
    const h = hashPurchaseToken(TOKEN);
    expect(h).toMatch(/^[0-9a-f]{16}$/);
    expect(hashPurchaseToken(TOKEN)).toBe(h);
    expect(hashPurchaseToken(TOKEN + 'x')).not.toBe(h);
    expect(h).not.toContain(TOKEN.slice(0, 8));
  });

  it('persists a verified purchase without the raw token', async () => {
    const r = repo();
    const s = await applyVerifiedPurchase(r, TOKEN, 1000);
    expect(s).toEqual({
      unlocked: true,
      purchaseTokenHash: hashPurchaseToken(TOKEN),
      verifiedAt: 1000,
    });
    expect(await loadBillingState(r)).toEqual(s);
    expect(await rawRow(r)).not.toContain(TOKEN);
  });

  it('preserves devOverride across a verified purchase', async () => {
    const r = repo();
    await saveBillingState(r, { unlocked: false, devOverride: false });
    expect((await applyVerifiedPurchase(r, TOKEN, 5)).devOverride).toBe(false);
  });

  it('keeps a cached unlock when Play is unavailable (offline)', async () => {
    const r = repo();
    const s = await applyVerifiedPurchase(r, TOKEN, 1000);
    expect(await reconcileRemoteEntitlement(r, { status: 'unavailable' }, 2000)).toEqual(s);
    expect(await loadBillingState(r)).toEqual(s);
  });

  it('unlocks when Play reports ownership', async () => {
    const r = repo();
    const s = await reconcileRemoteEntitlement(
      r,
      { status: 'ok', owned: true, purchaseToken: TOKEN },
      3000,
    );
    expect(s).toEqual({
      unlocked: true,
      purchaseTokenHash: hashPurchaseToken(TOKEN),
      verifiedAt: 3000,
    });
    expect(await rawRow(r)).not.toContain(TOKEN);
  });

  it('revokes on a reachable refund (owned: false)', async () => {
    const r = repo();
    await applyVerifiedPurchase(r, TOKEN, 1000);
    const s = await reconcileRemoteEntitlement(r, { status: 'ok', owned: false }, 4000);
    expect(s).toEqual({ unlocked: false, verifiedAt: 4000 });
    expect(await loadBillingState(r)).toEqual(s);
  });

  it('honours devOverride only in dev', () => {
    const s = { unlocked: false, devOverride: true };
    expect(effectiveUnlocked(s, true)).toBe(true);
    expect(effectiveUnlocked(s, false)).toBe(false);
    expect(effectiveUnlocked({ unlocked: true, devOverride: false }, false)).toBe(true);
    expect(effectiveUnlocked({ unlocked: true }, true)).toBe(true);
  });

  it('keeps Web open unless a dev override is set', () => {
    expect(resolveUnlocked({ unlocked: false }, true, false)).toBe(true);
    expect(resolveUnlocked({ unlocked: false, devOverride: false }, true, false)).toBe(true);
    expect(resolveUnlocked({ unlocked: false, devOverride: false }, true, true)).toBe(false);
    expect(resolveUnlocked({ unlocked: false, devOverride: true }, false, false)).toBe(false);
  });

  it('sets and clears the dev override', () => {
    expect(withDevOverride({ unlocked: false }, true)).toEqual({
      unlocked: false,
      devOverride: true,
    });
    expect(withDevOverride({ unlocked: true, devOverride: true }, undefined)).toEqual({
      unlocked: true,
    });
  });

  it('maps restore results to remote entitlements', () => {
    expect(remoteFromRestore({ status: 'unavailable', owned: false })).toEqual({
      status: 'unavailable',
    });
    expect(remoteFromRestore({ status: 'ok', owned: false, pending: true })).toEqual({
      status: 'ok',
      owned: false,
    });
    expect(remoteFromRestore({ status: 'ok', owned: true, purchaseToken: TOKEN })).toEqual({
      status: 'ok',
      owned: true,
      purchaseToken: TOKEN,
    });
  });
});
