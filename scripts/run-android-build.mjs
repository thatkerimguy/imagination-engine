#!/usr/bin/env node
// Cross-platform dispatcher for `pnpm android:apk` and `pnpm android:aab`.
// Runs scripts/build-android-apk.ps1 on Windows and scripts/build-android-apk.sh on Linux/macOS.
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';

const args = process.argv.slice(2);
const root = join(import.meta.dirname, '..');
const isWin = process.platform === 'win32';
const cmd = isWin ? 'powershell' : 'bash';
const scriptArgs = isWin
  ? ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', join(root, 'scripts', 'build-android-apk.ps1'), ...args]
  : [join(root, 'scripts', 'build-android-apk.sh'), ...args];

const res = spawnSync(cmd, scriptArgs, { stdio: 'inherit', cwd: root });
if (res.error) {
  console.error(res.error.message);
  process.exit(1);
}
process.exit(res.status ?? 1);
