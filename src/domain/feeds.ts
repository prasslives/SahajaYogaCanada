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
    caption: 'Sahaja Yoga celebrates across traditions. Pick the ones you follow.',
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
    id: 'festivals-hindu',
    group: 'festivals',
    title: 'Hindu',
    detail: 'Mahashivaratri, Holi, Chaitra & Sharad Navaratri (9 nights), Dhanteras, Diwali and more.',
    category: 'religious_festival',
    defaultOn: false,
  },
  {
    id: 'festivals-christian',
    group: 'festivals',
    title: 'Christian',
    detail: 'Good Friday, Easter Sunday, Easter Monday, Christmas Eve and Christmas.',
    category: 'religious_festival',
    defaultOn: false,
  },
  {
    id: 'festivals-buddhist',
    group: 'festivals',
    title: 'Buddhist',
    detail: 'Buddha Purnima (Vesak) and Bodhi Day.',
    category: 'religious_festival',
    defaultOn: false,
  },
  {
    id: 'festivals-islamic',
    group: 'festivals',
    title: 'Islamic',
    detail: "Eid al-Fitr (Ramzan), Eid al-Adha (Bakrid) and Prophet Muhammad's Birthday.",
    category: 'religious_festival',
    defaultOn: false,
  },
  {
    id: 'festivals-sikh',
    group: 'festivals',
    title: 'Sikh',
    detail: 'Lohri, Guru Gobind Singh Jayanti, Vaisakhi and Guru Nanak Jayanti.',
    category: 'religious_festival',
    defaultOn: false,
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

/** Drops ids from an older build so a stored selection never wedges the app. */
export function sanitiseFeedIds(stored: unknown): FeedId[] | null {
  if (!Array.isArray(stored)) return null;
  const known = stored.filter((id): id is FeedId => FEEDS_BY_ID.has(id as FeedId));
  return known.length > 0 ? known : null;
}
