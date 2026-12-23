import { Pressable, View, StyleSheet, Platform } from 'react-native';
import { useTheme } from '../theme/useTheme';
import { radius } from '../theme/tokens';

/**
 * Custom pill toggle switch that renders consistently across iOS, Android, and
 * Web without inheriting dated platform switch chrome.
 */
export function TogglePill({
  value,
  onToggle,
  activeColor,
  accessibilityLabel,
}: {
  value: boolean;
  onToggle: () => void;
  activeColor: string;
  accessibilityLabel?: string;
}) {
  const { colors, scheme } = useTheme();
  const trackOff = scheme === 'dark' ? '#33271E' : '#E3D9CC';

  return (
    <Pressable
      onPress={onToggle}
      hitSlop={8}
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [
        styles.track,
        { backgroundColor: value ? activeColor : trackOff },
        pressed && { opacity: 0.85 },
      ]}
    >
      <View
        style={[
          styles.thumb,
          {
            backgroundColor: '#FFFFFF',
            transform: [{ translateX: value ? 20 : 0 }],
          },
          Platform.OS !== 'web' && { shadowColor: colors.ink },
        ]}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  track: {
    width: 48,
    height: 28,
    borderRadius: radius.pill,
    padding: 3,
    justifyContent: 'center',
  },
  thumb: {
    width: 22,
    height: 22,
    borderRadius: radius.pill,
    shadowOpacity: 0.18,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
});
