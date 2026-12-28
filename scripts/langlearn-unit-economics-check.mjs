import { readFile } from 'node:fs/promises';
const d = JSON.parse(await readFile('docs/commercial/LANGLEARN_UNIT_ECONOMICS_OUTPUT.json', 'utf8'));
if (d.scenarios.length !== 15) throw new Error('Expected 15 scale/usage scenarios');
for (const s of d.scenarios) {
  if (s.activeUsers !== s.freeUsers + s.payingUsers || s.arr !== s.mrr * 12) throw new Error(`Arithmetic mismatch: ${JSON.stringify(s)}`);
  if (Math.abs(s.contributionMargin - (s.mrr - s.variableCost)) > 0.01) throw new Error('Contribution mismatch');
}
console.log('LangLearn economics: 15/15 scenarios valid');
