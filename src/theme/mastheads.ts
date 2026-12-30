import type { ImageContentPosition, ImageSource } from 'expo-image';
import type { CalendarEvent } from '../domain/types';

/**
 * Curated Shri Mataji photographs from divinecoolbreeze.com/photos (plus the
 * original bundled classics). `position` is only for small
 * round or square portraits. Anything larger must show the photograph whole
 * (`contentFit="contain"`), never as a wide strip that cuts across the face.
 */
export interface Masthead {
  id: string;
  source: ImageSource | number;
  position: ImageContentPosition;
  /** Width / height of the file, so the photograph can be framed whole. */
  aspect: number;
  /** Sampled warm tone shown while the JPEG decodes. */
  tint: string;
  title: string;
  caption: string;
  credit: string;
}

const CREDIT_DCB = 'divinecoolbreeze.com/photos';

export const PHOTOS = {
  wide: {
    id: 'wide',
    source: require('../../assets/photos/wide.jpg'),
    aspect: 1.499,
    position: { top: '16%', left: '54%' },
    tint: '#7A4C22',
    title: 'Golden Sunlight Portrait',
    caption: 'Shri Mataji Nirmala Devi · Portraits Wide',
    credit: CREDIT_DCB,
  },
  prime: {
    id: 'prime',
    source: require('../../assets/photos/prime.jpg'),
    aspect: 1.463,
    position: { top: '14%', left: '44%' },
    tint: '#8C3B30',
    title: 'Joyful Namaste',
    caption: 'Shri Mataji Nirmala Devi · Prime Portraits',
    credit: CREDIT_DCB,
  },
  red: {
    id: 'red',
    source: require('../../assets/photos/red.jpg'),
    aspect: 1.504,
    position: { top: '18%', left: '56%' },
    tint: '#9E1E38',
    title: 'Crimson Silk Portrait',
    caption: 'Shri Mataji Nirmala Devi · Portraits in Red',
    credit: CREDIT_DCB,
  },
  classic: {
    id: 'classic',
    source: require('../../assets/photos/classic.jpg'),
    aspect: 1.499,
    position: { top: '14%', left: '54%' },
    tint: '#992A2A',
    title: 'Blessing in Crimson & Gold',
    caption: 'Shri Mataji Nirmala Devi · Classic Portraits',
    credit: CREDIT_DCB,
  },
  sankranti: {
    id: 'sankranti',
    source: require('../../assets/photos/sankranti.jpg'),
    aspect: 1.333,
    position: { top: '16%', left: '42%' },
    tint: '#7B212E',
    title: 'Makar Sankranti',
    caption: 'Makar Sankranti Talk, January 2008',
    credit: CREDIT_DCB,
  },
  shivaratri: {
    id: 'shivaratri',
    source: require('../../assets/photos/shivaratri.jpg'),
    aspect: 0.667,
    position: { top: '20%', left: '50%' },
    tint: '#5E4B56',
    title: 'Shri Shivaratri Puja',
    caption: 'Serene meditation · Shivaratri Puja gallery',
    credit: CREDIT_DCB,
  },
  birthday: {
    id: 'birthday',
    source: require('../../assets/photos/birthday.jpg'),
    aspect: 0.665,
    position: { top: '22%', left: '50%' },
    tint: '#A62B22',
    title: 'Shri Mataji’s Birthday Puja',
    caption: 'Birthday Puja, 21 March 2006',
    credit: CREDIT_DCB,
  },
  easter: {
    id: 'easter',
    source: require('../../assets/photos/easter.jpg'),
    aspect: 0.917,
    position: { top: '18%', left: '46%' },
    tint: '#9E3124',
    title: 'Easter Puja',
    caption: 'Shri Mataji in crimson & gold silk · Easter Puja',
    credit: CREDIT_DCB,
  },
  sahasrara: {
    id: 'sahasrara',
    source: require('../../assets/photos/sahasrara.jpg'),
    aspect: 0.733,
    position: { top: '22%', left: '50%' },
    tint: '#9B4819',
    title: 'Sahasrara Day Puja',
    caption: 'Sahasrara Puja, May 1994',
    credit: CREDIT_DCB,
  },
  adishakti: {
    id: 'adishakti',
    source: require('../../assets/photos/adishakti.jpg'),
    aspect: 0.673,
    position: { top: '16%', left: '50%' },
    tint: '#6C284B',
    title: 'Shri Adi Shakti Puja',
    caption: 'Shri Adi Shakti Puja, 1999',
    credit: CREDIT_DCB,
  },
  guru: {
    id: 'guru',
    source: require('../../assets/photos/guru.jpg'),
    aspect: 0.655,
    position: { top: '22%', left: '50%' },
    tint: '#8D4334',
    title: 'Shri Adi Guru Puja',
    caption: 'Guru Puja, Sussex UK, 1983',
    credit: CREDIT_DCB,
  },
  krishna: {
    id: 'krishna',
    source: require('../../assets/photos/krishna.jpg'),
    aspect: 0.667,
    position: { top: '42%', left: '50%' },
    tint: '#7A461C',
    title: 'Shri Krishna Puja',
    caption: 'Shri Krishna Puja gallery',
    credit: CREDIT_DCB,
  },
  ganesha: {
    id: 'ganesha',
    source: require('../../assets/photos/ganesha.jpg'),
    aspect: 1.500,
    position: { top: '18%', left: '50%' },
    tint: '#7A352A',
    title: 'Shri Ganesha Puja',
    caption: 'Shri Ganesha Puja gallery',
    credit: CREDIT_DCB,
  },
  navaratri: {
    id: 'navaratri',
    source: require('../../assets/photos/navaratri.jpg'),
    aspect: 0.668,
    position: { top: '18%', left: '54%' },
    tint: '#5C2C42',
    title: 'Navaratri Puja',
    caption: 'Hampstead, 1982 · Navaratri Puja gallery',
    credit: CREDIT_DCB,
  },
  diwali: {
    id: 'diwali',
    source: require('../../assets/photos/diwali.jpg'),
    aspect: 1.457,
    position: { top: '14%', left: '38%' },
    tint: '#2A5B5A',
    title: 'Diwali Puja',
    caption: 'Diwali Puja, November 1985',
    credit: CREDIT_DCB,
  },
  christmas: {
    id: 'christmas',
    source: require('../../assets/photos/christmas.jpg'),
    aspect: 1.484,
    position: { top: '12%', left: '62%' },
    tint: '#8E3622',
    title: 'Christmas Puja',
    caption: 'Brompton Square, Christmas 1981',
    credit: CREDIT_DCB,
  },
  mahakali: {
    id: 'mahakali',
    source: require('../../assets/photos/mahakali.jpg'),
    aspect: 0.662,
    position: { top: '22%', left: '46%' },
    tint: '#5E3828',
    title: 'Shri Mahakali Puja',
    caption: 'Shri Mahakali Puja gallery',
    credit: CREDIT_DCB,
  },
  buddha: {
    id: 'buddha',
    source: require('../../assets/photos/buddha.jpg'),
    aspect: 1.556,
    position: { top: '16%', left: '48%' },
    tint: '#784A1E',
    title: 'Shri Buddha Purnima',
    caption: 'Buddha Purnima, May 1983',
    credit: CREDIT_DCB,
  },
  palms: {
    id: 'palms',
    source: require('../../assets/masthead/palms.jpg'),
    aspect: 1.549,
    position: { top: '12%', left: '46%' },
    tint: '#3E6242',
    title: 'Amidst the Palms',
    caption: 'Shri Mataji Nirmala Devi',
    credit: CREDIT_DCB,
  },
  arrival: {
    id: 'arrival',
    source: require('../../assets/masthead/arrival.jpg'),
    aspect: 1.549,
    position: { top: '8%', right: '18%' },
    tint: '#8C4632',
    title: 'Warm Greeting',
    caption: 'Shri Mataji Nirmala Devi',
    credit: CREDIT_DCB,
  },
  rose: {
    id: 'rose',
    source: require('../../assets/masthead/rose.jpg'),
    aspect: 1.548,
    position: { top: '10%', left: '50%' },
    tint: '#8B3828',
    title: 'Rose Offering',
    caption: 'Shri Mataji Nirmala Devi',
    credit: CREDIT_DCB,
  },
} satisfies Record<string, Masthead>;

