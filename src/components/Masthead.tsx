import type { ReactNode } from 'react';
import { View, Text, Pressable, StyleSheet, useWindowDimensions } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Chevron } from './Chevron';
import { ScreenColumn } from './ScreenShell';
import { usePhotoLightbox } from './PhotoLightbox';
import { mastheadFor, type Masthead as MastheadPhoto } from '../theme/mastheads';
import { useTheme } from '../theme/useTheme';
import { font, radius, space, type } from '../theme/tokens';

const ON_PHOTO = '#FFFDF9';
const ON_PHOTO_SOFT = 'rgba(255, 251, 244, 0.80)';

/**
 * Compact burgundy-saffron header. Shri Mataji's photograph appears only in the
 * round portrait, which opens it whole; the banner itself is far too short and
 * wide to hold a face without cutting across it.
 */
export function Masthead({
  date,
  photo: photoOverride,
  eyebrow,
  title,
  meta,
  onPrev,
  onNext,
  onTitlePress,
  titleCaret = false,
  leading,
  action,
  wide = false,
  tall = false,
}: {
  date: string;
  photo?: MastheadPhoto;
  eyebrow: string;
  title: string;
  meta?: string;
  onPrev?: () => void;
  onNext?: () => void;
  onTitlePress?: () => void;
  titleCaret?: boolean;
  leading?: ReactNode;
  action?: ReactNode;
  wide?: boolean;
  tall?: boolean;
}) {
  const insets = useSafeAreaInsets();
  const { colors, shadow } = useTheme();
  const { openPhoto } = usePhotoLightbox();
  const photo = photoOverride ?? mastheadFor(date);
  const compact = useWindowDimensions().width < 360;

  return (
    <ScreenColumn
      wide={wide}
      style={{
        paddingHorizontal: space.md,
        paddingTop: Math.max(insets.top + 4, space.sm + 4),
      }}
    >
      <View
        style={[
          styles.card,
          shadow.lifted,
          { backgroundColor: colors.headerGradStart },
        ]}
      >
        <LinearGradient
          colors={[colors.headerGradStart, colors.headerGradEnd]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
        />

        {/* Quiet halo behind the portrait, in place of a cropped photograph */}
        {[116, 184, 260].map((size) => (
          <View
            key={size}
            pointerEvents="none"
            style={[
              styles.halo,
              {
                width: size,
                height: size,
                borderRadius: size / 2,
                left: 40 - size / 2,
                bottom: 38 - size / 2,
              },
            ]}
          />
        ))}

        <View style={styles.innerRing} pointerEvents="none" />

        <View style={[styles.content, tall && styles.contentTall]}>
          {/* Top utility row: Eyebrow + Actions */}
          <View style={styles.topRow}>
            {leading}
            <View style={styles.eyebrowPill}>
              <View style={styles.eyebrowDot} />
              <Text style={[type.micro, styles.eyebrow]} numberOfLines={1}>
                {eyebrow}
              </Text>
            </View>
            <View style={styles.topSpacer} />
            {action}
          </View>

          {/* Compact main title row with tappable circular photo medallion + stepper */}
          <View style={[styles.mainRow, compact && { gap: space.sm }]}>
            <Pressable
              onPress={() => openPhoto(photo)}
              accessibilityRole="button"
              accessibilityLabel={`View photograph: ${photo.title}`}
              style={({ pressed }) => [
                styles.medallionRing,
                compact && styles.medallionCompact,
                pressed && { opacity: 0.82, transform: [{ scale: 0.96 }] },
              ]}
            >
              <Image
                source={photo.source}
                style={styles.medallionImg}
                contentFit="cover"
                contentPosition={photo.position}
                cachePolicy="memory-disk"
              />
            </Pressable>

            <Pressable
              onPress={onTitlePress}
              disabled={!onTitlePress}
              style={({ pressed }) => [styles.titleBlock, pressed && { opacity: 0.78 }]}
              accessibilityRole={onTitlePress ? 'button' : undefined}
            >
              <View style={styles.titleLine}>
                <Text
                  style={[styles.title, compact && styles.titleCompact]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                >
                  {title}
                </Text>
                {titleCaret ? (
                  <Text style={styles.caretGlyph}>▾</Text>
                ) : null}
              </View>
              {meta ? (
                <Text style={[type.caption, styles.meta]} numberOfLines={1}>
                  {meta}
                </Text>
              ) : null}
            </Pressable>

            {onPrev && onNext ? (
              <View style={styles.stepper}>
                <NavButton onPress={onPrev} direction="left" label="Previous" />
                <View style={styles.stepperDivider} />
                <NavButton onPress={onNext} direction="right" label="Next" />
              </View>
            ) : null}
          </View>
        </View>
      </View>
    </ScreenColumn>
  );
}

function NavButton({
  onPress,
  direction,
  label,
}: {
  onPress: () => void;
  direction: 'left' | 'right';
  label: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.navButton, pressed && styles.navButtonPressed]}
    >
      <Chevron direction={direction} color={ON_PHOTO} size={8} weight={2} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    overflow: 'hidden',
    borderRadius: radius.xl,
  },
  halo: {
    position: 'absolute',
    borderWidth: 1,
    borderColor: 'rgba(251, 194, 82, 0.16)',
  },
  innerRing: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: 'rgba(255, 224, 178, 0.24)',
  },
  content: {
    paddingHorizontal: space.md + 2,
    paddingVertical: space.md,
    gap: space.xs + 2,
  },
  contentTall: {
    paddingVertical: space.lg,
    gap: space.lg,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs + 2,
  },
  topSpacer: { flex: 1 },
  eyebrowPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 1,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255, 240, 218, 0.14)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255, 224, 178, 0.28)',
  },
  eyebrowDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#FBC252',
  },
  eyebrow: {
    flexShrink: 1,
    color: ON_PHOTO,
    textTransform: 'uppercase',
    letterSpacing: 1.2,
    fontSize: 9.5,
  },
  mainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
  },
  medallionRing: {
    width: 52,
    height: 52,
    borderRadius: radius.pill,
    borderWidth: 1.8,
    borderColor: 'rgba(251, 194, 82, 0.82)',
    overflow: 'hidden',
  },
  medallionCompact: { width: 44, height: 44 },
  medallionImg: {
    width: '100%',
    height: '100%',
  },
  titleBlock: { flex: 1, minWidth: 0 },
  titleLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  title: {
    color: ON_PHOTO,
    fontFamily: font.extrabold,
    fontSize: 24,
    lineHeight: 28,
    letterSpacing: -0.7,
    flexShrink: 1,
  },
  titleCompact: { fontSize: 19, lineHeight: 24, letterSpacing: -0.6 },
  caretGlyph: {
    color: '#FBC252',
    fontSize: 14,
    lineHeight: 18,
  },
  meta: {
    color: ON_PHOTO_SOFT,
    marginTop: 1,
    fontFamily: font.medium,
    fontSize: 12,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255, 240, 218, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255, 224, 178, 0.28)',
    overflow: 'hidden',
  },
  stepperDivider: {
    width: StyleSheet.hairlineWidth,
    height: 16,
    backgroundColor: 'rgba(255, 224, 178, 0.30)',
  },
  navButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navButtonPressed: {
    backgroundColor: 'rgba(255, 240, 218, 0.26)',
  },
});

