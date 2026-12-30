/**
 * Builds the calendar feed for the user's chosen global Panchang location.
 *
 * The default location (Toronto) loads straight from the pre-generated seed
 * JSON files with zero compute latency. Switching the global location setting
 * in Personalise recalculates festivals, moon days, lunar timings, and local
 * pujas on demand and caches the result per location.
 */
import { useMemo } from 'react';
import { formatInTimeZone } from 'date-fns-tz';
import type {
  CalendarEvent,
  Eclipse,
  EventCategory,
  FeedId,
  IsoDate,
  LocationId,
  MoonDay,
} from '../domain/types';
import {
  DEFAULT_LOCATION_ID,
  locationById,
  moonDaysBetween,
  type PanchangLocation,
} from '../lib/panchang';
import { festivalsBetween, type FestivalOccurrence } from '../lib/festivals';
import { eclipsesForLocation } from '../lib/eclipses';
import { localPujasBetween, type LocalPuja } from '../lib/sahaja-pujas';
import { CALENDAR_MAX_DATE, CALENDAR_MIN_DATE, addDays, shortDate } from '../lib/dates';
import { usePreferences } from '../state/preferences';
import { useCommunityEvents } from '../state/community-events';

import pujasSeed from './seed/pujas.json';
import localPujasSeed from './seed/local-pujas.json';
import festivalsSeed from './seed/festivals.json';
import moonDaysSeed from './seed/moon-days.json';
import eclipsesSeed from './seed/eclipses.json';
import linksSeed from './seed/puja-festival-links.json';

export interface PujaFestivalLink {
  pujaUid: string;
  pujaTitle: string;
  pujaDate: IsoDate;
  festivalKey: string;
  festivalName: string;
  festivalDate: IsoDate;
  dayGap: number;
}

export interface CalendarDataset {
  location: PanchangLocation;
  events: CalendarEvent[];
  eventsOn: (date: IsoDate) => CalendarEvent[];
  eclipsesByDate: Map<IsoDate, Eclipse>;
  moonPhasesByDate: Map<IsoDate, MoonDay[]>;
  pujaLinks: PujaFestivalLink[];
}

const titleCase = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const MOON_LABEL: Record<string, string> = {
  purnima: 'Purnima — full moon',
  amavasya: 'Amavasya — no moon',
  saptami: 'Saptami',
  navami: 'Navami',
};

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

function categoryRank(category: EventCategory): number {
  const order: EventCategory[] = [
    'puja',
    'religious_festival',
    'public_program',
    'seminar',
    'workshop',
    'other',
    'astronomical',
  ];
  return order.indexOf(category);
}

/** Human-readable Full Moon / No Moon tithi window in the active city's timezone. */
export function formatMoonTimingNote(moonDay: MoonDay, loc: PanchangLocation): string | undefined {
  const parts: string[] = [];
  if (
    (moonDay.kind === 'purnima' || moonDay.kind === 'amavasya') &&
    moonDay.startsAt &&
    moonDay.endsAt
  ) {
    const startStr = formatInTimeZone(
      new Date(moonDay.startsAt),
      loc.timeZone,
      'EEE d MMM, h:mm a zzz',
    );
    const endStr = formatInTimeZone(
      new Date(moonDay.endsAt),
      loc.timeZone,
      'EEE d MMM, h:mm a zzz',
    );
    const label = moonDay.kind === 'purnima' ? 'Full Moon (Purnima)' : 'No Moon (Amavasya)';
    const peakWord = moonDay.kind === 'purnima' ? 'exact Full Moon' : 'exact New Moon';
    parts.push(
      `${label} tithi begins ${startStr} and ends ${endStr} (${peakWord}, ${loc.name} time).`,
    );
  }
  if (moonDay.kshaya) {
    parts.push(
      `This is a kshaya (skipped) tithi: the lunar day starts after sunrise and ends before the next sunrise in ${loc.name}, so no sunrise falls within it.`,
    );
  }
  return parts.length > 0 ? parts.join(' ') : undefined;
}

function formatMoonSubtitle(moonDay: MoonDay, loc: PanchangLocation): string {
  const paksha = `${titleCase(moonDay.paksha)} paksha (${moonDay.paksha === 'shukla' ? 'waxing' : 'waning'} moon)`;
  if ((moonDay.kind === 'purnima' || moonDay.kind === 'amavasya') && moonDay.endsAt) {
    const peak = formatInTimeZone(new Date(moonDay.endsAt), loc.timeZone, 'h:mm a zzz');
    const peakTag = moonDay.kind === 'purnima' ? `Peak ${peak}` : `New moon ${peak}`;
    return `${paksha} · ${peakTag}`;
  }
  return paksha;
}