/** All 12 calendar months (Jan–Dec) have their own unique seasonal photograph. */
const MONTHLY_MASTHEADS: Masthead[] = [
  PHOTOS.wide,       // Jan — radiant golden sunlight for the new year
  PHOTOS.shivaratri, // Feb — Maha Shivaratri
  PHOTOS.birthday,   // Mar — Shri Mataji's Birthday Puja
  PHOTOS.easter,     // Apr — Easter Puja
  PHOTOS.sahasrara,  // May — Sahasrara Day Puja
  PHOTOS.adishakti,  // Jun — Shri Adi Shakti Puja
  PHOTOS.guru,       // Jul — Shri Adi Guru Puja
  PHOTOS.krishna,    // Aug — Shri Krishna Puja
  PHOTOS.ganesha,    // Sep — Shri Ganesha Puja
  PHOTOS.navaratri,  // Oct — Navaratri Puja
  PHOTOS.diwali,     // Nov — Diwali Puja
  PHOTOS.christmas,  // Dec — Christmas Puja
];

/** Ordered collection for the interactive full-screen Darshan photo viewer. */
export const GALLERY_PHOTOS: Masthead[] = [
  PHOTOS.red,
  PHOTOS.wide,
  PHOTOS.prime,
  PHOTOS.classic,
  PHOTOS.birthday,
  PHOTOS.easter,
  PHOTOS.sahasrara,
  PHOTOS.adishakti,
  PHOTOS.guru,
  PHOTOS.krishna,
  PHOTOS.ganesha,
  PHOTOS.navaratri,
  PHOTOS.diwali,
  PHOTOS.christmas,
  PHOTOS.shivaratri,
  PHOTOS.buddha,
  PHOTOS.mahakali,
  PHOTOS.sankranti,
  PHOTOS.palms,
  PHOTOS.arrival,
  PHOTOS.rose,
];

