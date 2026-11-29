# Gimmick Pack Signing (Ed25519)

Every genre pack the Writer installs is a `SignedGenrePack`, defined in
`packages/core/src/gimmicks/pack-types.ts`. Its `signature` is an Ed25519 signature over
`canonicalJson(payload)`, where the payload is every field except `signature`, with keys sorted
and `undefined` dropped.

`verifySignedPack` (`@kn/core/gimmicks/packs`) checks the signature against a key ring of
`keyId → public key`. It then runs full Zod and security validation on every blueprint.
`CatalogRepository.installSignedPack` calls it first and writes nothing to SQLite on any failure.

Crypto is `@noble/ed25519` plus `@noble/hashes`. Both are pure JS, with no native `.so` files and
no `expo prebuild`. The library behaves identically on Hermes, web and Node. Hermes has no
WebCrypto, so `pack-verify.ts` binds `ed.hashes.sha512` to the synchronous `@noble/hashes`
SHA-512. The reader never imports any of this.

## Key custody

| Key            | Public half                              | Private seed                                                                                                  | Signs                                                |
| -------------- | ---------------------------------------- | ------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| `dev-2026-01`  | `pack-keys.ts` (checked in)              | `<os tmpdir>/kn-pack-dev-2026-01.key` on the key holder's machine, **never in git**                           | The 8 bundled OVERHAUL-05 packs, local and CI builds |
| `prod-2026-01` | Added to `pack-keys.ts` when provisioned | Offline: a password manager or hardware vault. Exported only into `KN_PACK_SIGNING_KEY_HEX` for a release run | Packs published to R2                                |

- The repository holds **public keys only**. `.gitignore` blocks `*.knkey` and `kn-pack-*.key`.
- Unit tests generate ephemeral keys per run with `randomSecretKeyHex()`.
- If the dev seed is lost, rotate it (below). Nothing secret is lost: the dev key never signs
  release packs.

## Commands

The commands below are PowerShell, run from the repo root.

1. Run the critic on the sources: Gates 1–4, then the Gate 5 Playwright sheets. Gate 5 needs
   `pnpm build` first.

   ```powershell
   pnpm factory:critic:static
   ```

2. Sign with the dev key. This rewrites `dist/*.knpack.json` and `dist/manifest.json`. An
   unchanged payload keeps its signature byte-for-byte.

   ```powershell
   pnpm factory:sign -- --dev-key
   ```

3. Sign with the production key. Run this on an offline or release machine only, and clear the
   variable afterwards.

   ```powershell
   $env:KN_PACK_SIGNING_KEY_HEX = '<64-hex seed>'; $env:KN_PACK_KEY_ID = 'prod-2026-01'; pnpm factory:sign; Remove-Item Env:KN_PACK_SIGNING_KEY_HEX
   ```

4. Verify the signatures, the manifest sha256 values, and that the signed packs are not stale
   against their sources.

   ```powershell
   pnpm factory:verify
   ```

5. Run all 5 gates plus signature verification.

   ```powershell
   pnpm factory:critic
   ```

`sign-pack.mjs` refuses to sign in three cases:

- Any gate, quota or load check fails.
- The seed's public key does not match the checked-in ring entry for its `keyId`.

## Provisioning `prod-2026-01` (one time)

1. On an offline machine, generate a 32-byte seed with
   `node -e "import('@noble/ed25519').then(e=>console.log(Buffer.from(e.utils.randomSecretKey()).toString('hex')))"`,
   run from `packages/core`.
2. Store the seed in the vault. Derive the public key with `publicKeyHex(seed)` from
   `@kn/core/gimmicks/pack-sign`.
3. Add `'prod-2026-01': '<public hex>'` to `DEFAULT_PACK_PUBLIC_KEYS`. Keep `dev-2026-01`.
4. Ship a Writer release containing the new ring **before** publishing any `prod-2026-01` pack.
   Older Writers reject unknown keys with `UNKNOWN_KEY` and install nothing, which is the safe
   failure.
5. Sign with the production key (step 3 above) and upload `dist/*` to the R2 bucket. Authors who
   want remote packs set that bucket's `manifest.json` URL in Settings › Publishing.

## Rotation (zero downtime)

1. Add the new key next to the old one in `pack-keys.ts` and ship a Writer release.
2. Re-sign and republish every pack with the new key.
3. Once no supported Writer needs the old key, remove it. Packs still signed with it then fail
   `UNKNOWN_KEY`.

**Compromise:** remove the key from the ring immediately and ship a release. Re-sign with a fresh
key. Downloaded copies signed by the bad key stop verifying on their next reinstall. They stay in
SQLite until the author removes them. Bundled packs re-seed on the next stamp change.

## R2 downloads

`apps/writer/src/packs/r2-client.ts` runs only after the author taps **Check for packs**. It
applies these checks:

- `https://` only.
- `manifest.json` is capped at 256 KB, and each pack at 512 KB.
- Each pack's sha256 must match the manifest.
- `installSignedPack` then runs the Ed25519 check plus blueprint validation.

Verified JSON is cached under `Paths.document/gimmick-packs/<packId>.json` (localStorage on web),
and only **after** a successful install.
