/** Turns whatever an admin has (file or Google Sheet) into a list to check. */
import { readCsv, readEventRows, type Cell, type EventList } from './event-list';
import { readPdf, readPhoto, READS_DOCUMENTS } from './read-document';
import { readFlyer } from './read-flyer';

const MAX_BYTES = 15 * 1024 * 1024;

/**
 * Words go into the text box, where they can be corrected. Lists are used as
 * they are. `note` tells the admin how a photo or PDF was read.
 */
export type Imported = ({ text: string } | { list: EventList }) & { note?: string };

const PHOTO_TYPES: Record<string, string> = {
  jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp',
  heic: 'image/heic', heif: 'image/heif',
};

/** Gemini first. If it is not available, the free reader does what it can. */
async function readPicture(data: ArrayBuffer, mime: string, today: string): Promise<Imported> {
  try {
    return { list: await readFlyer(data, mime, today), note: 'Read by Gemini.' };
  } catch (error) {
    const reason = (error as Error).message;
    if (!READS_DOCUMENTS) {
      throw new Error(`${reason} Copy the words from the flyer and paste them instead.`);
    }
    if (mime === 'image/heic' || mime === 'image/heif') {
      throw new Error(`${reason} Take a screenshot of this photo and choose that instead.`);
    }
    const text = await (mime === 'application/pdf' ? readPdf(data) : readPhoto(data));
    return { text, note: `${reason} The basic reader was used, so check the events carefully.` };
  }
}

export async function readFile(
  uri: string,
  name: string,
  mime: string | undefined,
  today: string,
): Promise<Imported> {
  const data = await (await fetch(uri)).arrayBuffer();
  if (data.byteLength > MAX_BYTES) throw new Error('That file is larger than 15 MB.');
  const ending = name.split('.').pop()?.toLowerCase() ?? '';

  if (ending === 'pdf' || mime === 'application/pdf') {
    return readPicture(data, 'application/pdf', today);
  }
  if (ending === 'xlsx') {
    const { default: readSheets } = await import('read-excel-file/universal-single-thread');
    const sheets = await readSheets(data);
    // Often one tab a month, so read them all.
    const lists = sheets.map((sheet) => readEventRows(sheet.data as Cell[][], today));
    return {
      list: {
        events: lists
          .flatMap((list) => list.events)
          .sort((a, b) => a.input.event_date.localeCompare(b.input.event_date)),
        unused: lists.flatMap((list) => list.unused),
      },
    };
  }
  if (ending === 'csv') {
    return { list: readEventRows(readCsv(new TextDecoder().decode(data)), today) };
  }
  if (ending === 'txt') return { text: new TextDecoder().decode(data) };
  const photo = PHOTO_TYPES[ending] ?? (Object.values(PHOTO_TYPES).includes(mime ?? '') ? mime : null);
  if (photo) return readPicture(data, photo, today);
  if (ending === 'xls' || ending === 'numbers') {
    throw new Error('Save this spreadsheet as .xlsx or .csv first, then choose that file.');
  }
  throw new Error('Choose a spreadsheet (.xlsx or .csv), photo or PDF.');
}

const SHEET = /https:\/\/docs\.google\.com\/spreadsheets\/d\/([\w-]{20,})[^\s]*/;

export const googleSheetLink = (text: string): string | null => SHEET.exec(text)?.[0] ?? null;

export async function readGoogleSheet(link: string, today: string): Promise<EventList> {
  const id = SHEET.exec(link)?.[1];
  const tab = /[#&?]gid=(\d+)/.exec(link)?.[1] ?? '0';
  let csv: string | null = null;
  try {
    const response = await fetch(
      `https://docs.google.com/spreadsheets/d/${id}/export?format=csv&gid=${tab}`,
    );
    const body = await response.text();
    // A private sheet answers with a sign-in page instead.
    if (response.ok && !/^\s*</.test(body)) csv = body;
  } catch {
    // Falls through to the advice below.
  }
  if (csv === null) {
    throw new Error(
      'That sheet could not be opened. In Google Sheets, choose Share and set it to "Anyone with the link", or download it as .xlsx and choose the file here.',
    );
  }
  return readEventRows(readCsv(csv), today);
}
