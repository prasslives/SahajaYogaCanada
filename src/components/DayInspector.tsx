import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { formatInTimeZone } from 'date-fns-tz';
import type { CalendarEvent, IsoDate } from '../domain/types';
import { useCalendarData } from '../data/events';
import { EventRow } from './EventRow';
import { EmptyState } from './EmptyState';
import { Chevron } from './Chevron';
import { useTheme } from '../theme/useTheme';
import { font, radius, space, type } from '../theme/tokens';
import { longDate, relativeLabel, shortDate, todayIso } from '../lib/dates';

/**
 * Full-featured Day Inspector panel reused both in the desktop Month split-view
 * and on the standalone `/day/[date]` screen.
 */
export function DayInspector({
  date,
  events,
  onSelectDate,
  onOpenFullDay,
  showHeader = false,
}: {
  date: IsoDate;
  events: CalendarEvent[];
  onSelectDate: (next: IsoDate) => void;
  onOpenFullDay?: () => void;
  showHeader?: boolean;
}) {
  const { colors, shadow } = useTheme();
  const { eclipsesByDate, pujaLinks, moonPhasesByDate, location } = useCalendarData();
  const eclipse = eclipsesByDate.get(date);
  const moonPhases = (moonPhasesByDate.get(date) ?? []).filter((m) =>
    events.some((e) => e.id === `moon:${m.kind}:${m.date}`),
  );
  const relative = relativeLabel(date, todayIso());
  const pairings = pujaLinks.filter(
    (link) => link.pujaDate === date || link.festivalDate === date,
  );

  const time = (iso?: string, zone = location.timeZone) =>
    iso ? formatInTimeZone(new Date(iso), zone, 'h:mm a') : '—';
  const dateTime = (iso?: string, zone = location.timeZone) =>
    iso ? formatInTimeZone(new Date(iso), zone, 'EEE d MMM · h:mm a zzz') : '—';

  return (
    <View style={styles.wrap}>
      {showHeader ? (
        <View style={styles.header}>
          <View style={styles.headerCopy}>
            <Text style={[type.micro, { color: colors.accentInk, textTransform: 'uppercase' }]}>
              {relative || 'Selected Day'}
            </Text>
            <Text style={[type.title, { color: colors.ink }]} numberOfLines={1}>
              {longDate(date)}
            </Text>
          </View>
          {onOpenFullDay ? (
            <Pressable
              onPress={onOpenFullDay}
              style={({ pressed }) => [
                styles.expandBtn,
                { backgroundColor: colors.paperSunken, borderColor: colors.rule },
                pressed && { opacity: 0.75 },
              ]}
            >
              <Text style={[type.caption, { color: colors.ink, fontFamily: font.bold }]}>
                Details
              </Text>
              <Chevron direction="right" color={colors.inkSoft} size={7} weight={2} />
            </Pressable>
          ) : null}
        </View>
      ) : null}

      {pairings.length > 0 ? (
        <View
          style={[
            styles.panel,
            shadow.card,
            { backgroundColor: colors.accentSoft, borderColor: `${colors.accent}36` },
          ]}
        >
          <Text style={[type.micro, styles.panelHead, { color: colors.accentInk }]}>
            Festival & Sahaja Puja Pairing
          </Text>
          {pairings.map((link) => {
            const targetDate = link.pujaDate === date ? link.festivalDate : link.pujaDate;
            const targetLabel =
              link.pujaDate === date
                ? `Jump to ${link.festivalName} (${shortDate(link.festivalDate)})`
                : `Jump to ${link.pujaTitle} (${shortDate(link.pujaDate)})`;
            return (
              <View key={link.pujaUid} style={styles.pairingBlock}>
                <Text style={[type.body, { color: colors.ink }]}>
                  <Text style={{ fontFamily: font.bold }}>{link.festivalName}</Text> falls on{' '}
                  {shortDate(link.festivalDate)}, and{' '}
                  <Text style={{ fontFamily: font.bold }}>{link.pujaTitle}</Text> is celebrated on{' '}
                  {shortDate(link.pujaDate)}
                  {link.dayGap !== 0
                    ? ` — ${Math.abs(link.dayGap)} day${Math.abs(link.dayGap) === 1 ? '' : 's'} ${link.dayGap > 0 ? 'later' : 'earlier'}.`
                    : ' — the same day.'}
                </Text>
                {targetDate !== date ? (
                  <Pressable
                    onPress={() => onSelectDate(targetDate)}
                    style={({ pressed }) => [
                      styles.jumpPill,
                      { backgroundColor: colors.card, borderColor: `${colors.accent}42` },
                      pressed && { opacity: 0.8 },
                    ]}
                  >
                    <Text style={[type.caption, { color: colors.accentInk, fontFamily: font.bold }]}>
                      {targetLabel}
                    </Text>
                    <Chevron direction="right" color={colors.accentInk} size={7} weight={2} />
                  </Pressable>
                ) : null}
              </View>
            );
          })}
        </View>
      ) : null}

      {moonPhases.map((phase) => (
        <LinearGradient
          key={`${phase.date}:${phase.kind}`}
          colors={[colors.upNextGradStart, colors.upNextGradEnd]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.cosmicCard, shadow.card]}
        >
          <View style={styles.cosmicHead}>
            <Text style={[type.micro, styles.cosmicEyebrow]}>
              {phase.kind === 'purnima' ? 'Full Moon (Purnima)' : 'No Moon (Amavasya)'} · {location.name}
            </Text>
            {phase.kshaya ? (
              <View style={styles.cosmicPill}>
                <Text style={[type.micro, styles.cosmicPillText]}>Kshaya</Text>
              </View>
            ) : null}
          </View>

          <View style={styles.moonGrid}>
            <View style={styles.moonCell}>
              <Text style={styles.eclipseLabel}>Tithi Begins</Text>
              <Text style={styles.moonTime}>{dateTime(phase.startsAt)}</Text>
            </View>
            <View style={styles.moonCell}>
              <Text style={styles.eclipseLabel}>
                {phase.kind === 'purnima' ? 'Exact Full Moon (Ends)' : 'Exact New Moon (Ends)'}
              </Text>
              <Text style={[styles.moonTime, { color: '#F7C96B' }]}>
                {dateTime(phase.endsAt)}
              </Text>
            </View>
          </View>
        </LinearGradient>
      ))}

      {eclipse ? (
        <LinearGradient
          colors={[colors.cosmicStart, colors.cosmicEnd]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.cosmicCard, shadow.lifted]}
        >
          <View style={styles.cosmicHead}>
            <Text style={[type.micro, styles.cosmicEyebrow]}>
              Eclipse Timings · {eclipse.observedFrom}
            </Text>
            <View style={styles.cosmicPill}>
              <Text style={[type.micro, styles.cosmicPillText]}>
                {eclipse.subtype} {eclipse.kind}
              </Text>
            </View>
          </View>

          <View style={styles.eclipseRow}>
            {(
              [
                ['Begins', eclipse.beginAt],
                ['Maximum', eclipse.maxAt],
                ['Ends', eclipse.endAt],
              ] as const
            ).map(([label, value]) => (
              <View key={label} style={styles.eclipseCell}>
                <Text style={styles.eclipseLabel}>{label}</Text>
                <Text
                  style={[
                    styles.eclipseTime,
                    label === 'Maximum' && { color: '#F7C96B' },
                  ]}
                >
                  {time(value, eclipse.timeZone)}
                </Text>
              </View>
            ))}
          </View>

          {eclipse.obscuration != null ? (
            <View style={styles.obscurationWrap}>
              <View style={styles.obscurationTrack}>
                <View
                  style={[
                    styles.obscurationFill,
                    { width: `${Math.round(eclipse.obscuration * 100)}%` },
                  ]}
                />
              </View>
              <Text style={styles.obscurationText}>
                {(eclipse.obscuration * 100).toFixed(0)}% of the Sun covered
              </Text>
            </View>
          ) : null}
        </LinearGradient>
      ) : null}

      <View style={styles.list}>
        {events.length === 0 ? (
          <EmptyState>No observances on this day.</EmptyState>
        ) : (
          events.map((event) => (
            <EventRow key={event.id} event={event} onPress={onOpenFullDay} />
          ))
        )}
      </View>

      {events.some(
        (e) =>
          e.description ||
          e.venueName ||
          e.address ||
          e.contactName ||
          e.contactPhone ||
          e.contactEmail ||
          (e.source === 'manual' && e.imageUrl),
      ) ? (
        <View
          style={[
            styles.notesCard,
            shadow.card,
            { backgroundColor: colors.card, borderColor: colors.rule },
          ]}
        >
          <Text style={[type.micro, styles.panelHead, { color: colors.inkFaint }]}>
            Details & Significance
          </Text>
          {events
            .filter(
              (e) =>
                e.description ||
                e.venueName ||
                e.address ||
                e.contactName ||
                e.contactPhone ||
                e.contactEmail ||
                (e.source === 'manual' && e.imageUrl),
            )
            .map((event, idx) => (
              <View
                key={event.id}
                style={[
                  styles.note,
                  idx > 0 && {
                    borderTopWidth: StyleSheet.hairlineWidth,
                    borderTopColor: colors.rule,
                    paddingTop: space.md,
                  },
                ]}
              >
                <View style={[styles.noteRule, { backgroundColor: colors.accent }]} />
                <View style={styles.noteBody}>
                  <Text style={[type.bodyStrong, { color: colors.ink }]}>{event.title}</Text>
                  {event.endDate && event.endDate > event.eventDate ? (
                    <Text style={[type.caption, { color: colors.accentInk, fontFamily: font.bold }]}>
                      {shortDate(event.eventDate)} – {shortDate(event.endDate)}
                    </Text>
                  ) : null}
                  {event.venueName || event.address ? (
                    <Text style={[type.caption, { color: colors.accentInk }]}>
                      {[event.venueName, event.address, event.city].filter(Boolean).join(' · ')}
                    </Text>
                  ) : null}
                  {event.contactName || event.contactPhone || event.contactEmail ? (
                    <Text style={[type.caption, { color: colors.inkSoft }]}>
                      Contact:{' '}
                      {[event.contactName, event.contactPhone, event.contactEmail]
                        .filter(Boolean)
                        .join(' · ')}
                    </Text>
                  ) : null}
                  {event.description ? (
                    <Text style={[type.body, { color: colors.inkSoft }]}>{event.description}</Text>
                  ) : null}
                  {event.source === 'manual' && event.imageUrl ? (
                    <Image
                      source={{ uri: event.imageUrl }}
                      style={styles.flyerImage}
                      contentFit="cover"
                      transition={220}
                    />
                  ) : null}
                </View>
              </View>
            ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.md + 2 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.md,
    paddingHorizontal: 2,
  },
  headerCopy: { flex: 1, gap: 2 },
  expandBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: space.md,
    paddingVertical: 7,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  panel: {
    borderWidth: 1,
    borderRadius: radius.xl,
    padding: space.lg,
    gap: space.sm + 2,
  },
  panelHead: { textTransform: 'uppercase' },
  pairingBlock: { gap: space.md },
  jumpPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: space.md,
    paddingVertical: 8,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  cosmicCard: {
    borderRadius: radius.xl,
    padding: space.lg,
    gap: space.md + 2,
  },
  cosmicHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.sm,
  },
  cosmicEyebrow: {
    color: 'rgba(255, 248, 239, 0.72)',
    textTransform: 'uppercase',
  },
  cosmicPill: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
  },
  cosmicPillText: {
    color: '#FFF9F2',
    textTransform: 'uppercase',
  },
  eclipseRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  eclipseCell: { alignItems: 'center', flex: 1, gap: 4 },
  eclipseLabel: {
    fontFamily: font.semibold,
    fontSize: 12,
    color: 'rgba(255, 248, 239, 0.65)',
  },
  eclipseTime: {
    fontFamily: font.extrabold,
    fontSize: 17,
    letterSpacing: -0.4,
    color: '#FFF9F2',
  },
  moonGrid: {
    flexDirection: 'row',
    gap: space.md,
  },
  moonCell: {
    flex: 1,
    gap: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.09)',
    borderRadius: radius.md,
    padding: space.md,
  },
  moonTime: {
    fontFamily: font.bold,
    fontSize: 13.5,
    lineHeight: 19,
    color: '#FFF9F2',
  },
  obscurationWrap: { gap: 6 },
  obscurationTrack: {
    height: 6,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    overflow: 'hidden',
  },
  obscurationFill: {
    height: '100%',
    borderRadius: radius.pill,
    backgroundColor: '#F7C96B',
  },
  obscurationText: {
    fontFamily: font.medium,
    fontSize: 12.5,
    color: 'rgba(255, 248, 239, 0.78)',
  },
  list: { gap: space.sm + 2 },
  notesCard: {
    borderRadius: radius.xl,
    borderWidth: 1,
    padding: space.lg,
    gap: space.md,
  },
  note: { flexDirection: 'row', gap: space.md },
  noteRule: { width: 3, borderRadius: 2, opacity: 0.7 },
  noteBody: { flex: 1, gap: 4 },
  flyerImage: {
    width: '100%',
    height: 220,
    borderRadius: radius.md,
    marginTop: space.xs,
  },
});
