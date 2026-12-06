// OVERHAUL-08A: Studio Unlock state for the whole writer. Offline-first: the SQLite cache paints
// first, then Play Billing reconciles quietly after interactions and on every return to the app
// (throttled). Web resolves './play-billing' to the always-unlocked stub.
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { ReactNode } from 'react';
import { useRepository } from '../store/context.tsx';
import type {
  BillingContextValue,
  BillingError,
  BillingNotice,
  UpgradeReason,
} from './billing-types.ts';
import {
  DEFAULT_BILLING_STATE,
  applyVerifiedPurchase,
  loadBillingState,
  reconcileRemoteEntitlement,
  remoteFromRestore,
  resolveUnlocked,
  saveBillingState,
  withDevOverride,
  type BillingState,
} from './billing-store.ts';
import { FALLBACK_STUDIO_PRICE, STUDIO_UNLOCK_SKU } from './entitlement.ts';
import { playBilling } from './play-billing';
import { UpgradeSheet } from './UpgradeSheet.tsx';
import { usePlaySync } from './use-play-sync.ts';

interface Feedback {
  notice: BillingNotice | null;
  error: BillingError | null;
}
interface Upgrade {
  open: boolean;
  reason: UpgradeReason | null;
}

const IS_DEV = typeof __DEV__ !== 'undefined' && __DEV__;
const NO_FEEDBACK: Feedback = { notice: null, error: null };
const BillingContext = createContext<BillingContextValue | null>(null);

export function BillingProvider({ children }: { children: ReactNode }): ReactNode {
  const repo = useRepository();
  const [stored, setStored] = useState<BillingState>(DEFAULT_BILLING_STATE);
  const [localizedPrice, setPrice] = useState(FALLBACK_STUDIO_PRICE);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<Feedback>(NO_FEEDBACK);
  const [upgrade, setUpgrade] = useState<Upgrade>({ open: false, reason: null });
  const live = useRef(true);
  const lastSync = useRef(0);
  const busyRef = useRef(false);

  const commit = useCallback((s: BillingState) => {
    if (live.current) setStored(s);
  }, []);
  const notify = (notice: BillingNotice | null, error: BillingError | null = null): void => {
    if (live.current) setFeedback({ notice, error });
  };
  const closeUpgrade = useCallback(() => setUpgrade((u) => ({ ...u, open: false })), []);

  useEffect(() => {
    live.current = true;
    void loadBillingState(repo).then(commit);
    return () => void (live.current = false);
  }, [repo, commit]);
  usePlaySync(repo, playBilling, lastSync, commit, setPrice);

  const run = useCallback(async (work: () => Promise<void>): Promise<void> => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setFeedback(NO_FEEDBACK);
    try {
      await work();
    } catch {
      notify(null, 'failed');
    } finally {
      busyRef.current = false;
      if (live.current) setBusy(false);
    }
  }, []);

  const purchase = useCallback(
    () =>
      run(async () => {
        const r = await playBilling.requestPurchase(STUDIO_UNLOCK_SKU);
        if (r.status === 'purchased') {
          commit(await applyVerifiedPurchase(repo, r.purchaseToken));
          notify('purchased');
          closeUpgrade();
        } else if (r.status === 'pending') notify('pending');
        else if (r.status === 'unavailable') notify(null, 'unavailable');
        else if (r.status === 'error') notify(null, 'failed');
      }),
    [run, repo, commit, closeUpgrade],
  );

  const restore = useCallback(
    () =>
      run(async () => {
        lastSync.current = Date.now();
        const r = await playBilling.restorePurchases(STUDIO_UNLOCK_SKU);
        if (r.status === 'unavailable') return notify(null, 'unavailable');
        commit(await reconcileRemoteEntitlement(repo, remoteFromRestore(r)));
        notify(r.owned ? 'restored' : r.pending ? 'pending' : 'not-owned');
        if (r.owned) closeUpgrade();
      }),
    [run, repo, commit, closeUpgrade],
  );

  const setDevUnlocked = useCallback(
    (next: boolean | undefined) => {
      if (!IS_DEV) return;
      void (async () => {
        const s = withDevOverride(await loadBillingState(repo), next);
        await saveBillingState(repo, s);
        commit(s);
      })();
    },
    [repo, commit],
  );

  const value = useMemo<BillingContextValue>(
    () => ({
      unlocked: resolveUnlocked(stored, playBilling.defaultUnlocked, IS_DEV),
      localizedPrice,
      busy,
      ...feedback,
      upgradeOpen: upgrade.open,
      upgradeReason: upgrade.reason,
      devOverride: IS_DEV ? stored.devOverride : undefined,
      purchase,
      restore,
      openUpgrade: (reason) => {
        setFeedback(NO_FEEDBACK);
        setUpgrade({ open: true, reason: reason ?? null });
      },
      closeUpgrade,
      clearFeedback: () => setFeedback(NO_FEEDBACK),
      setDevUnlocked,
    }),
    [
      stored,
      localizedPrice,
      busy,
      feedback,
      upgrade,
      purchase,
      restore,
      closeUpgrade,
      setDevUnlocked,
    ],
  );

  return (
    <BillingContext.Provider value={value}>
      {children}
      <UpgradeSheet />
    </BillingContext.Provider>
  );
}

export function useBilling(): BillingContextValue {
  const ctx = useContext(BillingContext);
  if (!ctx) throw new Error('useBilling must be used inside <BillingProvider>');
  return ctx;
}
