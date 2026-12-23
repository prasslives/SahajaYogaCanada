import { useMemo } from 'react';
import { View, Text, Pressable, ScrollView, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Masthead,
  MastheadBack,
  MastheadThemeToggle,
} from '../src/components/Masthead';
import { ScreenColumn } from '../src/components/ScreenShell';
import { TogglePill } from '../src/components/TogglePill';
import { CategoryGlyph } from '../src/components/Glyph';
import {
  DEFAULT_FEED_IDS,
  FEEDS,
  FEED_GROUPS,
  feedsInGroup,
  type Feed,
} from '../src/domain/feeds';
import type { FeedId } from '../src/domain/types';
import { usePreferences, type ThemeChoice } from '../src/state/preferences';
import { useAuth } from '../src/state/auth';
import { Chevron } from '../src/components/Chevron';
import { PANCHANG_LOCATIONS } from '../src/lib/panchang';
import { useCalendarData } from '../src/data/events';
import { useTheme, useCategoryColor, useCategorySoft } from '../src/theme/useTheme';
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
  { id: 'light', label: 'Sunlit Pearl' },
  { id: 'dark', label: 'Sacred Midnight' },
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
  } = usePreferences();
  const { events: allEvents, location } = useCalendarData();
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
    <View style={{ flex: 1, backgroundColor: colors.paper }}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + 112 }}
        showsVerticalScrollIndicator={false}
      >
        <Masthead
          date={today}
          eyebrow={configured ? 'Calendar settings' : 'Welcome'}
          title="Personalise"
          meta="Choose your theme, pujas, festivals, and sky events."
          leading={configured ? <MastheadBack onPress={goBackOrHome} /> : undefined}
          action={<MastheadThemeToggle />}
          height={186}
        />

        <ScreenColumn style={styles.body}>
          {/* Global Panchang Location & Timezone */}
          <View
            style={[
              styles.summaryCard,
              shadow.card,
              { backgroundColor: colors.card, borderColor: colors.rule },
            ]}
          >
            <View style={styles.locHead}>
              <Text style={[type.micro, { color: colors.accentInk, textTransform: 'uppercase' }]}>
                Calendar Location · {location.name}
              </Text>
              <Text style={[type.caption, { color: colors.inkSoft }]}>
                Applies globally to all festivals, moon days, and Full/New Moon timings ({location.region}).
              </Text>
            </View>
            <View style={styles.locGrid}>
              {PANCHANG_LOCATIONS.map((loc) => {
                const selected = loc.id === locationId;
                return (
                  <Pressable
                    key={loc.id}
                    onPress={() => setLocationId(loc.id)}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    style={({ pressed }) => [
                      styles.locChip,
                      {
                        backgroundColor: selected ? colors.ink : colors.paperSunken,
                        borderColor: selected ? colors.ink : colors.rule,
                      },
                      pressed && { opacity: 0.8 },
                    ]}
                  >
                    <Text
                      style={[
                        styles.locChipTitle,
                        { color: selected ? colors.paper : colors.ink },
                      ]}
                    >
                      {loc.name}
                    </Text>
                    <Text
                      style={[
                        styles.locChipSub,
                        { color: selected ? 'rgba(255,255,255,0.72)' : colors.inkFaint },
                      ]}
                      numberOfLines={1}
                    >
                      {loc.region.split('·')[1]?.trim() ?? loc.region}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Appearance selector */}
          <View
            style={[
              styles.summaryCard,
              shadow.card,
              { backgroundColor: colors.card, borderColor: colors.rule },
            ]}
          >
            <Text style={[type.micro, { color: colors.accentInk, textTransform: 'uppercase' }]}>
              Appearance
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

          {/* Live tally + quick presets */}
          <View
            style={[
              styles.summaryCard,
              shadow.card,
              { backgroundColor: colors.card, borderColor: colors.rule },
            ]}
          >
            <View style={styles.tallyRow}>
              <LinearGradient
                colors={[colors.pujaGradStart, colors.pujaGradEnd]}
                style={styles.tallyBadge}
              >
                <Text style={styles.tallyNum}>{total}</Text>
              </LinearGradient>
              <View style={styles.tallyCopy}>
                <Text style={[type.bodyStrong, { color: colors.ink }]}>
                  {total === 1 ? '1 upcoming entry' : `${total} upcoming entries`}
                </Text>
                <Text style={[type.caption, { color: colors.inkSoft }]}>
                  Over the next 12 months · {enabled.size} of {FEEDS.length} feeds active
                </Text>
              </View>
            </View>

            <View style={[styles.presetRow, { borderTopColor: colors.rule }]}>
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
                        backgroundColor: selected ? colors.ink : colors.paperSunken,
                        borderColor: selected ? colors.ink : colors.rule,
                      },
                      pressed && { opacity: 0.78 },
                    ]}
                  >
                    <Text
                      style={[
                        styles.presetLabel,
                        { color: selected ? colors.paper : colors.inkSoft },
                      ]}
                    >
                      {preset.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {FEED_GROUPS.map((group) => (
            <View key={group.id} style={styles.group}>
              <View style={styles.groupHead}>
                <Text style={[type.micro, styles.groupTitle, { color: colors.accentInk }]}>
                  {group.title}
                </Text>
                <Text style={[type.caption, { color: colors.inkSoft }]}>{group.caption}</Text>
              </View>

              <View
                style={[
                  styles.card,
                  shadow.card,
                  { backgroundColor: colors.card, borderColor: colors.rule },
                ]}
              >
                {feedsInGroup(group.id).map((feed, index) => (
                  <FeedSwitch
                    key={feed.id}
                    feed={feed}
                    on={isOn(feed.id)}
                    count={countsByFeed.get(feed.id) ?? 0}
                    onToggle={() => toggle(feed.id)}
                    first={index === 0}
                  />
                ))}
              </View>
            </View>
          ))}

          {/* Admin & Coordinator Portal entry */}
          <Pressable
            onPress={() => router.push('/admin')}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.adminCard,
              shadow.card,
              { backgroundColor: colors.card, borderColor: colors.rule },
              pressed && { backgroundColor: colors.cardSunken },
            ]}
          >
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={[type.micro, { color: colors.accentInk, textTransform: 'uppercase' }]}>
                Ontario Council
              </Text>
              <Text style={[type.bodyStrong, { color: colors.ink }]}>
                Admin & Coordinator Portal
              </Text>
              <Text style={[type.caption, { color: colors.inkSoft }]}>
                {auth.isAdmin
                  ? `Signed in as ${auth.role} (${auth.displayName || auth.user?.email})`
                  : 'Add or edit Ontario public programs, seminars, workshops & flyers'}
              </Text>
            </View>
            <Chevron direction="right" color={colors.inkFaint} size={8} weight={2} />
          </Pressable>
        </ScreenColumn>
      </ScrollView>

      <View
        style={[
          styles.footer,
          {
            paddingBottom: Math.max(insets.bottom, space.md),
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
              end={{ x: 1, y: 1 }}
              style={styles.primary}
            >
              <Text style={[type.bodyStrong, styles.primaryText]}>
                {configured ? 'Save calendar' : 'Open my calendar'}
              </Text>
            </LinearGradient>
          </Pressable>
        </ScreenColumn>
      </View>
    </View>
  );
}

function FeedSwitch({
  feed,
  on,
  count,
  onToggle,
  first,
}: {
  feed: Feed;
  on: boolean;
  count: number;
  onToggle: () => void;
  first: boolean;
}) {
  const { colors } = useTheme();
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
        styles.row,
        !first && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.rule },
        pressed && { backgroundColor: colors.cardSunken },
      ]}
    >
      <View
        style={[
          styles.rowMedallion,
          { backgroundColor: on ? soft : colors.paperSunken },
        ]}
      >
        <CategoryGlyph
          category={feed.category}
          color={on ? accent : colors.inkFaint}
          size={15}
        />
      </View>

      <View style={styles.rowBody}>
        <View style={styles.rowTitleLine}>
          <Text style={[type.bodyStrong, { color: colors.ink }]}>{feed.title}</Text>
          {count > 0 ? (
            <View
              style={[
                styles.countPill,
                { backgroundColor: on ? soft : colors.paperSunken },
              ]}
            >
              <Text
                style={[
                  styles.countText,
                  { color: on ? accent : colors.inkFaint },
                ]}
              >
                {count}/yr
              </Text>
            </View>
          ) : null}
        </View>
        <Text style={[type.caption, { color: colors.inkSoft }]}>{feed.detail}</Text>
      </View>

      <TogglePill
        value={on}
        onToggle={onToggle}
        activeColor={accent}
        accessibilityLabel={feed.title}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  body: {
    paddingHorizontal: space.md,
    paddingTop: space.lg,
    gap: space.lg,
  },
  summaryCard: {
    borderRadius: radius.xl,
    borderWidth: 1,
    padding: space.md + 2,
    gap: space.md,
  },
  themeTrack: {
    flexDirection: 'row',
    borderRadius: radius.lg,
    padding: 4,
    gap: 4,
  },
  themeOption: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 9,
    borderRadius: radius.md,
  },
  themeOptionText: {
    fontFamily: font.bold,
    fontSize: 12.5,
  },
  locHead: { gap: 3 },
  locGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space.sm,
  },
  locChip: {
    paddingHorizontal: space.md,
    paddingVertical: 8,
    borderRadius: radius.md,
    borderWidth: 1,
    minWidth: 104,
    gap: 1,
  },
  locChipTitle: {
    fontFamily: font.bold,
    fontSize: 13,
  },
  locChipSub: {
    fontFamily: font.medium,
    fontSize: 10.5,
  },
  tallyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
  },
  tallyBadge: {
    minWidth: 54,
    height: 48,
    paddingHorizontal: space.sm,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tallyNum: {
    fontFamily: font.extrabold,
    fontSize: 22,
    letterSpacing: -0.6,
    color: '#FFFBF5',
  },
  tallyCopy: { flex: 1, gap: 2 },
  presetRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space.sm,
    paddingTop: space.md,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  presetChip: {
    paddingHorizontal: space.md,
    paddingVertical: 7,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  presetLabel: {
    fontFamily: font.semibold,
    fontSize: 12.5,
  },
  group: { gap: space.sm },
  groupHead: { paddingHorizontal: 4, gap: 2 },
  groupTitle: { textTransform: 'uppercase' },
  card: {
    borderRadius: radius.xl,
    borderWidth: 1,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingVertical: space.md + 2,
    paddingHorizontal: space.md + 2,
  },
  rowMedallion: {
    width: 36,
    height: 36,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowBody: { flex: 1, gap: 3 },
  rowTitleLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    flexWrap: 'wrap',
  },
  countPill: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: radius.pill,
  },
  countText: {
    fontFamily: font.bold,
    fontSize: 10.5,
    letterSpacing: 0.2,
  },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: space.md,
    paddingTop: space.md,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  primaryWrap: {
    borderRadius: radius.lg,
    overflow: 'hidden',
  },
  primary: {
    paddingVertical: space.md + 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryText: {
    fontFamily: font.bold,
    fontSize: 15.5,
    letterSpacing: -0.1,
    color: '#FFFBF5',
  },
  adminCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    borderRadius: radius.xl,
    borderWidth: 1,
    padding: space.lg,
  },
});
