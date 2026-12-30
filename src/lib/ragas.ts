/**
 * Which ragas suit which part of the day, from the collective's raga clock.
 * Twelve two-hour watches, starting at midnight.
 */
export interface RagaWatch {
  /** 0–22, always even. */
  startHour: number;
  name: string;
  ragas: string[];
}

export const RAGA_WATCHES: RagaWatch[] = [
  { startHour: 0, name: 'Midnight', ragas: ['Malkauns', 'Darbari Kanada', 'Shahana', 'Adana'] },
  { startHour: 2, name: 'Pre-dawn', ragas: ['Sohini', 'Paraj'] },
  { startHour: 4, name: 'Dawn', ragas: ['Bhatiyar', 'Lalit'] },
  { startHour: 6, name: 'Early morning', ragas: ['Bhairav', 'Ramkali', 'Jogia'] },
  {
    startHour: 8,
    name: 'Morning',
    ragas: ['Ahir Bhairav', 'Bilaskhani Todi', 'Komal Rishabh Asavari', 'Todi'],
  },
  {
    startHour: 10,
    name: 'Late morning',
    ragas: ['Bhairavi', 'Deshkar', 'Alahiya Bilawal', 'Jaunpuri'],
  },
  {
    startHour: 12,
    name: 'Afternoon',
    ragas: ['Brindavani Sarang', 'Shuddha Sarang', 'Gaud Sarang'],
  },
  { startHour: 14, name: 'Late afternoon', ragas: ['Bhimpalasi', 'Multani'] },
  { startHour: 16, name: 'Dusk', ragas: ['Bhimpalasi', 'Multani'] },
  { startHour: 18, name: 'Evening', ragas: ['Poorvi', 'Shree', 'Patdeep'] },
  {
    startHour: 20,
    name: 'Late evening',
    ragas: ['Yaman', 'Puriya', 'Shuddha Kalyan', 'Hameer'],
  },
  {
    startHour: 22,
    name: 'Night',
    ragas: ['Bihag', 'Shankara', 'Bageshri', 'Chandrakauns'],
  },
];

/**
 * Recordings chosen by the collective. Add a YouTube video or playlist link
 * here and that raga opens it directly instead of a search, for example
 * `Yaman: 'https://www.youtube.com/playlist?list=…'`.
 */
export const CHOSEN_RECORDINGS: Record<string, string> = {};

/**
 * Uses the phone's own clock, unlike the calendar, which is always reckoned in
 * Toronto: a raga belongs to the hour where the listener is.
 */
export const watchAt = (now: Date): RagaWatch => RAGA_WATCHES[Math.floor(now.getHours() / 2)];

const clock = (hour: number) => {
  if (hour % 24 === 0) return 'midnight';
  if (hour === 12) return 'noon';
  return `${hour % 12} ${hour < 12 ? 'am' : 'pm'}`;
};

/** "6–8 am", "10 am–noon" */
export function watchHours({ startHour }: RagaWatch): string {
  const start = clock(startHour);
  const end = clock(startHour + 2);
  const [startNumber, startHalf] = start.split(' ');
  return startHalf && startHalf === end.split(' ')[1]
    ? `${startNumber}–${end}`
    : `${start}–${end}`;
}

export const ragaUrl = (raga: string): string =>
  CHOSEN_RECORDINGS[raga] ??
  `https://www.youtube.com/results?search_query=${encodeURIComponent(`Sahaja Yoga raga ${raga}`)}`;
