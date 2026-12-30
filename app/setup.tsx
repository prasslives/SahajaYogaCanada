import { useMemo } from 'react';
import { View, Text, Pressable, ScrollView, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Masthead,
  MastheadBack,
  MastheadThemeToggle,
} from '../src/components/Masthead';
import { AppBackdrop, ScreenColumn } from '../src/components/ScreenShell';
import { TogglePill } from '../src/components/TogglePill';
import { usePhotoLightbox } from '../src/components/PhotoLightbox';
import { CategoryGlyph } from '../src/components/Glyph';
import { Chevron } from '../src/components/Chevron';
import {
  FEEDS,
  FEED_GROUPS,
  feedsInGroup,
  type Feed,
} from '../src/domain/feeds';
import type { FeedId } from '../src/domain/types';
import { usePreferences, type ThemeChoice } from '../src/state/preferences';
import { useAuth } from '../src/state/auth';
import { PANCHANG_LOCATIONS } from '../src/lib/panchang';
import { useCalendarData } from '../src/data/events';
import { useTheme, useCategoryColor, useCategorySoft } from '../src/theme/useTheme';
import { GALLERY_PHOTOS, photoForScreen } from '../src/theme/mastheads';
import { font, radius, space, type } from '../src/theme/tokens';
import { addDays, todayIso } from '../src/lib/dates';

const PREVIEW_DAYS = 365;

const PRESETS: { id: string; label: string; feeds: FeedId[] }[] = [
  { id: 'pujas', label: 'Pujas only', feeds: ['sahaja-pujas', 'sahaja-local'] },
  {
    id: 'festivals',
    label: 'Pujas & Festivals',
    feeds: FEEDS.filter((f) => f.group !== 'sky').map((f) => f.id),
  },
  { id: 'all', label: 'Everything', feeds: FEEDS.map((f) => f.id) },
];

const APPEARANCE_OPTIONS: { id: ThemeChoice; label: string }[] = [
  { id: 'light', label: 'Lotus Silk' },
  { id: 'dark', label: 'Midnight' },
  { id: 'system', label: 'Auto' },
];

