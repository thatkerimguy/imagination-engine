# Writer Engineering Guardrails

1. **Vitest Pure-Helper Separation:** Vitest runs in Node/Rolldown without React Native's Flow transform. Never import pure functions under test from `.tsx` files that import `react-native`; place testable logic in pure `.ts` modules (e.g. `atmosphere-presets.ts`, `form-tiers.ts`, `entitlement.ts`).
2. **Strict `en` / `tr` / `es` i18n Parity:** Every sub-dictionary in `apps/writer/src/i18n/` (`tr-*.ts`, `es-*.ts`) is strictly typed as `Record<keyof typeof enX, string>` — adding an English key requires adding its Turkish and Spanish translations in the same change.
3. **Empty Chapter Detection:** Newly created chapters initialize with one empty prose block (`blocks.length === 1 && blocks[0].kind === 'prose' && blocks[0].text.trim() === ''`), not `blocks.length === 0`. Check both cases when gating empty-chapter UI or placeholders.
