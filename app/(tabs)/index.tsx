import { useCallback, useMemo, useState } from 'react';
import { View, Text, Pressable, ScrollView, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { Image } from 'expo-image';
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
import { AppBackdrop, ScreenColumn, useIsDesktop } from '../../src/components/ScreenShell';
import { CategoryGlyph } from '../../src/components/Glyph';
import { Chevron } from '../../src/components/Chevron';
import { useCalendarData } from '../../src/data/events';
import { useVisibleEvent } from '../../src/state/filters';
import { useTheme } from '../../src/theme/useTheme';
import { photoForEvent } from '../../src/theme/mastheads';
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
  const [pickerOpen, setPickerOpen] = useState(false);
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
    <AppBackdrop>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Masthead
          wide={isDesktop}
          date={month}
          eyebrow="Sahaja Yoga Canada"
          title={format(month, 'MMMM')}
          meta={`${format(month, 'yyyy')} · ${monthCount} ${monthCount === 1 ? 'event' : 'events'} · ${location.name}`}
          onTitlePress={!isDesktop ? () => setPickerOpen((o) => !o) : undefined}
          titleCaret={!isDesktop}
          onPrev={() => step(-1)}
          onNext={() => step(1)}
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
          {/* On mobile: sleek collapsible year/month jump strip; always open on desktop */}
          {isDesktop || pickerOpen ? (
            <MonthStrip
              month={month}
              onSelectMonth={(next) => {
                jumpToMonth(next);
                if (!isDesktop) setPickerOpen(false);
              }}
            />
          ) : null}

          {/* Mobile: ultra-compact 1-line Next Puja gradient ticker so calendar stays above the fold! */}
          {!isDesktop && nextPuja ? (
            <Pressable
              onPress={() => jumpToDate(nextPuja.eventDate)}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.tickerWrap,
                shadow.card,
                pressed && { opacity: 0.9, transform: [{ scale: 0.992 }] },
              ]}
            >
              <LinearGradient
                colors={[colors.pujaGradStart, colors.pujaGradEnd]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.ticker}
              >
                <View style={styles.tickerAvatarRing}>
                  <Image
                    source={photoForEvent(nextPuja).source}
                    style={styles.tickerAvatar}
                    contentFit="cover"
                    contentPosition={photoForEvent(nextPuja).position}
                    cachePolicy="memory-disk"
                  />
                </View>
                <View style={styles.tickerBadge}>
                  <Text style={styles.tickerBadgeText}>
                    {relativeLabel(nextPuja.eventDate, today) || shortDate(nextPuja.eventDate)}
                  </Text>
                </View>
                <Text style={styles.tickerTitle} numberOfLines={1}>
                  {nextPuja.title}
                </Text>
                <Text style={styles.tickerDate}>{shortDate(nextPuja.eventDate)}</Text>
                <Chevron direction="right" color="#FFFDF9" size={7} weight={2} />
              </LinearGradient>
            </Pressable>
          ) : null}

          {/* Desktop: dual rich gradient Bento cards */}
          {isDesktop && (nextPuja || nextOther) ? (
            <View style={styles.bentoRow}>
              {nextPuja ? (
                <Pressable
                  onPress={() => jumpToDate(nextPuja.eventDate)}
                  accessibilityRole="button"
                  style={({ pressed }) => [
                    styles.bentoWrap,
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
                    <Image
                      source={photoForEvent(nextPuja).source}
                      style={styles.bentoBackdropPhoto}
                      contentFit="cover"
                      contentPosition={photoForEvent(nextPuja).position}
                      cachePolicy="memory-disk"
                    />
                    <LinearGradient
                      colors={[colors.pujaGradStart, 'rgba(181, 24, 66, 0.86)', 'rgba(181, 24, 66, 0.35)']}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={StyleSheet.absoluteFill}
                      pointerEvents="none"
                    />
                    <View style={styles.bentoTop}>
                      <View style={styles.bentoBadge}>
                        <Text style={[type.micro, styles.bentoBadgeText]}>
                          Next Puja · {relativeLabel(nextPuja.eventDate, today) || shortDate(nextPuja.eventDate)}
                        </Text>
                      </View>
                      <View style={styles.bentoGlyph}>
                        <CategoryGlyph category="puja" color="#FFFDF9" size={15} />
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
                        <Text style={[type.micro, { color: '#FBC252', textTransform: 'uppercase' }]}>
                          Up Next · {relativeLabel(nextOther.eventDate, today) || shortDate(nextOther.eventDate)}
                        </Text>
                      </View>
                      <View style={styles.bentoGlyph}>
                        <CategoryGlyph category={nextOther.category} color="#FBC252" size={14} />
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

          {/* Calendar Grid + Selected Day Panel */}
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
                  title={format(selected, 'EEEE, d MMMM')}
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
    </AppBackdrop>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: layout.dockClearance },
  actions: { flexDirection: 'row', alignItems: 'center', gap: space.xs + 2 },
  main: {
    paddingHorizontal: space.md,
    paddingTop: space.sm + 2,
    gap: space.sm + 2,
  },
  // Ultra-compact mobile Next Puja ribbon
  tickerWrap: {
    borderRadius: radius.lg,
    overflow: 'hidden',
  },
  ticker: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingVertical: 8,
    paddingHorizontal: space.md - 2,
  },
  tickerAvatarRing: {
    width: 28,
    height: 28,
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 1.4,
    borderColor: 'rgba(255, 232, 186, 0.85)',
  },
  tickerAvatar: {
    width: '100%',
    height: '100%',
  },
  tickerBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
  },
  tickerBadgeText: {
    fontFamily: font.extrabold,
    fontSize: 9.5,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    color: '#FFFDF9',
  },
  tickerTitle: {
    flex: 1,
    fontFamily: font.bold,
    fontSize: 13.5,
    color: '#FFFDF9',
  },
  tickerDate: {
    fontFamily: font.semibold,
    fontSize: 11.5,
    color: 'rgba(255, 253, 249, 0.85)',
  },
  // Desktop Bento cards
  bentoRow: {
    flexDirection: 'row',
    gap: space.md,
  },
  bentoWrap: {
    flex: 1,
    minWidth: 0,
    borderRadius: radius.xl,
    overflow: 'hidden',
  },
  bentoCard: {
    paddingVertical: space.md + 2,
    paddingHorizontal: space.lg,
    gap: 4,
    overflow: 'hidden',
  },
  bentoBackdropPhoto: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    width: '48%',
    opacity: 0.72,
  },
  bentoTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  bentoBadge: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
  },
  bentoBadgeText: { color: '#FFFDF9', textTransform: 'uppercase' },
  bentoGlyph: {
    width: 28,
    height: 28,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bentoTitle: {
    fontFamily: font.extrabold,
    fontSize: 18,
    lineHeight: 22,
    letterSpacing: -0.4,
    color: '#FFFDF9',
  },
  bentoSub: {
    fontFamily: font.medium,
    fontSize: 12.5,
    color: 'rgba(255, 253, 249, 0.85)',
  },
  splitRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space.md + 2,
  },
  splitLeft: { flex: 1.45, minWidth: 0 },
  splitRight: {
    flex: 1,
    minWidth: 0,
    borderRadius: radius.xl,
    borderWidth: 1,
    padding: space.lg,
  },
  below: { paddingTop: 2 },
  list: { gap: space.sm },
});
