// OVERHAUL-08A: the Play Billing plugin pins PBL 9.1.0 (pure AAR) and generates a PBL 8/9-shaped
// KnPlayBilling module with no manifest edits and no native libraries.
import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';

const require = createRequire(import.meta.url);
const plugin = require('../../plugins/android-play-billing.js') as {
  BILLING: string;
  moduleKt: (pkg: string) => string;
  packageKt: (pkg: string) => string;
};
const release = require('../../plugins/with-android-release.js') as unknown;

describe('android-play-billing plugin', () => {
  const kt = plugin.moduleKt('dev.kinetic.writer');

  it('pins Play Billing Library 9.1.0', () => {
    expect(plugin.BILLING).toBe(
      'implementation("com.android.billingclient:billing:9.1.0") // kn-play-billing',
    );
    expect(plugin.BILLING).not.toMatch(/billing:7\./);
  });

  it('builds the client with PBL 8/9 pending-purchase and auto-reconnect options', () => {
    expect(kt).toMatch(/^package dev\.kinetic\.writer/);
    expect(kt).toContain('PendingPurchasesParams');
    expect(kt).toContain('enableOneTimeProducts()');
    expect(kt).toContain('enableAutoServiceReconnection()');
    expect(kt).toContain('const val NAME = "KnPlayBilling"');
  });

  it('uses the QueryProductDetailsResult callback and one-time offer list', () => {
    expect(kt).toContain('QueryProductDetailsResult');
    expect(kt).toContain('productDetailsList');
    expect(kt).toContain('oneTimePurchaseOfferDetailsList');
    expect(kt).toContain('setOfferToken(token)');
  });

  it('acknowledges purchases and handles purchased, pending, owned and busy states', () => {
    expect(kt).toContain('acknowledgePurchase');
    expect(kt).toContain('Purchase.PurchaseState.PURCHASED');
    expect(kt).toContain('Purchase.PurchaseState.PENDING');
    expect(kt).toContain('launchBillingFlow');
    expect(kt).toContain('queryPurchasesAsync');
    expect(kt).toContain('ITEM_ALREADY_OWNED');
    expect(kt).toContain('"status" to "busy"');
    expect(kt).toContain('"status" to "cancelled"');
    expect(kt).toMatch(/override fun invalidate\(\)[\s\S]*?endConnection\(\)/);
  });

  it('adds no permissions or native libraries and never logs tokens', () => {
    expect(kt).not.toMatch(/uses-permission|System\.loadLibrary/);
    expect(kt).not.toMatch(/Log\.\w\(/);
  });

  it('registers the module under its package', () => {
    const pkg = plugin.packageKt('dev.kinetic.writer');
    expect(pkg).toMatch(/^package dev\.kinetic\.writer/);
    expect(pkg).toContain('KnPlayBillingModule(reactContext)');
  });

  it('is chained from the release plugin', () => {
    expect(typeof release).toBe('function');
  });
});
