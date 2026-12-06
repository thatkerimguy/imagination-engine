// OVERHAUL-08A: quiet Play Billing reconcile for BillingProvider (Android only). After first
// paint: connect, fetch the localized price, restore. On every return to the app: restore again,
// at most once per RESUME_THROTTLE_MS. Never surfaces errors; 'unavailable' keeps the cache.
import { useCallback, useEffect, type RefObject } from 'react';
import { AppState } from 'react-native';
import type { NovelRepository } from '../store/repository.ts';
import { runAfterInteractions } from '../ui/after-interactions.ts';
import {
  reconcileRemoteEntitlement,
  remoteFromRestore,
  type BillingState,
} from './billing-store.ts';
import type { PlayBillingAdapter } from './billing-types.ts';
import { STUDIO_UNLOCK_SKU } from './entitlement.ts';

export const RESUME_THROTTLE_MS = 60_000;

export function usePlaySync(
  repo: NovelRepository,
  billing: PlayBillingAdapter,
  lastSync: RefObject<number>,
  commit: (s: BillingState) => void,
  onPrice: (price: string) => void,
): () => Promise<void> {
  const sync = useCallback(async (): Promise<void> => {
    lastSync.current = Date.now();
    const remote = await billing.restorePurchases(STUDIO_UNLOCK_SKU);
    commit(await reconcileRemoteEntitlement(repo, remoteFromRestore(remote)));
  }, [repo, billing, lastSync, commit]);

  useEffect(() => {
    if (billing.defaultUnlocked) return;
    let live = true;
    const task = runAfterInteractions(() => {
      void (async () => {
        if (!(await billing.initConnection()).ok) return;
        const product = await billing.fetchProduct(STUDIO_UNLOCK_SKU);
        if (live && product.ok && product.formattedPrice) onPrice(product.formattedPrice);
        await sync();
      })().catch(() => undefined);
    });
    const sub = AppState.addEventListener('change', (next) => {
      if (next !== 'active' || Date.now() - lastSync.current < RESUME_THROTTLE_MS) return;
      void sync().catch(() => undefined);
    });
    return () => {
      live = false;
      task.cancel();
      sub.remove();
    };
  }, [billing, lastSync, sync, onPrice]);

  return sync;
}
