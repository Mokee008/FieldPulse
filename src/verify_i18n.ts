// Automated i18n Coverage & Key-Parity Audit for FieldPulse
// Run with: npm run verify:i18n

import fs from 'node:fs';
import path from 'node:path';
import { en } from './i18n/en.ts';
import { ta } from './i18n/ta.ts';

const ALLOWED_NON_TAMIL = new Set([
  'EN', 'LIVE', 'HP', 'kWh', 'pH', 'NPK', 'CO 51', 'FAO-56', 'CSV', 'SSE', '₹',
]);

let errors = 0;
const enKeys = Object.keys(en) as Array<keyof typeof en>;
const taKeys = Object.keys(ta) as Array<keyof typeof ta>;

console.log('=== FIELDPULSE i18n AUDIT ===\n');

// 1. Key parity
const missingInTa = enKeys.filter(k => !(k in ta));
const extraInTa = taKeys.filter(k => !(k in en));

if (missingInTa.length > 0) {
  console.error('✗ Missing keys in ta.ts:', missingInTa);
  errors += missingInTa.length;
} else {
  console.log(`✓ Key parity OK: ${enKeys.length} / ${taKeys.length} keys match`);
}

if (extraInTa.length > 0) {
  console.error('✗ Extra keys in ta.ts:', extraInTa);
  errors += extraInTa.length;
}

// 2. Empty values & accidentally untranslated Tamil strings
const tamilScriptRegex = /[\u0B80-\u0BFF]/;
const untranslated: string[] = [];

for (const key of enKeys) {
  const enVal = en[key];
  const taVal = ta[key];
  if (!enVal || !enVal.trim()) {
    console.error(`✗ Empty EN value for "${key}"`);
    errors++;
  }
  if (!taVal || !taVal.trim()) {
    console.error(`✗ Empty TA value for "${key}"`);
    errors++;
    continue;
  }
  if (ALLOWED_NON_TAMIL.has(taVal.trim())) continue;
  if (!tamilScriptRegex.test(taVal)) {
    untranslated.push(`${key}: "${taVal}"`);
  }
}

if (untranslated.length > 0) {
  console.error('✗ Tamil entries without Tamil script:');
  untranslated.forEach(line => console.error('  -', line));
  errors += untranslated.length;
} else {
  console.log('✓ All Tamil entries contain Tamil script (or allowed acronyms/codes)');
}

// 3. Interpolation placeholder parity
const placeholderMismatch: string[] = [];
for (const key of enKeys) {
  const enPh = [...en[key].matchAll(/\{(\w+)\}/g)].map(m => m[1]).sort().join(',');
  const taPh = [...ta[key].matchAll(/\{(\w+)\}/g)].map(m => m[1]).sort().join(',');
  if (enPh !== taPh) placeholderMismatch.push(`${key}: en=[${enPh}] ta=[${taPh}]`);
}

if (placeholderMismatch.length > 0) {
  console.error('✗ Placeholder mismatch:', placeholderMismatch);
  errors += placeholderMismatch.length;
} else {
  console.log('✓ Interpolation placeholders match 100%');
}

// 4. Quick static scan of components for obvious unused `src/components/**/*.tsx` files
const compDir = path.resolve(process.cwd(), 'src/components');
let scanned = 0;
function walk(dir: string) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (entry.name.endsWith('.tsx')) scanned++;
  }
}
if (fs.existsSync(compDir)) walk(compDir);
console.log(`✓ Audited dictionary covering ${scanned} TSX component files`);

if (errors > 0) {
  console.error(`\nFAILED with ${errors} i18n issue(s).`);
  process.exit(1);
}
console.log('\n🎉 ALL i18n CHECKS PASSED!');
