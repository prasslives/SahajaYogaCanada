/**
 * Reads a pasted list of events, such as the text copied out of the Ontario
 * Council's monthly flyer:
 *
 *   January 2027
 *   Jan 2 (Sat)            New Year Puja, (6 pm), Team 2
 *   Jan 23–24 (Sat–Sun)    Barrie Self-Realization Event
 *
 * Phones often copy a two-column flyer as all the dates and then all the
 * events, so dates wait in a queue until an event line claims them.
 */
import type { CommunityCategory, CommunityEventInput } from '../domain/types';
import { HOME_CENTER, isSelfRealization } from './centers';

export interface ListedEvent {
  input: Omit<CommunityEventInput, 'published'>;
  warnings: string[];
}

export interface EventList {
  events: ListedEvent[];
  /** Lines that were not understood, so nothing is dropped silently. */
  unused: string[];
}

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const WEEKDAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
const WEEKDAY_NAMES = [
  'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday',
];
const CITIES = [
  'Barrie', 'Brampton', 'Burlington', 'Cambridge', 'Etobicoke', 'Guelph', 'Hamilton', 'Kingston',
  'Kitchener', 'London', 'Markham', 'Milton', 'Mississauga', 'Newmarket', 'Niagara Falls',
  'Oakville', 'Oshawa', 'Ottawa', 'Richmond Hill', 'Scarborough', 'Toronto', 'Vaughan',
  'Waterloo', 'Windsor',
];

const MONTH =
  '(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\\.?';
const DAY = '(\\d{1,2})(?:st|nd|rd|th)?';
const DASH = '\\s*(?:-|to|&)\\s*';
const YEAR = '(?:,?\\s*(20\\d{2}))?';
const WEEKDAY = '(?:sun|mon|tue|wed|thu|fri|sat)[a-z]*\\.?';
const WEEKDAY_NOTE = `(?:\\s*,?\\s*\\(?\\s*(${WEEKDAY})(?:${DASH}${WEEKDAY})?\\s*\\)?(?=[\\s,:-]|$))?`;
const END = '(?!\\d|:\\d)';

const MONTH_FIRST = new RegExp(
  `^(?:${WEEKDAY}\\s*,?\\s*)?${MONTH}\\s*${DAY}${END}(?:${DASH}(?:${MONTH}\\s*)?${DAY}${END}(?!\\s*(?:am|pm)))?${YEAR}${WEEKDAY_NOTE}`,
  'i',
);
const DAY_FIRST = new RegExp(
  `^(?:${WEEKDAY}\\s*,?\\s*)?${DAY}(?:${DASH}${DAY})?\\s+${MONTH}(?![a-z])${YEAR}${WEEKDAY_NOTE}`,
  'i',
);
const ISO = new RegExp(`^(20\\d{2})-(\\d{2})-(\\d{2})(?:\\s*to\\s*(20\\d{2}-\\d{2}-\\d{2}))?${WEEKDAY_NOTE}`, 'i');
/** Photo readers often put a stray mark or two in front of the month. */
const HEADING = new RegExp(`^(?:.{0,6}\\s)?${MONTH}\\s+(20\\d{2})(?:\\W+\\w{0,2}\\W*)?$`, 'i');
const WEEKDAY_ONLY = new RegExp(`^\\(?\\s*${WEEKDAY}(?:${DASH}${WEEKDAY})?\\s*\\)?$`, 'i');

interface FoundDate {
  start: string;
  end: string | null;
  warnings: string[];
  text: string;
}

const pad = (n: number) => String(n).padStart(2, '0');
const monthIndex = (name: string) => MONTHS.indexOf(name.slice(0, 3).toLowerCase());

function iso(year: number, month: number, day: number): string | null {
  const date = new Date(Date.UTC(year, month, day));
  return date.getUTCMonth() === month && date.getUTCDate() === day
    ? `${year}-${pad(month + 1)}-${pad(day)}`
    : null;
}

