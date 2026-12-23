import { View, Text, Pressable, ScrollView, StyleSheet } from 'react-native';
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
const YEARS = CALENDAR_YEARS;

/**
 * Interactive 1-tap year & month bar so users can jump straight to any month
 * (e.g. Oct 2027 Navaratri) instead of clicking arrows repeatedly.
 */
export function MonthStrip({
  month,
  onSelectMonth,
}: {
  month: IsoDate;
  onSelectMonth: (nextMonth: IsoDate) => void;
}) {
  const { colors } = useTheme();
  const currentYear = Number(month.slice(0, 4));
  const currentMonthIdx = Number(month.slice(5, 7)) - 1;

  return (
    <View style={stripStyles.wrap}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={stripStyles.row}
      >
        {/* Year selector pills */}
        <View style={[stripStyles.yearGroup, { backgroundColor: colors.paperSunken }]}>
          {YEARS.map((y) => {
            const active = y === currentYear;
            return (
              <Pressable
                key={y}
                onPress={() =>
                  onSelectMonth(`${y}-${String(currentMonthIdx + 1).padStart(2, '0')}-01`)
                }
                style={[
                  stripStyles.yearPill,
                  active && { backgroundColor: colors.ink },
                ]}
              >
                <Text
                  style={[
                    stripStyles.yearText,
                    { color: active ? colors.paper : colors.inkSoft },
                  ]}
                >
                  {y}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={[stripStyles.sep, { backgroundColor: colors.ruleStrong }]} />

        {/* Month pills */}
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
                  borderColor: active ? `${colors.accent}45` : 'transparent',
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
  wrap: { paddingBottom: space.xs },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 2,
  },
  yearGroup: {
    flexDirection: 'row',
    borderRadius: radius.pill,
    padding: 3,
    gap: 2,
  },
  yearPill: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: radius.pill,
  },
  yearText: {
    fontFamily: font.bold,
    fontSize: 11.5,
  },
  sep: {
    width: 1,
    height: 18,
    marginHorizontal: 4,
  },
  monthPill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  monthText: {
    fontSize: 12.5,
  },
});

/** Short pill label rendered directly inside desktop calendar cells. */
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
  /** Desktop mode renders inline colored event pills inside each day cell. */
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
              { color: index === 0 || index === 6 ? colors.accentInk : colors.inkFaint },
            ]}
          >
            {spacious ? ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][index] : initial}
          </Text>
        ))}
      </View>

      <View style={[styles.weeks, spacious && { gap: 6 }]}>
        {weeks.map((week, weekIndex) => (
          <View key={weekIndex} style={[styles.week, spacious && { gap: 6 }]}>
            {week.map((date) => {
              const inMonth = isSameMonth(date, month);
              const today = isToday(date);
              const isSelected = date === selected;
              const events = eventsFor(date);

              const categories = [...new Set(events.map((e) => e.category))] as EventCategory[];
              const hasPuja = categories.includes('puja');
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
                          ? colors.ink
                          : hasPuja && inMonth
                            ? colors.hotSoft
                            : today
                              ? colors.accentSoft
                              : colors.paperSunken,
                        borderColor: isSelected
                          ? colors.ink
                          : today
                            ? colors.hot
                            : hasPuja && inMonth
                              ? `${colors.hot}35`
                              : 'transparent',
                        opacity: inMonth ? (pressed ? 0.8 : 1) : 0.42,
                      },
                    ]}
                  >
                    <View style={styles.spaciousHead}>
                      <Text
                        style={[
                          styles.spaciousDayNum,
                          {
                            color: isSelected
                              ? colors.paper
                              : today
                                ? colors.hot
                                : hasPuja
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
                        const bg = isSelected ? 'rgba(255,255,255,0.16)' : softFor(ev.category);
                        return (
                          <View key={ev.id} style={[styles.miniEvent, { backgroundColor: bg }]}>
                            <View style={[styles.miniBar, { backgroundColor: c }]} />
                            <Text
                              style={[
                                styles.miniText,
                                { color: isSelected ? colors.paper : c },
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
                            { color: isSelected ? 'rgba(255,255,255,0.7)' : colors.inkFaint },
                          ]}
                        >
                          +{events.length - 2} more
                        </Text>
                      ) : null}
                    </View>
                  </Pressable>
                );
              }

              return (
                <Pressable
                  key={date}
                  onPress={() => onSelect(date)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected }}
                  accessibilityLabel={`${date}, ${events.length} events`}
                  style={({ pressed }) => [styles.cell, pressed && { opacity: 0.72 }]}
                >
                  <View
                    style={[
                      styles.plate,
                      isSelected && [styles.plateSelected, { backgroundColor: colors.ink }],
                      !isSelected &&
                        today && {
                          backgroundColor: colors.hotSoft,
                          borderWidth: 1.5,
                          borderColor: colors.hot,
                        },
                      !isSelected &&
                        !today &&
                        hasPuja &&
                        inMonth && {
                          backgroundColor: colors.hotSoft,
                        },
                    ]}
                  >
                    <Text
                      style={[
                        styles.dayText,
                        {
                          fontFamily:
                            today || isSelected || (hasPuja && inMonth)
                              ? font.extrabold
                              : font.semibold,
                          color: isSelected
                            ? colors.paper
                            : today
                              ? colors.hot
                              : !inMonth
                                ? colors.inkFaint
                                : hasPuja
                                  ? colors.hot
                                  : colors.ink,
                          opacity: inMonth ? 1 : 0.42,
                        },
                      ]}
                    >
                      {dayNumber(date)}
                    </Text>
                  </View>

                  <View style={styles.markers}>
                    {categories.slice(0, MAX_MARKERS).map((category) => (
                      <View
                        key={category}
                        style={[
                          styles.marker,
                          {
                            width: category === 'puja' ? 11 : 5,
                            backgroundColor: isSelected ? colors.accent : colorFor(category),
                            opacity: inMonth ? 1 : 0.35,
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
    paddingHorizontal: space.sm + 4,
    paddingTop: space.md,
    paddingBottom: space.md,
  },
  weekdays: {
    flexDirection: 'row',
    paddingBottom: space.sm + 2,
    marginBottom: space.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  weekday: {
    flex: 1,
    textAlign: 'center',
    textTransform: 'uppercase',
  },
  weeks: { gap: 4 },
  week: { flexDirection: 'row' },
  cell: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 3,
    gap: 4,
  },
  plate: {
    width: 38,
    height: 36,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  plateSelected: {
    shadowColor: '#171219',
    shadowOpacity: 0.2,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  dayText: {
    fontSize: 14.5,
    letterSpacing: -0.2,
  },
  markers: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    height: 6,
  },
  marker: {
    height: 4,
    borderRadius: radius.pill,
  },
  overflow: {
    fontFamily: font.bold,
    fontSize: 8.5,
    lineHeight: 9,
  },
  // Desktop spacious cell styles
  spaciousCell: {
    flex: 1,
    minHeight: 82,
    borderRadius: radius.md,
    borderWidth: 1.2,
    padding: 6,
    gap: 4,
  },
  spaciousHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  spaciousDayNum: {
    fontFamily: font.extrabold,
    fontSize: 13.5,
    letterSpacing: -0.2,
  },
  todayDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  pillStack: {
    gap: 3,
  },
  miniEvent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: 5,
    paddingHorizontal: 4,
    paddingVertical: 2,
  },
  miniBar: {
    width: 3,
    height: 8,
    borderRadius: 2,
  },
  miniText: {
    fontFamily: font.bold,
    fontSize: 10,
    flexShrink: 1,
  },
  moreText: {
    fontFamily: font.semibold,
    fontSize: 9.5,
    paddingLeft: 2,
  },
});
