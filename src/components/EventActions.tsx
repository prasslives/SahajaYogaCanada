import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { CalendarEvent } from '../domain/types';
import {
  addToCalendar,
  directionsUrl,
  emailUrl,
  openLink,
  phoneUrl,
  safeWebUrl,
  shareEvent,
} from '../lib/event-actions';
import { useTheme } from '../theme/useTheme';
import { font, radius, space, type } from '../theme/tokens';

/** Buttons for an event. Each one appears only when it has something to act on. */
export function EventActions({ event }: { event: CalendarEvent }) {
  const { colors } = useTheme();
  const [notice, setNotice] = useState<string | null>(null);

  const directions = directionsUrl(event);
  const phone = phoneUrl(event);
  const email = emailUrl(event);
  const website = safeWebUrl(event.externalUrl);

  const run = async (action: () => Promise<unknown>, failure: string) => {
    setNotice(null);
    try {
      if ((await action()) === 'copied') setNotice('Event details copied.');
    } catch (error) {
      const detail = error instanceof Error && error.message.startsWith('Allow ');
      setNotice(detail ? error.message : failure);
    }
  };

  const actions = [
    directions && {
      label: 'Directions',
      onPress: () => run(() => openLink(directions), 'Maps could not be opened.'),
    },
    phone && {
      label: 'Call',
      onPress: () => run(() => openLink(phone), 'This device cannot place calls.'),
    },
    email && {
      label: 'Email',
      onPress: () => run(() => openLink(email), 'No email app is set up on this device.'),
    },
    {
      label: 'Add to calendar',
      onPress: () => run(() => addToCalendar(event), 'The calendar could not be opened.'),
    },
    website && {
      label: 'Website',
      onPress: () => run(() => openLink(website), 'The website could not be opened.'),
    },
    {
      label: 'Share',
      onPress: () => run(() => shareEvent(event), 'Sharing is not available here.'),
    },
  ].filter((action) => !!action);

  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        {actions.map(({ label, onPress }, index) => {
          const primary = index === 0;
          return (
            <Pressable
              key={label}
              onPress={onPress}
              accessibilityRole="button"
              accessibilityLabel={`${label}: ${event.title}`}
              style={({ pressed }) => [
                styles.button,
                {
                  backgroundColor: primary ? colors.pujaGradStart : colors.card,
                  borderColor: primary ? colors.pujaGradStart : colors.ruleStrong,
                },
                pressed && { opacity: 0.75 },
              ]}
            >
              <Text style={[styles.label, { color: primary ? '#FFFDF9' : colors.ink }]}>
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>
      {notice ? (
        <Text
          accessibilityLiveRegion="polite"
          style={[type.caption, { color: colors.inkSoft }]}
        >
          {notice}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.xs + 2, paddingTop: space.sm },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  button: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: space.md + 2,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  label: { fontFamily: font.bold, fontSize: 13 },
});
