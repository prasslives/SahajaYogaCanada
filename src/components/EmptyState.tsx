import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../theme/useTheme';
import { radius, space, type } from '../theme/tokens';

/**
 * Quiet, settled empty card with a subtle lotus-dot emblem.
 */
export function EmptyState({ children }: { children: string }) {
  const { colors } = useTheme();
  return (
    <View
      style={[
        styles.wrap,
        { backgroundColor: colors.paperSunken, borderColor: colors.rule },
      ]}
    >
      <View style={styles.ornament}>
        <View style={[styles.dotSide, { backgroundColor: colors.ruleStrong }]} />
        <View style={[styles.dotCenter, { backgroundColor: colors.accent, opacity: 0.45 }]} />
        <View style={[styles.dotSide, { backgroundColor: colors.ruleStrong }]} />
      </View>
      <Text style={[type.caption, { color: colors.inkFaint }]}>{children}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    borderRadius: radius.lg,
    borderWidth: 1,
    paddingVertical: space.xl,
    paddingHorizontal: space.lg,
    alignItems: 'center',
    gap: space.sm + 2,
  },
  ornament: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dotSide: {
    width: 4,
    height: 4,
    borderRadius: 2,
  },
  dotCenter: {
    width: 6,
    height: 6,
    borderRadius: 3,
    transform: [{ rotate: '45deg' }],
  },
});
