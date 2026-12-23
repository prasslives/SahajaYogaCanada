import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import type { CalendarEvent } from '../domain/types';
import { useTheme, useCategoryColor, useCategorySoft } from '../theme/useTheme';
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

/** Visual moon-phase orb for Purnima, Amavasya, Saptami, and Navami. */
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
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  full: { width: 15, height: 15, borderRadius: 8 },
  newMoon: { width: 13, height: 13, borderRadius: 7, backgroundColor: '#222640' },
  halfLeft: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: '50%',
  },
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

  const isPuja = event.category === 'puja';
  const isEclipse = event.feed === 'eclipses';
  const isMoon = event.feed === 'moon-phases' || event.feed === 'moon-tithis';
  const isNavaratri = event.id.includes('navaratri:');

  // Eclipses get a signature cosmic indigo-gradient card directly in the list.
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
                <Text style={[type.micro, { color: '#F7C96B', textTransform: 'uppercase' }]}>
                  Eclipse
                </Text>
              </View>
              {showDate ? (
                <Text style={[type.micro, styles.date, { color: 'rgba(255,255,255,0.65)' }]}>
                  {showDate}
                </Text>
              ) : null}
            </View>
            <Text style={[type.heading, { color: '#FFFBF5' }]} numberOfLines={2}>
              {event.title}
            </Text>
            {event.subtitle ? (
              <Text style={[type.caption, { color: 'rgba(255,251,245,0.75)' }]} numberOfLines={1}>
                {event.subtitle}
              </Text>
            ) : null}
          </View>
          {onPress ? <Chevron direction="right" color="rgba(255,255,255,0.6)" size={8} weight={1.8} /> : null}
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
        shadow.card,
        {
          backgroundColor: colors.card,
          borderColor: isPuja ? `${accent}42` : isNavaratri ? `${accent}36` : colors.rule,
        },
        pressed && { backgroundColor: colors.cardSunken, transform: [{ scale: 0.992 }] },
      ]}
    >
      {/* Left accent strip for sacred Pujas and Navaratri nights */}
      {isPuja || isNavaratri ? (
        <LinearGradient
          colors={
            isPuja
              ? [colors.pujaGradStart, colors.pujaGradEnd]
              : [colors.festivalGradStart, colors.festivalGradEnd]
          }
          style={styles.accentBar}
        />
      ) : null}

      {/* Artwork thumbnail for Pujas or local events with flyers, lunar orb for Moon days, or tinted glyph */}
      {event.imageUrl ? (
        <View style={[styles.artworkWrap, { backgroundColor: soft }]}>
          <Image
            source={{ uri: event.imageUrl }}
            style={styles.artwork}
            contentFit="cover"
            transition={220}
            cachePolicy="memory-disk"
          />
        </View>
      ) : isPuja ? (
        <LinearGradient
          colors={[colors.pujaGradStart, colors.pujaGradEnd]}
          style={styles.medallion}
        >
          <CategoryGlyph category="puja" color="#FFFBF5" size={18} />
        </LinearGradient>
      ) : (
        <View style={[styles.medallion, { backgroundColor: soft }]}>
          {isMoon ? (
            <MoonOrb id={event.id} accent={accent} />
          ) : (
            <CategoryGlyph category={event.category} color={accent} size={17} />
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
            numberOfLines={2}
          >
            {event.subtitle}
          </Text>
        ) : null}

        {clock ? (
          <Text style={[type.caption, styles.clock, { color: colors.accentInk }]} numberOfLines={1}>
            {clock}
          </Text>
        ) : null}
      </View>

      {onPress ? (
        <View style={styles.chevron}>
          <Chevron direction="right" color={colors.inkFaint} size={8} weight={1.8} />
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    borderRadius: radius.lg + 2,
    borderWidth: 1,
    paddingVertical: space.md + 2,
    paddingHorizontal: space.md + 2,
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
    width: 48,
    height: 48,
    borderRadius: radius.md,
    overflow: 'hidden',
  },
  artwork: {
    width: '100%',
    height: '100%',
  },
  medallion: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    flex: 1,
    gap: 3,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    marginBottom: 2,
  },
  pill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  category: {
    textTransform: 'uppercase',
    letterSpacing: 0.9,
  },
  date: {
    textTransform: 'uppercase',
    marginLeft: 'auto',
  },
  clock: {
    marginTop: 2,
  },
  chevron: {
    paddingLeft: 4,
    opacity: 0.65,
  },
  cosmicWrap: {
    borderRadius: radius.lg + 2,
    overflow: 'hidden',
  },
  cosmicCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingVertical: space.md + 2,
    paddingHorizontal: space.md + 2,
  },
  cosmicOrb: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: 'rgba(255, 255, 255, 0.10)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cosmicRing: {
    position: 'absolute',
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#F7C96B',
  },
  cosmicCore: {
    width: 17,
    height: 17,
    borderRadius: 9,
    backgroundColor: '#1A1E3D',
    transform: [{ translateX: 2 }],
  },
  cosmicPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(247, 201, 107, 0.16)',
  },
});
