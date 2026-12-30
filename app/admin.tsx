import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import {
  Masthead,
  MastheadBack,
  MastheadThemeToggle,
} from '../src/components/Masthead';
import { AppBackdrop, ScreenColumn, useIsDesktop } from '../src/components/ScreenShell';
import { ImportEvents } from '../src/components/ImportEvents';
import { TogglePill } from '../src/components/TogglePill';
import { DatePickerField, TimePickerField } from '../src/components/DateTimePickers';
import { useAuth, type AdminMember, type AdminRole } from '../src/state/auth';
import {
  uploadEventFlyer,
  useCommunityEvents,
  useDeleteCommunityEvent,
  usePublishCommunityEvents,
  useSaveCommunityEvent,
  type CommunityCategory,
  type CommunityEventInput,
  type CommunityEventRow,
} from '../src/state/community-events';
import { supabase } from '../src/lib/supabase';
import { useTheme } from '../src/theme/useTheme';
import { photoForScreen } from '../src/theme/mastheads';
import { categoryColor, font, radius, space, type } from '../src/theme/tokens';
import { todayIso } from '../src/lib/dates';

const CATEGORIES: { id: CommunityCategory; label: string }[] = [
  { id: 'public_program', label: 'Public Program' },
  { id: 'seminar', label: 'Seminar' },
  { id: 'workshop', label: 'Workshop' },
  { id: 'other', label: 'Other' },
  { id: 'puja', label: 'Local Puja' },
];

interface FormState {
  id?: string;
  category: CommunityCategory;
  title: string;
  event_date: string;
  end_date: string;
  all_day: boolean;
  start_time: string;
  end_time: string;
  venue_name: string;
  address: string;
  city: string;
  contact_name: string;
  contact_phone: string;
  contact_email: string;
  description: string;
  image_url: string;
  published: boolean;
}

const emptyForm = (): FormState => {
  const today = todayIso();
  return {
    category: 'public_program',
    title: '',
    event_date: today,
    end_date: today,
    all_day: false,
    start_time: '10:00',
    end_time: '13:00',
    venue_name: '',
    address: '',
    city: 'Toronto',
    contact_name: '',
    contact_phone: '',
    contact_email: '',
    description: '',
    image_url: '',
    published: true,
  };
};

