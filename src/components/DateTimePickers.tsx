import { createElement, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Chevron } from './Chevron';
import { useTheme } from '../theme/useTheme';
import { font, radius, space, type } from '../theme/tokens';
import {
  CALENDAR_MAX_DATE,
  CALENDAR_MIN_DATE,
  WEEKDAY_INITIALS,
  addMonths,
  dayNumber,
  format,
  isSameMonth,
  monthMatrix,
  startOfMonth,
} from '../lib/dates';

const TIME_SLOTS: { value: string; label: string }[] = Array.from({ length: 34 }, (_, idx) => {
  const totalMinutes = 6 * 60 + idx * 30; // 6:00 AM .. 10:30 PM
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  const value = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  const suffix = h < 12 ? 'AM' : 'PM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  const label = `${h12}:${String(m).padStart(2, '0')} ${suffix}`;
  return { value, label };
});

function formatTimeDisplay(hhmm: string): string {
  if (!/^\d{1,2}:\d{2}$/.test(hhmm)) return 'Select time';
  const [h, m] = hhmm.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return hhmm;
  const suffix = h < 12 ? 'AM' : 'PM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${suffix}`;
}

export function DatePickerField({
  value,
  onChange,
  minDate = CALENDAR_MIN_DATE,
}: {
  value: string;
  onChange: (iso: string) => void;
  minDate?: string;
}) {
  const { colors, scheme } = useTheme();
  const [open, setOpen] = useState(false);
  const [viewMonth, setViewMonth] = useState(() =>
    startOfMonth(/^\d{4}-\d{2}-\d{2}$/.test(value) ? value : CALENDAR_MIN_DATE),
  );

  if (Platform.OS === 'web') {
    return (
      <View
        style={[
          styles.webShell,
          { backgroundColor: colors.paperSunken, borderColor: colors.ruleStrong },
        ]}
      >
        {createElement('input', {
          type: 'date',
          value,
          min: minDate,
          max: CALENDAR_MAX_DATE,
          onChange: (e: { target: { value: string } }) => {
            if (e.target.value) onChange(e.target.value);
          },
          style: {
            width: '100%',
            border: 'none',
            outline: 'none',
            backgroundColor: 'transparent',
            color: colors.ink,
            fontFamily: font.semibold,
            fontSize: 15,
            padding: '10px 12px',
            colorScheme: scheme,
            cursor: 'pointer',
            boxSizing: 'border-box',
          },
        })}
      </View>
    );
  }

  // Mobile (iOS / Android): sleek inline calendar popover
  const weeks = monthMatrix(viewMonth);
  const label = /^\d{4}-\d{2}-\d{2}$/.test(value) ? format(value, 'EEE, d MMMM yyyy') : 'Select date';

  return (
    <View style={styles.nativeWrap}>
      <Pressable
        onPress={() => setOpen((o) => !o)}
        style={[
          styles.trigger,
          { backgroundColor: colors.paperSunken, borderColor: colors.ruleStrong },
        ]}
      >
        <Text style={[type.bodyStrong, { color: colors.ink }]}>{label}</Text>
        <Text style={[type.caption, { color: colors.accentInk, fontFamily: font.bold }]}>
          {open ? 'Done' : 'Change'}
        </Text>
      </Pressable>

      {open ? (
        <View
          style={[
            styles.popover,
            { backgroundColor: colors.card, borderColor: colors.ruleStrong },
          ]}
        >
          <View style={styles.calHead}>
            <Pressable
              onPress={() => setViewMonth((m) => addMonths(m, -1))}
              hitSlop={8}
              style={styles.calArrow}
            >
              <Chevron direction="left" color={colors.ink} size={8} weight={2} />
            </Pressable>
            <Text style={[type.bodyStrong, { color: colors.ink }]}>
              {format(viewMonth, 'MMMM yyyy')}
            </Text>
            <Pressable
              onPress={() => setViewMonth((m) => addMonths(m, 1))}
              hitSlop={8}
              style={styles.calArrow}
            >
              <Chevron direction="right" color={colors.ink} size={8} weight={2} />
            </Pressable>
          </View>

          <View style={styles.weekRow}>
            {WEEKDAY_INITIALS.map((d, idx) => (
              <Text
                key={idx}
                style={[type.micro, styles.dayLabel, { color: colors.inkFaint }]}
              >
                {d}
              </Text>
            ))}
          </View>

          {weeks.map((week, wi) => (
            <View key={wi} style={styles.weekRow}>
              {week.map((date) => {
                const inMonth = isSameMonth(date, viewMonth);
                const selected = date === value;
                return (
                  <Pressable
                    key={date}
                    onPress={() => {
                      onChange(date);
                      setOpen(false);
                    }}
                    style={[
                      styles.dayCell,
                      selected && { backgroundColor: colors.ink },
                    ]}
                  >
                    <Text
                      style={[
                        styles.dayNum,
                        {
                          color: selected
                            ? colors.paper
                            : inMonth
                              ? colors.ink
                              : colors.inkFaint,
                          opacity: inMonth ? 1 : 0.4,
                        },
                      ]}
                    >
                      {dayNumber(date)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

export function TimePickerField({
  value,
  onChange,
}: {
  value: string;
  onChange: (hhmm: string) => void;
}) {
  const { colors, scheme } = useTheme();
  const [open, setOpen] = useState(false);

  if (Platform.OS === 'web') {
    return (
      <View
        style={[
          styles.webShell,
          { backgroundColor: colors.paperSunken, borderColor: colors.ruleStrong },
        ]}
      >
        {createElement('input', {
          type: 'time',
          value,
          step: 300,
          onChange: (e: { target: { value: string } }) => onChange(e.target.value),
          style: {
            width: '100%',
            border: 'none',
            outline: 'none',
            backgroundColor: 'transparent',
            color: colors.ink,
            fontFamily: font.semibold,
            fontSize: 15,
            padding: '10px 12px',
            colorScheme: scheme,
            cursor: 'pointer',
            boxSizing: 'border-box',
          },
        })}
      </View>
    );
  }

  // Mobile (iOS / Android): compact 30-min slot picker
  return (
    <View style={styles.nativeWrap}>
      <Pressable
        onPress={() => setOpen((o) => !o)}
        style={[
          styles.trigger,
          { backgroundColor: colors.paperSunken, borderColor: colors.ruleStrong },
        ]}
      >
        <Text style={[type.bodyStrong, { color: colors.ink }]}>{formatTimeDisplay(value)}</Text>
        <Text style={[type.caption, { color: colors.accentInk, fontFamily: font.bold }]}>
          {open ? 'Done' : 'Pick'}
        </Text>
      </Pressable>

      {open ? (
        <View
          style={[
            styles.popover,
            { backgroundColor: colors.card, borderColor: colors.ruleStrong, maxHeight: 200 },
          ]}
        >
          <ScrollView nestedScrollEnabled showsVerticalScrollIndicator={false}>
            <View style={styles.slotGrid}>
              {TIME_SLOTS.map((slot) => {
                const selected = slot.value === value;
                return (
                  <Pressable
                    key={slot.value}
                    onPress={() => {
                      onChange(slot.value);
                      setOpen(false);
                    }}
                    style={[
                      styles.slotChip,
                      {
                        backgroundColor: selected ? colors.ink : colors.paperSunken,
                        borderColor: selected ? colors.ink : colors.rule,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.slotText,
                        { color: selected ? colors.paper : colors.ink },
                      ]}
                    >
                      {slot.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </ScrollView>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  webShell: {
    width: '100%',
    borderWidth: 1,
    borderRadius: radius.md,
    overflow: 'hidden',
  },
  nativeWrap: { gap: space.sm },
  trigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    paddingVertical: 11,
  },
  popover: {
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: space.md,
    gap: space.sm,
  },
  calHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: space.xs,
  },
  calArrow: {
    padding: 6,
  },
  weekRow: {
    flexDirection: 'row',
  },
  dayLabel: {
    flex: 1,
    textAlign: 'center',
  },
  dayCell: {
    flex: 1,
    height: 34,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayNum: {
    fontFamily: font.semibold,
    fontSize: 13.5,
  },
  slotGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space.xs + 2,
  },
  slotChip: {
    paddingHorizontal: space.md,
    paddingVertical: 7,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  slotText: {
    fontFamily: font.semibold,
    fontSize: 12.5,
  },
});
