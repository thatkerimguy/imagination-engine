---
trigger: glob
globs: "**/apps/writer/src/**"
---
# Writer Engineering Guardrails

1. **Vitest Pure-Helper Separation:** Vitest runs in Node/Rolldown without React Native's Flow transform. Never import pure functions under test from `.tsx` files that import `react-native`; place testable logic in pure `.ts` modules (e.g. `atmosphere-presets.ts`, `form-tiers.ts`).
2. **Frozen `tr`/`es` i18n Fallback (until `08B`):** When adding new English keys in `en-*.ts`, ensure the corresponding `tr-*.ts` and `es-*.ts` sub-dictionaries are typed as `Partial<Record<keyof typeof enX, string>>` (matching `es-content.ts`) so missing keys fall back cleanly to English. Help `"What's New"` keys (`help.body.new.*`) live in `en-help.ts`.
3. **Empty Chapter Detection:** Newly created chapters initialize with one empty prose block (`blocks.length === 1 && blocks[0].kind === 'prose' && blocks[0].text.trim() === ''`), not `blocks.length === 0`. Check both cases when gating empty-chapter UI or placeholders.
