import { View, Text, Pressable, ScrollView, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import type { CalendarEvent, EventCategory, IsoDate } from '../domain/types';
import { useTheme, useCategoryColor, useCategorySoft } from '../theme/useTheme';
import { font, radius, space, type } from '../theme/tokens';
import {
  CALENDAR_YEARS,
  WEEKDAY_INITIALS,
  dayNumber,
  isSameMonth,
  isToday,
  monthMatrix,
} from '../lib/dates';

const MAX_MARKERS = 3;
const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/**
 * Interactive 1-tap year & month bar. Shown inline on desktop or expanded on
 * tap from the header on mobile so zero space is wasted when not jumping.
 */
export function MonthStrip({
  month,
  onSelectMonth,
}: {
  month: IsoDate;
  onSelectMonth: (nextMonth: IsoDate) => void;
}) {
  const { colors, shadow } = useTheme();
  const currentYear = Number(month.slice(0, 4));
  const currentMonthIdx = Number(month.slice(5, 7)) - 1;

  return (
    <View
      style={[
        stripStyles.card,
        shadow.subtle,
        { backgroundColor: colors.card, borderColor: colors.rule },
      ]}
    >
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={stripStyles.row}
      >
        <View style={[stripStyles.yearGroup, { backgroundColor: colors.paperSunken }]}>
          {CALENDAR_YEARS.map((y) => {
            const active = y === currentYear;
            return (
              <Pressable
                key={y}
                onPress={() =>
                  onSelectMonth(`${y}-${String(currentMonthIdx + 1).padStart(2, '0')}-01`)
                }
                style={[
                  stripStyles.yearPill,
                  active && { backgroundColor: colors.pujaGradStart },
                ]}
              >
                <Text
                  style={[
                    stripStyles.yearText,
                    { color: active ? '#FFFDF9' : colors.inkSoft },
                  ]}
                >
                  {y}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={[stripStyles.sep, { backgroundColor: colors.ruleStrong }]} />

        {MONTHS_SHORT.map((label, idx) => {
          const active = idx === currentMonthIdx;
          return (
            <Pressable
              key={label}
              onPress={() =>
                onSelectMonth(`${currentYear}-${String(idx + 1).padStart(2, '0')}-01`)
              }
              style={({ pressed }) => [
                stripStyles.monthPill,
                {
                  backgroundColor: active ? colors.accentSoft : 'transparent',
                  borderColor: active ? `${colors.accent}60` : 'transparent',
                },
                pressed && { opacity: 0.7 },
              ]}
            >
              <Text
                style={[
                  stripStyles.monthText,
                  {
                    color: active ? colors.accentInk : colors.inkSoft,
                    fontFamily: active ? font.extrabold : font.semibold,
                  },
                ]}
              >
                {label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const stripStyles = StyleSheet.create({
  card: {
    borderRadius: radius.lg,
    borderWidth: 1,
    paddingVertical: 6,
    paddingHorizontal: 6,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  yearGroup: {
    flexDirection: 'row',
    borderRadius: radius.pill,
    padding: 2,
    gap: 2,
  },
  yearPill: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: radius.pill,
  },
  yearText: { fontFamily: font.bold, fontSize: 11.5 },
  sep: { width: 1, height: 16, marginHorizontal: 4 },
  monthPill: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  monthText: { fontSize: 12 },
});

function shortTitle(title: string): string {
  return title
    .replace(/^Shri\s+/i, '')
    .replace(/\s+Puja$/i, '')
    .replace(/\s*\/.*$/, '');
}

export function MonthGrid({
  month,
  selected,
  eventsFor,
  onSelect,
  spacious = false,
}: {
  month: IsoDate;
  selected: IsoDate;
  eventsFor: (date: IsoDate) => CalendarEvent[];
  onSelect: (date: IsoDate) => void;
  spacious?: boolean;
}) {
  const { colors, shadow } = useTheme();
  const colorFor = useCategoryColor();
  const softFor = useCategorySoft();
  const weeks = monthMatrix(month);

  return (
    <View
      style={[
        styles.card,
        shadow.card,
        { backgroundColor: colors.card, borderColor: colors.rule },
      ]}
    >
      <View style={[styles.weekdays, { borderBottomColor: colors.rule }]}>
        {WEEKDAY_INITIALS.map((initial, index) => (
          <Text
            key={index}
            style={[
              type.micro,
              styles.weekday,
              { color: index === 0 || index === 6 ? colors.hot : colors.inkFaint },
            ]}
          >
            {spacious ? ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][index] : initial}
          </Text>
        ))}
      </View>

      <View style={[styles.weeks, spacious && { gap: 5 }]}>
        {weeks.map((week, weekIndex) => (
          <View key={weekIndex} style={[styles.week, spacious && { gap: 5 }]}>
            {week.map((date) => {
              const inMonth = isSameMonth(date, month);
              const today = isToday(date);
              const isSelected = date === selected;
              const events = eventsFor(date);

              const categories = [...new Set(events.map((e) => e.category))] as EventCategory[];
              const hasPuja = categories.includes('puja');
              const hasFestival = categories.includes('religious_festival');
              const overflow = categories.length - MAX_MARKERS;

              if (spacious) {
                return (
                  <Pressable
                    key={date}
                    onPress={() => onSelect(date)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: isSelected }}
                    accessibilityLabel={`${date}, ${events.length} events`}
                    style={({ pressed }) => [
                      styles.spaciousCell,
                      {
                        backgroundColor: isSelected
                          ? colors.pujaGradStart
                          : hasPuja && inMonth
                            ? colors.hotSoft
                            : hasFestival && inMonth
                              ? colors.accentSoft
                              : colors.paperSunken,
                        borderColor: isSelected
                          ? colors.hotDeep
                          : today
                            ? colors.hot
                            : hasPuja && inMonth
                              ? `${colors.hot}40`
                              : 'transparent',
                        opacity: inMonth ? (pressed ? 0.8 : 1) : 0.38,
                      },
                    ]}
                  >
                    <View style={styles.spaciousHead}>
                      <Text
                        style={[
                          styles.spaciousDayNum,
                          {
                            color: isSelected
                              ? '#FFFDF9'
                              : today || hasPuja
                                ? colors.hot
                                : colors.ink,
                          },
                        ]}
                      >
                        {dayNumber(date)}
                      </Text>
                      {today && !isSelected ? (
                        <View style={[styles.todayDot, { backgroundColor: colors.hot }]} />
                      ) : null}
                    </View>

                    <View style={styles.pillStack}>
                      {events.slice(0, 2).map((ev) => {
                        const c = colorFor(ev.category);
                        const bg = isSelected ? 'rgba(255,255,255,0.22)' : softFor(ev.category);
                        return (
                          <View key={ev.id} style={[styles.miniEvent, { backgroundColor: bg }]}>
                            <View
                              style={[
                                styles.miniBar,
                                { backgroundColor: isSelected ? '#FBC252' : c },
                              ]}
                            />
                            <Text
                              style={[
                                styles.miniText,
                                { color: isSelected ? '#FFFDF9' : c },
                              ]}
                              numberOfLines={1}
                            >
                              {shortTitle(ev.title)}
                            </Text>
                          </View>
                        );
                      })}
                      {events.length > 2 ? (
                        <Text
                          style={[
                            styles.moreText,
                            { color: isSelected ? 'rgba(255,255,255,0.85)' : colors.inkFaint },
                          ]}
                        >
                          +{events.length - 2} more
                        </Text>
                      ) : null}
                    </View>
                  </Pressable>
                );
              }

              // Compact mobile cell — fits entire 6-row month cleanly above the fold!
              return (
                <Pressable
                  key={date}
                  onPress={() => onSelect(date)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected }}
                  accessibilityLabel={`${date}, ${events.length} events`}
                  style={({ pressed }) => [styles.cell, pressed && { opacity: 0.72 }]}
                >
                  {isSelected ? (
                    <LinearGradient
                      colors={[colors.pujaGradStart, colors.pujaGradEnd]}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={[styles.plate, styles.plateSelected]}
                    >
                      <Text style={[styles.dayText, { fontFamily: font.extrabold, color: '#FFFDF9' }]}>
                        {dayNumber(date)}
                      </Text>
                    </LinearGradient>
                  ) : (
                    <View
                      style={[
                        styles.plate,
                        today && {
                          backgroundColor: colors.hotSoft,
                          borderWidth: 1.5,
                          borderColor: colors.hot,
                        },
                        !today &&
                          hasPuja &&
                          inMonth && {
                            backgroundColor: colors.hotSoft,
                          },
                        !today &&
                          !hasPuja &&
                          hasFestival &&
                          inMonth && {
                            backgroundColor: colors.accentSoft,
                          },
                      ]}
                    >
                      <Text
                        style={[
                          styles.dayText,
                          {
                            fontFamily:
                              today || (hasPuja && inMonth) ? font.extrabold : font.semibold,
                            color: today
                              ? colors.hot
                              : !inMonth
                                ? colors.inkFaint
                                : hasPuja
                                  ? colors.hot
                                  : hasFestival
                                    ? colors.accentInk
                                    : colors.ink,
                            opacity: inMonth ? 1 : 0.38,
                          },
                        ]}
                      >
                        {dayNumber(date)}
                      </Text>
                    </View>
                  )}

                  <View style={styles.markers}>
                    {categories.slice(0, MAX_MARKERS).map((category) => (
                      <View
                        key={category}
                        style={[
                          styles.marker,
                          {
                            width: category === 'puja' ? 10 : 5,
                            backgroundColor: isSelected ? colors.hot : colorFor(category),
                            opacity: inMonth ? 1 : 0.3,
                          },
                        ]}
                      />
                    ))}
                    {overflow > 0 ? (
                      <Text style={[styles.overflow, { color: colors.inkFaint }]}>
                        +{overflow}
                      </Text>
                    ) : null}
                  </View>
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.xl,
    borderWidth: 1,
    paddingHorizontal: space.sm + 2,
    paddingTop: space.sm + 2,
    paddingBottom: space.sm + 2,
  },
  weekdays: {
    flexDirection: 'row',
    paddingBottom: 6,
    marginBottom: 4,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  weekday: {
    flex: 1,
    textAlign: 'center',
    textTransform: 'uppercase',
  },
  weeks: { gap: 1 },
  week: { flexDirection: 'row' },
  cell: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 2,
    gap: 2,
  },
  plate: {
    width: 34,
    height: 31,
    borderRadius: radius.sm + 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  plateSelected: {
    shadowColor: '#C6283B',
    shadowOpacity: 0.28,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  dayText: {
    fontSize: 13.5,
    letterSpacing: -0.2,
  },
  markers: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2.5,
    height: 5,
  },
  marker: {
    height: 3.5,
    borderRadius: radius.pill,
  },
  overflow: {
    fontFamily: font.bold,
    fontSize: 8,
    lineHeight: 9,
  },
  spaciousCell: {
    flex: 1,
    minHeight: 74,
    borderRadius: radius.md,
    borderWidth: 1.2,
    padding: 5,
    gap: 3,
  },
  spaciousHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  spaciousDayNum: {
    fontFamily: font.extrabold,
    fontSize: 13,
    letterSpacing: -0.2,
  },
  todayDot: { width: 6, height: 6, borderRadius: 3 },
  pillStack: { gap: 2.5 },
  miniEvent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: 5,
    paddingHorizontal: 4,
    paddingVertical: 2,
  },
  miniBar: { width: 3, height: 8, borderRadius: 2 },
  miniText: { fontFamily: font.bold, fontSize: 10, flexShrink: 1 },
  moreText: { fontFamily: font.semibold, fontSize: 9.5, paddingLeft: 2 },
});
