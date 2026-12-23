import { ScrollView, StyleSheet } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  Masthead,
  MastheadBack,
  MastheadThemeToggle,
} from '../../src/components/Masthead';
import { DayInspector } from '../../src/components/DayInspector';
import { ScreenColumn } from '../../src/components/ScreenShell';
import { useCalendarData } from '../../src/data/events';
import { useTheme } from '../../src/theme/useTheme';
import { space } from '../../src/theme/tokens';
import {
  CALENDAR_MAX_DATE,
  CALENDAR_MIN_DATE,
  addDays,
  format,
  relativeLabel,
  todayIso,
} from '../../src/lib/dates';

export default function DayScreen() {
  const { date } = useLocalSearchParams<{ date: string }>();
  const { colors } = useTheme();
  const { eventsOn, location } = useCalendarData();
  const router = useRouter();

  const events = eventsOn(date);
  const relative = relativeLabel(date, todayIso());

  return (
    <ScrollView
      style={{ backgroundColor: colors.paper }}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <Masthead
        date={date}
        eyebrow={relative || format(date, 'EEEE')}
        title={format(date, 'd MMMM')}
        meta={`${format(date, 'EEEE · yyyy')} · ${location.name}`}
        leading={
          <MastheadBack
            onPress={() => {
              if (router.canGoBack()) router.back();
              else router.replace('/(tabs)');
            }}
          />
        }
        action={<MastheadThemeToggle />}
        onPrev={() => {
          const prev = addDays(date, -1);
          if (prev >= CALENDAR_MIN_DATE) router.replace(`/day/${prev}`);
        }}
        onNext={() => {
          const next = addDays(date, 1);
          if (next <= CALENDAR_MAX_DATE) router.replace(`/day/${next}`);
        }}
        height={186}
      />

      <ScreenColumn style={styles.body}>
        <DayInspector
          date={date}
          events={events}
          onSelectDate={(next) => router.replace(`/day/${next}`)}
        />
      </ScreenColumn>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: space.xxl + 16 },
  body: { paddingHorizontal: space.md, paddingTop: space.lg },
});
