// OVERHAUL-07A: locks the react-native-enriched-markdown first-mount measure fix. Without it the
// Android input keeps a height measured without its typeface and clips the last wrapped line of
// serif prose until the first keystroke (Gate 4 finding).
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = join(__dirname, '../../../..');
const PATCH = 'patches/react-native-enriched-markdown@1.2.0.patch';

describe('enriched-markdown first-mount measure patch', () => {
  it('is registered in pnpm-workspace.yaml against the pinned 1.2.0', () => {
    const ws = readFileSync(join(ROOT, 'pnpm-workspace.yaml'), 'utf8');
    expect(ws).toContain(`react-native-enriched-markdown@1.2.0: ${PATCH}`);
  });

  it('re-measures once when the first Fabric state wrapper arrives', () => {
    const patch = readFileSync(join(ROOT, PATCH), 'utf8');
    expect(patch).toContain(
      '+    val firstState = view.stateWrapper == null && stateWrapper != null',
    );
    expect(patch).toContain('+    if (firstState) view.layoutManager.invalidateLayout()');
    // Kotlin only: no native library or build-script churn.
    expect(patch).not.toMatch(/\.(cpp|h|so|gradle|cmake)\b/i);
  });
});
