import {
  createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEFAULT_FEED_IDS, sanitiseFeedIds } from '../domain/feeds';
import { DEFAULT_LOCATION_ID, sanitiseLocationId } from '../lib/panchang';
import type { FeedId, LocationId } from '../domain/types';

const FEEDS_KEY = 'syc.feeds.v1';
const ONTARIO_MIGRATED_KEY = 'syc.feeds.ontario.v1';
const CONFIGURED_KEY = 'syc.configured.v1';
const THEME_KEY = 'syc.theme.v1';
const LOCATION_KEY = 'syc.location.v1';
const RAGAS_KEY = 'syc.ragas.v1';

const ONTARIO_DEFAULTS: FeedId[] = [
  'ontario-public',
  'ontario-seminars',
  'ontario-workshops',
  'ontario-other',
];

export type ThemeChoice = 'system' | 'light' | 'dark';

export interface PreferencesState {
  /** False until the stored selection has been read back. */
  ready: boolean;
  /** True once the user has been through the setup screen at least once. */
  configured: boolean;
  themeChoice: ThemeChoice;
  setThemeChoice: (choice: ThemeChoice) => void;
  /** Global Panchang reckoning location for festivals, moon days, and timings. */
  locationId: LocationId;
  setLocationId: (location: LocationId) => void;
  /** Whether the month screen suggests ragas for the time of day. On at first. */
  showRagas: boolean;
  setShowRagas: (show: boolean) => void;
  enabled: Set<FeedId>;
  isOn: (feed: FeedId) => boolean;
  toggle: (feed: FeedId) => void;
  setEnabled: (feeds: FeedId[]) => void;
  restoreDefaults: () => void;
  markConfigured: () => void;
}

const PreferencesContext = createContext<PreferencesState | null>(null);

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [configured, setConfigured] = useState(false);
  const [themeChoice, setThemeChoiceState] = useState<ThemeChoice>('system');
  const [locationId, setLocationIdState] = useState<LocationId>(DEFAULT_LOCATION_ID);
  const [showRagas, setShowRagasState] = useState(true);
  const [enabled, setEnabledState] = useState<Set<FeedId>>(new Set(DEFAULT_FEED_IDS));

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [
          [, storedFeeds],
          [, storedConfigured],
          [, storedTheme],
          [, storedLocation],
          [, ontarioMigrated],
          [, storedRagas],
        ] = await AsyncStorage.multiGet([
          FEEDS_KEY,
          CONFIGURED_KEY,
          THEME_KEY,
          LOCATION_KEY,
          ONTARIO_MIGRATED_KEY,
          RAGAS_KEY,
        ]);
        if (cancelled) return;
        const parsed = storedFeeds ? sanitiseFeedIds(JSON.parse(storedFeeds)) : null;
        if (parsed) {
          const next = new Set<FeedId>(parsed);
          // Auto-enable newly added Ontario local event feeds once for existing users.
          if (ontarioMigrated !== 'true') {
            for (const id of ONTARIO_DEFAULTS) next.add(id);
            AsyncStorage.setItem(ONTARIO_MIGRATED_KEY, 'true').catch(() => {});
          }
          setEnabledState(next);
        } else {
          AsyncStorage.setItem(ONTARIO_MIGRATED_KEY, 'true').catch(() => {});
        }
        if (storedRagas === 'off') setShowRagasState(false);
        if (storedConfigured === 'true') setConfigured(true);
        if (storedTheme === 'light' || storedTheme === 'dark' || storedTheme === 'system') {
          setThemeChoiceState(storedTheme);
        }
        const parsedLocation = sanitiseLocationId(storedLocation);
        if (parsedLocation) setLocationIdState(parsedLocation);
      } catch {
        // A corrupt or unreadable store just means first-run defaults.
      } finally {
        if (!cancelled) setReady(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Written on every change rather than on leaving the screen, so a user who
  // force-quits from setup keeps what they picked.
  useEffect(() => {
    if (!ready) return;
    AsyncStorage.setItem(FEEDS_KEY, JSON.stringify([...enabled])).catch(() => {});
  }, [enabled, ready]);

  const toggle = useCallback((feed: FeedId) => {
    setEnabledState((previous) => {
      const next = new Set(previous);
      if (next.has(feed)) next.delete(feed);
      else next.add(feed);
      return next;
    });
  }, []);

  const markConfigured = useCallback(() => {
    setConfigured(true);
    AsyncStorage.setItem(CONFIGURED_KEY, 'true').catch(() => {});
  }, []);

  const setThemeChoice = useCallback((choice: ThemeChoice) => {
    setThemeChoiceState(choice);
    AsyncStorage.setItem(THEME_KEY, choice).catch(() => {});
  }, []);

  const setLocationId = useCallback((next: LocationId) => {
    setLocationIdState(next);
    AsyncStorage.setItem(LOCATION_KEY, next).catch(() => {});
  }, []);

  const setShowRagas = useCallback((show: boolean) => {
    setShowRagasState(show);
    AsyncStorage.setItem(RAGAS_KEY, show ? 'on' : 'off').catch(() => {});
  }, []);

  const value = useMemo<PreferencesState>(
    () => ({
      ready,
      configured,
      themeChoice,
      setThemeChoice,
      locationId,
      setLocationId,
      showRagas,
      setShowRagas,
      enabled,
      isOn: (feed) => enabled.has(feed),
      toggle,
      setEnabled: (feeds) => setEnabledState(new Set(feeds)),
      restoreDefaults: () => setEnabledState(new Set(DEFAULT_FEED_IDS)),
      markConfigured,
    }),
    [ready, configured, themeChoice, setThemeChoice, locationId, setLocationId, showRagas, setShowRagas, enabled, toggle, markConfigured],
  );

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

export function usePreferences(): PreferencesState {
  const context = useContext(PreferencesContext);
  if (!context) throw new Error('usePreferences must be used inside PreferencesProvider');
  return context;
}
