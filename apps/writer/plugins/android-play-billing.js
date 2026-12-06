// OVERHAUL-08A (chained from with-android-release.js): Google Play Billing Library 9.1.0 for the
// one-time `studio_unlock` product. Zero new npm or `.so` dependencies: the billing AAR is pure
// Java/Kotlin and merges its own com.android.vending.BILLING permission, so this plugin touches no
// manifest. Adds the `KnPlayBilling` legacy module (see android-play-billing-kotlin.js).
const fs = require('fs');
const path = require('path');
const {
  withAppBuildGradle,
  withDangerousMod,
  withMainApplication,
} = require('expo/config-plugins');
const { moduleKt, packageKt } = require('./android-play-billing-kotlin');

const BILLING = 'implementation("com.android.billingclient:billing:9.1.0") // kn-play-billing';

function withBillingDependency(config) {
  return withAppBuildGradle(config, (cfg) => {
    const src = cfg.modResults.contents;
    if (!src.includes('kn-play-billing')) {
      const anchor = /dependencies\s*\{/;
      if (!anchor.test(src)) throw new Error('android-play-billing: dependencies block not found');
      cfg.modResults.contents = src.replace(anchor, (m) => `${m}\n    ${BILLING}`);
    }
    return cfg;
  });
}

function withBillingPackage(config) {
  return withMainApplication(config, (cfg) => {
    const src = cfg.modResults.contents;
    if (!src.includes('KnPlayBillingPackage()')) {
      const anchor = /PackageList\(this\)\.packages\.apply \{/;
      if (!anchor.test(src)) throw new Error('android-play-billing: getPackages anchor not found');
      cfg.modResults.contents = src.replace(
        anchor,
        (m) => `${m}\n          add(KnPlayBillingPackage())`,
      );
    }
    return cfg;
  });
}

function withBillingSources(config) {
  return withDangerousMod(config, [
    'android',
    (cfg) => {
      const pkg = cfg.android && cfg.android.package;
      if (!pkg) throw new Error('android-play-billing: expo.android.package is required');
      const dir = path.join(
        cfg.modRequest.platformProjectRoot,
        'app/src/main/java',
        ...pkg.split('.'),
      );
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, 'KnPlayBillingModule.kt'), moduleKt(pkg));
      fs.writeFileSync(path.join(dir, 'KnPlayBillingPackage.kt'), packageKt(pkg));
      return cfg;
    },
  ]);
}

module.exports = function withAndroidPlayBilling(config) {
  return withBillingSources(withBillingPackage(withBillingDependency(config)));
};
module.exports.BILLING = BILLING;
module.exports.moduleKt = moduleKt;
module.exports.packageKt = packageKt;
