import { useCallback, useState } from 'react';
import { View, Text, Pressable, ScrollView, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import {
  Masthead,
  MastheadPill,
  MastheadSettings,
  MastheadThemeToggle,
} from '../../src/components/Masthead';
import { CategoryFilter } from '../../src/components/CategoryFilter';
import { EventRow } from '../../src/components/EventRow';
import { ScreenColumn, useIsDesktop } from '../../src/components/ScreenShell';
import { useCalendarData } from '../../src/data/events';
import { useVisibleEvent } from '../../src/state/filters';
import { useTheme, useCategoryColor, useCategorySoft } from '../../src/theme/useTheme';
import { font, layout, radius, space, type } from '../../src/theme/tokens';
import {
  CALENDAR_MAX_DATE,
  CALENDAR_MIN_DATE,
  addDays,
  format,
  isToday,
  startOfWeek,
  todayIso,
} from '../../src/lib/dates';
import type { IsoDate } from '../../src/domain/types';

export default function WeekScreen() {
  const today = todayIso();
  const [weekStart, setWeekStart] = useState<IsoDate>(startOfWeek(today));
  const { colors, shadow } = useTheme();
  const { eventsOn, location } = useCalendarData();
  const colorFor = useCategoryColor();
  const softFor = useCategorySoft();
  const isDesktop = useIsDesktop();
  const visible = useVisibleEvent();
  const router = useRouter();

  const visibleEventsOn = useCallback(
    (date: IsoDate) => eventsOn(date).filter(visible),
    [eventsOn, visible],
  );

  const days = Array.from({ length: 7 }, (_, index) => addDays(weekStart, index));
  const weekEnd = days[6];
  const sameMonth = format(weekStart, 'MMM') === format(weekEnd, 'MMM');
  const spanLabel = sameMonth
    ? `${format(weekStart, 'd')} – ${format(weekEnd, 'd MMM')}`
    : `${format(weekStart, 'd MMM')} – ${format(weekEnd, 'd MMM')}`;

  return (
    <ScrollView
      style={{ backgroundColor: colors.paper }}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <Masthead
        wide={isDesktop}
        date={weekStart}
        eyebrow="This week"
        title={spanLabel}
        meta={`${format(weekEnd, 'yyyy')} · ${location.name}`}
        onPrev={() => {
          const prev = addDays(weekStart, -7);
          if (addDays(prev, 6) >= CALENDAR_MIN_DATE) setWeekStart(prev);
        }}
        onNext={() => {
          const next = addDays(weekStart, 7);
          if (next <= CALENDAR_MAX_DATE) setWeekStart(next);
        }}
        action={
          <View style={styles.actions}>
            {weekStart === startOfWeek(today) ? null : (
              <MastheadPill label="This week" onPress={() => setWeekStart(startOfWeek(today))} />
            )}
            <MastheadThemeToggle />
            <MastheadSettings onPress={() => router.push('/setup')} />
          </View>
        }
      />

      <CategoryFilter wide={isDesktop} />

      {isDesktop ? (
        <ScreenColumn wide style={styles.boardWrap}>
          <View style={styles.board}>
            {days.map((date) => {
              const events = visibleEventsOn(date);
              const current = isToday(date);
              return (
                <Pressable
                  key={date}
                  onPress={() => router.push(`/day/${date}`)}
                  style={({ pressed }) => [
                    styles.boardCol,
                    shadow.card,
                    {
                      backgroundColor: colors.card,
                      borderColor: current ? colors.hot : colors.rule,
                      borderWidth: current ? 1.5 : 1,
                    },
                    pressed && { opacity: 0.9 },
                  ]}
                >
                  <View
                    style={[
                      styles.boardHead,
                      {
                        backgroundColor: current ? colors.hotSoft : colors.paperSunken,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        type.micro,
                        { color: current ? colors.hot : colors.inkFaint, textTransform: 'uppercase' },
                      ]}
                    >
                      {format(date, 'EEE')}
                    </Text>
                    <Text
                      style={[
                        styles.boardNum,
                        { color: current ? colors.hot : colors.ink },
                      ]}
                    >
                      {format(date, 'd')}
                    </Text>
                  </View>

                  <View style={styles.boardList}>
                    {events.length === 0 ? (
                      <Text style={[type.caption, { color: colors.inkFaint, textAlign: 'center', marginTop: space.lg }]}>
                        Quiet day
                      </Text>
                    ) : (
                      events.map((ev) => {
                        const accent = colorFor(ev.category);
                        return (
                          <View
                            key={ev.id}
                            style={[
                              styles.boardEvent,
                              {
                                backgroundColor: softFor(ev.category),
                                borderLeftColor: accent,
                              },
                            ]}
                          >
                            <Text
                              style={[styles.boardEventTitle, { color: colors.ink }]}
                              numberOfLines={2}
                            >
                              {ev.title}
                            </Text>
                            {ev.subtitle ? (
                              <Text
                                style={[styles.boardEventSub, { color: colors.inkSoft }]}
                                numberOfLines={2}
                              >
                                {ev.subtitle}
                              </Text>
                            ) : null}
                          </View>
                        );
                      })
                    )}
                  </View>
                </Pressable>
              );
            })}
          </View>
        </ScreenColumn>
      ) : (
        <ScreenColumn style={styles.days}>
          {days.map((date) => {
            const events = visibleEventsOn(date);
            const current = isToday(date);
            const hasEvents = events.length > 0;

            return (
              <View key={date} style={styles.day}>
                <Pressable
                  onPress={() => router.push(`/day/${date}`)}
                  style={[
                    styles.railCard,
                    hasEvents && shadow.subtle,
                    {
                      backgroundColor: current
                        ? colors.hotSoft
                        : hasEvents
                          ? colors.card
                          : colors.paperSunken,
                      borderColor: current ? colors.hot : colors.rule,
                    },
                  ]}
                >
                  <Text
                    style={[
                      type.micro,
                      styles.railDay,
                      { color: current ? colors.hot : colors.inkFaint },
                    ]}
                  >
                    {format(date, 'EEE')}
                  </Text>
                  <Text
                    style={[
                      styles.railNumber,
                      { color: current ? colors.hot : colors.ink },
                    ]}
                  >
                    {format(date, 'd')}
                  </Text>
                </Pressable>

                <View style={styles.dayBody}>
                  {!hasEvents ? (
                    <View style={styles.quietRow}>
                      <View style={[styles.quietDot, { backgroundColor: colors.ruleStrong }]} />
                      <View style={[styles.quietRule, { backgroundColor: colors.rule }]} />
                    </View>
                  ) : (
                    events.map((event) => (
                      <EventRow
                        key={event.id}
                        event={event}
                        onPress={() => router.push(`/day/${date}`)}
                      />
                    ))
                  )}
                </View>
              </View>
            );
          })}
        </ScreenColumn>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: layout.dockClearance },
  actions: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  boardWrap: {
    paddingHorizontal: space.md,
    paddingTop: space.md,
  },
  board: {
    flexDirection: 'row',
    gap: space.sm + 2,
  },
  boardCol: {
    flex: 1,
    minHeight: 340,
    borderRadius: radius.xl,
    overflow: 'hidden',
  },
  boardHead: {
    alignItems: 'center',
    paddingVertical: space.md,
    gap: 2,
  },
  boardNum: {
    fontFamily: font.extrabold,
    fontSize: 22,
    letterSpacing: -0.6,
  },
  boardList: {
    padding: space.sm,
    gap: space.sm,
  },
  boardEvent: {
    borderRadius: radius.sm,
    borderLeftWidth: 3,
    padding: space.sm,
    gap: 2,
  },
  boardEventTitle: {
    fontFamily: font.bold,
    fontSize: 12.5,
    lineHeight: 16,
  },
  boardEventSub: {
    fontFamily: font.medium,
    fontSize: 11,
    lineHeight: 14,
  },
  days: {
    paddingHorizontal: space.md,
    paddingTop: space.md,
    gap: space.md + 2,
  },
  day: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space.md,
  },
  railCard: {
    width: 52,
    paddingVertical: 10,
    borderRadius: radius.lg,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  railDay: { textTransform: 'uppercase', letterSpacing: 1 },
  railNumber: { fontFamily: font.extrabold, fontSize: 19, letterSpacing: -0.6 },
  dayBody: {
    flex: 1,
    gap: space.sm + 2,
    justifyContent: 'center',
    minHeight: 58,
  },
  quietRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingRight: space.xl,
  },
  quietDot: { width: 5, height: 5, borderRadius: 3 },
  quietRule: { flex: 1, height: 1 },
});
