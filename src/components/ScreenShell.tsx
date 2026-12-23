import type { ReactNode } from 'react';
import { View, StyleSheet, useWindowDimensions, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../theme/useTheme';
import { layout } from '../theme/tokens';

export function useIsDesktop(): boolean {
  const { width } = useWindowDimensions();
  return width >= layout.desktopBreakpoint;
}

/** Full-screen luminous gradient backdrop replacing flat single-tone backgrounds. */
export function AppBackdrop({ children }: { children: ReactNode }) {
  const { colors } = useTheme();
  return (
    <LinearGradient
      colors={[colors.paperGradientStart, colors.paperGradientMid, colors.paperGradientEnd]}
      locations={[0, 0.45, 1]}
      style={styles.backdrop}
    >
      {children}
    </LinearGradient>
  );
}

/**
 * Responsive layout container. Uses `wide` (1140px) for desktop split layouts
 * and `compact` (580px) for single-column reading screens.
 */
export function ScreenColumn({
  children,
  wide = false,
  style,
}: {
  children: ReactNode;
  wide?: boolean;
  style?: ViewStyle;
}) {
  return (
    <View
      style={[
        styles.column,
        { maxWidth: wide ? layout.desktopMax : layout.mobileMax },
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
  },
  column: {
    width: '100%',
    alignSelf: 'center',
  },
});