function buildDataset(
  location: PanchangLocation,
  festivals: FestivalOccurrence[],
  localPujas: LocalPuja[],
  moonDays: MoonDay[],
  eclipses: Eclipse[],
  links: PujaFestivalLink[],
): CalendarDataset {
  const events: CalendarEvent[] = [];

  for (const puja of pujasSeed) {
    events.push({
      id: `cabella:${puja.uid}`,
      category: 'puja',
      feed: 'sahaja-pujas',
      title: puja.title,
      subtitle: puja.location?.split(',')[0],
      description: puja.description,
      eventDate: puja.pujaDate,
      allDay: true,
      source: 'cabella',
      sourceUid: puja.uid,
      venueName: puja.location,
      imageUrl: puja.imageUrl,
      externalUrl: puja.url,
      published: true,
    });
  }

  for (const puja of localPujas) {
    events.push({
      id: `local:${puja.key}:${puja.date}`,
      category: 'puja',
      feed: 'sahaja-local',
      title: puja.name,
      description: puja.note,
      eventDate: puja.date,
      allDay: true,
      source: 'manual',
      published: true,
    });
  }

  for (const festival of festivals) {
    const isMultiDay = typeof festival.totalDays === 'number' && festival.totalDays > 1;
    const dayLabel =
      'dayLabel' in festival && typeof festival.dayLabel === 'string'
        ? festival.dayLabel
        : undefined;
    events.push({
      id: `festival:${festival.key}:${festival.date}`,
      category: 'religious_festival',
      feed: 'religious-festivals',
      title: festival.name,
      subtitle:
        dayLabel ?? (isMultiDay ? `Day ${festival.dayNumber} of ${festival.totalDays}` : undefined),
      description: festival.note,
      eventDate: festival.date,
      allDay: true,
      source: 'computed',
      published: true,
    });
  }

  const moonPhasesByDate = new Map<IsoDate, MoonDay[]>();
  for (const moonDay of moonDays) {
    const isPhase = moonDay.kind === 'purnima' || moonDay.kind === 'amavasya';
    if (isPhase) {
      const list = moonPhasesByDate.get(moonDay.date);
      if (list) list.push(moonDay);
      else moonPhasesByDate.set(moonDay.date, [moonDay]);
    }

    events.push({
      id: `moon:${moonDay.kind}:${moonDay.date}`,
      category: 'astronomical',
      feed: isPhase ? 'moon-phases' : 'moon-tithis',
      title: MOON_LABEL[moonDay.kind] ?? titleCase(moonDay.kind),
      subtitle: formatMoonSubtitle(moonDay, location),
      description: formatMoonTimingNote(moonDay, location),
      eventDate: moonDay.date,
      allDay: true,
      source: 'computed',
      published: true,
    });
  }

  for (const eclipse of eclipses) {
    events.push({
      id: `eclipse:${eclipse.date}:${eclipse.kind}`,
      category: 'astronomical',
      feed: 'eclipses',
      title: `${titleCase(eclipse.subtype)} ${eclipse.kind} eclipse`,
      subtitle: eclipse.observedFrom ? `Times for ${eclipse.observedFrom}` : undefined,
      description: eclipse.visibilityNote,
      eventDate: eclipse.date,
      allDay: false,
      source: 'computed',
      published: true,
    });
  }

  events.sort((a, b) =>
    a.eventDate === b.eventDate
      ? categoryRank(a.category) - categoryRank(b.category)
      : a.eventDate.localeCompare(b.eventDate),
  );

  const byDate = new Map<IsoDate, CalendarEvent[]>();
  for (const event of events) {
    const list = byDate.get(event.eventDate);
    if (list) list.push(event);
    else byDate.set(event.eventDate, [event]);
  }

  return {
    location,
    events,
    eventsOn: (date: IsoDate) => byDate.get(date) ?? [],
    eclipsesByDate: new Map(eclipses.map((e) => [e.date, e])),
    moonPhasesByDate,
    pujaLinks: links,
  };
}

const datasetCache = new Map<LocationId, CalendarDataset>();

