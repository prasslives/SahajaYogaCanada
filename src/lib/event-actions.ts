/**
 * What a person can do with an event: find it, call about it, save it, pass it
 * on. Links and contact details for community events are typed in by hand, so
 * nothing here is opened without being checked first.
 */
import { Linking, Platform, Share } from 'react-native';
import { fromZonedTime } from 'date-fns-tz';
import type { CalendarEvent } from '../domain/types';
import { HOME_CENTER } from './centers';
import { ZONE, addDays, longDate, toDate } from './dates';

const HOUR = 3600000;

/** The few browser features used on web, which React Native's types leave out. */
const browser = globalThis as unknown as {
  Blob: new (parts: string[], options: { type: string }) => Blob;
  document: {
    createElement: (tag: 'a') => { href: string; download: string; click: () => void };
  };
  navigator: {
    share?: unknown;
    clipboard: { writeText: (text: string) => Promise<void> };
  };
};

/** Only ordinary web links. Rejects `javascript:` and anything unparseable. */
export function safeWebUrl(raw?: string): string | null {
  const value = raw?.trim();
  if (!value) return null;
  const candidate = /^[a-z][a-z0-9+.-]*:/i.test(value) ? value : `https://${value}`;
  return /^https?:\/\/[^\s/]+\.[^\s]+$/i.test(candidate) ? candidate : null;
}

