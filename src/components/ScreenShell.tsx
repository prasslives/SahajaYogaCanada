import type { ReactNode } from 'react';
import { View, StyleSheet, useWindowDimensions, type ViewStyle } from 'react-native';
import { layout } from '../theme/tokens';

export function useIsDesktop(): boolean {
  const { width } = useWindowDimensions();
  return width >= layout.desktopBreakpoint;
}

/**
 * Responsive layout container. Uses `wide` (1160px) for bento/split layouts on
 * desktop and `compact` (620px) for reading/list screens.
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
  column: {
    width: '100%',
    alignSelf: 'center',
  },
});