/** With no year written, a date more than two months gone means next year. */
function guessYear(month: number, day: number, today: string): number {
  const year = Number(today.slice(0, 4));
  const gone = Date.parse(today) - Date.UTC(year, month, day);
  return gone > 62 * 86400000 ? year + 1 : year;
}

function readDate(
  line: string,
  heading: { year: number; month: number } | null,
  today: string,
): { date: FoundDate; rest: string } | 'invalid' | null {
  let match = ISO.exec(line);
  let start: string | null;
  let end: string | null = null;
  let weekday: string | undefined;

  if (match) {
    start = iso(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
    end = match[4] ?? null;
    weekday = match[5];
  } else {
    let month: number;
    let day: number;
    let endMonth: number;
    let endDay: number | null;
    let written: string | undefined;
    match = MONTH_FIRST.exec(line);
    if (match) {
      month = monthIndex(match[1]);
      day = Number(match[2]);
      endMonth = match[3] ? monthIndex(match[3]) : month;
      endDay = match[4] ? Number(match[4]) : null;
      written = match[5];
      weekday = match[6];
    } else {
      match = DAY_FIRST.exec(line);
      if (!match) return null;
      day = Number(match[1]);
      endDay = match[2] ? Number(match[2]) : null;
      month = endMonth = monthIndex(match[3]);
      written = match[4];
      weekday = match[5];
    }
    const year = written
      ? Number(written)
      : heading
        ? heading.year + (heading.month === 11 && month === 0 ? 1 : 0)
        : guessYear(month, day, today);
    start = iso(year, month, day);
    if (endDay !== null) {
      end = iso(endMonth < month ? year + 1 : year, endMonth, endDay);
      if (!end) return 'invalid';
    }
  }

  if (!start || (end && end < start)) return 'invalid';

  const warnings: string[] = [];
  const actual = new Date(start).getUTCDay();
  if (weekday && WEEKDAYS.indexOf(weekday.slice(0, 3).toLowerCase()) !== actual) {
    warnings.push(`Check the date: ${start} is a ${WEEKDAY_NAMES[actual]}.`);
  }
  return {
    date: { start, end: end === start ? null : end, warnings, text: match[0].trim() },
    rest: line.slice(match[0].length).replace(/^[\s:,|-]+/, ''),
  };
}

const TIME =
  /\(?\s*\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)?(?:\s*(?:-|to)\s*(\d{1,2})(?::(\d{2}))?\s*(am|pm))?(?![\w:])\s*\)?/gi;

function clock(hour: string, minute: string | undefined, half: string): string | null {
  const h = Number(hour);
  const m = Number(minute ?? 0);
  if (h < 1 || h > 12 || m > 59) return null;
  return `${pad((h % 12) + (half.toLowerCase() === 'pm' ? 12 : 0))}:${pad(m)}`;
}

function takeTime(text: string): { start: string | null; end: string | null; rest: string } {
  for (const match of text.matchAll(TIME)) {
    const [whole, h1, m1, half1, h2, m2, half2] = match;
    // A bare number, as in "Team 2", is not a time.
    if (!half1 && !half2) continue;
    let start = clock(h1, m1, half1 ?? half2);
    const end = h2 ? clock(h2, m2, half2) : null;
    // "10-1 pm" starts in the morning.
    if (!half1 && start && end && start > end) start = clock(h1, m1, 'am');
    if (!start) continue;
    return { start, end, rest: text.replace(whole, ' , ') };
  }
  return { start: null, end: null, rest: text };
}

function categoryOf(title: string): CommunityCategory {
  if (isSelfRealization(title) || /public program/i.test(title)) return 'public_program';
  if (/\bpuja\b/i.test(title)) return 'puja';
  if (/\bseminar\b/i.test(title)) return 'seminar';
  if (/\b(class|classes|course|workshop)\b/i.test(title)) return 'workshop';
  return 'other';
}

