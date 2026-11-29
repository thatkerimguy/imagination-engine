// Checked-in Ed25519 PUBLIC keys only (never a private key: see docs/PACK-SIGNING.md).
// Add the new key next to the old one to rotate with zero downtime; remove the old one only once
// every published pack has been re-signed with the new key.
export type PublicKeyRing = Readonly<Record<string, string>>;

export const DEFAULT_PACK_PUBLIC_KEYS: PublicKeyRing = {
  // Development key: signs the 8 bundled OVERHAUL-05 packs. Its seed lives outside git.
  'dev-2026-01': 'a3f05d26d2b76ad0e22ccf75d4ea5167d2fef759ee18ed5ecc374ab7f690e9cf',
  // 'prod-2026-01': '<64-hex public key>' — added when the offline release key is provisioned.
};
