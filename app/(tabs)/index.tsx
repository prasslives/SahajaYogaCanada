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
import { MonthGrid, MonthStrip } from '../../src/components/MonthGrid';
import { CategoryFilter } from '../../src/components/CategoryFilter';
import { EventRow } from '../../src/components/EventRow';
import { SectionHead } from '../../src/components/SectionHead';
import { EmptyState } from '../../src/components/EmptyState';
import { DayInspector } from '../../src/components/DayInspector';
import { ScreenColumn, useIsDesktop } from '../../src/components/ScreenShell';
import { CategoryGlyph } from '../../src/components/Glyph';
import { useCalendarData } from '../../src/data/events';
import { useVisibleEvent } from '../../src/state/filters';
import { useTheme } from '../../src/theme/useTheme';
import { font, layout, radius, space, type } from '../../src/theme/tokens';
import {
  CALENDAR_MAX_DATE,
  CALENDAR_MIN_DATE,
  addMonths,
  clampToCalendarRange,
  format,
  isSameMonth,
  longDate,
  relativeLabel,
  shortDate,
  startOfMonth,
  todayIso,
} from '../../src/lib/dates';
import type { IsoDate } from '../../src/domain/types';

export default function MonthScreen() {
  const today = todayIso();
  const [month, setMonth] = useState<IsoDate>(startOfMonth(today));
  const [selected, setSelected] = useState<IsoDate>(today);
  const { colors, shadow } = useTheme();
  const { events: allEvents, eventsOn, location } = useCalendarData();
  const isDesktop = useIsDesktop();
  const visible = useVisibleEvent();
  const router = useRouter();

  const visibleEventsOn = useCallback(
    (date: IsoDate) => eventsOn(date).filter(visible),
    [eventsOn, visible],
  );

  const selectedEvents = useMemo(() => visibleEventsOn(selected), [visibleEventsOn, selected]);
  const relative = relativeLabel(selected, today);

  const { nextPuja, nextOther } = useMemo(() => {
    const upcoming = allEvents.filter((e) => e.eventDate >= today && visible(e));
    const puja = upcoming.find((e) => e.category === 'puja') ?? null;
    const other =
      upcoming.find((e) => e.category !== 'puja' && e.eventDate >= today) ??
      upcoming.find((e) => e.id !== puja?.id) ??
      null;
    return { nextPuja: puja, nextOther: other };
  }, [allEvents, today, visible]);

  const monthCount = useMemo(() => {
    const prefix = month.slice(0, 7);
    return allEvents.filter((e) => e.eventDate.startsWith(prefix) && visible(e)).length;
  }, [allEvents, month, visible]);

  const jumpToMonth = (nextMonth: IsoDate) => {
    const clamped = startOfMonth(clampToCalendarRange(nextMonth));
    setMonth(clamped);
    if (clamped.slice(0, 7) !== selected.slice(0, 7)) {
      setSelected(isSameMonth(clamped, today) ? today : startOfMonth(clamped));
    }
  };

  const jumpToDate = (target: IsoDate) => {
    const clamped = clampToCalendarRange(target);
    setMonth(startOfMonth(clamped));
    setSelected(clamped);
  };

  const canStepPrev = month > startOfMonth(CALENDAR_MIN_DATE);
  const canStepNext = month < startOfMonth(CALENDAR_MAX_DATE);
  const step = (delta: number) => {
    if (delta < 0 && !canStepPrev) return;
    if (delta > 0 && !canStepNext) return;
    jumpToMonth(addMonths(month, delta));
  };

  return (
    <ScrollView
      style={{ backgroundColor: colors.paper }}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <Masthead
        wide={isDesktop}
        date={month}
        eyebrow="Sahaja Yoga Canada"
        title={format(month, 'MMMM')}
        meta={`${format(month, 'yyyy')} · ${monthCount} ${monthCount === 1 ? 'observance' : 'observances'} · ${location.name}`}
        onPrev={() => step(-1)}
        onNext={() => step(1)}
        height={isDesktop ? 210 : 200}
        action={
          <View style={styles.actions}>
            {isSameMonth(month, today) ? null : (
              <MastheadPill label="Today" onPress={() => jumpToDate(today)} />
            )}
            <MastheadThemeToggle />
            <MastheadSettings onPress={() => router.push('/setup')} />
          </View>
        }
      />

      <CategoryFilter wide={isDesktop} />

      <ScreenColumn wide={isDesktop} style={styles.main}>
        {/* Dual Gradient Bento Spotlight Row */}
        {nextPuja || nextOther ? (
          <View style={[styles.bentoRow, !isDesktop && styles.bentoRowCompact]}>
            {nextPuja ? (
              <Pressable
                onPress={() => jumpToDate(nextPuja.eventDate)}
                accessibilityRole="button"
                style={({ pressed }) => [
                  styles.bentoWrap,
                  isDesktop && styles.bentoFlex,
                  shadow.lifted,
                  pressed && { opacity: 0.9, transform: [{ scale: 0.992 }] },
                ]}
              >
                <LinearGradient
                  colors={[colors.pujaGradStart, colors.pujaGradEnd]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.bentoCard}
                >
                  <View style={styles.bentoTop}>
                    <View style={styles.bentoBadge}>
                      <Text style={[type.micro, styles.bentoBadgeText]}>
                        Next Puja · {relativeLabel(nextPuja.eventDate, today) || shortDate(nextPuja.eventDate)}
                      </Text>
                    </View>
                    <View style={styles.bentoGlyph}>
                      <CategoryGlyph category="puja" color="#FFFBF5" size={16} />
                    </View>
                  </View>
                  <Text style={styles.bentoTitle} numberOfLines={1}>
                    {nextPuja.title}
                  </Text>
                  <Text style={styles.bentoSub} numberOfLines={1}>
                    {longDate(nextPuja.eventDate)}
                    {nextPuja.subtitle ? ` · ${nextPuja.subtitle}` : ''}
                  </Text>
                </LinearGradient>
              </Pressable>
            ) : null}

            {nextOther ? (
              <Pressable
                onPress={() => jumpToDate(nextOther.eventDate)}
                accessibilityRole="button"
                style={({ pressed }) => [
                  styles.bentoWrap,
                  isDesktop && styles.bentoFlex,
                  shadow.lifted,
                  pressed && { opacity: 0.9, transform: [{ scale: 0.992 }] },
                ]}
              >
                <LinearGradient
                  colors={[colors.upNextGradStart, colors.upNextGradEnd]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.bentoCard}
                >
                  <View style={styles.bentoTop}>
                    <View style={styles.bentoBadge}>
                      <Text style={[type.micro, { color: '#F7C96B', textTransform: 'uppercase' }]}>
                        Up Next · {relativeLabel(nextOther.eventDate, today) || shortDate(nextOther.eventDate)}
                      </Text>
                    </View>
                    <View style={styles.bentoGlyph}>
                      <CategoryGlyph category={nextOther.category} color="#F7C96B" size={15} />
                    </View>
                  </View>
                  <Text style={styles.bentoTitle} numberOfLines={1}>
                    {nextOther.title}
                  </Text>
                  <Text style={styles.bentoSub} numberOfLines={1}>
                    {longDate(nextOther.eventDate)}
                    {nextOther.subtitle ? ` · ${nextOther.subtitle}` : ''}
                  </Text>
                </LinearGradient>
              </Pressable>
            ) : null}
          </View>
        ) : null}

        {/* 1-Tap Year & Month Jump Strip */}
        <MonthStrip month={month} onSelectMonth={jumpToMonth} />

        {/* Responsive Desktop Split-View vs Mobile Stacked View */}
        {isDesktop ? (
          <View style={styles.splitRow}>
            <View style={styles.splitLeft}>
              <MonthGrid
                month={month}
                selected={selected}
                eventsFor={visibleEventsOn}
                onSelect={setSelected}
                spacious
              />
            </View>
            <View
              style={[
                styles.splitRight,
                shadow.card,
                { backgroundColor: colors.card, borderColor: colors.rule },
              ]}
            >
              <DayInspector
                date={selected}
                events={selectedEvents}
                showHeader
                onSelectDate={jumpToDate}
                onOpenFullDay={() => router.push(`/day/${selected}`)}
              />
            </View>
          </View>
        ) : (
          <>
            <MonthGrid
              month={month}
              selected={selected}
              eventsFor={visibleEventsOn}
              onSelect={setSelected}
            />

            <View style={styles.below}>
              <SectionHead
                title={longDate(selected)}
                badge={relative || undefined}
                emphasis={relative === 'Today'}
              />

              <View style={styles.list}>
                {selectedEvents.length === 0 ? (
                  <EmptyState>No observances on this day.</EmptyState>
                ) : (
                  selectedEvents.map((event) => (
                    <EventRow
                      key={event.id}
                      event={event}
                      onPress={() => router.push(`/day/${selected}`)}
                    />
                  ))
                )}
              </View>
            </View>
          </>
        )}
      </ScreenColumn>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: layout.dockClearance },
  actions: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  main: {
    paddingHorizontal: space.md,
    paddingTop: space.md,
    gap: space.md + 2,
  },
  bentoRow: {
    flexDirection: 'row',
    gap: space.md,
  },
  bentoRowCompact: {
    flexDirection: 'column',
  },
  bentoWrap: {
    borderRadius: radius.xl,
    overflow: 'hidden',
  },
  bentoFlex: {
    flex: 1,
    minWidth: 0,
  },
  bentoCard: {
    paddingVertical: space.md + 4,
    paddingHorizontal: space.lg,
    gap: 5,
  },
  bentoTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  bentoBadge: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
  },
  bentoBadgeText: {
    color: '#FFFBF5',
    textTransform: 'uppercase',
  },
  bentoGlyph: {
    width: 30,
    height: 30,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bentoTitle: {
    fontFamily: font.extrabold,
    fontSize: 20,
    lineHeight: 25,
    letterSpacing: -0.5,
    color: '#FFFBF5',
  },
  bentoSub: {
    fontFamily: font.medium,
    fontSize: 13,
    color: 'rgba(255, 251, 245, 0.82)',
  },
  splitRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space.lg,
  },
  splitLeft: {
    flex: 1.45,
  },
  splitRight: {
    flex: 1,
    borderRadius: radius.xl,
    borderWidth: 1,
    padding: space.lg,
  },
  below: { paddingTop: space.xs },
  list: { gap: space.sm + 2 },
});
