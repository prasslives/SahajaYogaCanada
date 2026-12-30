import { useState } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import type { CalendarEvent } from '../domain/types';
import { useTheme, useCategoryColor, useCategorySoft } from '../theme/useTheme';
import { photoForEvent } from '../theme/mastheads';
import { categoryLabel, font, radius, space, type } from '../theme/tokens';
import { CategoryGlyph } from './Glyph';
import { Chevron } from './Chevron';

function clockLabel(event: CalendarEvent): string | null {
  if (event.allDay || !event.startTime) return null;
  const [hours, minutes] = event.startTime.split(':').map(Number);
  if (Number.isNaN(hours) || Number.isNaN(minutes)) return null;
  const suffix = hours < 12 ? 'am' : 'pm';
  const hour = hours % 12 === 0 ? 12 : hours % 12;
  const start =
    minutes === 0 ? `${hour}${suffix}` : `${hour}:${String(minutes).padStart(2, '0')}${suffix}`;
  return event.venueName ? `${start} · ${event.venueName}` : start;
}

function MoonOrb({ id, accent }: { id: string; accent: string }) {
  const isFull = id.includes(':purnima:');
  const isNew = id.includes(':amavasya:');

  if (isFull) {
    return (
      <View style={[orbStyles.ring, { borderColor: '#F5B942' }]}>
        <View style={[orbStyles.full, { backgroundColor: '#F7C96B' }]} />
      </View>
    );
  }
  if (isNew) {
    return (
      <View style={[orbStyles.ring, { borderColor: accent }]}>
        <View style={orbStyles.newMoon} />
      </View>
    );
  }
  return (
    <View style={[orbStyles.ring, { borderColor: accent }]}>
      <View style={[orbStyles.halfLeft, { backgroundColor: accent }]} />
    </View>
  );
}

const orbStyles = StyleSheet.create({
  ring: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  full: { width: 13, height: 13, borderRadius: 7 },
  newMoon: { width: 11, height: 11, borderRadius: 6, backgroundColor: '#222640' },
  halfLeft: { position: 'absolute', left: 0, top: 0, bottom: 0, width: '50%' },
});

