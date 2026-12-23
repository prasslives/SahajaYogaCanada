/**
 * The catalogue of calendar strands a user can switch on and off.
 *
 * The full dataset runs to roughly 125 entries a year, and only 13 of those are
 * pujas. Showing all of it at once buries the thing most people opened the app
 * for, so nothing but the pujas is on until the user asks for it.
 */
import type { EventCategory, FeedId } from './types';

export type FeedGroupId = 'sahaja' | 'ontario' | 'festivals' | 'sky';

export interface Feed {
  id: FeedId;
  group: FeedGroupId;
  title: string;
  /** One line under the title on the setup screen. */
  detail: string;
  category: EventCategory;
  defaultOn: boolean;
}

export interface FeedGroup {
  id: FeedGroupId;
  title: string;
  caption: string;
}

export const FEED_GROUPS: FeedGroup[] = [
  {
    id: 'sahaja',
    title: 'Sahaja Yoga',
    caption: 'The puja year. Left on unless you turn it off.',
  },
  {
    id: 'ontario',
    title: 'Ontario local events',
    caption: 'Public programs, seminars, workshops and collective announcements added by admins.',
  },
  {
    id: 'festivals',
    title: 'Religious festivals',
    caption: 'Sahaja Yoga celebrates across all traditions together.',
  },
  {
    id: 'sky',
    title: 'The sky',
    caption: "Moon days and eclipses, reckoned at your chosen city's sunrise.",
  },
];

export const FEEDS: Feed[] = [
  {
    id: 'sahaja-pujas',
    group: 'sahaja',
    title: 'Pujas',
    detail: 'The worldwide calendar published by the Shri Mataji Foundation.',
    category: 'puja',
    defaultOn: true,
  },
  {
    id: 'sahaja-local',
    group: 'sahaja',
    title: 'Canadian pujas',
    detail: 'Sankranti and Christmas Puja, observed here but not published by Cabella.',
    category: 'puja',
    defaultOn: true,
  },

  {
    id: 'ontario-public',
    group: 'ontario',
    title: 'Public programs',
    detail: 'Self-realization events and outreach programs across Ontario.',
    category: 'public_program',
    defaultOn: true,
  },
  {
    id: 'ontario-seminars',
    group: 'ontario',
    title: 'Seminars',
    detail: 'Collective seminars and retreats.',
    category: 'seminar',
    defaultOn: true,
  },
  {
    id: 'ontario-workshops',
    group: 'ontario',
    title: 'Workshops',
    detail: 'Meditation workshops and special sessions.',
    category: 'workshop',
    defaultOn: true,
  },
  {
    id: 'ontario-other',
    group: 'ontario',
    title: 'Other collective events',
    detail: 'Community announcements and special gatherings.',
    category: 'other',
    defaultOn: true,
  },

  {
    id: 'religious-festivals',
    group: 'festivals',
    title: 'Sahaja Religious Festivals',
    detail: 'Hindu, Christian, Buddhist, Sikh and Islamic festivals celebrated across Sahaja Yoga.',
    category: 'religious_festival',
    defaultOn: true,
  },

  {
    id: 'moon-phases',
    group: 'sky',
    title: 'Full & new moon (Purnima / Amavasya)',
    detail: 'Full and no moon with exact start & peak timings in your local timezone.',
    category: 'astronomical',
    defaultOn: false,
  },
  {
    id: 'moon-tithis',
    group: 'sky',
    title: '7th & 9th moon days (Saptami & Navami)',
    detail: 'Shukla and Krishna Saptami (7th) & Navami (9th). Around four a month.',
    category: 'astronomical',
    defaultOn: false,
  },
  {
    id: 'eclipses',
    group: 'sky',
    title: 'Eclipses',
    detail: 'Hindu Panchang solar & lunar eclipses (Grahan) visible from your chosen city.',
    category: 'astronomical',
    defaultOn: false,
  },
];

export const FEEDS_BY_ID = new Map(FEEDS.map((feed) => [feed.id, feed]));

export const DEFAULT_FEED_IDS: FeedId[] = FEEDS.filter((f) => f.defaultOn).map((f) => f.id);

export const feedsInGroup = (group: FeedGroupId): Feed[] =>
  FEEDS.filter((feed) => feed.group === group);

const LEGACY_FESTIVAL_IDS = new Set([
  'festivals-hindu',
  'festivals-christian',
  'festivals-buddhist',
  'festivals-islamic',
  'festivals-sikh',
]);

/** Drops unknown ids and migrates legacy per-tradition festival ids to `religious-festivals`. */
export function sanitiseFeedIds(stored: unknown): FeedId[] | null {
  if (!Array.isArray(stored)) return null;
  const out = new Set<FeedId>();
  for (const id of stored) {
    if (typeof id !== 'string') continue;
    if (LEGACY_FESTIVAL_IDS.has(id)) {
      out.add('religious-festivals');
    } else if (FEEDS_BY_ID.has(id as FeedId)) {
      out.add(id as FeedId);
    }
  }
  return out.size > 0 ? [...out] : null;
}