const cityIn = (text: string) =>
  CITIES.find((city) => new RegExp(`\\b${city}\\b`, 'i').test(text)) ?? null;

/** Details from spreadsheet columns, which win over anything in the event's name. */
interface Given {
  start?: string | null;
  end?: string | null;
  venue?: string;
  address?: string;
  city?: string;
  category?: CommunityCategory;
  notes?: string;
  contact?: string;
  phone?: string;
  email?: string;
}

const SMALL_WORDS = /^(a|an|and|at|by|for|from|in|of|on|or|the|to|with)$/;

/** Flyers in capitals read better as "Christmas Tree Decoration". */
function calm(text: string): string {
  if (/\p{Ll}/u.test(text) || !/\p{Lu}{4}/u.test(text)) return text;
  return text
    .toLowerCase()
    .split(' ')
    .map((word, index) =>
      index > 0 && SMALL_WORDS.test(word)
        ? word
        : word.replace(/^([^\p{L}]*)(\p{L})/u, (_, lead, letter) => lead + letter.toUpperCase()),
    )
    .join(' ')
    .replace(/-(\p{L})/gu, (_, letter) => `-${letter.toUpperCase()}`);
}

function readEvent(date: FoundDate, text: string, given: Given = {}): ListedEvent {
  const written = takeTime(text);
  const start = given.start ?? written.start;
  const end = given.start ? (given.end ?? null) : written.end;
  const { rest } = written;
  let remaining = rest;

  const team = /\bteam\s*\d+\b/i.exec(remaining)?.[0] ?? null;
  if (team) remaining = remaining.replace(team, ' , ');

  let venue: string | null = given.venue ? calm(given.venue) : null;
  let timeUnknown = false;
  remaining = remaining.replace(/\(([^)]*)\)/g, (_, inside: string) => {
    const value = inside.replace(/^[\s,]+|[\s,]+$/g, '');
    if (/^(time\s*)?(tbd|tbc|tba)$/i.test(value)) timeUnknown = true;
    else if (given.venue) {
      // The place has its own column, and usually says the same thing.
    } else if (value) venue = venue ? `${venue}, ${calm(value)}` : calm(value);
    return ' , ';
  });

  const title = calm(
    remaining
      .replace(/\s+/g, ' ')
      .replace(/(\s*,\s*)+/g, ', ')
      .replace(/^[\s,:-]+|[\s,:.-]+$/g, ''),
  );

  const place = venue as string | null;
  let venueName = place;
  const warnings = [...date.warnings];
  const givenCity = given.city ? (cityIn(given.city) ?? calm(given.city)) : '';
  let city = givenCity || (cityIn(place ?? '') ?? cityIn(title) ?? '');
  if (place) {
    // "Pearson Convention Center, Brampton": the city has its own field.
    const parts = place.split(/,|\s-\s/).map((part) => part.trim());
    if (parts.length > 1 && cityIn(parts[parts.length - 1])) {
      venueName = parts.slice(0, -1).join(', ');
    }
  } else if (given.address) {
    venueName = null;
  } else if (
    !isSelfRealization(title) &&
    (!given.city || given.city.toLowerCase() === HOME_CENTER.city.toLowerCase())
  ) {
    if (city && city !== HOME_CENTER.city) {
      warnings.push(`The name mentions ${city}. Check that it is at ${HOME_CENTER.name}.`);
    }
    venueName = HOME_CENTER.name;
    city = HOME_CENTER.city;
  }
  // "At the center" on a council flyer means the usual one.
  if (venueName && /^(at )?(the |our )?(cent(er|re)|ashram)$/i.test(venueName)) {
    venueName = HOME_CENTER.name;
    city = HOME_CENTER.city;
  }
  const atHome = venueName?.toLowerCase() === HOME_CENTER.name.toLowerCase();

  const toConfirm = [
    start && !timeUnknown ? null : 'Time',
    venueName || given.address ? null : start ? 'Place' : 'place',
  ].filter(Boolean);

  return {
    input: {
      category: given.category ?? categoryOf(title),
      title,
      event_date: date.start,
      end_date: date.end,
      all_day: !start,
      start_time: start,
      end_time: end,
      venue_name: venueName,
      address: given.address || (atHome && HOME_CENTER.address) || null,
      city,
      province: 'ON',
      description:
        [
          team ? `${team}.` : null,
          toConfirm.length ? `${toConfirm.join(' and ')} to be confirmed.` : null,
          given.notes || 'See the Ontario Council email for details.',
        ]
          .filter(Boolean)
          .join(' '),
      contact_name: given.contact || null,
      contact_phone: given.phone || null,
      contact_email: given.email || null,
    },
    warnings: title ? warnings : [...warnings, 'No event name found.'],
  };
}