export function EventRow({
  event,
  onPress,
  showDate,
}: {
  event: CalendarEvent;
  onPress?: () => void;
  showDate?: string;
}) {
  const { colors, shadow } = useTheme();
  const colorFor = useCategoryColor();
  const softFor = useCategorySoft();
  const accent = colorFor(event.category);
  const soft = softFor(event.category);
  const clock = clockLabel(event);
  // Offline, or if the picture has moved, fall back to what ships with the app.
  const [failedImage, setFailedImage] = useState<string | null>(null);

  const isPuja = event.category === 'puja';
  const isEclipse = event.feed === 'eclipses';
  const isMoon = event.feed === 'moon-phases' || event.feed === 'moon-tithis';
  const isNavaratri = event.id.includes('navaratri:');

  if (isEclipse) {
    return (
      <Pressable
        onPress={onPress}
        disabled={!onPress}
        accessibilityRole={onPress ? 'button' : undefined}
        style={({ pressed }) => [
          styles.cosmicWrap,
          shadow.card,
          pressed && { opacity: 0.9, transform: [{ scale: 0.992 }] },
        ]}
      >
        <LinearGradient
          colors={[colors.cosmicStart, colors.cosmicEnd]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.cosmicCard}
        >
          <View style={styles.cosmicOrb}>
            <View style={styles.cosmicRing} />
            <View style={styles.cosmicCore} />
          </View>
          <View style={styles.body}>
            <View style={styles.head}>
              <View style={styles.cosmicPill}>
                <Text style={[type.micro, { color: '#FBC252', textTransform: 'uppercase' }]}>
                  Eclipse
                </Text>
              </View>
              {showDate ? (
                <Text style={[type.micro, styles.date, { color: 'rgba(255,255,255,0.65)' }]}>
                  {showDate}
                </Text>
              ) : null}
            </View>
            <Text style={[type.heading, { color: '#FFFDF9' }]} numberOfLines={1}>
              {event.title}
            </Text>
            {event.subtitle ? (
              <Text style={[type.caption, { color: 'rgba(255,251,245,0.78)' }]} numberOfLines={1}>
                {event.subtitle}
              </Text>
            ) : null}
          </View>
          {onPress ? (
            <Chevron direction="right" color="rgba(255,255,255,0.65)" size={8} weight={1.8} />
          ) : null}
        </LinearGradient>
      </Pressable>
    );
  }

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      style={({ pressed }) => [
        styles.card,
        shadow.subtle,
        {
          backgroundColor: colors.card,
          borderColor: isPuja ? `${accent}44` : isNavaratri ? `${accent}3A` : colors.rule,
        },
        pressed && { backgroundColor: colors.cardSunken, transform: [{ scale: 0.992 }] },
      ]}
    >
      {/* Colored left accent strip on every event card for rich visual vibrancy */}
      <LinearGradient
        colors={
          isPuja
            ? [colors.pujaGradStart, colors.pujaGradEnd]
            : isNavaratri
              ? [colors.festivalGradStart, colors.festivalGradEnd]
              : [accent, accent]
        }
        style={styles.accentBar}
      />

      {event.imageUrl && event.imageUrl !== failedImage ? (
        <View style={[styles.artworkWrap, { backgroundColor: soft }]}>
          <Image
            source={{ uri: event.imageUrl }}
            onError={() => setFailedImage(event.imageUrl ?? null)}
            style={styles.artwork}
            contentFit="cover"
            transition={200}
            cachePolicy="memory-disk"
          />
        </View>
      ) : isPuja ? (
        (() => {
          const pujaPhoto = photoForEvent(event);
          return (
            <View style={[styles.pujaPhotoWrap, { backgroundColor: pujaPhoto.tint }]}>
              <Image
                source={pujaPhoto.source}
                style={styles.artwork}
                contentFit="cover"
                contentPosition={pujaPhoto.position}
                transition={180}
                cachePolicy="memory-disk"
              />
            </View>
          );
        })()
      ) : (
        <View style={[styles.medallion, { backgroundColor: soft }]}>
          {isMoon ? (
            <MoonOrb id={event.id} accent={accent} />
          ) : (
            <CategoryGlyph category={event.category} color={accent} size={16} />
          )}
        </View>
      )}

      <View style={styles.body}>
        <View style={styles.head}>
          <View style={[styles.pill, { backgroundColor: soft }]}>
            <Text style={[type.micro, styles.category, { color: accent }]} numberOfLines={1}>
              {isPuja && event.source === 'cabella'
                ? 'International Puja'
                : isPuja
                  ? 'Canadian Puja'
                  : categoryLabel[event.category]}
            </Text>
          </View>
          {showDate ? (
            <Text style={[type.micro, styles.date, { color: colors.inkFaint }]}>{showDate}</Text>
          ) : null}
        </View>

        <Text style={[type.heading, { color: colors.ink }]} numberOfLines={2}>
          {event.title}
        </Text>

        {event.subtitle ? (
          <Text
            style={[
              type.caption,
              {
                color: isNavaratri ? colors.accentInk : colors.inkSoft,
                fontFamily: isNavaratri ? font.semibold : font.medium,
              },
            ]}
            numberOfLines={1}
          >
            {event.subtitle}
          </Text>
        ) : null}

        {clock ? (
          <Text style={[type.caption, { color: colors.accentInk }]} numberOfLines={1}>
            {clock}
          </Text>
        ) : null}
      </View>

      {onPress ? (
        <View style={styles.chevron}>
          <Chevron direction="right" color={colors.inkFaint} size={7.5} weight={1.8} />
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md - 2,
    borderRadius: radius.lg,
    borderWidth: 1,
    paddingVertical: 10,
    paddingLeft: 14,
    paddingRight: space.md,
    overflow: 'hidden',
  },
  accentBar: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 4,
  },
  artworkWrap: {
    width: 42,
    height: 42,
    borderRadius: radius.sm + 2,
    overflow: 'hidden',
  },
  pujaPhotoWrap: {
    width: 42,
    height: 42,
    borderRadius: radius.sm + 2,
    overflow: 'hidden',
    borderWidth: 1.25,
    borderColor: 'rgba(218, 154, 48, 0.72)',
  },
  artwork: { width: '100%', height: '100%' },
  medallion: {
    width: 38,
    height: 38,
    borderRadius: radius.sm + 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: { flex: 1, minWidth: 0, gap: 2 },
  head: { flexDirection: 'row', alignItems: 'center', gap: space.xs + 2 },
  pill: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: radius.pill },
  category: { textTransform: 'uppercase', letterSpacing: 0.8, fontSize: 9.5 },
  date: { textTransform: 'uppercase', marginLeft: 'auto' },
  chevron: { paddingLeft: 2, opacity: 0.6 },
  cosmicWrap: { borderRadius: radius.lg, overflow: 'hidden' },
  cosmicCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md - 2,
    paddingVertical: 10,
    paddingHorizontal: space.md,
  },
  cosmicOrb: {
    width: 38,
    height: 38,
    borderRadius: radius.sm + 2,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cosmicRing: {
    position: 'absolute',
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: '#FBC252',
  },
  cosmicCore: {
    width: 15,
    height: 15,
    borderRadius: 8,
    backgroundColor: '#1D2F59',
    transform: [{ translateX: 2 }],
  },
  cosmicPill: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(251, 194, 82, 0.18)',
  },
});