/** Stable per month (Jan–Dec), so paging back and forth always shows that month's photo. */
export function mastheadFor(isoDate: string): Masthead {
  const month = Number(isoDate.slice(5, 7)) - 1;
  const idx = Number.isFinite(month) && month >= 0 ? month % MONTHLY_MASTHEADS.length : 0;
  return MONTHLY_MASTHEADS[idx];
}

/** Distinct curated portrait for non-month top-level screens so each tab feels fresh. */
export function photoForScreen(
  screen: 'pujas' | 'agenda' | 'setup' | 'admin',
  isoDate?: string,
): Masthead {
  switch (screen) {
    case 'pujas':
      return PHOTOS.red;
    case 'agenda':
      return PHOTOS.prime;
    case 'setup':
      return PHOTOS.classic;
    case 'admin':
      return PHOTOS.wide;
    default:
      return isoDate ? mastheadFor(isoDate) : PHOTOS.red;
  }
}

/**
 * Matches a Puja or major festival title to its authentic Divine Cool Breeze
 * Puja gallery photograph. Returns null if no specific match exists.
 */
export function matchEventPhoto(title: string): Masthead | null {
  const t = title.toLowerCase();
  if (t.includes('birthday')) return PHOTOS.birthday;
  if (t.includes('sahasrara')) return PHOTOS.sahasrara;
  if (t.includes('adi shakti') || t.includes('adishakti')) return PHOTOS.adishakti;
  if (t.includes('guru')) return PHOTOS.guru;
  if (t.includes('krishna') || t.includes('janmashtami')) return PHOTOS.krishna;
  if (t.includes('ganesh') || t.includes('ganesha')) return PHOTOS.ganesha;
  if (t.includes('navaratri') || t.includes('navratri') || t.includes('durga') || t.includes('dussehra')) {
    return PHOTOS.navaratri;
  }
  if (t.includes('mahakali') || t.includes('kali')) return PHOTOS.mahakali;
  if (t.includes('diwali') || t.includes('deepavali') || t.includes('lakshmi') || t.includes('dhanteras')) {
    return PHOTOS.diwali;
  }
  if (t.includes('christmas')) return PHOTOS.christmas;
  if (t.includes('shivaratri') || t.includes('shiv')) return PHOTOS.shivaratri;
  if (t.includes('easter') || t.includes('good friday') || t.includes('palm sunday')) return PHOTOS.easter;
  if (t.includes('sankranti') || t.includes('pongal') || t.includes('lohri')) return PHOTOS.sankranti;
  if (t.includes('buddha') || t.includes('bodhi') || t.includes('vesak')) return PHOTOS.buddha;
  if (t.includes('holi')) return PHOTOS.classic;
  if (t.includes('rama') || t.includes('hanuman')) return PHOTOS.red;
  return null;
}

/** Returns the best photo for a single calendar event (matched Puja/festival or month fallback). */
export function photoForEvent(event: CalendarEvent): Masthead {
  return matchEventPhoto(event.title) ?? mastheadFor(event.eventDate);
}

/** Returns the best photo for a day's list of events (prioritizing Pujas, then festivals, then month). */
export function photoForDay(events: CalendarEvent[], isoDate: string): Masthead {
  const puja = events.find((e) => e.category === 'puja');
  if (puja) {
    const matched = matchEventPhoto(puja.title);
    if (matched) return matched;
  }
  for (const e of events) {
    const matched = matchEventPhoto(e.title);
    if (matched) return matched;
  }
  return mastheadFor(isoDate);
}
