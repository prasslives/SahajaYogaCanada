import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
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
import { font, radius, space, type } from '../../src/theme/tokens';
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
  const { shadow } = useTheme();
  const router = useRouter();

  const events = eventsOn(date);
  const relative = relativeLabel(date, todayIso());
  const dayPhoto = photoForDay(events, date);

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
          {/* Featured Darshan Photograph Card — matched to today's Puja or month */}
          <Pressable
            onPress={() => openPhoto(dayPhoto)}
            accessibilityRole="button"
            accessibilityLabel={`Open full-screen photograph: ${dayPhoto.title}`}
            style={({ pressed }) => [
              styles.darshanCard,
              shadow.card,
              { backgroundColor: dayPhoto.tint },
              pressed && { opacity: 0.92, transform: [{ scale: 0.994 }] },
            ]}
          >
            <Image
              source={dayPhoto.source}
              style={StyleSheet.absoluteFill}
              contentFit="cover"
              contentPosition={dayPhoto.position}
              transition={220}
              cachePolicy="memory-disk"
            />
            <LinearGradient
              colors={['transparent', 'rgba(26, 9, 14, 0.14)', 'rgba(26, 9, 14, 0.82)']}
              locations={[0, 0.55, 1]}
              style={StyleSheet.absoluteFill}
              pointerEvents="none"
            />
            <View style={styles.darshanFooter}>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={styles.darshanTitle} numberOfLines={1}>
                  {dayPhoto.title}
                </Text>
                <Text style={styles.darshanSub} numberOfLines={1}>
                  {dayPhoto.caption}
                </Text>
              </View>
              <View style={styles.darshanPill}>
                <Text style={[type.micro, styles.darshanPillText]}>Full Photo</Text>
              </View>
            </View>
          </Pressable>

          <DayInspector
            date={date}
            events={events}
            onSelectDate={(next) => router.replace(`/day/${next}`)}
          />
        </ScreenColumn>
      </ScrollView>
    </AppBackdrop>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: space.xxl + 16 },
  body: { paddingHorizontal: space.md, paddingTop: space.md, gap: space.md },
  darshanCard: {
    height: 196,
    borderRadius: radius.xl,
    overflow: 'hidden',
    justifyContent: 'flex-end',
    borderWidth: 1,
    borderColor: 'rgba(251, 194, 82, 0.36)',
  },
  darshanFooter: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: space.sm,
    paddingHorizontal: space.md,
    paddingVertical: space.sm + 4,
  },
  darshanTitle: {
    color: '#FFFDF9',
    fontFamily: font.extrabold,
    fontSize: 15,
    letterSpacing: -0.2,
  },
  darshanSub: {
    color: 'rgba(255, 244, 228, 0.8)',
    fontFamily: font.medium,
    fontSize: 11.5,
  },
  darshanPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255, 240, 218, 0.2)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(251, 194, 82, 0.5)',
  },
  darshanPillText: {
    color: '#FFFDF9',
    textTransform: 'uppercase',
    fontSize: 9.5,
  },
});