const SUFFIX = '(?:st|nd|rd|th|[^\\p{L}\\p{N}\\s(,:-]{1,3})?';
/** "5th Movie Night", or "5th" alone. Photo readers turn a raised "th" into ™ or a quote mark. */
const DAY_LINE = new RegExp(
  `^(\\d{1,2})\\s?${SUFFIX}(?:${DASH}(\\d{1,2})\\s?${SUFFIX})?[.):,-]*(?:\\s+(?!(?:am|pm|days?)\\b)([\\p{L}(].*))?$`,
  'iu',
);
const COMMON_SHORT = /^(a|all|an|and|at|by|day|for|from|in|its|new|of|on|open|or|our|the|to|with)$/i;

/** A number the photo reader mangled ("gH SELF REALIZATION"), or null for an ordinary line. */
function mangledDay(line: string): string | null {
  const match = /^(\S{1,4})\s+(\p{Lu}.{4,})$/u.exec(line);
  if (!match || COMMON_SHORT.test(match[1])) return null;
  const [, mark, rest] = match;
  const capitals = !/\p{Ll}{2}/u.test(rest);
  return /[^\p{L}]/u.test(mark) || /^\p{Ll}/u.test(mark) || (capitals && /\p{Ll}/u.test(mark))
    ? rest
    : null;
}

/**
 * Flyers that name the month once and then only number the days. Fills in the
 * month, joins wrapped lines, and keeps any event whose number was unreadable
 * so that the admin can choose its date.
 */
function readDayList(
  lines: string[],
  heading: { year: number; month: number },
): { lines: string[]; undated: Set<string> } | null {
  const days = lines.map((line) => {
    const match = DAY_LINE.exec(line);
    return match && Number(match[1]) >= 1 && Number(match[1]) <= 31 ? match : null;
  });
  if (days.filter(Boolean).length < 2 || lines.some((line) => readDate(line, heading, '2000-01-01'))) {
    return null;
  }

  const month = MONTHS[heading.month];
  const top = lines.findIndex((line) => HEADING.test(line));
  const first = days.findIndex(Boolean);
  const from = top >= 0 && top < first ? top + 1 : first;
  const last = days.length - 1 - [...days].reverse().findIndex(Boolean);
  const result = lines.slice(0, from);
  const undated = new Set<string>();
  const alone = days.some((match) => match && !match[3]);
  let previous = 0;

  for (let i = from; i <= last; i += 1) {
    const match = days[i];
    const line = lines[i];
    if (/^(st|nd|rd|th)$/i.test(line) || WEEKDAY_ONLY.test(line)) continue;
    if (match) {
      const day = Number(match[1]);
      const rest = match[3] ?? '';
      if (day < previous && rest) {
        // Out of order, so probably 31 read as 3.
        undated.add(rest);
        result.push(rest);
      } else {
        result.push(`${month} ${day}${match[2] ? `-${match[2]}` : ''} ${rest}`.trim());
        previous = day;
      }
      continue;
    }
    const mangled = alone ? null : mangledDay(line);
    if (mangled) {
      undated.add(mangled);
      result.push(mangled);
    } else if (!alone && i > from && result.length > from) {
      const before = result[result.length - 1];
      const joined = `${before} ${line}`;
      if (undated.delete(before)) undated.add(joined);
      result[result.length - 1] = joined;
    } else result.push(line);
  }
  return { lines: [...result, ...lines.slice(last + 1)], undated };
}

