/**
 * Location-aware eclipse computation following Hindu Panchang (Grahan) rules.
 *
 * - Excludes penumbral lunar eclipses (only umbral partial/total Chandra Grahan
 *   and partial/annular/total Surya Grahan are observed in Hindu Panchang).
 * - Lunar eclipse timings report the umbral Grahan window (Sparsha -> Madhya
 *   -> Moksha) rather than the invisible penumbral phase.
 * - Visibility and all local start/maximum/end timings are calculated for the
 *   user's chosen global Panchang location.
 */
import * as Astronomy from 'astronomy-engine';
import { formatInTimeZone } from 'date-fns-tz';
import type { Eclipse, IsoDate } from '../domain/types';
import { TORONTO, type PanchangLocation } from './panchang';

const observerFor = (loc: PanchangLocation) =>
  new Astronomy.Observer(loc.latitude, loc.longitude, loc.elevation);

/** Moon's altitude in degrees at a place and time; negative means below horizon. */
function moonAltitude(observer: Astronomy.Observer, instant: Date): number {
  const equatorial = Astronomy.Equator(Astronomy.Body.Moon, instant, observer, true, true);
  return Astronomy.Horizon(instant, observer, equatorial.ra, equatorial.dec, 'normal').altitude;
}

const minutesAfter = (instant: Date, minutes: number) =>
  new Date(instant.getTime() + minutes * 60000);

/**
 * Umbral lunar eclipses (Chandra Grahan — partial or total only) visible from
 * `loc`. Penumbral lunar eclipses are excluded per Hindu Panchang tradition.
 */
export function lunarEclipsesForLocation(
  loc: PanchangLocation,
  from: Date,
  to: Date,
): Eclipse[] {
  const observer = observerFor(loc);
  const out: Eclipse[] = [];
  let eclipse = Astronomy.SearchLunarEclipse(from);

  while (eclipse.peak.date <= to) {
    if (eclipse.kind !== 'penumbral' && eclipse.sd_partial > 0) {
      const peak = eclipse.peak.date;
      const umbralBegin = minutesAfter(peak, -eclipse.sd_partial);
      const umbralEnd = minutesAfter(peak, eclipse.sd_partial);

      const beginAlt = moonAltitude(observer, umbralBegin);
      const peakAlt = moonAltitude(observer, peak);
      const endAlt = moonAltitude(observer, umbralEnd);

      if (beginAlt > 0 || peakAlt > 0 || endAlt > 0) {
        // Key by when the umbral eclipse begins locally so evening eclipses
        // that peak just after midnight (e.g. Aug 27, 2026 10:33 PM EDT) land
        // on the evening they are observed, matching Drik Panchang.
        const localDate = formatInTimeZone(umbralBegin, loc.timeZone, 'yyyy-MM-dd');
        const label =
          eclipse.kind === 'total' ? 'total lunar eclipse' : 'partial lunar eclipse';
        const horizonDetail =
          beginAlt > 0 && peakAlt > 0 && endAlt > 0
            ? `Full umbral phase visible from ${loc.name}.`
            : peakAlt > 0
              ? `Visible from ${loc.name} (partially below horizon near ${beginAlt <= 0 ? 'moonrise' : 'moonset'}).`
              : `Partially visible from ${loc.name} near ${beginAlt > 0 ? 'moonset' : 'moonrise'}.`;

        out.push({
          date: localDate,
          kind: 'lunar',
          subtype: eclipse.kind as Eclipse['subtype'],
          visibleInCanada: true,
          beginAt: umbralBegin.toISOString(),
          maxAt: peak.toISOString(),
          endAt: umbralEnd.toISOString(),
          magnitude: eclipse.obscuration,
          observedFrom: loc.name,
          timeZone: loc.timeZone,
          visibilityNote: `Chandra Grahan (${label}). ${horizonDetail}`,
        });
      }
    }

    eclipse = Astronomy.NextLunarEclipse(eclipse.peak);
  }

  return out;
}

/**
 * Solar eclipses (Surya Grahan — partial, annular, or total) visible from
 * `loc`, with exact local timings and solar disc obscuration.
 */
export function solarEclipsesForLocation(
  loc: PanchangLocation,
  from: Date,
  to: Date,
): Eclipse[] {
  const observer = observerFor(loc);
  const out: Eclipse[] = [];
  let global = Astronomy.SearchGlobalSolarEclipse(from);

  while (global.peak.date <= to) {
    const searchStart = new Date(global.peak.date.getTime() - 2 * 86400000);
    try {
      const local = Astronomy.SearchLocalSolarEclipse(searchStart, observer);
      const sameEvent =
        Math.abs(local.peak.time.date.getTime() - global.peak.date.getTime()) < 86400000;
      const visible =
        sameEvent &&
        (local.peak.altitude > 0 ||
          (local.partial_begin?.altitude ?? -1) > 0 ||
          (local.partial_end?.altitude ?? -1) > 0);

      if (visible) {
        const pct = Math.round(local.obscuration * 100);
        const subtype = local.kind as Eclipse['subtype'];
        const localDate = formatInTimeZone(local.peak.time.date, loc.timeZone, 'yyyy-MM-dd');

        out.push({
          date: localDate,
          kind: 'solar',
          subtype,
          visibleInCanada: true,
          beginAt: local.partial_begin?.time.date.toISOString(),
          maxAt: local.peak.time.date.toISOString(),
          endAt: local.partial_end?.time.date.toISOString(),
          obscuration: local.obscuration,
          observedFrom: loc.name,
          timeZone: loc.timeZone,
          visibilityNote: `Surya Grahan (${subtype} solar eclipse). Visible from ${loc.name} with ${pct}% of the Sun covered.`,
        });
      }
    } catch {
      // Eclipse not visible from this observer location.
    }

    global = Astronomy.NextGlobalSolarEclipse(global.peak);
  }

  return out;
}

/** Every Hindu-Panchang eclipse visible from `loc` in a date span, sorted chronologically. */
export function eclipsesForLocation(
  loc: PanchangLocation,
  from: IsoDate,
  to: IsoDate,
): Eclipse[] {
  const start = new Date(`${from}T00:00:00Z`);
  const end = new Date(`${to}T23:59:59Z`);
  return [
    ...lunarEclipsesForLocation(loc, start, end),
    ...solarEclipsesForLocation(loc, start, end),
  ].sort((a, b) => a.maxAt.localeCompare(b.maxAt));
}

/** Convenience wrapper defaulting to Toronto for diagnostic scripts. */
export function eclipsesBetween(
  from: IsoDate,
  to: IsoDate,
  loc: PanchangLocation = TORONTO,
): Eclipse[] {
  return eclipsesForLocation(loc, from, to);
}
