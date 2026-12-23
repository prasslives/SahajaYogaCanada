import type { ReactNode } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Chevron } from './Chevron';
import { ScreenColumn } from './ScreenShell';
import { mastheadFor } from '../theme/mastheads';
import { useTheme } from '../theme/useTheme';
import { font, radius, space, type } from '../theme/tokens';

const ON_PHOTO = '#FFFBF5';
const ON_PHOTO_SOFT = 'rgba(255, 251, 245, 0.80)';

export function Masthead({
  date,
  eyebrow,
  title,
  meta,
  onPrev,
  onNext,
  onTitlePress,
  leading,
  action,
  wide = false,
  height = 216,
  footer,
}: {
  date: string;
  eyebrow: string;
  title: string;
  meta?: string;
  onPrev?: () => void;
  onNext?: () => void;
  onTitlePress?: () => void;
  leading?: ReactNode;
  action?: ReactNode;
  wide?: boolean;
  height?: number;
  footer?: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const { shadow } = useTheme();
  const photo = mastheadFor(date);

  return (
    <ScreenColumn
      wide={wide}
      style={{ paddingHorizontal: space.md, paddingTop: Math.max(insets.top, space.md) }}
    >
      <View
        style={[
          styles.card,
          shadow.lifted,
          { minHeight: height, backgroundColor: photo.tint },
        ]}
      >
        <Image
          source={photo.source}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          contentPosition={photo.position}
          transition={320}
          cachePolicy="memory-disk"
        />

        {/* Smooth full-bleed atmospheric gradient with zero banding seams */}
        <LinearGradient
          colors={[
            'rgba(18, 10, 18, 0.56)',
            'rgba(18, 10, 18, 0.16)',
            'rgba(18, 10, 18, 0.48)',
            'rgba(14, 8, 16, 0.90)',
          ]}
          locations={[0, 0.35, 0.68, 1]}
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
        />

        <View style={styles.innerRing} pointerEvents="none" />

        <View style={styles.content}>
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

          <View style={styles.bottomRow}>
            <Pressable
              onPress={onTitlePress}
              disabled={!onTitlePress}
              style={styles.titleBlock}
              accessibilityRole={onTitlePress ? 'button' : undefined}
            >
              <Text style={[type.display, styles.title]} numberOfLines={1} adjustsFontSizeToFit>
                {title}
              </Text>
              {meta ? <Text style={[type.caption, styles.meta]}>{meta}</Text> : null}
            </Pressable>

            {onPrev && onNext ? (
              <View style={styles.stepper}>
                <NavButton onPress={onPrev} direction="left" label="Previous" />
                <View style={styles.stepperDivider} />
                <NavButton onPress={onNext} direction="right" label="Next" />
              </View>
            ) : null}
          </View>

          {footer ? <View style={styles.footerWrap}>{footer}</View> : null}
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
      <Chevron direction={direction} color={ON_PHOTO} size={9} weight={2} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    overflow: 'hidden',
    borderRadius: radius.xl + 2,
  },
  innerRing: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: radius.xl + 2,
    borderWidth: 1,
    borderColor: 'rgba(255, 248, 239, 0.18)',
  },
  content: {
    flex: 1,
    paddingHorizontal: space.lg + 4,
    paddingTop: space.lg,
    paddingBottom: space.lg,
    justifyContent: 'space-between',
    gap: space.md,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
  },
  topSpacer: { flex: 1 },
  eyebrowPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(18, 10, 18, 0.42)',
    borderWidth: 1,
    borderColor: 'rgba(255, 248, 239, 0.22)',
  },
  eyebrowDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#F7B44A',
  },
  eyebrow: {
    color: ON_PHOTO,
    textTransform: 'uppercase',
    letterSpacing: 1.35,
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: space.md,
    marginTop: space.md,
  },
  titleBlock: { flexShrink: 1 },
  title: {
    color: ON_PHOTO,
    fontFamily: font.extrabold,
    fontSize: 36,
    lineHeight: 40,
    letterSpacing: -1.3,
  },
  meta: {
    color: ON_PHOTO_SOFT,
    marginTop: 4,
    fontFamily: font.medium,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255, 248, 239, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255, 248, 239, 0.28)',
    overflow: 'hidden',
  },
  stepperDivider: {
    width: StyleSheet.hairlineWidth,
    height: 18,
    backgroundColor: 'rgba(255, 248, 239, 0.28)',
  },
  navButton: {
    width: 38,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navButtonPressed: {
    backgroundColor: 'rgba(255, 248, 239, 0.26)',
  },
  footerWrap: {
    marginTop: space.xs,
  },
});

