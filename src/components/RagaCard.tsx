import { useEffect, useState } from 'react';
import { AppState, Pressable, StyleSheet, Text, View } from 'react-native';
import { openLink } from '../lib/event-actions';
import { RAGA_WATCHES, ragaUrl, watchAt, watchHours, type RagaWatch } from '../lib/ragas';
import { usePreferences } from '../state/preferences';
import { useTheme } from '../theme/useTheme';
import { font, radius, space, type } from '../theme/tokens';

/** The current watch, kept right while the app stays open or comes back to the front. */
function useRagaWatch(): RagaWatch {
  const [watch, setWatch] = useState(() => watchAt(new Date()));
  useEffect(() => {
    const refresh = () => setWatch(watchAt(new Date()));
    const timer = setInterval(refresh, 30000);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });
    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, []);
  return watch;
}

/** Ragas for this part of the day. Can be switched off in Personalise. */
export function RagaCard() {
  const { showRagas } = usePreferences();
  return showRagas ? <RagaCardBody /> : null;
}

function RagaCardBody() {
  const { colors, shadow } = useTheme();
  const current = useRagaWatch();
  const [wholeDay, setWholeDay] = useState(false);
  const [failed, setFailed] = useState(false);

  const open = async (raga: string) => {
    setFailed(false);
    try {
      await openLink(ragaUrl(raga));
    } catch {
      setFailed(true);
    }
  };

  const buttons = (watch: RagaWatch) => (
    <View style={styles.ragas}>
      {watch.ragas.map((raga) => (
        <Pressable
          key={raga}
          onPress={() => open(raga)}
          accessibilityRole="link"
          accessibilityLabel={`Raga ${raga}, find on YouTube`}
          style={({ pressed }) => [
            styles.raga,
            { backgroundColor: colors.accentSoft, borderColor: `${colors.accent}55` },
            pressed && { opacity: 0.7 },
          ]}
        >
          <View style={[styles.play, { borderLeftColor: colors.accentInk }]} />
          <Text style={[styles.ragaName, { color: colors.accentInk }]}>{raga}</Text>
        </Pressable>
      ))}
    </View>
  );

  return (
    <View
      style={[styles.card, shadow.card, { backgroundColor: colors.card, borderColor: colors.rule }]}
    >
      <View style={styles.head}>
        <Text style={[type.heading, { color: colors.ink }]}>Ragas for now</Text>
        <Text style={[type.caption, { color: colors.inkSoft }]}>
          {current.name}, {watchHours(current)}
        </Text>
      </View>

      {buttons(current)}

      {wholeDay
        ? RAGA_WATCHES.filter((watch) => watch !== current).map((watch) => (
            <View key={watch.startHour} style={[styles.watch, { borderTopColor: colors.rule }]}>
              <Text style={[type.caption, { color: colors.inkSoft }]}>
                <Text style={{ fontFamily: font.bold, color: colors.ink }}>{watch.name}</Text>,{' '}
                {watchHours(watch)}
              </Text>
              {buttons(watch)}
            </View>
          ))
        : null}

      <View style={styles.foot}>
        <Text style={[type.caption, styles.note, { color: colors.inkSoft }]}>
          {failed ? 'YouTube could not be opened.' : 'Finds Sahaja Yoga music on YouTube'}
        </Text>
        <Pressable
          onPress={() => setWholeDay((shown) => !shown)}
          accessibilityRole="button"
          accessibilityState={{ expanded: wholeDay }}
          style={({ pressed }) => [styles.more, pressed && { opacity: 0.6 }]}
        >
          <Text style={[type.caption, { color: colors.accentInk, fontFamily: font.bold }]}>
            {wholeDay ? 'Show less' : 'Whole day'}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.xl,
    borderWidth: 1,
    paddingHorizontal: space.lg,
    paddingTop: space.md + 2,
    paddingBottom: space.xs,
    gap: space.sm + 2,
  },
  head: { gap: 1 },
  ragas: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  raga: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingHorizontal: space.md + 2,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  ragaName: { fontFamily: font.bold, fontSize: 13.5 },
  play: {
    width: 0,
    height: 0,
    borderTopWidth: 4.5,
    borderBottomWidth: 4.5,
    borderLeftWidth: 7,
    borderTopColor: 'transparent',
    borderBottomColor: 'transparent',
  },
  watch: { borderTopWidth: 1, paddingTop: space.md, gap: space.sm },
  foot: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  note: { flex: 1 },
  more: { minHeight: 44, justifyContent: 'center', paddingLeft: space.sm },
});
