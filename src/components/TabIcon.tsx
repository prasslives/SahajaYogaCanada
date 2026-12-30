import { View, StyleSheet, type ColorValue } from 'react-native';

export type TabIconName = 'month' | 'pujas' | 'agenda';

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

  // The puja year: dates strung along one line
  if (name === 'pujas') {
    return (
      <View style={[styles.box, { opacity }]}>
        <View style={[styles.yearLine, { backgroundColor: color }]} />
        <View style={styles.yearNodes}>
          {[5, 8, 5].map((size, index) => (
            <View
              key={index}
              style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color }}
            />
          ))}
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
  yearLine: { position: 'absolute', width: 18, height: 1.8, borderRadius: 1 },
  yearNodes: {
    width: 22,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  line: { flexDirection: 'row', alignItems: 'center', gap: 3.5, height: 5.5 },
  bullet: { width: 3.2, height: 3.2, borderRadius: 1.6 },
  rule: { height: 2, borderRadius: 1 },
});