export function getCalendarData(locationId: LocationId = DEFAULT_LOCATION_ID): CalendarDataset {
  const cached = datasetCache.get(locationId);
  if (cached) return cached;

  const loc = locationById(locationId);
  let dataset: CalendarDataset;

  if (locationId === DEFAULT_LOCATION_ID) {
    dataset = buildDataset(
      loc,
      festivalsSeed as FestivalOccurrence[],
      localPujasSeed as LocalPuja[],
      moonDaysSeed as MoonDay[],
      eclipsesSeed as Eclipse[],
      linksSeed as PujaFestivalLink[],
    );
  } else {
    const festivals = festivalsBetween(loc, CALENDAR_MIN_DATE, CALENDAR_MAX_DATE);
    const moonDays = moonDaysBetween(loc, CALENDAR_MIN_DATE, CALENDAR_MAX_DATE);
    const eclipses = eclipsesForLocation(loc, CALENDAR_MIN_DATE, CALENDAR_MAX_DATE);
    const cabellaKeys = new Set(
      pujasSeed.map((p) => `${p.pujaDate}:${p.title.toLowerCase().trim()}`),
    );
    const localPujas = localPujasBetween(
      festivals,
      CALENDAR_MIN_DATE,
      CALENDAR_MAX_DATE,
    ).filter((lp) => !cabellaKeys.has(`${lp.date}:${lp.name.toLowerCase().trim()}`));

    const links: PujaFestivalLink[] = pujasSeed
      .map((puja) => {
        const key = PUJA_TO_FESTIVAL[puja.title];
        if (!key) return null;
        const year = puja.pujaDate.slice(0, 4);
        const festival = festivals.find((f) => f.key === key && f.date.startsWith(year));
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
      .filter((l): l is PujaFestivalLink => l !== null);

    dataset = buildDataset(loc, festivals, localPujas, moonDays, eclipses, links);
  }

  datasetCache.set(locationId, dataset);
  return dataset;
}

/** Reactive calendar dataset bound to the user's global location + live Supabase events. */
export function useCalendarData(): CalendarDataset {
  const { locationId } = usePreferences();
  const { calendarEvents: liveEvents } = useCommunityEvents();

  return useMemo(() => {
    const base = getCalendarData(locationId);
    if (liveEvents.length === 0) return base;

    // The built-in Canadian pujas are only expected dates. Once the council adds
    // the real one, it takes over.
    const replaced = (event: CalendarEvent) =>
      event.id.startsWith('local:') &&
      liveEvents.some(
        (live) =>
          live.category === 'puja' &&
          live.title.trim().toLowerCase() === event.title.toLowerCase() &&
          live.eventDate >= addDays(event.eventDate, -14) &&
          live.eventDate <= addDays(event.eventDate, 14),
      );

    const merged = [...base.events.filter((e) => !replaced(e)), ...liveEvents.map((e) => {
      if (e.endDate && e.endDate > e.eventDate) {
        const span = `${shortDate(e.eventDate)} – ${shortDate(e.endDate)}`;
        return {
          ...e,
          subtitle: e.subtitle ? `${span} · ${e.subtitle}` : span,
        };
      }
      return e;
    })].sort((a, b) =>
      a.eventDate === b.eventDate
        ? categoryRank(a.category) - categoryRank(b.category)
        : a.eventDate.localeCompare(b.eventDate),
    );

    const byDate = new Map<IsoDate, CalendarEvent[]>();
    const pushDay = (d: IsoDate, ev: CalendarEvent) => {
      const list = byDate.get(d);
      if (list) list.push(ev);
      else byDate.set(d, [ev]);
    };

    for (const event of merged) {
      if (event.endDate && event.endDate > event.eventDate) {
        // Expand multi-day events across every calendar day in [eventDate..endDate].
        const days: IsoDate[] = [];
        let cursor = event.eventDate;
        const limit = event.endDate <= CALENDAR_MAX_DATE ? event.endDate : CALENDAR_MAX_DATE;
        while (cursor <= limit && days.length < 31) {
          days.push(cursor);
          cursor = addDays(cursor, 1);
        }
        days.forEach((d, idx) => {
          const dayTag = `Day ${idx + 1} of ${days.length}`;
          const baseSub = event.venueName
            ? [event.venueName, event.city].filter(Boolean).join(' · ')
            : event.subtitle;
          pushDay(d, {
            ...event,
            id: idx === 0 ? event.id : `${event.id}:d${idx + 1}`,
            subtitle: baseSub ? `${dayTag} · ${baseSub}` : dayTag,
          });
        });
      } else {
        pushDay(event.eventDate, event);
      }
    }

    for (const list of byDate.values()) {
      list.sort((a, b) => categoryRank(a.category) - categoryRank(b.category));
    }
    return {
      ...base,
      events: merged,
      eventsOn: (date: IsoDate) => byDate.get(date) ?? [],
    };
  }, [locationId, liveEvents]);
}

// Legacy default exports for scripts/diagnostics
const defaultDataset = getCalendarData(DEFAULT_LOCATION_ID);
export const ALL_EVENTS = defaultDataset.events;
export const ECLIPSES_BY_DATE = defaultDataset.eclipsesByDate;
export const PUJA_LINKS = defaultDataset.pujaLinks;
export const eventsOn = defaultDataset.eventsOn;
