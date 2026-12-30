import { ScrollView, Pressable, Text, View, StyleSheet } from 'react-native';
import { useFilters } from '../state/filters';
import { useTheme, useCategoryColor, useCategorySoft } from '../theme/useTheme';
import { categoryLabel, font, radius, space } from '../theme/tokens';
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
              hitSlop={{ top: 6, bottom: 4 }}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              style={({ pressed }) => [
                styles.chip,
                on && shadow.subtle,
                {
                  backgroundColor: on ? soft : colors.card,
                  borderColor: on ? `${accent}66` : colors.rule,
                  opacity: pressed ? 0.72 : 1,
                },
              ]}
            >
              <View style={[styles.dot, { backgroundColor: on ? accent : colors.inkFaint }]} />
              <Text
                style={[
                  styles.label,
                  {
                    color: on ? accent : colors.inkSoft,
                    fontFamily: on ? font.bold : font.semibold,
                  },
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
    gap: 6,
    paddingTop: space.sm,
    paddingBottom: 2,
    alignItems: 'center',
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 36,
    paddingHorizontal: 12,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  dot: { width: 7, height: 7, borderRadius: 4 },
  label: { fontSize: 12, letterSpacing: -0.1 },
});
