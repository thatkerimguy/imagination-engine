# Two-Tier Uncapped Handoff Protocol

`docs/handoffs/HANDOFF-<id>.md` has **no line limit**. Depth beats brevity; noise does not.

## Tier 1 — Decision Header (`<= 25` lines)
- Branch, commit SHA, and base SHA
- Overall verdict (`Ready for review` / `Blocked`)
- Diff footprint (files, +/- lines, `packages/core` delta)
- Key measured numbers (tests, ESLint warnings, Reader initial JS gz, critic, Android APK)
- Attached / generated artifacts (`handoff-out/`, `debug-audit/`)

## Tier 2 — Deep Technical Record (Uncapped)
1. **Root causes & mechanical changes** (exact file paths + symbols).
2. **Contracts & surface deltas** (schemas, props, SQLite storage, i18n keys, routes).
3. **Deviations & trade-offs** (anything differing from the directive and why).
4. **Verification Boundary (Mandatory):** explicitly separate every claim into:
   - **Proven** (measured with exact command and result)
   - **Inferred / Static only** (typechecked/reviewed without runtime execution)
   - **Untested / Needs physical handset** (what still requires device verification)
5. **Visual & UX self-critique** (honest list of remaining weak spots).
6. **Leftover debt & follow-ups.**

## Anti-Noise & Packet Hygiene
- Never paste raw terminal logs into handoffs (failure traces `<= 10` lines; full logs in `%TEMP%`).
- Run `pnpm handoff:packet` to assemble `handoff-out/` (`HANDOFF-*.md`, `git-delta.txt`,
  `code-signatures.txt`, `report.json`, near-square atlas JPGs) and verify zero private keys/secrets.