export function MastheadPill({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={4}
      accessibilityRole="button"
      style={({ pressed }) => [pillStyles.pill, pressed && pillStyles.pressed]}
    >
      <Text style={[type.micro, pillStyles.label]}>{label}</Text>
    </Pressable>
  );
}

const pillStyles = StyleSheet.create({
  pill: {
    minHeight: 36,
    justifyContent: 'center',
    paddingHorizontal: 12,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(251, 194, 82, 0.24)',
    borderWidth: 1,
    borderColor: 'rgba(251, 194, 82, 0.5)',
  },
  pressed: { backgroundColor: 'rgba(251, 194, 82, 0.4)' },
  label: { color: ON_PHOTO, textTransform: 'uppercase', fontSize: 9.5 },
});

export function MastheadBack({ onPress }: { onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="Back"
      style={({ pressed }) => [backStyles.touch, pressed && { opacity: 0.7 }]}
    >
      <View style={backStyles.button}>
        <Chevron direction="left" color={ON_PHOTO} size={8} weight={2} />
      </View>
    </Pressable>
  );
}

const backStyles = StyleSheet.create({
  /** 44pt target; the visible button inside is smaller. */
  touch: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  button: {
    width: 36,
    height: 36,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 240, 218, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255, 224, 178, 0.28)',
  },
});

export function MastheadThemeToggle() {
  const { scheme, toggleScheme } = useTheme();
  const isDark = scheme === 'dark';

  return (
    <Pressable
      onPress={toggleScheme}
      accessibilityRole="button"
      accessibilityLabel={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      style={({ pressed }) => [backStyles.touch, pressed && { opacity: 0.7 }]}
    >
      <View style={backStyles.button}>
      {isDark ? (
        <View style={themeIconStyles.sunWrap}>
          <View style={themeIconStyles.sunCore} />
          <View style={themeIconStyles.sunRing} />
        </View>
      ) : (
        <View style={themeIconStyles.moonOuter}>
          <View style={themeIconStyles.moonCut} />
        </View>
      )}
      </View>
    </Pressable>
  );
}

const themeIconStyles = StyleSheet.create({
  sunWrap: { width: 15, height: 15, alignItems: 'center', justifyContent: 'center' },
  sunCore: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#FBC252' },
  sunRing: {
    position: 'absolute',
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 1.3,
    borderColor: 'rgba(251, 194, 82, 0.55)',
  },
  moonOuter: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#FDE8C8',
    overflow: 'hidden',
  },
  moonCut: {
    position: 'absolute',
    top: -2,
    right: -3,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#4B1D28',
  },
});

export function MastheadSettings({ onPress }: { onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="Choose what to show"
      style={({ pressed }) => [backStyles.touch, pressed && { opacity: 0.7 }]}
    >
      <View style={backStyles.button}>
      <View style={settingsStyles.glyph}>
        {[8, 2].map((knobLeft, index) => (
          <View key={index} style={settingsStyles.track}>
            <View style={settingsStyles.rule} />
            <View style={[settingsStyles.knob, { left: knobLeft }]} />
          </View>
        ))}
      </View>
      </View>
    </Pressable>
  );
}

const settingsStyles = StyleSheet.create({
  glyph: { width: 14, height: 11, justifyContent: 'space-between' },
  track: { height: 4.5, justifyContent: 'center' },
  rule: { height: 1.5, borderRadius: 1, backgroundColor: ON_PHOTO, opacity: 0.85 },
  knob: {
    position: 'absolute',
    width: 4.5,
    height: 4.5,
    borderRadius: 2.5,
    backgroundColor: '#FBC252',
  },
});
