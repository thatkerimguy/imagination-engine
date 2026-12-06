// OVERHAUL-08A: pure billing contracts shared by the Android adapter, the Web stub and
// BillingProvider. Shapes mirror what KnPlayBillingModule resolves.

export type PurchaseResult =
  | { status: 'purchased'; purchaseToken: string }
  | { status: 'pending' }
  | { status: 'cancelled' }
  | { status: 'busy' }
  | { status: 'unavailable'; code?: number; message?: string }
  | { status: 'error'; code?: number; message?: string };

export type RestoreResult =
  | { status: 'ok'; owned: true; purchaseToken?: string }
  | { status: 'ok'; owned: false; pending?: boolean }
  | { status: 'unavailable'; owned: false; code?: number };

export type ProductInfo =
  | { ok: true; sku: string; formattedPrice?: string; title?: string }
  | { ok: false; code?: number; message?: string };

export interface ConnectionInfo {
  ok: boolean;
  code?: number;
  message?: string;
}

export interface PlayBillingAdapter {
  /** True where no store exists (Web / Playwright): everything is open. */
  readonly defaultUnlocked: boolean;
  initConnection(): Promise<ConnectionInfo>;
  fetchProduct(sku: string): Promise<ProductInfo>;
  requestPurchase(sku: string): Promise<PurchaseResult>;
  restorePurchases(sku: string): Promise<RestoreResult>;
}

/** What the writer tried to use when the upgrade sheet opened (Slice 2 copy keys off this). */
export type UpgradeReason =
  'dna' | 'dna-tuning' | 'blueprint' | 'export' | 'atmosphere' | 'settings';

/** Status codes, not copy: Slice 2 maps them to i18n strings. */
export type BillingNotice = 'purchased' | 'pending' | 'restored' | 'not-owned';
export type BillingError = 'unavailable' | 'failed';

export interface BillingContextValue {
  unlocked: boolean;
  localizedPrice: string;
  busy: boolean;
  notice: BillingNotice | null;
  error: BillingError | null;
  upgradeOpen: boolean;
  upgradeReason: UpgradeReason | null;
  devOverride: boolean | undefined;
  purchase(): Promise<void>;
  restore(): Promise<void>;
  openUpgrade(reason?: UpgradeReason): void;
  closeUpgrade(): void;
  clearFeedback(): void;
  setDevUnlocked(next: boolean | undefined): void;
}
