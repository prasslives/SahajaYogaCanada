import { NEW_DELHI } from '../../src/lib/panchang';
import { festivalsBetween, FESTIVAL_RULES } from '../../src/lib/festivals';
import { CALENDAR_MAX_DATE, CALENDAR_MIN_DATE, CALENDAR_YEARS } from '../../src/lib/dates';

const all = festivalsBetween(NEW_DELHI, CALENDAR_MIN_DATE, CALENDAR_MAX_DATE);
console.log(`Total occurrences ${CALENDAR_MIN_DATE.slice(0, 4)}-${CALENDAR_MAX_DATE.slice(0, 4)}: ${all.length}\n`);

const perKeyPerYear = new Map<string, Map<string, number>>();
for (const o of all) {
  const y = o.date.slice(0, 4);
  if (!perKeyPerYear.has(o.key)) perKeyPerYear.set(o.key, new Map());
  const m = perKeyPerYear.get(o.key)!;
  m.set(y, (m.get(y) ?? 0) + 1);
}

const years = CALENDAR_YEARS.map(String);
console.log('key                      ' + years.join('  ') + '   expected');
const problems: string[] = [];
for (const rule of FESTIVAL_RULES) {
  const m = perKeyPerYear.get(rule.key) ?? new Map();
  // Navaratri spans 9 tithis (8-10 days). Lunar dates near Dec/Jan (like Pausha
  // Shukla Saptami) can fall 0, 1, or 2 times in a Gregorian year.
  const isDecJanLunar = rule.kind === 'lunar' && rule.month === 'Pausha';
  const ok = (c: number) =>
    rule.kind === 'lunarRange' ? c >= 8 && c <= 10 : isDecJanLunar ? c >= 0 && c <= 2 : c === 1;
  const expected = rule.kind === 'lunarRange' ? '8-10' : isDecJanLunar ? '0-2' : '1';
  const counts = years.map((y) => m.get(y) ?? 0);
  const flag = counts.some((c) => !ok(c)) ? '  <-- CHECK' : '';
  if (flag) problems.push(`${rule.key}: ${counts.join(',')} (expected ${expected}/yr)`);
  console.log(`${rule.key.padEnd(25)}${counts.map((c) => String(c).padStart(4)).join('  ')}      ${expected}${flag}`);
}

console.log('\n--- 2027 dates (spot-check year) ---');
for (const o of all.filter((o) => o.date.startsWith('2027') && o.key !== 'navaratri')) {
  console.log(`${o.date}  ${o.name}`);
}

console.log(`\n${problems.length ? 'ANOMALIES:\n' + problems.join('\n') : 'No structural anomalies.'}`);