export default function SetupScreen() {
  const {
    enabled,
    isOn,
    toggle,
    setEnabled,
    configured,
    markConfigured,
    themeChoice,
    setThemeChoice,
    locationId,
    setLocationId,
    showRagas,
    setShowRagas,
  } = usePreferences();
  const { events: allEvents, location } = useCalendarData();
  const { openPhoto, openGallery } = usePhotoLightbox();
  const auth = useAuth();
  const { colors, shadow } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const today = todayIso();

  const { total, countsByFeed } = useMemo(() => {
    const horizon = addDays(today, PREVIEW_DAYS);
    const map = new Map<FeedId, number>();
    let sum = 0;
    for (const event of allEvents) {
      if (event.eventDate < today || event.eventDate > horizon) continue;
      map.set(event.feed, (map.get(event.feed) ?? 0) + 1);
      if (enabled.has(event.feed)) sum += 1;
    }
    return { total: sum, countsByFeed: map };
  }, [allEvents, enabled, today]);

  const activePreset = useMemo(() => {
    for (const preset of PRESETS) {
      if (
        preset.feeds.length === enabled.size &&
        preset.feeds.every((id) => enabled.has(id))
      ) {
        return preset.id;
      }
    }
    return null;
  }, [enabled]);

  const goBackOrHome = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)');
  };

  const finish = () => {
    markConfigured();
    if (configured) goBackOrHome();
    else router.replace('/(tabs)');
  };

  return (
    <AppBackdrop>
      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + 94 }}
        showsVerticalScrollIndicator={false}
      >
        <Masthead
          date={today}
          photo={photoForScreen('setup', today)}
          eyebrow={configured ? 'Calendar Settings' : 'Welcome'}
          title="Personalise"
          meta={`${total} entries/yr · ${location.name} · ${enabled.size}/${FEEDS.length} feeds`}
          leading={configured ? <MastheadBack onPress={goBackOrHome} /> : undefined}
          action={<MastheadThemeToggle />}
        />

        <ScreenColumn style={styles.body}>
          {/* Compact Top Controls Card: City + Theme + Quick Presets */}
          <View
            style={[
              styles.topCard,
              shadow.card,
              { backgroundColor: colors.card, borderColor: colors.rule },
            ]}
          >
            {/* Global City Horizontal Strip */}
            <View style={styles.compactSection}>
              <View style={styles.sectionLabelRow}>
                <Text style={[type.micro, { color: colors.accentInk, textTransform: 'uppercase' }]}>
                  Location · {location.name}
                </Text>
                <Text style={[type.caption, { color: colors.inkFaint, fontSize: 11 }]}>
                  Festivals, moon & eclipses
                </Text>
              </View>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.hStrip}
              >
                {PANCHANG_LOCATIONS.map((loc) => {
                  const selected = loc.id === locationId;
                  return (
                    <Pressable
                      key={loc.id}
                      onPress={() => setLocationId(loc.id)}
                      style={({ pressed }) => [
                        styles.cityPill,
                        {
                          backgroundColor: selected ? colors.pujaGradStart : colors.paperSunken,
                          borderColor: selected ? colors.pujaGradStart : colors.rule,
                        },
                        pressed && { opacity: 0.78 },
                      ]}
                    >
                      <Text
                        style={[
                          styles.cityPillText,
                          { color: selected ? '#FFFDF9' : colors.inkSoft },
                        ]}
                      >
                        {loc.name}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>

            <View style={[styles.divider, { backgroundColor: colors.rule }]} />

            {/* Appearance 3-way pill */}
            <View style={styles.compactRow}>
              <Text style={[type.micro, { color: colors.accentInk, textTransform: 'uppercase' }]}>
                Theme
              </Text>
              <View style={[styles.themeTrack, { backgroundColor: colors.paperSunken }]}>
                {APPEARANCE_OPTIONS.map((opt) => {
                  const active = themeChoice === opt.id;
                  return (
                    <Pressable
                      key={opt.id}
                      onPress={() => setThemeChoice(opt.id)}
                      style={[
                        styles.themeOption,
                        active && [shadow.subtle, { backgroundColor: colors.card }],
                      ]}
                    >
                      <Text
                        style={[
                          styles.themeOptionText,
                          { color: active ? colors.ink : colors.inkSoft },
                        ]}
                      >
                        {opt.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={[styles.divider, { backgroundColor: colors.rule }]} />

            {/* Quick Presets */}
            <View style={styles.presetRow}>
              {PRESETS.map((preset) => {
                const selected = activePreset === preset.id;
                return (
                  <Pressable
                    key={preset.id}
                    onPress={() => setEnabled(preset.feeds)}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    style={({ pressed }) => [
                      styles.presetChip,
                      {
                        backgroundColor: selected ? colors.accentSoft : colors.paperSunken,
                        borderColor: selected ? `${colors.accent}70` : colors.rule,
                      },
                      pressed && { opacity: 0.78 },
                    ]}
                  >
                    <Text
                      style={[
                        styles.presetLabel,
                        { color: selected ? colors.accentInk : colors.inkSoft },
                      ]}
                    >
                      {preset.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <View style={[styles.divider, { backgroundColor: colors.rule }]} />

            <View style={styles.ragaRow}>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={[type.bodyStrong, { color: colors.ink }]}>Ragas for the time of day</Text>
                <Text style={[type.caption, { color: colors.inkSoft }]}>
                  Shown under the month, with music on YouTube
                </Text>
              </View>
              <TogglePill
                value={showRagas}
                onToggle={() => setShowRagas(!showRagas)}
                activeColor={colors.pujaGradStart}
                accessibilityLabel="Show ragas for the time of day"
              />
            </View>
          </View>

          {/* Compact 2-Column Colorful Tile Grid for Feeds */}
          {FEED_GROUPS.map((group) => {
            const feeds = feedsInGroup(group.id);
            const singleWide = feeds.length === 1;
            return (
              <View key={group.id} style={styles.group}>
                <Text style={[type.micro, styles.groupTitle, { color: colors.accentInk }]}>
                  {group.title}
                </Text>
                <View style={styles.tileGrid}>
                  {feeds.map((feed) => (
                    <FeedTile
                      key={feed.id}
                      feed={feed}
                      on={isOn(feed.id)}
                      count={countsByFeed.get(feed.id) ?? 0}
                      onToggle={() => toggle(feed.id)}
                      fullWidth={singleWide}
                    />
                  ))}
                </View>
              </View>
            );
          })}

          {/* Compact Divine Cool Breeze Photo Gallery Strip */}
          <View
            style={[
              styles.galleryCard,
              shadow.subtle,
              { backgroundColor: colors.card, borderColor: colors.rule },
            ]}
          >
            <View style={styles.galleryHead}>
              <Text style={[type.micro, { color: colors.accentInk, textTransform: 'uppercase' }]}>
                Shri Mataji Photo Gallery
              </Text>
              <Pressable onPress={openGallery} hitSlop={8}>
                <Text style={[type.caption, { color: colors.hot, fontFamily: font.bold }]}>
                  Browse all {GALLERY_PHOTOS.length} ›
                </Text>
              </Pressable>
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.galleryStrip}
            >
              {GALLERY_PHOTOS.slice(0, 12).map((photo) => (
                <Pressable
                  key={photo.id}
                  onPress={() => openPhoto(photo)}
                  accessibilityRole="button"
                  accessibilityLabel={photo.title}
                  style={({ pressed }) => [
                    styles.galleryThumb,
                    { backgroundColor: photo.tint },
                    pressed && { opacity: 0.8, transform: [{ scale: 0.96 }] },
                  ]}
                >
                  <Image
                    source={photo.source}
                    style={styles.galleryImg}
                    contentFit="cover"
                    contentPosition={photo.position}
                    cachePolicy="memory-disk"
                  />
                </Pressable>
              ))}
            </ScrollView>
          </View>

          {/* Compact Ontario Council Admin Portal button */}
          <Pressable
            onPress={() => router.push('/admin')}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.adminCard,
              shadow.subtle,
              { backgroundColor: colors.card, borderColor: colors.rule },
              pressed && { backgroundColor: colors.cardSunken },
            ]}
          >
            <LinearGradient
              colors={[colors.upNextGradStart, colors.upNextGradEnd]}
              style={styles.adminIcon}
            >
              <Text style={styles.adminIconText}>★</Text>
            </LinearGradient>
            <View style={{ flex: 1 }}>
              <Text style={[type.bodyStrong, { color: colors.ink }]}>
                Admin & Coordinator Portal
              </Text>
              <Text style={[type.caption, { color: colors.inkSoft }]} numberOfLines={1}>
                {auth.isAdmin
                  ? `Signed in as ${auth.role}`
                  : 'Publish local Ontario events & flyers'}
              </Text>
            </View>
            <Chevron direction="right" color={colors.inkFaint} size={8} weight={2} />
          </Pressable>
        </ScreenColumn>
      </ScrollView>

      {/* Compact Sticky CTA Bar */}
      <View
        style={[
          styles.footer,
          {
            paddingBottom: Math.max(insets.bottom, space.sm + 4),
            backgroundColor: colors.dockBg,
            borderTopColor: colors.rule,
          },
        ]}
      >
        <ScreenColumn>
          <Pressable
            onPress={finish}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.primaryWrap,
              shadow.card,
              pressed && { opacity: 0.88, transform: [{ scale: 0.992 }] },
            ]}
          >
            <LinearGradient
              colors={[colors.pujaGradStart, colors.pujaGradEnd]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.primary}
            >
              <Text style={styles.primaryText}>
                {configured ? `Save Calendar (${total} entries/yr)` : 'Open My Calendar'}
              </Text>
            </LinearGradient>
          </Pressable>
        </ScreenColumn>
      </View>
    </AppBackdrop>
  );
}

function FeedTile({
  feed,
  on,
  count,
  onToggle,
  fullWidth,
}: {
  feed: Feed;
  on: boolean;
  count: number;
  onToggle: () => void;
  fullWidth?: boolean;
}) {
  const { colors, shadow } = useTheme();
  const colorFor = useCategoryColor();
  const softFor = useCategorySoft();
  const accent = colorFor(feed.category);
  const soft = softFor(feed.category);

  return (
    <Pressable
      onPress={onToggle}
      accessibilityRole="switch"
      accessibilityState={{ checked: on }}
      accessibilityLabel={feed.title}
      style={({ pressed }) => [
        styles.tile,
        fullWidth ? styles.tileFull : styles.tileHalf,
        on && shadow.subtle,
        {
          backgroundColor: on ? soft : colors.card,
          borderColor: on ? `${accent}70` : colors.rule,
          opacity: pressed ? 0.8 : 1,
        },
      ]}
    >
      <View style={styles.tileTop}>
        <View
          style={[
            styles.tileIcon,
            { backgroundColor: on ? accent : colors.paperSunken },
          ]}
        >
          <CategoryGlyph
            category={feed.category}
            color={on ? '#FFFDF9' : colors.inkFaint}
            size={14}
          />
        </View>

        <View style={styles.tileTopRight}>
          {count > 0 ? (
            <Text style={[styles.tileCount, { color: on ? accent : colors.inkFaint }]}>
              {count}/yr
            </Text>
          ) : null}
          <View
            style={[
              styles.checkRing,
              {
                backgroundColor: on ? accent : 'transparent',
                borderColor: on ? accent : colors.ruleStrong,
              },
            ]}
          >
            {on ? <View style={styles.checkDot} /> : null}
          </View>
        </View>
      </View>

      <Text
        style={[
          styles.tileTitle,
          { color: on ? colors.ink : colors.inkSoft },
        ]}
        numberOfLines={2}
      >
        {feed.title}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  body: {
    paddingHorizontal: space.md,
    paddingTop: space.md,
    gap: space.md,
  },
  topCard: {
    borderRadius: radius.xl,
    borderWidth: 1,
    padding: space.md,
    gap: space.sm + 2,
  },
  compactSection: { gap: 6 },
  sectionLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  hStrip: { gap: 6 },
  cityPill: {
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: 13,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  cityPillText: { fontFamily: font.bold, fontSize: 12 },
  divider: { height: StyleSheet.hairlineWidth },
  compactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
  },
  themeTrack: {
    flex: 1,
    flexDirection: 'row',
    borderRadius: radius.pill,
    padding: 3,
    gap: 2,
  },
  themeOption: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 38,
    borderRadius: radius.pill,
  },
  themeOptionText: { fontFamily: font.bold, fontSize: 11.5 },
  ragaRow: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  presetRow: {
    flexDirection: 'row',
    gap: 6,
  },
  presetChip: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 40,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  presetLabel: { fontFamily: font.bold, fontSize: 11.5 },
  group: { gap: 6 },
  groupTitle: { textTransform: 'uppercase', paddingLeft: 4 },
  tileGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space.sm,
  },
  tile: {
    borderRadius: radius.lg,
    borderWidth: 1.2,
    padding: space.md,
    gap: space.sm,
  },
  tileHalf: {
    width: '48.6%',
  },
  tileFull: {
    width: '100%',
  },
  tileTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  tileIcon: {
    width: 30,
    height: 30,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileTopRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  tileCount: {
    fontFamily: font.extrabold,
    fontSize: 11,
  },
  checkRing: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#FFFDF9',
  },
  tileTitle: {
    fontFamily: font.bold,
    fontSize: 13,
    lineHeight: 17,
  },
  galleryCard: {
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: space.md,
    gap: space.sm,
  },
  galleryHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  galleryStrip: {
    gap: 8,
  },
  galleryThumb: {
    width: 52,
    height: 52,
    borderRadius: radius.md,
    overflow: 'hidden',
    borderWidth: 1.2,
    borderColor: 'rgba(218, 154, 48, 0.55)',
  },
  galleryImg: {
    width: '100%',
    height: '100%',
  },
  adminCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: space.md,
  },
  adminIcon: {
    width: 36,
    height: 36,
    borderRadius: radius.sm + 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  adminIconText: {
    color: '#FBC252',
    fontSize: 16,
  },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: space.md,
    paddingTop: space.sm + 2,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  primaryWrap: { borderRadius: radius.lg, overflow: 'hidden' },
  primary: {
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryText: {
    fontFamily: font.bold,
    fontSize: 15,
    letterSpacing: -0.1,
    color: '#FFFDF9',
  },
});
