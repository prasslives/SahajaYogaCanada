import { useCallback, useMemo, useState } from 'react';
import { View, Text, Pressable, ScrollView, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import {
  Masthead,
  MastheadPill,
  MastheadSettings,
  MastheadThemeToggle,
} from '../../src/components/Masthead';
import { CategoryFilter } from '../../src/components/CategoryFilter';
import { EventRow } from '../../src/components/EventRow';
import { EmptyState } from '../../src/components/EmptyState';
import { SectionHead } from '../../src/components/SectionHead';
import { AppBackdrop, ScreenColumn, useIsDesktop } from '../../src/components/ScreenShell';
import { useCalendarData } from '../../src/data/events';
import { useVisibleEvent } from '../../src/state/filters';
import { useTheme, useCategoryColor, useCategorySoft } from '../../src/theme/useTheme';
import { photoForScreen } from '../../src/theme/mastheads';
import { font, layout, radius, space, type } from '../../src/theme/tokens';
import {
  CALENDAR_MAX_DATE,
  CALENDAR_MIN_DATE,
  addDays,
  format,
  isToday,
  relativeLabel,
  startOfWeek,
  todayIso,
} from '../../src/lib/dates';
import type { EventCategory, IsoDate } from '../../src/domain/types';

export default function WeekScreen() {
  const today = todayIso();
  const [weekStart, setWeekStart] = useState<IsoDate>(startOfWeek(today));
  const [focusedDay, setFocusedDay] = useState<IsoDate>(today);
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

  const days = useMemo(
    () => Array.from({ length: 7 }, (_, index) => addDays(weekStart, index)),
    [weekStart],
  );
  const weekEnd = days[6];
  const sameMonth = format(weekStart, 'MMM') === format(weekEnd, 'MMM');
  const spanLabel = sameMonth
    ? `${format(weekStart, 'd')} – ${format(weekEnd, 'd MMM')}`
    : `${format(weekStart, 'd MMM')} – ${format(weekEnd, 'd MMM')}`;

  const activeDay = days.includes(focusedDay) ? focusedDay : days[0];
  const activeEvents = visibleEventsOn(activeDay);
  const otherBusyDays = days.filter((d) => d !== activeDay && visibleEventsOn(d).length > 0);

  const shiftWeek = (delta: number) => {
    const next = addDays(weekStart, delta);
    if (delta < 0 && addDays(next, 6) < CALENDAR_MIN_DATE) return;
    if (delta > 0 && next > CALENDAR_MAX_DATE) return;
    setWeekStart(next);
    setFocusedDay(next);
  };

  return (
    <AppBackdrop>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Masthead
          wide={isDesktop}
          date={weekStart}
          photo={photoForScreen('week', weekStart)}
          eyebrow="This week"
          title={spanLabel}
          meta={`${format(weekEnd, 'yyyy')} · ${location.name}`}
          onPrev={() => shiftWeek(-7)}
          onNext={() => shiftWeek(7)}
          action={
            <View style={styles.actions}>
              {weekStart === startOfWeek(today) ? null : (
                <MastheadPill
                  label="This week"
                  onPress={() => {
                    setWeekStart(startOfWeek(today));
                    setFocusedDay(today);
                  }}
                />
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
                        { backgroundColor: current ? colors.hotSoft : colors.paperSunken },
                      ]}
                    >
                      <Text
                        style={[
                          type.micro,
                          {
                            color: current ? colors.hot : colors.inkFaint,
                            textTransform: 'uppercase',
                          },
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
                        <Text
                          style={[
                            type.caption,
                            { color: colors.inkFaint, textAlign: 'center', marginTop: space.lg },
                          ]}
                        >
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
          /* Compact mobile Week view: 7-day horizontal strip + selected day + busy days only */
          <ScreenColumn style={styles.mobileBody}>
            <View
              style={[
                styles.stripCard,
                shadow.card,
                { backgroundColor: colors.card, borderColor: colors.rule },
              ]}
            >
              {days.map((date) => {
                const events = visibleEventsOn(date);
                const selected = date === activeDay;
                const current = isToday(date);
                const cats = [...new Set(events.map((e) => e.category))] as EventCategory[];

                return (
                  <Pressable
                    key={date}
                    onPress={() => setFocusedDay(date)}
                    style={styles.stripCell}
                  >
                    {selected ? (
                      <LinearGradient
                        colors={[colors.pujaGradStart, colors.pujaGradEnd]}
                        style={styles.stripPill}
                      >
                        <Text style={[type.micro, { color: 'rgba(255,253,249,0.85)' }]}>
                          {format(date, 'EEE').slice(0, 2)}
                        </Text>
                        <Text style={[styles.stripNum, { color: '#FFFDF9' }]}>
                          {format(date, 'd')}
                        </Text>
                      </LinearGradient>
                    ) : (
                      <View
                        style={[
                          styles.stripPill,
                          current && {
                            backgroundColor: colors.hotSoft,
                            borderWidth: 1,
                            borderColor: colors.hot,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            type.micro,
                            { color: current ? colors.hot : colors.inkFaint },
                          ]}
                        >
                          {format(date, 'EEE').slice(0, 2)}
                        </Text>
                        <Text
                          style={[
                            styles.stripNum,
                            { color: current ? colors.hot : colors.ink },
                          ]}
                        >
                          {format(date, 'd')}
                        </Text>
                      </View>
                    )}

                    <View style={styles.stripDots}>
                      {cats.slice(0, 3).map((cat) => (
                        <View
                          key={cat}
                          style={[styles.stripDot, { backgroundColor: colorFor(cat) }]}
                        />
                      ))}
                    </View>
                  </Pressable>
                );
              })}
            </View>

            {/* Focused day's events immediately visible without scrolling */}
            <View style={styles.section}>
              <SectionHead
                title={format(activeDay, 'EEEE, d MMMM')}
                badge={relativeLabel(activeDay, today) || undefined}
                emphasis={isToday(activeDay)}
              />
              <View style={styles.list}>
                {activeEvents.length === 0 ? (
                  <EmptyState>No observances on this day.</EmptyState>
                ) : (
                  activeEvents.map((ev) => (
                    <EventRow
                      key={ev.id}
                      event={ev}
                      onPress={() => router.push(`/day/${activeDay}`)}
                    />
                  ))
                )}
              </View>
            </View>

            {/* Only the remaining days this week that actually have events */}
            {otherBusyDays.length > 0 ? (
              <View style={styles.section}>
                <Text
                  style={[
                    type.micro,
                    { color: colors.accentInk, textTransform: 'uppercase', marginBottom: 6 },
                  ]}
                >
                  Also this week
                </Text>
                <View style={styles.list}>
                  {otherBusyDays.map((d) =>
                    visibleEventsOn(d).map((ev) => (
                      <EventRow
                        key={ev.id}
                        event={ev}
                        showDate={format(d, 'EEE d MMM')}
                        onPress={() => router.push(`/day/${d}`)}
                      />
                    )),
                  )}
                </View>
              </View>
            ) : null}
          </ScreenColumn>
        )}
      </ScrollView>
    </AppBackdrop>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: layout.dockClearance },
  actions: { flexDirection: 'row', alignItems: 'center', gap: space.xs + 2 },
  boardWrap: { paddingHorizontal: space.md, paddingTop: space.md },
  board: { flexDirection: 'row', gap: space.sm + 2 },
  boardCol: { flex: 1, minHeight: 330, borderRadius: radius.xl, overflow: 'hidden' },
  boardHead: { alignItems: 'center', paddingVertical: space.md, gap: 2 },
  boardNum: { fontFamily: font.extrabold, fontSize: 22, letterSpacing: -0.6 },
  boardList: { padding: space.sm, gap: space.sm },
  boardEvent: { borderRadius: radius.sm, borderLeftWidth: 3, padding: space.sm, gap: 2 },
  boardEventTitle: { fontFamily: font.bold, fontSize: 12.5, lineHeight: 16 },
  boardEventSub: { fontFamily: font.medium, fontSize: 11, lineHeight: 14 },
  mobileBody: { paddingHorizontal: space.md, paddingTop: space.sm + 2, gap: space.md },
  stripCard: {
    flexDirection: 'row',
    borderRadius: radius.xl,
    borderWidth: 1,
    padding: 6,
    gap: 2,
  },
  stripCell: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  stripPill: {
    width: '100%',
    paddingVertical: 8,
    borderRadius: radius.md,
    alignItems: 'center',
    gap: 2,
  },
  stripNum: { fontFamily: font.extrabold, fontSize: 15, letterSpacing: -0.3 },
  stripDots: { flexDirection: 'row', gap: 2.5, height: 5, alignItems: 'center' },
  stripDot: { width: 4.5, height: 4.5, borderRadius: 3 },
  section: { gap: 4 },
  list: { gap: space.sm },
});
