---
name: handoff-packet
description: Assemble the Gen 2 handoff packet in handoff-out/ and verify zero secrets or private keys are included.
---
# Handoff Packet Skill

Run from the repository root in this exact order:

1. Write `docs/handoffs/HANDOFF-*.md` (and update `docs/ARCHITECTURE-STATE.md` if changed) and **commit on the feature branch first** so `HEAD` is final.
2. Run `node scripts/debug-visual-atlas.mjs --with-writer` on that `HEAD` commit so `debug-audit/report.json` records `meta.commit === HEAD` (otherwise `handoff-packet.mjs` refuses to bundle a stale audit).
3. Execute `pnpm handoff:packet` to generate `handoff-out/` containing:
   - Latest `docs/handoffs/HANDOFF-*.md` (and any matching checkpoint)
   - `git-delta.txt` (`git diff main --stat` + exported core schema/type diffs)
   - `code-signatures.txt` (compressed exported interfaces/types/signatures of touched packages)
   - `report.json` and near-square canvas JPGs from `debug-audit/` (if present)
4. Verify `handoff-out/` contains **zero** secret or key files (`*.knkey`, `*.key`, `*.pem`, `*.jks`, `*.keystore`, `.env*`, `google-services.json`, `pnpm-lock.yaml`).
5. Confirm `git status --short` does **not** track `handoff-out/` (must stay gitignored).
6. When opening a GitHub PR from PowerShell 5.1, write the PR body to a scratch file and pass `--body-file` to `gh pr create` (never inline backticks inside `@"..."@`).
