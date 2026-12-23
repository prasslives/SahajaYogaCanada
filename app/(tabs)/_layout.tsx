import { useEffect, type ComponentProps } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Tabs, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TabIcon, type TabIconName } from '../../src/components/TabIcon';
import { usePreferences } from '../../src/state/preferences';
import { useTheme } from '../../src/theme/useTheme';
import { font, radius, space } from '../../src/theme/tokens';

type DockProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

const TAB_META: Record<string, { icon: TabIconName; label: string; href: '/' | '/week' | '/agenda' }> = {
  index: { icon: 'month', label: 'Month', href: '/' },
  week: { icon: 'week', label: 'Week', href: '/week' },
  agenda: { icon: 'agenda', label: 'Agenda', href: '/agenda' },
};

function FloatingDock({ state }: DockProps) {
  const { colors, shadow } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  return (
    <View
      pointerEvents="box-none"
      style={[styles.dockHost, { paddingBottom: Math.max(insets.bottom, space.md) }]}
    >
      <View
        style={[
          styles.dock,
          shadow.lifted,
          {
            backgroundColor: colors.dockBg,
            borderColor: colors.dockBorder,
          },
        ]}
      >
        {state.routes.map((route, index) => {
          const meta = TAB_META[route.name];
          if (!meta) return null;
          const focused = state.index === index;

          const onPress = () => {
            if (!focused) router.navigate(meta.href);
          };

          const tint = focused ? colors.accent : colors.inkFaint;

          return (
            <Pressable
              key={route.key}
              onPress={onPress}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={meta.label}
              style={({ pressed }) => [
                styles.tabButton,
                focused && { backgroundColor: colors.accentSoft },
                pressed && { opacity: 0.78 },
              ]}
            >
              <TabIcon name={meta.icon} color={tint} focused={focused} />
              <Text
                style={[
                  styles.tabLabel,
                  {
                    color: focused ? colors.accentInk : colors.inkFaint,
                    fontFamily: focused ? font.bold : font.semibold,
                  },
                ]}
              >
                {meta.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default function TabsLayout() {
  const { colors } = useTheme();
  const { ready, configured } = usePreferences();
  const router = useRouter();

  useEffect(() => {
    if (ready && !configured) router.replace('/setup');
  }, [ready, configured, router]);

  if (!ready) return null;

  return (
    <Tabs
      tabBar={(props) => <FloatingDock {...props} />}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: colors.paper },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Month' }} />
      <Tabs.Screen name="week" options={{ title: 'Week' }} />
      <Tabs.Screen name="agenda" options={{ title: 'Agenda' }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  dockHost: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    paddingHorizontal: space.lg,
  },
  dock: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    padding: 6,
    borderRadius: radius.pill,
    borderWidth: 1,
    width: '100%',
    maxWidth: 336,
  },
  tabButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 11,
    paddingHorizontal: space.md,
    borderRadius: radius.pill,
  },
  tabLabel: {
    fontSize: 12.5,
    letterSpacing: -0.1,
  },
});
