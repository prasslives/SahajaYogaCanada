import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Image } from 'expo-image';
import {
  Masthead,
  MastheadPill,
  MastheadSettings,
  MastheadThemeToggle,
} from '../../src/components/Masthead';
import { AppBackdrop, ScreenColumn } from '../../src/components/ScreenShell';
import { EmptyState } from '../../src/components/EmptyState';
import { Chevron } from '../../src/components/Chevron';
import { useCalendarData } from '../../src/data/events';
import { useTheme } from '../../src/theme/useTheme';
import { photoForEvent, photoForScreen } from '../../src/theme/mastheads';
import { font, layout, radius, space, type } from '../../src/theme/tokens';
import {
  CALENDAR_END_YEAR,
  CALENDAR_START_YEAR,
  countdownLabel,
  format,
  shortDate,
  todayIso,
} from '../../src/lib/dates';
import type { CalendarEvent } from '../../src/domain/types';

const lastDayOf = (event: CalendarEvent) => event.endDate ?? event.eventDate;

/**
 * The whole puja year on one line. There are only a dozen or so, which a week
 * view shows as mostly empty days and a month grid spreads over twelve pages.
 * Always lists every puja, whatever is switched on for the other screens.
 */
export default function PujaYearScreen() {
  const today = todayIso();
  const router = useRouter();
  const { colors, shadow } = useTheme();
  const { events, pujaLinks } = useCalendarData();

  const pujas = useMemo(() => events.filter((e) => e.category === 'puja'), [events]);
  const next = pujas.find((e) => lastDayOf(e) >= today);
  const homeYear = Number((next?.eventDate ?? today).slice(0, 4));

  const [chosenYear, setChosenYear] = useState<number | null>(null);
  const year = chosenYear ?? homeYear;

  const list = pujas.filter((e) => e.eventDate.startsWith(String(year)));
  const worldwidePublished = list.some((e) => e.source === 'cabella');

  const step = (delta: number) =>
    setChosenYear(Math.min(CALENDAR_END_YEAR, Math.max(CALENDAR_START_YEAR, year + delta)));

  return (
    <AppBackdrop>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Masthead
          date={today}
          photo={next ? photoForEvent(next) : photoForScreen('pujas')}
          eyebrow="Puja year"
          title={String(year)}
          meta={`${list.length} ${list.length === 1 ? 'puja' : 'pujas'}`}
          onPrev={() => step(-1)}
          onNext={() => step(1)}
          action={
            <View style={styles.actions}>
              {year === homeYear ? null : (
                <MastheadPill label="Next puja" onPress={() => setChosenYear(null)} />
              )}
              <MastheadThemeToggle />
              <MastheadSettings onPress={() => router.push('/setup')} />
            </View>
          }
        />

        <ScreenColumn style={styles.body}>
          {worldwidePublished ? null : (
            <View
              style={[
                styles.notice,
                { backgroundColor: colors.accentSoft, borderColor: colors.ruleStrong },
              ]}
            >
              <Text style={[type.bodyStrong, { color: colors.accentInk }]}>
                Worldwide dates for {year} are still to come
              </Text>
              <Text style={[type.caption, { color: colors.inkSoft }]}>
                They will be added once the Shri Mataji Foundation publishes them.
              </Text>
            </View>
          )}

          {list.length === 0 ? <EmptyState>No pujas listed for this year yet.</EmptyState> : null}

          <View>
            {list.map((event, index) => {
              const isNext = event.id === next?.id;
              const past = lastDayOf(event) < today;
              const photo = photoForEvent(event);
              const link = pujaLinks.find((l) => l.pujaUid === event.sourceUid && l.dayGap !== 0);
              const status = isNext ? countdownLabel(event.eventDate, today) : past ? 'Past' : '';

              return (
                <View key={event.id} style={styles.row}>
                  <View style={styles.rail}>
                    <Text style={[styles.month, { color: isNext ? colors.hot : colors.inkSoft }]}>
                      {format(event.eventDate, 'MMM')}
                    </Text>
                    <Text style={[styles.day, { color: isNext ? colors.hot : colors.ink }]}>
                      {format(event.eventDate, 'd')}
                    </Text>
                  </View>

                  <View style={styles.spine}>
                    {index === 0 ? null : (
                      <View
                        style={[styles.line, styles.lineAbove, { backgroundColor: colors.ruleStrong }]}
                      />
                    )}
                    {index === list.length - 1 ? null : (
                      <View
                        style={[styles.line, styles.lineBelow, { backgroundColor: colors.ruleStrong }]}
                      />
                    )}
                    <View
                      style={[
                        styles.node,
                        {
                          borderColor: past ? colors.inkFaint : colors.hot,
                          backgroundColor: isNext
                            ? colors.hot
                            : past
                              ? colors.paperSunken
                              : colors.card,
                        },
                      ]}
                    />
                  </View>

                  <Pressable
                    onPress={() => router.push(`/day/${event.eventDate}`)}
                    accessibilityRole="button"
                    accessibilityLabel={`${event.title}, ${format(event.eventDate, 'EEEE d MMMM yyyy')}${status ? `, ${status}` : ''}`}
                    style={({ pressed }) => [
                      styles.card,
                      isNext ? shadow.card : shadow.subtle,
                      {
                        backgroundColor: isNext ? colors.hotSoft : colors.card,
                        borderColor: isNext ? colors.hot : colors.rule,
                      },
                      pressed && { opacity: 0.8 },
                    ]}
                  >
                    <Image
                      source={photo.source}
                      style={[styles.portrait, { backgroundColor: photo.tint }]}
                      contentFit="cover"
                      contentPosition={photo.position}
                      cachePolicy="memory-disk"
                    />
                    <View style={styles.copy}>
                      {status ? (
                        <Text
                          style={[
                            type.micro,
                            styles.status,
                            { color: isNext ? colors.hot : colors.inkFaint },
                          ]}
                        >
                          {isNext ? `Next · ${status}` : status}
                        </Text>
                      ) : null}
                      <Text style={[type.heading, { color: colors.ink }]}>{event.title}</Text>
                      <Text style={[type.caption, { color: colors.inkSoft }]}>
                        {[format(event.eventDate, 'EEEE'), event.subtitle ?? 'Canada']
                          .filter(Boolean)
                          .join(' · ')}
                      </Text>
                      {link ? (
                        <Text style={[type.caption, { color: colors.accentInk }]}>
                          {link.festivalName} is {shortDate(link.festivalDate)}
                        </Text>
                      ) : null}
                    </View>
                    <Chevron direction="right" color={colors.inkFaint} size={7.5} weight={1.8} />
                  </Pressable>
                </View>
              );
            })}
          </View>
        </ScreenColumn>
      </ScrollView>
    </AppBackdrop>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: layout.dockClearance },
  actions: { flexDirection: 'row', alignItems: 'center' },
  body: { paddingHorizontal: space.md, paddingTop: space.md, gap: space.md },
  notice: { borderRadius: radius.lg, borderWidth: 1, padding: space.md + 2, gap: 2 },
  row: { flexDirection: 'row', alignItems: 'stretch' },
  rail: { width: 36, alignItems: 'center', justifyContent: 'center' },
  month: { fontFamily: font.bold, fontSize: 12, lineHeight: 15 },
  day: { fontFamily: font.extrabold, fontSize: 21, lineHeight: 25, letterSpacing: -0.6 },
  spine: { width: 28, alignItems: 'center', justifyContent: 'center' },
  line: { position: 'absolute', width: 2, left: 13 },
  lineAbove: { top: 0, height: '50%' },
  lineBelow: { bottom: 0, height: '50%' },
  node: { width: 13, height: 13, borderRadius: 7, borderWidth: 2.5 },
  card: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    marginVertical: 5,
    padding: space.sm + 2,
    paddingRight: space.md,
    borderRadius: radius.lg,
    borderWidth: 1,
  },
  portrait: { width: 52, height: 52, borderRadius: 26 },
  copy: { flex: 1, minWidth: 0, gap: 1 },
  status: { textTransform: 'uppercase' },
});
