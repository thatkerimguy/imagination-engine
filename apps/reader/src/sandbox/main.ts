// Gimmick Sandbox router:
//   ?blueprint=<id>&tier&dna&theme     one v2 blueprint with live controls, ×20 leak runs
//   ?sheet=batch1|dna&theme&tier&dna   contact sheets for batched visual QA
//   ?sheet=arch|speculative|grounded    OVERHAUL-04B archetype + 8-DNA matrices (sheet-04b.ts)
import '../styles.css';
import './sandbox.css';
import { applyPrefs } from '../prefs.ts';

applyPrefs();
const q = new URLSearchParams(location.search);
const theme = q.get('theme');
if (theme === 'light' || theme === 'dark') {
  document.documentElement.dataset.theme = theme === 'light' ? 'warm' : 'dark';
}
const NEW_SHEETS = ['arch', 'speculative', 'grounded'];
if (NEW_SHEETS.includes(q.get('sheet') ?? '')) void import('./sheet-04b.ts');
else if (q.has('sheet')) void import('./sheet.ts');
else void import('./v2.ts');
