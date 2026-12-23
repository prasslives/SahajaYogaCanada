import { useMemo, useState } from 'react';
import { View, Text, TextInput, Pressable, SectionList, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import {
  Masthead,
  MastheadSettings,
  MastheadThemeToggle,
} from '../../src/components/Masthead';
import { CategoryFilter } from '../../src/components/CategoryFilter';
import { EventRow } from '../../src/components/EventRow';
import { SectionHead } from '../../src/components/SectionHead';
import { ScreenColumn } from '../../src/components/ScreenShell';
import { useCalendarData } from '../../src/data/events';
import { useVisibleEvent } from '../../src/state/filters';
import { useTheme } from '../../src/theme/useTheme';
import { font, layout, radius, space, type } from '../../src/theme/tokens';
import {
  CALENDAR_YEARS,
  addDays,
  format,
  relativeLabel,
  todayIso,
} from '../../src/lib/dates';
import type { CalendarEvent } from '../../src/domain/types';

const HORIZON_DAYS = 400;
const YEAR_FILTERS = ['upcoming', ...CALENDAR_YEARS.map(String)] as const;
type YearFilter = string;

interface AgendaSection {
  date: string;
  monthLabel?: string;
  data: CalendarEvent[];
}

export default function AgendaScreen() {
  const today = todayIso();
  const [query, setQuery] = useState('');
  const [yearFilter, setYearFilter] = useState<YearFilter>('upcoming');
  const { colors, shadow } = useTheme();
  const { events: allEvents, location } = useCalendarData();
  const visible = useVisibleEvent();
  const router = useRouter();

  const { sections, count } = useMemo(() => {
    const horizon = addDays(today, HORIZON_DAYS);
    const q = query.trim().toLowerCase();

    const filtered = allEvents.filter((e) => {
      if (!visible(e)) return false;
      if (yearFilter === 'upcoming') {
        if (e.eventDate < today || e.eventDate > horizon) return false;
      } else {
        if (!e.eventDate.startsWith(yearFilter)) return false;
      }
      if (!q) return true;
      return (
        e.title.toLowerCase().includes(q) ||
        (e.subtitle?.toLowerCase().includes(q) ?? false) ||
        (e.description?.toLowerCase().includes(q) ?? false)
      );
    });

    const grouped = new Map<string, CalendarEvent[]>();
    for (const event of filtered) {
      const list = grouped.get(event.eventDate);
      if (list) list.push(event);
      else grouped.set(event.eventDate, [event]);
    }

    let lastMonth = '';
    const out: AgendaSection[] = [];
    for (const [date, data] of grouped.entries()) {
      const ym = date.slice(0, 7);
      const monthLabel = ym !== lastMonth ? format(date, 'MMMM yyyy') : undefined;
      lastMonth = ym;
      out.push({ date, monthLabel, data });
    }

    return { sections: out, count: filtered.length };
  }, [allEvents, today, visible, query, yearFilter]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.paper }}>
      <SectionList
        sections={sections}
        keyExtractor={(item) => item.id}
        stickySectionHeadersEnabled={false}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
        ListHeaderComponent={
          <>
            <Masthead
              date={today}
              eyebrow="Sahaja Yoga Canada"
              title="Agenda"
              meta={`${count} ${count === 1 ? 'observance' : 'observances'} · ${yearFilter === 'upcoming' ? 'next 12 months' : yearFilter} · ${location.name}`}
              action={
                <View style={styles.actions}>
                  <MastheadThemeToggle />
                  <MastheadSettings onPress={() => router.push('/setup')} />
                </View>
              }
            />
            <CategoryFilter />

            {/* Search & Year quick-filter bar */}
            <ScreenColumn style={styles.tools}>
              <View
                style={[
                  styles.searchBox,
                  shadow.subtle,
                  { backgroundColor: colors.card, borderColor: colors.rule },
                ]}
              >
                <View style={[styles.searchLens, { borderColor: colors.inkFaint }]} />
                <TextInput
                  value={query}
                  onChangeText={setQuery}
                  placeholder="Search pujas, Navaratri, Diwali, Krishna…"
                  placeholderTextColor={colors.inkFaint}
                  style={[type.body, styles.searchInput, { color: colors.ink }]}
                  clearButtonMode="while-editing"
                />
                {query.length > 0 ? (
                  <Pressable onPress={() => setQuery('')} hitSlop={8}>
                    <Text style={[type.caption, { color: colors.accentInk, fontFamily: font.bold }]}>
                      Clear
                    </Text>
                  </Pressable>
                ) : null}
              </View>

              <View style={styles.yearRow}>
                {YEAR_FILTERS.map((item) => {
                  const active = yearFilter === item;
                  return (
                    <Pressable
                      key={item}
                      onPress={() => setYearFilter(item)}
                      style={({ pressed }) => [
                        styles.yearChip,
                        {
                          backgroundColor: active ? colors.accentSoft : colors.card,
                          borderColor: active ? `${colors.accent}48` : colors.rule,
                        },
                        pressed && { opacity: 0.78 },
                      ]}
                    >
                      <Text
                        style={[
                          styles.yearChipText,
                          { color: active ? colors.accentInk : colors.inkSoft },
                        ]}
                      >
                        {item === 'upcoming' ? 'Upcoming' : item}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </ScreenColumn>
          </>
        }
        ListEmptyComponent={
          <ScreenColumn style={styles.emptyWrap}>
            <View
              style={[
                styles.emptyCard,
                shadow.card,
                { backgroundColor: colors.card, borderColor: colors.rule },
              ]}
            >
              <Text style={[type.heading, { color: colors.ink }]}>No matching events</Text>
              <Text style={[type.body, styles.emptyText, { color: colors.inkSoft }]}>
                {query
                  ? `Nothing found for "${query}". Try another search or switch year.`
                  : 'Nothing in the feeds you have switched on.'}
              </Text>
              <Pressable
                onPress={() => (query ? setQuery('') : router.push('/setup'))}
                style={({ pressed }) => [
                  styles.emptyButton,
                  { backgroundColor: colors.accent },
                  pressed && { opacity: 0.85 },
                ]}
              >
                <Text style={[type.bodyStrong, { color: colors.onAccent }]}>
                  {query ? 'Clear search' : 'Personalise feeds'}
                </Text>
              </Pressable>
            </View>
          </ScreenColumn>
        }
        renderSectionHeader={({ section }) => {
          const relative = relativeLabel(section.date, today);
          return (
            <ScreenColumn style={styles.sectionHeader}>
              {section.monthLabel ? (
                <View style={styles.monthDivider}>
                  <Text style={[type.micro, styles.monthText, { color: colors.accentInk }]}>
                    {section.monthLabel}
                  </Text>
                  <View style={[styles.monthRule, { backgroundColor: colors.ruleStrong }]} />
                </View>
              ) : null}
              <SectionHead
                title={format(section.date, 'EEEE, d MMMM')}
                badge={relative || undefined}
                emphasis={relative === 'Today'}
              />
            </ScreenColumn>
          );
        }}
        renderItem={({ item }) => (
          <ScreenColumn style={styles.item}>
            <EventRow event={item} onPress={() => router.push(`/day/${item.eventDate}`)} />
          </ScreenColumn>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: layout.dockClearance },
  actions: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  tools: {
    paddingHorizontal: space.md,
    paddingTop: space.md,
    gap: space.sm + 2,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm + 2,
    borderRadius: radius.lg,
    borderWidth: 1,
    paddingHorizontal: space.md + 2,
    paddingVertical: 10,
  },
  searchLens: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 1.8,
  },
  searchInput: {
    flex: 1,
    padding: 0,
  },
  yearRow: {
    flexDirection: 'row',
    gap: space.sm,
  },
  yearChip: {
    paddingHorizontal: space.md,
    paddingVertical: 6,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  yearChipText: {
    fontFamily: font.bold,
    fontSize: 12.5,
  },
  sectionHeader: {
    paddingHorizontal: space.md,
    paddingTop: space.md + 2,
  },
  monthDivider: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    marginTop: space.sm,
    marginBottom: space.md,
  },
  monthText: {
    textTransform: 'uppercase',
    letterSpacing: 1.5,
  },
  monthRule: {
    flex: 1,
    height: 1,
  },
  item: {
    paddingHorizontal: space.md,
    marginBottom: space.sm + 2,
  },
  emptyWrap: {
    paddingHorizontal: space.md,
    paddingTop: space.xl,
  },
  emptyCard: {
    borderRadius: radius.xl,
    borderWidth: 1,
    padding: space.xl,
    alignItems: 'center',
    gap: space.md,
  },
  emptyText: { textAlign: 'center' },
  emptyButton: {
    borderRadius: radius.pill,
    paddingVertical: space.md,
    paddingHorizontal: space.xl,
    marginTop: space.xs,
  },
});
