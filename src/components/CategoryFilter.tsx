import { ScrollView, Pressable, Text, View, StyleSheet } from 'react-native';
import { useFilters } from '../state/filters';
import { useTheme, useCategoryColor, useCategorySoft } from '../theme/useTheme';
import { categoryLabel, radius, space, type } from '../theme/tokens';
import { ScreenColumn } from './ScreenShell';

export function CategoryFilter({ wide = false }: { wide?: boolean }) {
  const { available, showChips, isOn, toggle } = useFilters();
  const { colors, shadow } = useTheme();
  const colorFor = useCategoryColor();
  const softFor = useCategorySoft();

  if (!showChips) return null;

  return (
    <ScreenColumn wide={wide}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.strip}
      >
        {available.map((category) => {
          const on = isOn(category);
          const accent = colorFor(category);
          const soft = softFor(category);
          return (
            <Pressable
              key={category}
              onPress={() => toggle(category)}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              style={({ pressed }) => [
                styles.chip,
                on && shadow.subtle,
                {
                  backgroundColor: on ? colors.ink : colors.card,
                  borderColor: on ? colors.ink : colors.rule,
                  opacity: pressed ? 0.78 : 1,
                },
              ]}
            >
              <View
                style={[
                  styles.dotWrap,
                  { backgroundColor: on ? 'rgba(255,255,255,0.16)' : soft },
                ]}
              >
                <View style={[styles.dot, { backgroundColor: accent }]} />
              </View>
              <Text
                style={[
                  type.caption,
                  styles.label,
                  { color: on ? colors.paper : colors.inkSoft },
                ]}
              >
                {categoryLabel[category]}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </ScreenColumn>
  );
}

const styles = StyleSheet.create({
  strip: {
    paddingHorizontal: space.md,
    gap: space.sm,
    paddingTop: space.md,
    paddingBottom: space.xs,
    alignItems: 'center',
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingLeft: 7,
    paddingRight: space.md + 2,
    paddingVertical: 7,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  dotWrap: {
    width: 18,
    height: 18,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: { width: 7, height: 7, borderRadius: 4 },
  label: { letterSpacing: -0.1 },
});