export function MastheadPill({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [pillStyles.pill, pressed && pillStyles.pressed]}
    >
      <Text style={[type.micro, pillStyles.label]}>{label}</Text>
    </Pressable>
  );
}

const pillStyles = StyleSheet.create({
  pill: {
    paddingHorizontal: space.md,
    paddingVertical: 8,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255, 248, 239, 0.20)',
    borderWidth: 1,
    borderColor: 'rgba(255, 248, 239, 0.34)',
  },
  pressed: { backgroundColor: 'rgba(255, 248, 239, 0.36)' },
  label: { color: ON_PHOTO, textTransform: 'uppercase' },
});

export function MastheadBack({ onPress }: { onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel="Back"
      style={({ pressed }) => [backStyles.button, pressed && backStyles.pressed]}
    >
      <Chevron direction="left" color={ON_PHOTO} size={9} weight={2} />
    </Pressable>
  );
}

const backStyles = StyleSheet.create({
  button: {
    width: 36,
    height: 36,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(18, 10, 18, 0.40)',
    borderWidth: 1,
    borderColor: 'rgba(255, 248, 239, 0.28)',
  },
  pressed: { backgroundColor: 'rgba(255, 248, 239, 0.32)' },
});

/** Instant Light / Dark mode toggle right inside the hero header. */
export function MastheadThemeToggle() {
  const { scheme, toggleScheme } = useTheme();
  const isDark = scheme === 'dark';

  return (
    <Pressable
      onPress={toggleScheme}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      style={({ pressed }) => [backStyles.button, pressed && backStyles.pressed]}
    >
      {isDark ? (
        // Radiant sun glyph
        <View style={themeIconStyles.sunWrap}>
          <View style={themeIconStyles.sunCore} />
          <View style={themeIconStyles.sunRing} />
        </View>
      ) : (
        // Crescent moon glyph
        <View style={themeIconStyles.moonOuter}>
          <View style={themeIconStyles.moonCut} />
        </View>
      )}
    </Pressable>
  );
}

const themeIconStyles = StyleSheet.create({
  sunWrap: { width: 16, height: 16, alignItems: 'center', justifyContent: 'center' },
  sunCore: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#F7BE6A' },
  sunRing: {
    position: 'absolute',
    width: 13,
    height: 13,
    borderRadius: 7,
    borderWidth: 1.4,
    borderColor: 'rgba(247, 190, 106, 0.55)',
  },
  moonOuter: {
    width: 13,
    height: 13,
    borderRadius: 7,
    backgroundColor: ON_PHOTO,
    overflow: 'hidden',
  },
  moonCut: {
    position: 'absolute',
    top: -2,
    right: -3,
    width: 11,
    height: 11,
    borderRadius: 6,
    backgroundColor: 'rgba(28, 16, 22, 0.95)',
  },
});

export function MastheadSettings({ onPress }: { onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel="Choose what to show"
      style={({ pressed }) => [backStyles.button, pressed && backStyles.pressed]}
    >
      <View style={settingsStyles.glyph}>
        {[9, 2].map((knobLeft, index) => (
          <View key={index} style={settingsStyles.track}>
            <View style={settingsStyles.rule} />
            <View style={[settingsStyles.knob, { left: knobLeft }]} />
          </View>
        ))}
      </View>
    </Pressable>
  );
}

const settingsStyles = StyleSheet.create({
  glyph: { width: 16, height: 13, justifyContent: 'space-between' },
  track: { height: 5, justifyContent: 'center' },
  rule: { height: 1.5, borderRadius: 1, backgroundColor: ON_PHOTO, opacity: 0.85 },
  knob: {
    position: 'absolute',
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: ON_PHOTO,
  },
});
