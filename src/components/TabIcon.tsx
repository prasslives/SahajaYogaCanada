import { View, StyleSheet, type ColorValue } from 'react-native';

export type TabIconName = 'month' | 'week' | 'agenda';

/**
 * Refined geometric navigation icons built from crisp Views.
 */
export function TabIcon({
  name,
  color,
  focused,
}: {
  name: TabIconName;
  color: ColorValue;
  focused: boolean;
}) {
  const opacity = focused ? 1 : 0.72;

  if (name === 'agenda') {
    return (
      <View style={[styles.box, { opacity }]}>
        {[13, 10, 12].map((width, index) => (
          <View key={index} style={styles.line}>
            <View style={[styles.bullet, { backgroundColor: color }]} />
            <View style={[styles.rule, { width, backgroundColor: color }]} />
          </View>
        ))}
      </View>
    );
  }

  if (name === 'week') {
    return (
      <View style={[styles.box, { opacity }]}>
        <View style={[styles.calFrame, { borderColor: color }]}>
          <View style={[styles.calBar, { backgroundColor: color }]} />
          <View style={styles.weekCols}>
            {[0, 1, 2].map((i) => (
              <View
                key={i}
                style={[
                  styles.weekPill,
                  { backgroundColor: color, opacity: i === 1 ? 1 : 0.5 },
                ]}
              />
            ))}
          </View>
        </View>
      </View>
    );
  }

  // Month: crisp 3x3 rounded calendar dots inside minimal frame
  return (
    <View style={[styles.box, { opacity }]}>
      <View style={[styles.calFrame, { borderColor: color }]}>
        <View style={[styles.calBar, { backgroundColor: color }]} />
        <View style={styles.monthDots}>
          {[0, 1].map((row) => (
            <View key={row} style={styles.row}>
              {[0, 1, 2].map((col) => (
                <View key={col} style={[styles.dot, { backgroundColor: color }]} />
              ))}
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { width: 22, height: 20, alignItems: 'center', justifyContent: 'center' },
  calFrame: {
    width: 19,
    height: 17,
    borderRadius: 5,
    borderWidth: 1.6,
    overflow: 'hidden',
    alignItems: 'center',
  },
  calBar: {
    width: '100%',
    height: 3.5,
  },
  monthDots: {
    flex: 1,
    justifyContent: 'center',
    gap: 2.5,
  },
  row: { flexDirection: 'row', gap: 2.5 },
  dot: { width: 2.8, height: 2.8, borderRadius: 1.4 },
  weekCols: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2.5,
  },
  weekPill: {
    width: 3,
    height: 7.5,
    borderRadius: 1.5,
  },
  line: { flexDirection: 'row', alignItems: 'center', gap: 3.5, height: 5.5 },
  bullet: { width: 3.2, height: 3.2, borderRadius: 1.6 },
  rule: { height: 2, borderRadius: 1 },
});
