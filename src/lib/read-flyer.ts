/** Asks the `read-flyer` function on Supabase to read a photo or PDF with Gemini. */
import { supabase } from './supabase';
import { COLUMNS, readEventRows, type EventList } from './event-list';

function toBase64(data: ArrayBuffer): string {
  const bytes = new Uint8Array(data);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 8192) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  }
  return btoa(binary);
}

/** Matches the names the function answers with to the spreadsheet headings. */
const ANSWER = {
  date: COLUMNS.date[0],
  end_date: COLUMNS.endDate[0],
  event: COLUMNS.title[0],
  start_time: COLUMNS.start[0],
  end_time: COLUMNS.end[0],
  place: COLUMNS.venue[0],
  address: COLUMNS.address[0],
  city: COLUMNS.city[0],
  type: COLUMNS.type[0],
  notes: COLUMNS.notes[0],
};

export async function readFlyer(data: ArrayBuffer, mime: string, today: string): Promise<EventList> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data: answer, error } = await supabase.functions.invoke('read-flyer', {
    body: { mime, data: toBase64(data), today },
  });
  if (error) {
    // The function explains itself in the body of its reply.
    const details = await (error.context as Response | undefined)?.json?.().catch(() => null);
    throw new Error(details?.message ?? 'Gemini could not be reached.');
  }
  const fields = Object.keys(ANSWER) as (keyof typeof ANSWER)[];
  const rows = (answer.events as Record<string, string>[]).map((event) =>
    fields.map((field) => event[field] ?? ''),
  );
  return readEventRows([fields.map((field) => ANSWER[field]), ...rows], today, true);
}
