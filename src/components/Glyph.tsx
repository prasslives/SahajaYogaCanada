import { View, StyleSheet } from 'react-native';
import type { EventCategory } from '../domain/types';

/**
 * Minimal geometric category emblems built from pure Views so they stay razor
 * sharp across iOS, Android, and Web without an icon-font dependency.
 */
export function CategoryGlyph({
  category,
  color,
  size = 16,
}: {
  category: EventCategory;
  color: string;
  size?: number;
}) {
  switch (category) {
    case 'puja':
      // Sacred lotus / flame petal triad
      return (
        <View style={[styles.box, { width: size, height: size }]}>
          <View
            style={{
              width: size * 0.42,
              height: size * 0.72,
              borderRadius: size * 0.4,
              backgroundColor: color,
            }}
          />
          <View
            style={{
              position: 'absolute',
              left: size * 0.12,
              bottom: size * 0.14,
              width: size * 0.32,
              height: size * 0.52,
              borderRadius: size * 0.3,
              backgroundColor: color,
              opacity: 0.55,
              transform: [{ rotate: '-28deg' }],
            }}
          />
          <View
            style={{
              position: 'absolute',
              right: size * 0.12,
              bottom: size * 0.14,
              width: size * 0.32,
              height: size * 0.52,
              borderRadius: size * 0.3,
              backgroundColor: color,
              opacity: 0.55,
              transform: [{ rotate: '28deg' }],
            }}
          />
        </View>
      );

    case 'religious_festival':
      // Four-point radiant star (diya sparkle)
      return (
        <View style={[styles.box, { width: size, height: size }]}>
          <View
            style={{
              position: 'absolute',
              width: size * 0.62,
              height: size * 0.62,
              borderRadius: size * 0.12,
              backgroundColor: color,
              transform: [{ rotate: '45deg' }],
            }}
          />
          <View
            style={{
              position: 'absolute',
              width: size * 0.62,
              height: size * 0.62,
              borderRadius: size * 0.12,
              backgroundColor: color,
              opacity: 0.45,
            }}
          />
        </View>
      );

    case 'astronomical':
      // Celestial crescent / eclipse orb
      return (
        <View style={[styles.box, { width: size, height: size }]}>
          <View
            style={{
              width: size * 0.78,
              height: size * 0.78,
              borderRadius: size * 0.4,
              borderWidth: 2,
              borderColor: color,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <View
              style={{
                width: size * 0.34,
                height: size * 0.34,
                borderRadius: size * 0.2,
                backgroundColor: color,
                transform: [{ translateX: -1.5 }],
              }}
            />
          </View>
        </View>
      );

    default:
      // Community gathering / circular beacon
      return (
        <View style={[styles.box, { width: size, height: size }]}>
          <View
            style={{
              width: size * 0.72,
              height: size * 0.72,
              borderRadius: size * 0.4,
              borderWidth: 2,
              borderColor: color,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <View
              style={{
                width: size * 0.26,
                height: size * 0.26,
                borderRadius: size * 0.2,
                backgroundColor: color,
              }}
            />
          </View>
        </View>
      );
  }
}

const styles = StyleSheet.create({
  box: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
