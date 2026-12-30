import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Image } from 'expo-image';
import {
  Masthead,
  MastheadBack,
  MastheadThemeToggle,
} from '../../src/components/Masthead';
import { DayInspector } from '../../src/components/DayInspector';
import { AppBackdrop, ScreenColumn } from '../../src/components/ScreenShell';
import { usePhotoLightbox } from '../../src/components/PhotoLightbox';
import { useCalendarData } from '../../src/data/events';
import { photoForDay } from '../../src/theme/mastheads';
import { useTheme } from '../../src/theme/useTheme';
import { radius, space, type } from '../../src/theme/tokens';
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
  const { eventsOn, location } = useCalendarData();
  const { openPhoto } = usePhotoLightbox();
  const { colors, shadow } = useTheme();
  const router = useRouter();

  const events = eventsOn(date);
  const relative = relativeLabel(date, todayIso());
  const dayPhoto = photoForDay(events, date);
  const isPujaDay = events.some((e) => e.category === 'puja');
  const landscape = dayPhoto.aspect >= 1;

  const photograph = (
    <Pressable
      onPress={() => openPhoto(dayPhoto)}
      accessibilityRole="button"
      accessibilityLabel={`Open full-screen photograph: ${dayPhoto.title}`}
      style={({ pressed }) => [
        styles.photoCard,
        shadow.card,
        { backgroundColor: colors.card, borderColor: colors.rule },
        pressed && { opacity: 0.92 },
      ]}
    >
      {/* Always whole: the frame takes the photograph's own shape. */}
      <Image
        source={dayPhoto.source}
        style={[
          styles.photo,
          { aspectRatio: dayPhoto.aspect },
          landscape ? { width: '100%' } : { height: 330 },
        ]}
        contentFit="contain"
        transition={220}
        cachePolicy="memory-disk"
      />
      <View style={styles.photoCopy}>
        <Text style={[type.bodyStrong, styles.centred, { color: colors.ink }]}>
          {dayPhoto.title}
        </Text>
        <Text style={[type.caption, styles.centred, { color: colors.inkSoft }]}>
          {dayPhoto.caption}
        </Text>
      </View>
    </Pressable>
  );

  return (
    <AppBackdrop>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Masthead
          date={date}
          photo={dayPhoto}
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
        />

        <ScreenColumn style={styles.body}>
          {isPujaDay ? photograph : null}

          <DayInspector
            date={date}
            events={events}
            onSelectDate={(next) => router.replace(`/day/${next}`)}
          />

          {isPujaDay ? null : photograph}
        </ScreenColumn>
      </ScrollView>
    </AppBackdrop>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: space.xxl + 16 },
  body: { paddingHorizontal: space.md, paddingTop: space.md, gap: space.md },
  photoCard: {
    borderRadius: radius.xl,
    borderWidth: 1,
    padding: space.sm + 2,
    gap: space.sm + 2,
    alignItems: 'center',
  },
  photo: { borderRadius: radius.md },
  photoCopy: { gap: 1, paddingBottom: 2 },
  centred: { textAlign: 'center' },
});
