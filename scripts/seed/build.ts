/**
 * Generates the five-year seed dataset: Cabella pujas, religious festivals,
 * moon days and Canadian-visible eclipses.
 *
 * Output is plain JSON so it can be reviewed by eye, corrected by hand, and
 * loaded into Supabase (or bundled with the app before the backend exists).
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { TORONTO, moonDaysBetween } from '../../src/lib/panchang';
import { festivalsBetween, type FestivalOccurrence } from '../../src/lib/festivals';
import { eclipsesForLocation } from '../../src/lib/eclipses';
import { parseCabellaFeed, cabellaFeedUrl, type CabellaPuja } from '../../src/lib/cabella';
import { localPujasBetween } from '../../src/lib/sahaja-pujas';
import {
  CALENDAR_MAX_DATE,
  CALENDAR_MIN_DATE,
  CALENDAR_YEARS,
} from '../../src/lib/dates';

const FROM = CALENDAR_MIN_DATE;
const TO = CALENDAR_MAX_DATE;
const OUT_DIR = join(process.cwd(), 'src/data/seed');

/**
 * Which religious festival each Cabella puja celebrates. The puja and the
 * festival fall on different days -- Janmashtami on 4 Sep 2026, Shri Krishna
 * Puja on the 6th -- and the app shows both, linked.
 */
const PUJA_TO_FESTIVAL: Record<string, string> = {
  'Mahashivaratri Puja': 'mahashivaratri',
  'Easter Puja': 'easter',
  'Shri Adi Guru Puja': 'guru-purnima',
  'Shri Krishna Puja': 'janmashtami',
  'Shri Ganesha Puja': 'ganesh-chaturthi',
  'Navaratri': 'navaratri',
  'Diwali': 'diwali',
  'Christmas Puja': 'christmas',
};

async function fetchYear(year: number): Promise<CabellaPuja[]> {
  try {
    const response = await fetch(cabellaFeedUrl(year));
    if (!response.ok) {
      console.warn(`  ${year}: HTTP ${response.status}`);
      return [];
    }
    const pujas = parseCabellaFeed(await response.text()).filter((p) =>
      p.pujaDate.startsWith(String(year)),
    );
    console.log(`  ${year}: ${pujas.length} pujas`);
    return pujas;
  } catch (error) {
    console.warn(`  ${year}: fetch failed -- ${(error as Error).message}`);
    return [];
  }
}

async function main() {
  mkdirSync(OUT_DIR, { recursive: true });

  console.log('Fetching Cabella puja calendar...');
  const years = CALENDAR_YEARS;
  const pujaLists = await Promise.all(years.map(fetchYear));
  const byUid = new Map<string, CabellaPuja>();

  // Start with existing pujas.json (if present) and any exported .ics files in
  // docs/source-material/, then let live network results overwrite by UID.
  const existingPujasPath = join(OUT_DIR, 'pujas.json');
  if (existsSync(existingPujasPath)) {
    for (const p of JSON.parse(readFileSync(existingPujasPath, 'utf8')) as CabellaPuja[]) {
      byUid.set(p.uid, p);
    }
  }
  const sourceDir = join(process.cwd(), 'docs/source-material');
  if (existsSync(sourceDir)) {
    const icsFiles = readdirSync(sourceDir).filter((f) => f.endsWith('.ics')).sort();
    for (const file of icsFiles) {
      const parsed = parseCabellaFeed(readFileSync(join(sourceDir, file), 'utf8')).filter(
        (p) => p.pujaDate >= FROM && p.pujaDate <= TO,
      );
      for (const p of parsed) byUid.set(p.uid, p);
      console.log(`  local ICS (${file}): ${parsed.length} pujas`);
    }
  }
  for (const p of pujaLists.flat()) {
    byUid.set(p.uid, p);
  }

  const pujas = [...byUid.values()].sort((a, b) => a.pujaDate.localeCompare(b.pujaDate));
  const yearsPublished = [...new Set(pujas.map((p) => Number(p.pujaDate.slice(0, 4))))].sort();

  console.log('\nComputing festivals...');
  const festivals = festivalsBetween(TORONTO, FROM, TO);
  console.log(`  ${festivals.length} occurrences`);

  console.log('Computing moon days...');
  const moonDays = moonDaysBetween(TORONTO, FROM, TO);
  console.log(`  ${moonDays.length} moon days`);

  console.log('Computing local pujas (not published by Cabella)...');
  const cabellaKeys = new Set(
    pujas.map((p) => `${p.pujaDate}:${p.title.toLowerCase().trim()}`),
  );
  const localPujas = localPujasBetween(festivals, FROM, TO).filter(
    (lp) => !cabellaKeys.has(`${lp.date}:${lp.name.toLowerCase().trim()}`),
  );
  console.log(`  ${localPujas.length} local pujas`);

  console.log('Computing eclipses...');
  const eclipses = eclipsesForLocation(TORONTO, FROM, TO);
  console.log(`  ${eclipses.length} Hindu Panchang eclipses visible from ${TORONTO.name}`);

  // Link each puja to the festival it celebrates, in the same year.
  const links = pujas
    .map((puja) => {
      const key = PUJA_TO_FESTIVAL[puja.title];
      if (!key) return null;
      const year = puja.pujaDate.slice(0, 4);
      const candidates = festivals.filter((f) => f.key === key && f.date.startsWith(year));
      // Navaratri spans nine days; link to its first.
      const festival = candidates[0];
      if (!festival) return null;
      return {
        pujaUid: puja.uid,
        pujaTitle: puja.title,
        pujaDate: puja.pujaDate,
        festivalKey: festival.key,
        festivalName: festival.name,
        festivalDate: festival.date,
        dayGap: Math.round(
          (new Date(puja.pujaDate).getTime() - new Date(festival.date).getTime()) / 86400000,
        ),
      };
    })
    .filter((l): l is NonNullable<typeof l> => l !== null);

  const write = (name: string, data: unknown) => {
    writeFileSync(join(OUT_DIR, name), JSON.stringify(data, null, 2) + '\n');
    console.log(`  wrote ${name}`);
  };

  console.log('\nWriting seed files...');
  write('pujas.json', pujas);
  write('local-pujas.json', localPujas);
  write('festivals.json', festivals);
  write('moon-days.json', moonDays);
  write('eclipses.json', eclipses);
  write('puja-festival-links.json', links);
  write('meta.json', {
    generatedAt: new Date().toISOString(),
    range: { from: FROM, to: TO },
    reckoning: `${TORONTO.name} sunrise (${TORONTO.timeZone})`,
    cabellaYearsPublished: yearsPublished,
    counts: {
      pujas: pujas.length,
      localPujas: localPujas.length,
      festivals: festivals.length,
      moonDays: moonDays.length,
      eclipses: eclipses.length,
      links: links.length,
    },
  });

  console.log('\n--- Puja / festival pairings ---');
  for (const l of links) {
    console.log(
      `${l.pujaDate}  ${l.pujaTitle.padEnd(22)} celebrates ${l.festivalName} (${l.festivalDate}, ${l.dayGap >= 0 ? '+' : ''}${l.dayGap}d)`,
    );
  }
  console.log('\n--- Local pujas (first year) ---');
  for (const p of localPujas.filter((p) => p.date.startsWith('2026'))) {
    console.log(`${p.date}  ${p.name}${p.needsConfirmation ? '  [confirm]' : ''}`);
  }

  const needsVerification = festivals.filter((f) => f.needsVerification);
  console.log(`\n${needsVerification.length} occurrences flagged for verification.`);
  console.log(`Cabella years published: ${yearsPublished.join(', ') || 'none'}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
