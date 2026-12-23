/**
 * Regression check of the festival engine against the Toronto 2026 Drik
 * Panchang Hindu Calendar PDF (`2026 Drik Panchang Hindu Calendar v1.0.4.pdf`).
 */
import { TORONTO } from '../../src/lib/panchang';
import { festivalsBetween } from '../../src/lib/festivals';

/** Dates from 2026 Drik Panchang Hindu Calendar for Toronto, Ontario, Canada. */
const DRIK_TORONTO_2026: Record<string, string> = {
  'makar-sankranti': '2026-01-14',
  'vasant-panchami': '2026-01-23',
  'mahashivaratri': '2026-02-15',
  'holika-dahan': '2026-03-02',
  'holi': '2026-03-03',
  'ugadi': '2026-03-19',
  'rama-navami': '2026-03-26',
  'hanuman-jayanti': '2026-04-01',
  'good-friday': '2026-04-03',
  'easter': '2026-04-05',
  'akshaya-tritiya': '2026-04-19',
  'buddha-purnima': '2026-05-01',
  'guru-purnima': '2026-07-29',
  'raksha-bandhan': '2026-08-27',
  'janmashtami': '2026-09-03', // Smarta in Toronto PDF; ISKCON observes Sep 4
  'ganesh-chaturthi': '2026-09-14',
  'sarva-pitru-amavasya': '2026-10-09',
  'durga-ashtami': '2026-10-18',
  'maha-navami': '2026-10-19',
  'dussehra': '2026-10-20',
  'sharad-purnima': '2026-10-25',
  'dhanteras': '2026-11-06',
  'diwali': '2026-11-08',
  'govardhan-puja': '2026-11-09',
  'bhai-dooj': '2026-11-10',
  'datta-jayanti': '2026-12-23',
};

const occurrences = festivalsBetween(TORONTO, '2026-01-01', '2026-12-31');

let matched = 0;
const mismatches: string[] = [];
for (const [key, expected] of Object.entries(DRIK_TORONTO_2026)) {
  const got = occurrences.find((o) => o.key === key)?.date ?? 'MISSING';
  if (got === expected) {
    matched += 1;
  } else {
    mismatches.push(`  ${key.padEnd(22)} computed ${got}   Drik Toronto ${expected}`);
  }
}

const navaratriStart = occurrences.find((o) => o.key === 'navaratri' && o.dayNumber === 1)?.date;
if (navaratriStart === '2026-10-11') matched += 1;
else mismatches.push(`  navaratri day 1        computed ${navaratriStart}   Drik Toronto 2026-10-11`);

const total = Object.keys(DRIK_TORONTO_2026).length + 1;
console.log(`Drik Toronto 2026 agreement: ${matched}/${total}`);
if (mismatches.length) {
  console.log('\nMismatches:');
  console.log(mismatches.join('\n'));
}
process.exit(mismatches.length ? 1 : 0);
