import { useMemo, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { getDocumentAsync } from 'expo-document-picker';
import { DatePickerField } from './DateTimePickers';
import { TogglePill } from './TogglePill';
import { likelyDuplicate, readEventList, templateCsv, type EventList } from '../lib/event-list';
import { googleSheetLink, readFile, readGoogleSheet } from '../lib/import-events';
import { downloadText } from '../lib/event-actions';
import { HOME_CENTER } from '../lib/centers';
import { shortDate, todayIso } from '../lib/dates';
import {
  useCommunityEvents,
  useDeleteCommunityEvents,
  useInsertCommunityEvents,
} from '../state/community-events';
import { useTheme } from '../theme/useTheme';
import { font, radius, space, type } from '../theme/tokens';

const LABELS = {
  public_program: 'Public program',
  seminar: 'Seminar',
  workshop: 'Workshop',
  other: 'Other',
  puja: 'Local puja',
};

const EXAMPLE = `January 2027
Jan 2 (Sat)  New Year Puja (6 pm)
Jan 23-24  Barrie Self-Realization Event`;

const clock = (time: string) => {
  const [hour, minute] = time.split(':').map(Number);
  return `${hour % 12 || 12}${minute ? `:${String(minute).padStart(2, '0')}` : ''} ${hour < 12 ? 'am' : 'pm'}`;
};

interface Edit {
  title?: string;
  event_date?: string;
  venue_name?: string;
}

/**
 * Adds a whole month of events at once, from a flyer photo, PDF, spreadsheet,
 * Google Sheet or pasted text. Everything goes through the same preview.
 */
export function ImportEvents() {
  const { colors, shadow } = useTheme();
  const { rows } = useCommunityEvents();
  const insert = useInsertCommunityEvents();
  const remove = useDeleteCommunityEvents();

  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  /** Rows from a spreadsheet, which take the place of the text box. */
  const [sheet, setSheet] = useState<{ name: string; list: EventList } | null>(null);
  const [reading, setReading] = useState(false);
  /** The admin's own ticks, by event. Anything else follows the duplicate check. */
  const [choices, setChoices] = useState<Record<string, boolean>>({});
  /** Corrections typed into the preview. */
  const [edits, setEdits] = useState<Record<string, Edit>>({});
  const [editing, setEditing] = useState<Record<string, boolean>>({});
  const [saved, setSaved] = useState<{ ids: string[]; published: boolean } | null>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const link = googleSheetLink(text);
  const list = useMemo(
    () =>
      sheet?.list ??
      (link ? { events: [], unused: [] } : readEventList(text, todayIso())),
    [sheet, link, text],
  );
  const items = list.events.map((event, index) => {
    const key = `${index}:${event.input.event_date}:${event.input.title}`;
    const edit = edits[key] ?? {};
    const input = { ...event.input, ...edit };
    if (input.end_date && input.end_date <= input.event_date) input.end_date = null;
    if (edit.venue_name !== undefined) {
      input.venue_name = edit.venue_name.trim() || null;
      if (edit.venue_name.trim()) {
        input.description =
          input.description
            ?.replace('Time and place to be', 'Time to be')
            .replace('Place to be confirmed. ', '') ?? null;
      }
    }
    const warnings = edit.event_date ? [] : event.warnings;
    const duplicate = likelyDuplicate(input, rows);
    const ready = !!input.title.trim() && !!input.event_date;
    return { input, warnings, key, duplicate, ready, on: ready && (choices[key] ?? !duplicate) };
  });
  const chosen = items.filter((item) => item.on);
  const undated = items.filter((item) => !item.input.event_date).length;
  const busy = insert.isPending || remove.isPending || reading;

  const clear = () => {
    setSheet(null);
    setText('');
    setChoices({});
    setEdits({});
    setEditing({});
  };

  const change = (key: string, edit: Edit) =>
    setEdits((prev) => ({ ...prev, [key]: { ...prev[key], ...edit } }));

  const load = async (work: () => Promise<void>) => {
    setMessage(null);
    setReading(true);
    try {
      await work();
    } catch (error) {
      setMessage({ ok: false, text: (error as Error).message });
    } finally {
      setReading(false);
    }
  };

  const chooseFile = () =>
    load(async () => {
      const picked = await getDocumentAsync({ base64: false });
      if (picked.canceled) return;
      const { uri, name, mimeType } = picked.assets[0];
      const result = await readFile(uri, name, mimeType, todayIso());
      clear();
      if ('list' in result) setSheet({ name, list: result.list });
      else setText(result.text.trim());
      if (result.note) setMessage({ ok: true, text: result.note });
    });

  const openSheet = (url: string) =>
    load(async () => {
      const found = await readGoogleSheet(url, todayIso());
      clear();
      setSheet({ name: 'Google Sheet', list: found });
    });

  const save = async (publish: boolean) => {
    setMessage(null);
    try {
      const added = await insert.mutateAsync(
        chosen.map(({ input }) => ({ ...input, published: publish })),
      );
      setSaved({ ids: added.map((row) => row.id), published: publish });
      clear();
    } catch (error) {
      setMessage({ ok: false, text: `Nothing was saved. ${(error as Error).message}` });
    }
  };

  const undo = async () => {
    if (!saved) return;
    setMessage(null);
    try {
      await remove.mutateAsync(saved.ids);
      setSaved(null);
      setMessage({ ok: true, text: 'Those events were removed.' });
    } catch (error) {
      setMessage({ ok: false, text: (error as Error).message });
    }
  };

  const count = (n: number) => `${n} ${n === 1 ? 'event' : 'events'}`;

  return (
    <View
      style={[styles.card, shadow.card, { backgroundColor: colors.card, borderColor: colors.rule }]}
    >
      <Pressable
        onPress={() => setOpen((shown) => !shown)}
        accessibilityRole="button"
        aria-expanded={open}
        style={styles.header}
      >
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={[type.title, { color: colors.ink }]}>Add several events</Text>
          <Text style={[type.caption, { color: colors.inkSoft }]}>
            From a photo, PDF, spreadsheet, Google Sheet or text
          </Text>
        </View>
        <Text style={[type.caption, { color: colors.accentInk, fontFamily: font.bold }]}>
          {open ? 'Close' : 'Open'}
        </Text>
      </Pressable>

      {message ? (
        <Text style={[type.caption, { color: message.ok ? colors.inkSoft : colors.hot }]}>
          {message.text}
        </Text>
      ) : null}

      {saved ? (
        <View style={[styles.saved, { backgroundColor: colors.accentSoft }]}>
          <Text style={[type.bodyStrong, { color: colors.accentInk, flex: 1 }]}>
            {count(saved.ids.length)} {saved.published ? 'published' : 'saved as drafts'}
          </Text>
          <Pressable
            onPress={undo}
            disabled={busy}
            accessibilityRole="button"
            style={[styles.small, { borderColor: colors.ruleStrong, backgroundColor: colors.card }]}
          >
            <Text style={[type.caption, { color: colors.ink, fontFamily: font.bold }]}>
              {remove.isPending ? 'Removing…' : 'Undo'}
            </Text>
          </Pressable>
        </View>
      ) : null}

      {open ? (
        <>
          <View style={styles.buttons}>
            <Pressable
              onPress={chooseFile}
              disabled={busy}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.choose,
                { backgroundColor: colors.pujaGradStart },
                (pressed || busy) && { opacity: 0.6 },
              ]}
            >
              <Text style={[type.bodyStrong, { color: '#FFFDF9' }]}>
                {reading ? 'Reading…' : 'Choose a file'}
              </Text>
            </Pressable>
            {Platform.OS === 'web' ? (
              <Pressable
                onPress={() => downloadText('event-template.csv', templateCsv(), 'text/csv')}
                accessibilityRole="button"
                style={[styles.small, { borderColor: colors.ruleStrong, backgroundColor: colors.card }]}
              >
                <Text style={[type.caption, { color: colors.ink, fontFamily: font.bold }]}>
                  Get spreadsheet template
                </Text>
              </Pressable>
            ) : null}
          </View>
          <Text style={[type.caption, { color: colors.inkSoft }]}>
            Photo, PDF, Excel (.xlsx) or CSV. Photos and PDFs are sent to Google Gemini to be read.
          </Text>

          {sheet ? (
            <View style={[styles.saved, { backgroundColor: colors.paperSunken }]}>
              <Text style={[type.bodyStrong, { color: colors.ink, flex: 1 }]} numberOfLines={1}>
                {sheet.name}
              </Text>
              <Pressable
                onPress={clear}
                accessibilityRole="button"
                style={[styles.small, { borderColor: colors.ruleStrong, backgroundColor: colors.card }]}
              >
                <Text style={[type.caption, { color: colors.ink, fontFamily: font.bold }]}>Clear</Text>
              </Pressable>
            </View>
          ) : (
            <>
              <Text style={[type.bodyStrong, { color: colors.ink }]}>
                Or paste text or a Google Sheets link
              </Text>
            <TextInput
              value={text}
              onChangeText={setText}
              multiline
              accessibilityLabel="Event list"
              placeholder={EXAMPLE}
              placeholderTextColor={colors.inkFaint}
              textAlignVertical="top"
              style={[
                type.body,
                styles.input,
                {
                  color: colors.ink,
                  borderColor: colors.ruleStrong,
                  backgroundColor: colors.paperSunken,
                },
              ]}
            />
              {link ? (
                <Pressable
                  onPress={() => openSheet(link)}
                  disabled={busy}
                  accessibilityRole="button"
                  style={[styles.choose, { backgroundColor: colors.pujaGradStart }]}
                >
                  <Text style={[type.bodyStrong, { color: '#FFFDF9' }]}>
                    {reading ? 'Reading…' : 'Read this Google Sheet'}
                  </Text>
                </Pressable>
              ) : null}
            </>
          )}
          <Text style={[type.caption, { color: colors.inkSoft }]}>
            Check every event below before saving. Events with no place go to {HOME_CENTER.name},
            except self-realization programs.
          </Text>

          {(sheet || (text.trim() && !link)) && items.length === 0 ? (
            <Text style={[type.bodyStrong, { color: colors.hot }]}>
              No events found. If the flyer only numbers the days, check that the box above has
              the month and year on its own line, such as “December 2026”.
            </Text>
          ) : null}

          {items.map((item) => {
            const { input, key, duplicate, warnings, on } = item;
            const open = editing[key] ?? !input.event_date;
            const when = !input.event_date ? 'Date needed' : [
              input.end_date
                ? `${shortDate(input.event_date)} – ${shortDate(input.end_date)}`
                : shortDate(input.event_date),
              input.event_date.slice(0, 4),
              input.start_time
                ? [input.start_time, input.end_time]
                    .filter((time) => !!time)
                    .map((time) => clock(time as string))
                    .join(' – ')
                : 'time to be confirmed',
            ].join(' · ');
            return (
              <View key={key} style={[styles.item, { borderTopColor: colors.rule }]}>
                <View style={{ flex: 1, minWidth: 0, gap: 1 }}>
                  <Text style={[type.caption, { color: colors.accentInk }]}>{when}</Text>
                  <Text style={[type.bodyStrong, { color: colors.ink }]}>
                    {input.title || 'No name'}
                  </Text>
                  <Text style={[type.caption, { color: colors.inkSoft }]}>
                    {[
                      LABELS[input.category],
                      input.venue_name ?? 'Place to be confirmed',
                      input.city,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </Text>
                  {[
                    ...warnings,
                    ...(duplicate ? [`May already be in the calendar: ${duplicate.title}.`] : []),
                  ].map((warning) => (
                    <Text key={warning} style={[type.caption, { color: colors.hot }]}>
                      {warning}
                    </Text>
                  ))}
                  {open ? (
                    <View style={styles.edit}>
                      <DatePickerField
                        value={input.event_date}
                        onChange={(event_date) => {
                          setEditing((prev) => ({ ...prev, [key]: true }));
                          change(key, { event_date });
                        }}
                      />
                      {(
                        [
                          ['title', 'Event name', input.title],
                          ['venue_name', 'Place', input.venue_name ?? ''],
                        ] as const
                      ).map(([field, label, value]) => (
                        <TextInput
                          key={field}
                          value={edits[key]?.[field] ?? value}
                          onChangeText={(next) => change(key, { [field]: next })}
                          accessibilityLabel={label}
                          placeholder={label}
                          placeholderTextColor={colors.inkFaint}
                          style={[
                            type.body,
                            styles.editInput,
                            {
                              color: colors.ink,
                              borderColor: colors.ruleStrong,
                              backgroundColor: colors.paperSunken,
                            },
                          ]}
                        />
                      ))}
                    </View>
                  ) : null}
                  <Pressable
                    onPress={() => setEditing((prev) => ({ ...prev, [key]: !open }))}
                    accessibilityRole="button"
                    accessibilityLabel={`${open ? 'Finish editing' : 'Edit'} ${input.title}`}
                    style={styles.editButton}
                  >
                    <Text style={[type.caption, { color: colors.accentInk, fontFamily: font.bold }]}>
                      {open ? 'Done' : 'Edit'}
                    </Text>
                  </Pressable>
                </View>
                <TogglePill
                  value={on}
                  onToggle={() => setChoices((prev) => ({ ...prev, [key]: !on }))}
                  activeColor={colors.pujaGradStart}
                  accessibilityLabel={`Include ${input.title}`}
                />
              </View>
            );
          })}

          {list.unused.length > 0 ? (
            <Text style={[type.caption, { color: colors.inkSoft }]}>
              Not used: {list.unused.join(' / ')}
            </Text>
          ) : null}

          {items.length > 0 ? (
            <>
              {undated > 0 ? (
                <Text style={[type.caption, { color: colors.hot }]}>
                  {count(undated)} still {undated === 1 ? 'needs' : 'need'} a date and will not be
                  saved.
                </Text>
              ) : null}
              {[
                { publish: true, label: `Publish ${count(chosen.length)}` },
                { publish: false, label: 'Save as hidden drafts' },
              ].map(({ publish, label }) => (
                <Pressable
                  key={label}
                  onPress={() => save(publish)}
                  disabled={busy || chosen.length === 0}
                  accessibilityRole="button"
                  style={({ pressed }) => [
                    styles.save,
                    {
                      backgroundColor: publish ? colors.pujaGradStart : colors.card,
                      borderColor: publish ? colors.pujaGradStart : colors.ruleStrong,
                    },
                    (pressed || busy || chosen.length === 0) && { opacity: 0.6 },
                  ]}
                >
                  <Text style={[type.bodyStrong, { color: publish ? '#FFFDF9' : colors.ink }]}>
                    {insert.isPending ? 'Saving…' : label}
                  </Text>
                </Pressable>
              ))}
              <Text style={[type.caption, { color: colors.inkSoft }]}>
                Published events appear in everyone’s calendar. Drafts are seen only by admins.
              </Text>
            </>
          ) : null}
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.xl, borderWidth: 1, padding: space.lg, gap: space.md },
  header: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 44 },
  input: { minHeight: 150, borderWidth: 1, borderRadius: radius.md, padding: space.md },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    borderTopWidth: 1,
    paddingTop: space.md,
  },
  edit: { gap: space.sm, paddingTop: space.sm },
  editInput: {
    minHeight: 44,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
  },
  editButton: { minHeight: 36, justifyContent: 'center', alignSelf: 'flex-start' },
  saved: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    borderRadius: radius.md,
    padding: space.md,
  },
  small: {
    minHeight: 40,
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: space.lg,
  },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.sm },
  choose: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
    paddingHorizontal: space.lg + 4,
  },
  save: {
    minHeight: 48,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
  },
});