export default function AdminScreen() {
  const { colors, scheme, shadow } = useTheme();
  const insets = useSafeAreaInsets();
  const isDesktop = useIsDesktop();
  const router = useRouter();
  const auth = useAuth();
  const { rows, isFetching, refetch } = useCommunityEvents();
  const saveMutation = useSaveCommunityEvent();
  const deleteMutation = useDeleteCommunityEvent();
  const publishEvents = usePublishCommunityEvents();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);

  const [form, setForm] = useState<FormState>(emptyForm);
  const [uploadingFlyer, setUploadingFlyer] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ kind: 'ok' | 'err'; text: string } | null>(
    null,
  );
  const [members, setMembers] = useState<AdminMember[]>([]);

  const loadMembers = useCallback(async () => {
    if (!supabase || !auth.isCoordinator) {
      setMembers([]);
      return;
    }
    const { data } = await supabase
      .from('admin_members')
      .select('user_id, email, display_name, role, created_at')
      .order('role', { ascending: false })
      .order('email', { ascending: true });
    if (data) setMembers(data as AdminMember[]);
  }, [auth.isCoordinator]);

  useEffect(() => {
    void loadMembers();
  }, [loadMembers]);

  const goBackOrHome = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)');
  };

  const handleLogin = async () => {
    setAuthError(null);
    if (!email.trim() || !password) {
      setAuthError('Enter both email and password.');
      return;
    }
    setSigningIn(true);
    const result = await auth.signIn(email, password);
    setSigningIn(false);
    if (result.error) setAuthError(result.error);
    else {
      setPassword('');
      void refetch();
    }
  };

  const handlePickFlyer = async () => {
    setStatusMessage(null);
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.82,
    });
    if (res.canceled || !res.assets[0]) return;
    const asset = res.assets[0];
    setUploadingFlyer(true);
    try {
      const publicUrl = await uploadEventFlyer(asset.uri, asset.mimeType ?? 'image/jpeg');
      setForm((prev) => ({ ...prev, image_url: publicUrl }));
      setStatusMessage({ kind: 'ok', text: 'Flyer uploaded.' });
    } catch (err) {
      setStatusMessage({ kind: 'err', text: (err as Error).message });
    } finally {
      setUploadingFlyer(false);
    }
  };

  const handleSave = async () => {
    setStatusMessage(null);
    if (!form.title.trim()) {
      setStatusMessage({ kind: 'err', text: 'Please enter an event title.' });
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(form.event_date.trim())) {
      setStatusMessage({ kind: 'err', text: 'Start date must be formatted as YYYY-MM-DD.' });
      return;
    }
    const startDate = form.event_date.trim();
    const rawEnd = form.end_date.trim();
    if (rawEnd && !/^\d{4}-\d{2}-\d{2}$/.test(rawEnd)) {
      setStatusMessage({ kind: 'err', text: 'End date must be formatted as YYYY-MM-DD.' });
      return;
    }
    if (rawEnd && rawEnd < startDate) {
      setStatusMessage({ kind: 'err', text: 'End date cannot be earlier than start date.' });
      return;
    }
    const endDate = rawEnd && rawEnd > startDate ? rawEnd : null;

    const input: CommunityEventInput = {
      category: form.category,
      title: form.title.trim(),
      event_date: startDate,
      end_date: endDate,
      all_day: form.all_day,
      start_time: form.all_day ? null : form.start_time.trim() || null,
      end_time: form.all_day ? null : form.end_time.trim() || null,
      venue_name: form.venue_name.trim() || null,
      address: form.address.trim() || null,
      city: form.city.trim() || 'Toronto',
      province: 'ON',
      contact_name: form.contact_name.trim() || null,
      contact_phone: form.contact_phone.trim() || null,
      contact_email: form.contact_email.trim() || null,
      description: form.description.trim() || null,
      image_url: form.image_url.trim() || null,
      published: form.published,
    };

    try {
      await saveMutation.mutateAsync({ id: form.id, input });
      setStatusMessage({
        kind: 'ok',
        text: form.id
          ? `Updated "${input.title}" on ${input.event_date}.`
          : !input.published
            ? `Draft saved: "${input.title}" (${input.event_date}).`
            : `Published "${input.title}" to the calendar (${input.event_date})!`,
      });
      setForm(emptyForm());
    } catch (err) {
      setStatusMessage({ kind: 'err', text: (err as Error).message });
    }
  };

  const handleEdit = (row: CommunityEventRow) => {
    setStatusMessage(null);
    setForm({
      id: row.id,
      category: row.category,
      title: row.title,
      event_date: row.event_date,
      end_date: row.end_date ?? row.event_date,
      all_day: row.all_day,
      start_time: row.start_time ?? '',
      end_time: row.end_time ?? '',
      venue_name: row.venue_name ?? '',
      address: row.address ?? '',
      city: row.city ?? 'Toronto',
      contact_name: row.contact_name ?? '',
      contact_phone: row.contact_phone ?? '',
      contact_email: row.contact_email ?? '',
      description: row.description ?? '',
      image_url: row.image_url ?? '',
      published: row.published,
    });
  };

  const setPublished = async (targets: CommunityEventRow[], published: boolean) => {
    setStatusMessage(null);
    try {
      await publishEvents.mutateAsync({ ids: targets.map((row) => row.id), published });
      const what = targets.length === 1 ? `"${targets[0].title}" is` : `${targets.length} events are`;
      setStatusMessage({
        kind: 'ok',
        text: `${what} now ${published ? 'in the calendar' : 'hidden from the calendar'}.`,
      });
    } catch (err) {
      setStatusMessage({ kind: 'err', text: (err as Error).message });
    }
  };

  const canEditRow = (row: CommunityEventRow) =>
    auth.isCoordinator || row.created_by === auth.user?.id;
  const drafts = rows.filter((row) => !row.published && canEditRow(row));

  const handleDelete = async (row: CommunityEventRow) => {
    setStatusMessage(null);
    try {
      await deleteMutation.mutateAsync(row.id);
      if (form.id === row.id) setForm(emptyForm());
      setStatusMessage({ kind: 'ok', text: `Deleted "${row.title}".` });
    } catch (err) {
      setStatusMessage({ kind: 'err', text: (err as Error).message });
    }
  };

  const toggleMemberRole = async (member: AdminMember) => {
    if (!supabase || !auth.isCoordinator || member.user_id === auth.user?.id) return;
    const nextRole: AdminRole = member.role === 'coordinator' ? 'admin' : 'coordinator';
    const { error } = await supabase
      .from('admin_members')
      .update({ role: nextRole })
      .eq('user_id', member.user_id);
    if (!error) void loadMembers();
  };

  const inputStyle = [
    type.body,
    styles.input,
    {
      color: colors.ink,
      borderColor: colors.ruleStrong,
      backgroundColor: colors.paperSunken,
    },
  ];

  return (
    <AppBackdrop>
      <ScrollView
        contentContainerStyle={{ paddingBottom: auth.isAdmin ? insets.bottom + 110 : space.xxl + 24 }}
        showsVerticalScrollIndicator={false}
      >
        <Masthead
          wide={isDesktop && auth.isAdmin}
          date={todayIso()}
          photo={photoForScreen('admin', todayIso())}
          eyebrow="Ontario Council Portal"
          title="Admin"
          meta={
            auth.isAdmin
              ? `${auth.isCoordinator ? 'Coordinator' : 'Admin'} · ${auth.displayName || auth.user?.email}`
              : 'Publish local Ontario programs, seminars and workshops'
          }
          leading={<MastheadBack onPress={goBackOrHome} />}
          action={<MastheadThemeToggle />}
        />

        <ScreenColumn wide={isDesktop && auth.isAdmin} style={styles.body}>
          {!auth.ready ? (
            <View style={styles.center}>
              <ActivityIndicator color={colors.accent} />
            </View>
          ) : !auth.user ? (
            /* Sign-in card */
            <View
              style={[
                styles.card,
                shadow.card,
                { backgroundColor: colors.card, borderColor: colors.rule },
              ]}
            >
              <Text style={[type.title, { color: colors.ink }]}>Admin & Coordinator Sign In</Text>
              <Text style={[type.body, { color: colors.inkSoft }]}>
                Regular practitioners never need to log in. Sign in with your Ontario Council email
                and password to add or edit local events.
              </Text>

              <View style={styles.field}>
                <Text style={[type.micro, styles.label, { color: colors.inkSoft }]}>Email</Text>
                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  autoCapitalize="none"
                  keyboardType="email-address"
                  placeholder="coordinator@sahajayoga.ca"
                  placeholderTextColor={colors.inkFaint}
                  style={inputStyle}
                />
              </View>

              <View style={styles.field}>
                <Text style={[type.micro, styles.label, { color: colors.inkSoft }]}>Password</Text>
                <TextInput
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry
                  placeholder="••••••••"
                  placeholderTextColor={colors.inkFaint}
                  onSubmitEditing={handleLogin}
                  style={inputStyle}
                />
              </View>

              {authError ? (
                <View style={[styles.banner, { backgroundColor: colors.hotSoft }]}>
                  <Text style={[type.caption, { color: colors.hot }]}>{authError}</Text>
                </View>
              ) : null}

              <Pressable
                onPress={handleLogin}
                disabled={signingIn}
                style={({ pressed }) => [styles.primaryWrap, pressed && { opacity: 0.88 }]}
              >
                <LinearGradient
                  colors={[colors.pujaGradStart, colors.pujaGradEnd]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.primary}
                >
                  <Text style={[type.bodyStrong, { color: '#FFFBF5' }]}>
                    {signingIn ? 'Signing in…' : 'Sign in'}
                  </Text>
                </LinearGradient>
              </Pressable>
            </View>
          ) : !auth.isAdmin ? (
            <View
              style={[
                styles.card,
                shadow.card,
                { backgroundColor: colors.card, borderColor: colors.rule },
              ]}
            >
              <Text style={[type.title, { color: colors.ink }]}>Admin Access Pending</Text>
              <Text style={[type.body, { color: colors.inkSoft }]}>
                You are signed in as {auth.user.email}, but your account has not been assigned an
                Admin or Coordinator role yet.
              </Text>
              <View style={[styles.codeBox, { backgroundColor: colors.paperSunken, borderColor: colors.rule }]}>
                <Text style={[type.caption, { color: colors.inkSoft }]} selectable>
                  User ID: {auth.user.id}
                </Text>
              </View>
              <View style={styles.rowButtons}>
                <Pressable
                  onPress={() => void auth.refreshRole()}
                  style={[styles.secondaryBtn, { borderColor: colors.ruleStrong }]}
                >
                  <Text style={[type.caption, { color: colors.ink, fontFamily: font.bold }]}>
                    Check again
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => void auth.signOut()}
                  style={[styles.secondaryBtn, { borderColor: colors.hot }]}
                >
                  <Text style={[type.caption, { color: colors.hot, fontFamily: font.bold }]}>
                    Sign out
                  </Text>
                </Pressable>
              </View>
            </View>
          ) : (
            /* Authenticated Workspace */
            <View style={styles.workspace}>
              {/* Compact header bar */}
              <View
                style={[
                  styles.roleBar,
                  shadow.subtle,
                  { backgroundColor: colors.card, borderColor: colors.rule },
                ]}
              >
                <View style={styles.roleInfo}>
                  <View
                    style={[
                      styles.roleBadge,
                      {
                        backgroundColor: auth.isCoordinator
                          ? colors.upNextGradStart
                          : colors.accentSoft,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        type.micro,
                        {
                          color: auth.isCoordinator ? '#FFFBF5' : colors.accentInk,
                          textTransform: 'uppercase',
                        },
                      ]}
                    >
                      {auth.role}
                    </Text>
                  </View>
                  <Text style={[type.bodyStrong, { color: colors.ink }]} numberOfLines={1}>
                    {auth.displayName || auth.user.email}
                  </Text>
                </View>

                <View style={styles.rowButtons}>
                  <Pressable
                    onPress={() => router.replace('/(tabs)')}
                    style={[styles.secondaryBtn, { borderColor: colors.ruleStrong }]}
                  >
                    <Text style={[type.caption, { color: colors.ink, fontFamily: font.bold }]}>
                      View calendar
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => void auth.signOut()}
                    style={[styles.secondaryBtn, { borderColor: colors.ruleStrong }]}
                  >
                    <Text style={[type.caption, { color: colors.inkSoft, fontFamily: font.bold }]}>
                      Sign out
                    </Text>
                  </Pressable>
                </View>
              </View>

              <ImportEvents />

              {statusMessage ? (
                <View
                  style={[
                    styles.banner,
                    {
                      backgroundColor:
                        statusMessage.kind === 'ok' ? colors.accentSoft : colors.hotSoft,
                    },
                  ]}
                >
                  <Text
                    style={[
                      type.bodyStrong,
                      {
                        color: statusMessage.kind === 'ok' ? colors.accentInk : colors.hot,
                      },
                    ]}
                  >
                    {statusMessage.text}
                  </Text>
                </View>
              ) : null}

              <View style={isDesktop ? styles.columnsDesktop : styles.columnsStacked}>
                {/* Left Column: Clean Single-Flow Event Form */}
                <View
                  style={[
                    styles.card,
                    isDesktop ? styles.formColDesktop : styles.fullWidthCol,
                    shadow.card,
                    { backgroundColor: colors.card, borderColor: colors.rule },
                  ]}
                >
                  <View style={styles.cardHeader}>
                    <View>
                      <Text style={[type.micro, { color: colors.accentInk, textTransform: 'uppercase' }]}>
                        {form.id ? 'Editing Event' : 'New Event'}
                      </Text>
                      <Text style={[type.title, { color: colors.ink }]}>
                        {form.id ? form.title || 'Edit Event' : 'Add Ontario Event'}
                      </Text>
                    </View>
                    {form.id ? (
                      <Pressable
                        onPress={() => setForm(emptyForm())}
                        style={[styles.secondaryBtn, { borderColor: colors.ruleStrong }]}
                      >
                        <Text style={[type.caption, { color: colors.inkSoft, fontFamily: font.bold }]}>
                          Cancel edit
                        </Text>
                      </Pressable>
                    ) : null}
                  </View>

                  {/* Section 1: What & When */}
                  <View style={styles.field}>
                    <Text style={[type.micro, styles.label, { color: colors.inkSoft }]}>
                      Category
                    </Text>
                    <View style={styles.chipWrap}>
                      {CATEGORIES.map((cat) => {
                        const active = form.category === cat.id;
                        const accent = categoryColor[cat.id][scheme];
                        return (
                          <Pressable
                            key={cat.id}
                            onPress={() => setForm((p) => ({ ...p, category: cat.id }))}
                            style={[
                              styles.chip,
                              {
                                backgroundColor: active ? accent : colors.paperSunken,
                                borderColor: active ? accent : colors.rule,
                              },
                            ]}
                          >
                            <Text
                              style={[
                                styles.chipText,
                                { color: active ? '#FFFBF5' : colors.inkSoft },
                              ]}
                            >
                              {cat.label}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  </View>

                  <View style={styles.field}>
                    <Text style={[type.micro, styles.label, { color: colors.inkSoft }]}>
                      Event Title *
                    </Text>
                    <TextInput
                      value={form.title}
                      onChangeText={(title) => setForm((p) => ({ ...p, title }))}
                      placeholder="e.g. Self Realization Event — Taste of Cooksville"
                      placeholderTextColor={colors.inkFaint}
                      style={inputStyle}
                    />
                  </View>

                  <View style={styles.twoCol}>
                    <View style={styles.halfCol}>
                      <Text style={[type.micro, styles.label, { color: colors.inkSoft }]}>
                        Start Date *
                      </Text>
                      <DatePickerField
                        value={form.event_date}
                        onChange={(nextStart) =>
                          setForm((p) => ({
                            ...p,
                            event_date: nextStart,
                            end_date:
                              !p.end_date || p.end_date < nextStart || p.end_date === p.event_date
                                ? nextStart
                                : p.end_date,
                          }))
                        }
                      />
                    </View>
                    <View style={styles.halfCol}>
                      <Text style={[type.micro, styles.label, { color: colors.inkSoft }]}>
                        End Date
                      </Text>
                      <DatePickerField
                        value={form.end_date || form.event_date}
                        minDate={form.event_date}
                        onChange={(nextEnd) =>
                          setForm((p) => ({
                            ...p,
                            end_date: nextEnd < p.event_date ? p.event_date : nextEnd,
                          }))
                        }
                      />
                    </View>
                  </View>

                  {/* Clean dedicated toggle row — never collides with inputs */}
                  <View
                    style={[
                      styles.toggleRow,
                      { backgroundColor: colors.paperSunken, borderColor: colors.rule },
                    ]}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={[type.bodyStrong, { color: colors.ink }]}>All-day event</Text>
                      <Text style={[type.caption, { color: colors.inkSoft }]}>
                        {form.all_day
                          ? 'No specific start or end time'
                          : 'Set start and end times below'}
                      </Text>
                    </View>
                    <TogglePill
                      value={form.all_day}
                      onToggle={() => setForm((p) => ({ ...p, all_day: !p.all_day }))}
                      activeColor={colors.accent}
                      accessibilityLabel="All-day event"
                    />
                  </View>

                  {!form.all_day ? (
                    <View style={styles.twoCol}>
                      <View style={styles.halfCol}>
                        <Text style={[type.micro, styles.label, { color: colors.inkSoft }]}>
                          Start Time
                        </Text>
                        <TimePickerField
                          value={form.start_time}
                          onChange={(start_time) => setForm((p) => ({ ...p, start_time }))}
                        />
                      </View>
                      <View style={styles.halfCol}>
                        <Text style={[type.micro, styles.label, { color: colors.inkSoft }]}>
                          End Time
                        </Text>
                        <TimePickerField
                          value={form.end_time}
                          onChange={(end_time) => setForm((p) => ({ ...p, end_time }))}
                        />
                      </View>
                    </View>
                  ) : null}

                  <View style={[styles.divider, { backgroundColor: colors.rule }]} />

                  {/* Section 2: Location & Contact */}
                  <View style={styles.twoCol}>
                    <View style={styles.halfCol}>
                      <Text style={[type.micro, styles.label, { color: colors.inkSoft }]}>
                        City
                      </Text>
                      <TextInput
                        value={form.city}
                        onChangeText={(city) => setForm((p) => ({ ...p, city }))}
                        placeholder="e.g. Barrie, Brampton, Toronto"
                        placeholderTextColor={colors.inkFaint}
                        style={inputStyle}
                      />
                    </View>
                    <View style={styles.halfCol}>
                      <Text style={[type.micro, styles.label, { color: colors.inkSoft }]}>
                        Venue Name
                      </Text>
                      <TextInput
                        value={form.venue_name}
                        onChangeText={(venue_name) => setForm((p) => ({ ...p, venue_name }))}
                        placeholder="Brampton Ashram"
                        placeholderTextColor={colors.inkFaint}
                        style={inputStyle}
                      />
                    </View>
                  </View>

                  <View style={styles.field}>
                    <Text style={[type.micro, styles.label, { color: colors.inkSoft }]}>
                      Street Address
                    </Text>
                    <TextInput
                      value={form.address}
                      onChangeText={(address) => setForm((p) => ({ ...p, address }))}
                      placeholder="Optional street address"
                      placeholderTextColor={colors.inkFaint}
                      style={inputStyle}
                    />
                  </View>

                  <View style={styles.twoCol}>
                    <View style={styles.halfCol}>
                      <Text style={[type.micro, styles.label, { color: colors.inkSoft }]}>
                        Contact Person
                      </Text>
                      <TextInput
                        value={form.contact_name}
                        onChangeText={(contact_name) => setForm((p) => ({ ...p, contact_name }))}
                        placeholder="Name or Team"
                        placeholderTextColor={colors.inkFaint}
                        style={inputStyle}
                      />
                    </View>
                    <View style={styles.halfCol}>
                      <Text style={[type.micro, styles.label, { color: colors.inkSoft }]}>
                        Phone or Email
                      </Text>
                      <TextInput
                        value={form.contact_phone}
                        onChangeText={(contact_phone) => setForm((p) => ({ ...p, contact_phone }))}
                        placeholder="(416) 555-0100"
                        placeholderTextColor={colors.inkFaint}
                        style={inputStyle}
                      />
                    </View>
                  </View>

                  <View style={[styles.divider, { backgroundColor: colors.rule }]} />

                  {/* Section 3: Notes, Flyer & Visibility */}
                  <View style={styles.field}>
                    <Text style={[type.micro, styles.label, { color: colors.inkSoft }]}>
                      Description / Notes
                    </Text>
                    <TextInput
                      value={form.description}
                      onChangeText={(description) => setForm((p) => ({ ...p, description }))}
                      multiline
                      numberOfLines={3}
                      placeholder="Event details, parking notes, or team info…"
                      placeholderTextColor={colors.inkFaint}
                      style={[...inputStyle, styles.textArea]}
                    />
                  </View>

                  <View style={styles.field}>
                    <Text style={[type.micro, styles.label, { color: colors.inkSoft }]}>
                      Optional Flyer Image
                    </Text>
                    <View style={styles.rowButtons}>
                      <Pressable
                        onPress={handlePickFlyer}
                        disabled={uploadingFlyer}
                        style={[styles.secondaryBtn, { borderColor: colors.ruleStrong }]}
                      >
                        <Text style={[type.caption, { color: colors.ink, fontFamily: font.bold }]}>
                          {uploadingFlyer
                            ? 'Uploading…'
                            : form.image_url
                              ? 'Replace flyer'
                              : 'Upload flyer image'}
                        </Text>
                      </Pressable>
                      {form.image_url ? (
                        <Pressable
                          onPress={() => setForm((p) => ({ ...p, image_url: '' }))}
                          style={[styles.secondaryBtn, { borderColor: colors.hot }]}
                        >
                          <Text style={[type.caption, { color: colors.hot, fontFamily: font.bold }]}>
                            Remove
                          </Text>
                        </Pressable>
                      ) : null}
                    </View>
                    {form.image_url ? (
                      <Image
                        source={{ uri: form.image_url }}
                        style={styles.flyerPreview}
                        contentFit="cover"
                      />
                    ) : null}
                  </View>

                  <View
                    style={[
                      styles.toggleRow,
                      { backgroundColor: colors.paperSunken, borderColor: colors.rule },
                    ]}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={[type.bodyStrong, { color: colors.ink }]}>
                        Visible on calendar
                      </Text>
                      <Text style={[type.caption, { color: colors.inkSoft }]}>
                        {form.published
                          ? 'Published live for all practitioners'
                          : 'Saved as a hidden draft'}
                      </Text>
                    </View>
                    <TogglePill
                      value={form.published}
                      onToggle={() => setForm((p) => ({ ...p, published: !p.published }))}
                      activeColor={colors.upNextGradEnd}
                      accessibilityLabel="Visible on calendar"
                    />
                  </View>
                </View>

                {/* Right Column: Live Events List + Coordinator Roster */}
                <View style={[styles.listColBase, isDesktop ? styles.listColDesktop : styles.fullWidthCol]}>
                  <View
                    style={[
                      styles.card,
                      shadow.card,
                      { backgroundColor: colors.card, borderColor: colors.rule },
                    ]}
                  >
                    <View style={styles.cardHeader}>
                      <Text style={[type.title, { color: colors.ink }]}>
                        All Events ({rows.length})
                      </Text>
                      <Pressable onPress={() => void refetch()}>
                        <Text
                          style={[type.caption, { color: colors.accentInk, fontFamily: font.bold }]}
                        >
                          {isFetching ? 'Syncing…' : 'Refresh'}
                        </Text>
                      </Pressable>
                    </View>

                    {drafts.length > 0 ? (
                      <View style={[styles.draftBar, { backgroundColor: colors.accentSoft }]}>
                        <Text style={[type.caption, { color: colors.ink, flex: 1 }]}>
                          {drafts.length} {drafts.length === 1 ? 'draft is' : 'drafts are'} hidden
                          from the calendar
                        </Text>
                        <Pressable
                          onPress={() => void setPublished(drafts, true)}
                          disabled={publishEvents.isPending}
                          accessibilityRole="button"
                          style={({ pressed }) => [
                            styles.draftBarButton,
                            { backgroundColor: colors.pujaGradStart },
                            (pressed || publishEvents.isPending) && { opacity: 0.6 },
                          ]}
                        >
                          <Text style={[type.caption, { color: '#FFFDF9', fontFamily: font.bold }]}>
                            {drafts.length === 1 ? 'Publish it' : `Publish all ${drafts.length}`}
                          </Text>
                        </Pressable>
                      </View>
                    ) : null}

                    {rows.length === 0 ? (
                      <Text style={[type.body, { color: colors.inkSoft }]}>
                        No local Ontario events yet. Fill in the title & date on the left and press
                        Publish Event below!
                      </Text>
                    ) : (
                      rows.map((row) => {
                        const canEdit = canEditRow(row);
                        return (
                          <View
                            key={row.id}
                            style={[styles.eventItem, { borderColor: colors.rule }]}
                          >
                            <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                              <View style={styles.eventMeta}>
                                <Text
                                  style={[
                                    type.micro,
                                    { color: colors.accentInk, textTransform: 'uppercase' },
                                  ]}
                                >
                                  {row.event_date}
                                  {row.end_date && row.end_date > row.event_date
                                    ? ` – ${row.end_date}`
                                    : ''}
                                  {row.start_time ? ` · ${row.start_time}` : ''}
                                </Text>
                                {!row.published ? (
                                  <View
                                    style={[styles.draftPill, { backgroundColor: colors.hotSoft }]}
                                  >
                                    <Text style={[type.micro, { color: colors.hot }]}>DRAFT</Text>
                                  </View>
                                ) : null}
                              </View>
                              <Text style={[type.bodyStrong, { color: colors.ink }]}>
                                {row.title}
                              </Text>
                              <Text style={[type.caption, { color: colors.inkSoft }]}>
                                {[row.venue_name, row.city].filter(Boolean).join(' · ')}
                              </Text>
                            </View>
                            {canEdit ? (
                              <View style={styles.itemActions}>
                                <Pressable
                                  onPress={() => void setPublished([row], !row.published)}
                                  disabled={publishEvents.isPending}
                                  accessibilityRole="button"
                                  accessibilityLabel={`${row.published ? 'Hide' : 'Publish'} ${row.title}`}
                                  hitSlop={6}
                                >
                                  <Text
                                    style={[
                                      type.caption,
                                      {
                                        color: row.published ? colors.inkSoft : colors.upNextGradEnd,
                                        fontFamily: font.bold,
                                      },
                                    ]}
                                  >
                                    {row.published ? 'Hide' : 'Publish'}
                                  </Text>
                                </Pressable>
                                <Pressable onPress={() => handleEdit(row)} hitSlop={6}>
                                  <Text
                                    style={[
                                      type.caption,
                                      { color: colors.accentInk, fontFamily: font.bold },
                                    ]}
                                  >
                                    Edit
                                  </Text>
                                </Pressable>
                                <Pressable onPress={() => void handleDelete(row)} hitSlop={6}>
                                  <Text
                                    style={[
                                      type.caption,
                                      { color: colors.hot, fontFamily: font.bold },
                                    ]}
                                  >
                                    Delete
                                  </Text>
                                </Pressable>
                              </View>
                            ) : null}
                          </View>
                        );
                      })
                    )}
                  </View>

                  {auth.isCoordinator ? (
                    <View
                      style={[
                        styles.card,
                        shadow.card,
                        { backgroundColor: colors.card, borderColor: colors.rule },
                      ]}
                    >
                      <Text style={[type.title, { color: colors.ink }]}>
                        Admin Roster ({members.length})
                      </Text>
                      <Text style={[type.caption, { color: colors.inkSoft }]}>
                        Coordinators can edit any event and manage admin tiers.
                      </Text>
                      {members.map((m) => (
                        <View
                          key={m.user_id}
                          style={[styles.eventItem, { borderColor: colors.rule }]}
                        >
                          <View style={{ flex: 1, minWidth: 0 }}>
                            <Text style={[type.bodyStrong, { color: colors.ink }]}>
                              {m.display_name || m.email}
                            </Text>
                            <Text style={[type.caption, { color: colors.inkSoft }]}>
                              {m.email} · {m.role}
                            </Text>
                          </View>
                          {m.user_id !== auth.user?.id ? (
                            <Pressable
                              onPress={() => void toggleMemberRole(m)}
                              style={[styles.secondaryBtn, { borderColor: colors.ruleStrong }]}
                            >
                              <Text
                                style={[type.caption, { color: colors.ink, fontFamily: font.bold }]}
                              >
                                Make {m.role === 'coordinator' ? 'Admin' : 'Coordinator'}
                              </Text>
                            </Pressable>
                          ) : null}
                        </View>
                      ))}
                    </View>
                  ) : null}
                </View>
              </View>
            </View>
          )}
        </ScreenColumn>
      </ScrollView>

      {/* Always-visible sticky Submit bar when signed in as Admin/Coordinator */}
      {auth.isAdmin ? (
        <View
          style={[
            styles.stickyFooter,
            {
              paddingBottom: Math.max(insets.bottom, space.md),
              backgroundColor: colors.dockBg,
              borderTopColor: colors.rule,
            },
          ]}
        >
          <ScreenColumn wide={isDesktop} style={styles.footerInner}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={[type.bodyStrong, { color: colors.ink }]} numberOfLines={1}>
                {form.title.trim() || (form.id ? 'Editing event' : 'New Ontario event')}
              </Text>
              <Text style={[type.caption, { color: colors.inkSoft }]} numberOfLines={1}>
                {form.event_date}
                {form.end_date && form.end_date > form.event_date ? ` – ${form.end_date}` : ''} ·{' '}
                {form.city} · {form.published ? 'Live' : 'Draft'}
              </Text>
            </View>
            <Pressable
              onPress={handleSave}
              disabled={saveMutation.isPending}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.submitBtnWrap,
                shadow.card,
                pressed && { opacity: 0.88, transform: [{ scale: 0.99 }] },
              ]}
            >
              <LinearGradient
                colors={[colors.pujaGradStart, colors.pujaGradEnd]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.submitBtn}
              >
                <Text style={[type.bodyStrong, { color: '#FFFBF5', fontFamily: font.bold }]}>
                  {saveMutation.isPending
                    ? 'Saving…'
                    : form.id
                      ? 'Save Changes'
                      : form.published
                        ? 'Publish Event'
                        : 'Save Draft'}
                </Text>
              </LinearGradient>
            </Pressable>
          </ScreenColumn>
        </View>
      ) : null}
    </AppBackdrop>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: space.md, paddingTop: space.lg },
  center: { padding: space.xxl, alignItems: 'center' },
  workspace: { gap: space.lg },
  roleBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: space.md,
    borderRadius: radius.xl,
    borderWidth: 1,
    paddingVertical: space.md,
    paddingHorizontal: space.lg,
  },
  roleInfo: { flexDirection: 'row', alignItems: 'center', gap: space.sm + 2, flex: 1, minWidth: 180 },
  roleBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  columnsDesktop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space.lg,
  },
  columnsStacked: {
    flexDirection: 'column',
    gap: space.lg,
  },
  formColDesktop: { flex: 1.25, minWidth: 0 },
  listColBase: { gap: space.lg },
  listColDesktop: { flex: 0.95, minWidth: 0 },
  fullWidthCol: { width: '100%' },
  card: {
    borderRadius: radius.xl,
    borderWidth: 1,
    padding: space.lg,
    gap: space.md,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.sm,
  },
  field: { gap: 6, minWidth: 0 },
  label: { textTransform: 'uppercase' },
  input: {
    width: '100%',
    minWidth: 0,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    paddingVertical: 11,
  },
  textArea: {
    minHeight: 84,
    textAlignVertical: 'top',
  },
  twoCol: {
    flexDirection: 'row',
    gap: space.md,
  },
  halfCol: {
    flex: 1,
    minWidth: 0,
    gap: 6,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    borderWidth: 1,
    borderRadius: radius.lg,
    paddingVertical: space.md,
    paddingHorizontal: space.md + 2,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginVertical: space.xs,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space.sm,
  },
  chip: {
    paddingHorizontal: space.md,
    paddingVertical: 7,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  chipText: {
    fontFamily: font.bold,
    fontSize: 12.5,
  },
  rowButtons: {
    flexDirection: 'row',
    gap: space.sm,
    flexWrap: 'wrap',
  },
  secondaryBtn: {
    paddingHorizontal: space.md,
    paddingVertical: 8,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  primaryWrap: {
    borderRadius: radius.lg,
    overflow: 'hidden',
    marginTop: space.xs,
  },
  primary: {
    paddingVertical: space.md + 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  banner: {
    borderRadius: radius.lg,
    paddingVertical: space.md,
    paddingHorizontal: space.lg,
  },
  codeBox: {
    borderRadius: radius.md,
    borderWidth: 1,
    padding: space.md,
  },
  flyerPreview: {
    width: '100%',
    height: 170,
    borderRadius: radius.md,
    marginTop: space.sm,
  },
  eventItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingTop: space.md,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  eventMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
  },
  draftPill: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: radius.pill,
  },
  draftBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    borderRadius: radius.md,
    padding: space.md,
  },
  draftBarButton: {
    minHeight: 40,
    justifyContent: 'center',
    borderRadius: radius.pill,
    paddingHorizontal: space.lg,
  },
  itemActions: {
    flexDirection: 'row',
    gap: space.md,
  },
  stickyFooter: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: space.md,
    paddingTop: space.md,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  footerInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.md,
  },
  submitBtnWrap: {
    borderRadius: radius.lg,
    overflow: 'hidden',
  },
  submitBtn: {
    paddingVertical: space.md + 2,
    paddingHorizontal: space.xl + 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
