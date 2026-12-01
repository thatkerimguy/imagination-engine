---
trigger: always_on
---
When `agy-fast` tools are active in Antigravity:
1. **Plan-Gated Edits:** Never bypass `/plan` or batch edits outside the user-approved Implementation Plan. Keep `apply_edits` strictly within approved files, and avoid large multi-file `apply_edits` batches on delicate native React Native IME / editor focus code (`apps/writer/src/editor/**`) or Play Billing native code.
2. **Strict Windows Build Isolation:** Never mix Gradle (`pnpm android:apk`) or Android emulator commands with Playwright, Vitest, or Browser verification inside the same `run_checks` batch. Always run Gradle and emulator verification sequentially in isolation.
3. **Zero Repo Coupling:** Never install `agy-fast` into `.agents/plugins/` or commit plugin configuration files to git.