export function readEventList(text: string, today: string): EventList {
  const unused: string[] = [];
  const found: { date: FoundDate; text: string }[] = [];
  const waiting: FoundDate[] = [];
  let heading: { year: number; month: number } | null = null;

  let lines = text
    .replace(/[\u2010-\u2015\u2212]/g, '-')
    .replace(/[\u00a0\t]/g, ' ')
    .split(/\r?\n/)
    .map((line) => line.replace(/^[^\p{L}\p{N}(]+/u, '').trim())
    // Specks at the end of a line in capitals: "CHRISTMAS PUJA p".
    .map((line) => (/\p{Lu}{4}/u.test(line) ? line.replace(/(\s+(\p{L}?\p{Ll}|[^\p{L}\p{N}\s)]))+$/u, '') : line))
    // "Jan 23 24": photo readers can miss the dash between two days.
    .map((line) =>
      line.replace(/^([a-z]{3,9}\.? \d{1,2}) (\d{1,2})(?= )(?! *(?:am|pm|day)\b)/i, (all, first, next) =>
        Number(next) === Number(first.match(/\d+/)[0]) + 1 ? `${first}-${next}` : all,
      ),
    )
    .filter(Boolean);

  // A heading may be copied out of order, so look for it first.
  for (const line of lines) {
    const match = HEADING.exec(line);
    if (match) {
      heading = { month: monthIndex(match[1]), year: Number(match[2]) };
      break;
    }
  }

  const dayList = heading && readDayList(lines, heading);
  if (dayList) lines = dayList.lines;

  for (const line of lines) {
    if (dayList?.undated.has(line)) {
      const warnings = ['The date could not be read. Choose it here.'];
      found.push({ date: { start: '', end: null, warnings, text: '' }, text: line });
      continue;
    }
    if (HEADING.test(line) || WEEKDAY_ONLY.test(line)) continue;

    const read = readDate(line, heading, today);
    if (read === 'invalid') {
      unused.push(line);
      continue;
    }
    if (read) {
      if (read.rest) found.push({ date: read.date, text: read.rest });
      else waiting.push(read.date);
      continue;
    }

    // "(Pearson Convention Center, Brampton)" wrapped from the line above.
    const last = found[found.length - 1];
    if (last && /^[(,]/.test(line)) {
      last.text += ` ${line}`;
      continue;
    }
    const date = waiting.shift();
    if (date) found.push({ date, text: line });
    else unused.push(line);
  }

  unused.push(...waiting.map((date) => `${date.text} (no event found for this date)`));
  const events = found.map(({ date, text: eventText }) => readEvent(date, eventText));
  // An event still waiting for its date stays where it was on the flyer.
  if (events.every((event) => event.input.event_date)) {
    events.sort((a, b) => a.input.event_date.localeCompare(b.input.event_date));
  }
  return { events, unused };
}

export type Cell = string | number | boolean | Date | null | undefined;

type Column =
  | 'date' | 'endDate' | 'title' | 'start' | 'end' | 'venue' | 'address' | 'city' | 'type'
  | 'notes' | 'contact' | 'phone' | 'email';

/** Accepted column headings. The first of each is the one used in the template. */
export const COLUMNS: Record<Column, string[]> = {
  date: ['Date', 'Start date', 'Event date', 'Day', 'When'],
  endDate: ['End date', 'Last day'],
  title: ['Event', 'Title', 'Name', 'Event name', 'Event title', 'Program'],
  start: ['Start time', 'Time', 'Start', 'Starts', 'Timing'],
  end: ['End time', 'End', 'Ends'],
  venue: ['Place', 'Venue', 'Location', 'Venue name', 'Center', 'Centre', 'Where'],
  address: ['Address', 'Street address'],
  city: ['City', 'Town'],
  type: ['Type', 'Category', 'Event type'],
  notes: ['Notes', 'Description', 'Details', 'Comments'],
  contact: ['Contact', 'Contact name', 'Contact person', 'Team'],
  phone: ['Phone', 'Contact phone', 'Telephone'],
  email: ['Email', 'Contact email', 'E-mail'],
};

const columnOf = (cell: Cell): Column | undefined => {
  const heading = String(cell ?? '').toLowerCase().replace(/[*:]/g, '').trim();
  return (Object.keys(COLUMNS) as Column[]).find((column) =>
    COLUMNS[column].some((name) => name.toLowerCase() === heading),
  );
};

const words = (cell: Cell): string =>
  cell instanceof Date
    ? cell.getUTCFullYear() < 1901
      ? cell.toISOString().slice(11, 16)
      : cell.toISOString().slice(0, 10)
    : String(cell ?? '').trim();

const SLASHED = /^(\d{1,2})[/.](\d{1,2})[/.](20\d{2}|\d{2})\b/;

function clockCell(cell: Cell): { start: string | null; end: string | null } {
  if (typeof cell === 'number' && cell >= 0 && cell < 1) {
    const minutes = Math.round(cell * 1440);
    return { start: `${pad(Math.floor(minutes / 60) % 24)}:${pad(minutes % 60)}`, end: null };
  }
  const text = words(cell)
    .replace(/[\u2010-\u2015]/g, '-')
    .replace(/(\d:\d{2}):\d{2}/g, '$1');
  const day = /^([01]?\d|2[0-3]):([0-5]\d)(?:\s*(?:-|to)\s*([01]?\d|2[0-3]):([0-5]\d))?$/.exec(text);
  if (day) {
    return {
      start: `${pad(Number(day[1]))}:${day[2]}`,
      end: day[3] ? `${pad(Number(day[3]))}:${day[4]}` : null,
    };
  }
  const { start, end } = takeTime(text);
  return { start, end };
}

function categoryCell(text: string): CommunityCategory | undefined {
  if (!text) return undefined;
  if (/public|self|reali[sz]ation/i.test(text)) return 'public_program';
  const found = categoryOf(text);
  return found !== 'other' || /other/i.test(text) ? found : undefined;
}

/**
 * Reads a spreadsheet. Without a heading row, each row is read like a line of
 * text. `keepUndated` lets the admin choose a date that could not be read.
 */
export function readEventRows(rows: Cell[][], today: string, keepUndated = false): EventList {
  const headingRow = rows.slice(0, 15).findIndex((row) => {
    const columns = row.map(columnOf);
    return columns.includes('date') && columns.includes('title');
  });
  if (headingRow < 0) {
    return readEventList(
      rows.map((row) => row.map(words).filter(Boolean).join(' ')).join('\n'),
      today,
    );
  }

  const columns = rows[headingRow].map(columnOf);
  const body = rows.slice(headingRow + 1);
  const at = (row: Cell[], column: Column): Cell => row[columns.indexOf(column)];

  // 13/02/2027 can only be day first, and one such date settles the whole sheet.
  const slashed = body
    .flatMap((row) => [words(at(row, 'date')), words(at(row, 'endDate'))])
    .map((text) => SLASHED.exec(text))
    .filter((match) => !!match);
  const dayFirst = slashed.some((match) => Number(match[1]) > 12);
  const sure = dayFirst || slashed.some((match) => Number(match[2]) > 12);

  const unused: string[] = [];
  const events: ListedEvent[] = [];
  const readCell = (cell: Cell) => {
    const text = words(cell).replace(/[\u2010-\u2015]/g, '-');
    const match = SLASHED.exec(text);
    if (!match) return readDate(text, null, today);
    const [month, day] = dayFirst ? [match[2], match[1]] : [match[1], match[2]];
    const year = match[3].length === 2 ? `20${match[3]}` : match[3];
    const read = readDate(`${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`, null, today);
    if (read && read !== 'invalid' && !sure && month !== day && Number(day) <= 12) {
      read.date.warnings.push(`Check the date: ${text} was read as month first.`);
    }
    return read;
  };

  for (const row of body) {
    const text = row.map(words).filter(Boolean).join(' · ');
    if (!text) continue;
    const title = words(at(row, 'title'));
    let read = readCell(at(row, 'date'));
    if (keepUndated && title && (!read || read === 'invalid')) {
      const warnings = ['The date could not be read. Choose it here.'];
      read = { date: { start: '', end: null, warnings, text: '' }, rest: '' };
    }
    if (!title || !read || read === 'invalid') {
      unused.push(`${text} (${title ? 'no date found' : 'no event name'})`);
      continue;
    }
    const last = readCell(at(row, 'endDate'));
    if (!read.date.start) {
      // Without its first day, the last day means nothing.
    } else if (last === 'invalid' || (last && last.date.start < read.date.start)) {
      read.date.warnings.push('The end date was not understood, so it was left out.');
    } else if (last && last.date.start > read.date.start) {
      read.date.end = last.date.start;
    }
    const time = clockCell(at(row, 'start'));
    events.push(
      readEvent(read.date, title, {
        start: time.start,
        end: clockCell(at(row, 'end')).start ?? time.end,
        venue: words(at(row, 'venue')) || undefined,
        address: words(at(row, 'address')),
        city: words(at(row, 'city')),
        category: categoryCell(words(at(row, 'type'))),
        notes: words(at(row, 'notes')),
        contact: words(at(row, 'contact')),
        phone: words(at(row, 'phone')),
        email: words(at(row, 'email')),
      }),
    );
  }
  if (events.every((event) => event.input.event_date)) {
    events.sort((a, b) => a.input.event_date.localeCompare(b.input.event_date));
  }
  return { events, unused };
}

export function readCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  const source = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < source.length; i += 1) {
    const char = source[i];
    if (quoted) {
      if (char !== '"') cell += char;
      else if (source[i + 1] === '"') {
        cell += '"';
        i += 1;
      } else quoted = false;
    } else if (char === '"') quoted = true;
    else if (char === ',') {
      row.push(cell);
      cell = '';
    } else if (char === '\n') {
      rows.push([...row, cell]);
      row = [];
      cell = '';
    } else if (char !== '\r') cell += char;
  }
  if (cell || row.length > 0) rows.push([...row, cell]);
  return rows;
}

export const templateCsv = (): string =>
  [
    Object.values(COLUMNS).map(([name]) => name),
    ['2027-02-06', '', 'Example: Intermediate Class', '10:00 am', '1:00 pm', HOME_CENTER.name, '',
      HOME_CENTER.city, 'Workshop', 'Delete this row', '', '', ''],
  ]
    .map((row) => row.join(','))
    .join('\r\n');

interface Existing {
  title: string;
  category: string;
  event_date: string;
  end_date: string | null;
  city: string;
}

const plain = (title: string) => title.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

/** An event already in the calendar that this one probably repeats. */
export function likelyDuplicate<T extends Existing>(
  input: ListedEvent['input'],
  existing: T[],
): T | undefined {
  return existing.find(
    (row) =>
      row.event_date === input.event_date &&
      (plain(row.title) === plain(input.title) ||
        (row.category === input.category &&
          row.category !== 'puja' &&
          (row.end_date ?? row.event_date) === (input.end_date ?? input.event_date) &&
          !!input.city &&
          row.city.toLowerCase() === input.city.toLowerCase())),
  );
}