export function directionsUrl(event: CalendarEvent): string | null {
  const map = safeWebUrl(event.mapUrl);
  if (map) return map;
  // The worldwide calendar only names a host country, which is not a place
  // anyone can be directed to.
  if (event.source !== 'manual' || !(event.address || event.venueName)) return null;
  // Collective members know where this is; a map search by name alone may not.
  if (event.venueName === HOME_CENTER.name && !(event.address || HOME_CENTER.address)) return null;
  const place = [event.venueName, event.address, event.city, event.province]
    .filter(Boolean)
    .join(', ');
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place)}`;
}

export function phoneUrl(event: CalendarEvent): string | null {
  const digits = event.contactPhone?.replace(/(?!^\+)[^\d]/g, '') ?? '';
  return digits.replace('+', '').length >= 7 ? `tel:${digits}` : null;
}

export function emailUrl(event: CalendarEvent): string | null {
  const email = event.contactEmail?.trim() ?? '';
  if (!/^[^\s@?&]+@[^\s@?&]+\.[^\s@?&]+$/.test(email)) return null;
  return `mailto:${email}?subject=${encodeURIComponent(event.title)}`;
}

export async function openLink(url: string): Promise<void> {
  await Linking.openURL(url);
}

interface Span {
  allDay: boolean;
  start: Date;
  /** The last day for an all-day event, the finishing time otherwise. */
  end: Date;
}

export function eventSpan(event: CalendarEvent): Span {
  const lastDay =
    event.endDate && event.endDate > event.eventDate ? event.endDate : event.eventDate;

  if (event.allDay || !event.startTime) {
    // Noon UTC lands on the right date in every time zone the app is used in.
    return { allDay: true, start: toDate(event.eventDate), end: toDate(lastDay) };
  }

  const at = (date: string, time: string) => fromZonedTime(`${date}T${time.slice(0, 5)}:00`, ZONE);
  const start = at(event.eventDate, event.startTime);
  const end = event.endTime ? at(lastDay, event.endTime) : new Date(start.getTime() + HOUR);
  return {
    allDay: false,
    start,
    end: end > start ? end : new Date(start.getTime() + HOUR),
  };
}

const placeOf = (event: CalendarEvent) =>
  [event.venueName, event.address, event.city].filter(Boolean).join(', ');

const notesOf = (event: CalendarEvent) =>
  [event.description, safeWebUrl(event.externalUrl)].filter(Boolean).join('\n\n');

const escapeIcs = (value: string) =>
  value
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/([,;])/g, '\\$1');

/** iCalendar lines may not run past 75 bytes. */
function foldIcs(line: string): string {
  let out = '';
  let bytes = 0;
  for (const char of line) {
    const code = char.codePointAt(0) ?? 0;
    const size = code < 0x80 ? 1 : code < 0x800 ? 2 : code < 0x10000 ? 3 : 4;
    if (bytes + size > 73) {
      out += '\r\n ';
      bytes = 1;
    }
    out += char;
    bytes += size;
  }
  return out;
}

export function buildIcs(event: CalendarEvent, now: Date = new Date()): string {
  const { allDay, start, end } = eventSpan(event);
  const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const day = (iso: string) => iso.replace(/-/g, '');
  const dates = allDay
    ? [
        `DTSTART;VALUE=DATE:${day(start.toISOString().slice(0, 10))}`,
        // The end of an all-day event is exclusive in this format.
        `DTEND;VALUE=DATE:${day(addDays(end.toISOString().slice(0, 10), 1))}`,
      ]
    : [`DTSTART:${stamp(start)}`, `DTEND:${stamp(end)}`];
  const place = placeOf(event);
  const notes = notesOf(event);

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Sahaja Yoga Canada//Calendar//EN',
    'BEGIN:VEVENT',
    `UID:${escapeIcs(event.id)}@sahajayogacanada`,
    `DTSTAMP:${stamp(now)}`,
    ...dates,
    `SUMMARY:${escapeIcs(event.title)}`,
    ...(place ? [`LOCATION:${escapeIcs(place)}`] : []),
    ...(notes ? [`DESCRIPTION:${escapeIcs(notes)}`] : []),
    'END:VEVENT',
    'END:VCALENDAR',
  ]
    .map(foldIcs)
    .join('\r\n')
    .concat('\r\n');
}

/** Web only. */
export function downloadText(name: string, text: string, mime: string) {
  const url = URL.createObjectURL(new browser.Blob([text], { type: mime }));
  const link = browser.document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Opens the phone's own "new event" screen, filled in, for the person to save.
 * That needs no calendar permission on Android or iOS 17+. The `legacy` entry
 * point is used on purpose: its SDK 58 replacement asks for calendar access
 * first and does not run in Expo Go.
 */
export async function addToCalendar(event: CalendarEvent): Promise<void> {
  if (Platform.OS === 'web') {
    downloadText(
      `${event.title.replace(/[^\p{L}\p{N}]+/gu, '-')}-${event.eventDate}.ics`,
      buildIcs(event),
      'text/calendar',
    );
    return;
  }

  const Calendar = await import('expo-calendar/legacy');
  if (Platform.OS === 'ios' && parseInt(String(Platform.Version), 10) < 17) {
    const { granted } = await Calendar.requestCalendarPermissionsAsync();
    if (!granted) {
      throw new Error('Allow calendar access in Settings to save this event.');
    }
  }

  const { allDay, start, end } = eventSpan(event);
  await Calendar.createEventInCalendarAsync({
    title: event.title,
    startDate: start,
    endDate: end,
    allDay,
    location: placeOf(event) || undefined,
    notes: notesOf(event) || undefined,
  });
}

function shareText(event: CalendarEvent): string {
  const { allDay, start } = eventSpan(event);
  const time = allDay
    ? ''
    : `, ${new Intl.DateTimeFormat('en-CA', {
        hour: 'numeric',
        minute: '2-digit',
        timeZone: ZONE,
      }).format(start)} Toronto time`;
  const until =
    event.endDate && event.endDate > event.eventDate ? ` to ${longDate(event.endDate)}` : '';
  return [
    event.title,
    `${longDate(event.eventDate)}${time}${until}`,
    placeOf(event),
    directionsUrl(event),
    safeWebUrl(event.externalUrl),
  ]
    .filter(Boolean)
    .join('\n');
}

/** Resolves to `copied` where the browser has no share sheet of its own. */
export async function shareEvent(event: CalendarEvent): Promise<'shared' | 'copied'> {
  const message = shareText(event);
  if (Platform.OS === 'web' && !browser.navigator.share) {
    await browser.navigator.clipboard.writeText(message);
    return 'copied';
  }
  try {
    await Share.share({ title: event.title, message });
  } catch (error) {
    // Closing a browser's share sheet is reported as an error. It is not one.
    if (!(error instanceof Error && error.name === 'AbortError')) throw error;
  }
  return 'shared';
}
