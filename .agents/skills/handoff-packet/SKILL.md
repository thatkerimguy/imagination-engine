---
name: handoff-packet
description: Assemble the Gen 2 handoff packet in handoff-out/ and verify zero secrets or private keys are included.
---
# Handoff Packet Skill

Run from the repository root after writing `docs/handoffs/HANDOFF-*.md` (or `CHECKPOINT-*.md`):

1. Execute `pnpm handoff:packet` to generate `handoff-out/` containing:
   - Latest `docs/handoffs/HANDOFF-*.md` (and any matching checkpoint)
   - `git-delta.txt` (`git diff main --stat` + exported core schema/type diffs)
   - `code-signatures.txt` (compressed exported interfaces/types/signatures of touched packages)
   - `report.json` and near-square canvas JPGs from `debug-audit/` (if present)
2. Verify `handoff-out/` contains **zero** secret or key files (`*.knkey`, `*.key`, `*.pem`, `*.jks`, `*.keystore`, `.env*`, `google-services.json`, `pnpm-lock.yaml`).
3. Confirm `git status --short` does **not** track `handoff-out/` (must stay gitignored).
