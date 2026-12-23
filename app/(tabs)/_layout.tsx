import { useEffect, type ComponentProps } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Tabs, useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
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
      style={[styles.dockHost, { paddingBottom: Math.max(insets.bottom, space.sm + 4) }]}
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

          if (focused) {
            return (
              <Pressable
                key={route.key}
                onPress={onPress}
                accessibilityRole="tab"
                accessibilityState={{ selected: true }}
                accessibilityLabel={meta.label}
                style={styles.tabWrap}
              >
                <LinearGradient
                  colors={[colors.pujaGradStart, colors.pujaGradEnd]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.tabActive}
                >
                  <TabIcon name={meta.icon} color="#FFFDF9" focused />
                  <Text style={[styles.tabLabel, { color: '#FFFDF9', fontFamily: font.bold }]}>
                    {meta.label}
                  </Text>
                </LinearGradient>
              </Pressable>
            );
          }

          return (
            <Pressable
              key={route.key}
              onPress={onPress}
              accessibilityRole="tab"
              accessibilityState={{ selected: false }}
              accessibilityLabel={meta.label}
              style={({ pressed }) => [
                styles.tabWrap,
                styles.tabInactive,
                pressed && { opacity: 0.72 },
              ]}
            >
              <TabIcon name={meta.icon} color={colors.inkSoft} focused={false} />
              <Text
                style={[
                  styles.tabLabel,
                  { color: colors.inkSoft, fontFamily: font.semibold },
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
    gap: 4,
    padding: 5,
    borderRadius: radius.pill,
    borderWidth: 1,
    width: '100%',
    maxWidth: 320,
  },
  tabWrap: {
    flex: 1,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
  tabActive: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: space.sm + 2,
  },
  tabInactive: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: space.sm + 2,
  },
  tabLabel: {
    fontSize: 12,
    letterSpacing: -0.1,
  },
});
