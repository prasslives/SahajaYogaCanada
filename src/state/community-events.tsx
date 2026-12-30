import { createContext, useContext, useMemo, type ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { QueryClient, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { useAuth } from './auth';
import type {
  CalendarEvent,
  CommunityCategory,
  CommunityEventInput,
  EventCategory,
  FeedId,
} from '../domain/types';

export type { CommunityCategory, CommunityEventInput };

export interface CommunityEventRow {
  id: string;
  category: CommunityCategory;
  title: string;
  subtitle: string | null;
  description: string | null;
  event_date: string;
  end_date: string | null;
  start_time: string | null;
  end_time: string | null;
  all_day: boolean;
  venue_name: string | null;
  address: string | null;
  map_url: string | null;
  city: string;
  province: string;
  contact_name: string | null;
  contact_phone: string | null;
  contact_email: string | null;
  image_url: string | null;
  external_url: string | null;
  published: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

const CATEGORY_TO_FEED: Record<CommunityCategory, FeedId> = {
  public_program: 'ontario-public',
  seminar: 'ontario-seminars',
  workshop: 'ontario-workshops',
  other: 'ontario-other',
  puja: 'sahaja-local',
};

export function rowToCalendarEvent(row: CommunityEventRow): CalendarEvent {
  const locationParts = [row.venue_name, row.city].filter(Boolean);
  return {
    id: `community:${row.id}`,
    category: row.category as EventCategory,
    feed: CATEGORY_TO_FEED[row.category] ?? 'ontario-other',
    title: row.title,
    subtitle: row.subtitle ?? (locationParts.length > 0 ? locationParts.join(' · ') : undefined),
    description: row.description ?? undefined,
    eventDate: row.event_date,
    endDate: row.end_date ?? undefined,
    startTime: row.start_time ?? undefined,
    endTime: row.end_time ?? undefined,
    allDay: row.all_day,
    source: 'manual',
    venueName: row.venue_name ?? undefined,
    address: row.address ?? undefined,
    mapUrl: row.map_url ?? undefined,
    contactName: row.contact_name ?? undefined,
    contactPhone: row.contact_phone ?? undefined,
    contactEmail: row.contact_email ?? undefined,
    imageUrl: row.image_url ?? undefined,
    externalUrl: row.external_url ?? undefined,
    city: row.city,
    province: row.province,
    published: row.published,
  };
}

const COMMUNITY_QUERY_KEY = ['community_events'] as const;

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5,
      gcTime: 1000 * 60 * 60 * 24 * 7,
      retry: 1,
    },
  },
});

const asyncStoragePersister = createAsyncStoragePersister({
  storage: AsyncStorage,
  key: 'syc.react-query.v1',
});

interface CommunityContextValue {
  rows: CommunityEventRow[];
  calendarEvents: CalendarEvent[];
  isLoading: boolean;
  isFetching: boolean;
  refetch: () => Promise<void>;
}

const CommunityContext = createContext<CommunityContextValue>({
  rows: [],
  calendarEvents: [],
  isLoading: false,
  isFetching: false,
  refetch: async () => {},
});

function CommunityEventsLoader({ children }: { children: ReactNode }) {
  const { isAdmin } = useAuth();
  const query = useQuery<CommunityEventRow[]>({
    // Kept apart, so signing out never leaves an admin's drafts in the public list.
    queryKey: [...COMMUNITY_QUERY_KEY, isAdmin ? 'admin' : 'public'],
    enabled: isSupabaseConfigured,
    queryFn: async () => {
      if (!supabase) return [];
      // Only admins ask for drafts. The database rules must enforce this too.
      const all = supabase.from('community_events').select('*');
      const { data, error } = await (isAdmin ? all : all.eq('published', true))
        .order('event_date', { ascending: true })
        .order('start_time', { ascending: true, nullsFirst: true });
      if (error) throw new Error(error.message);
      return (data ?? []) as CommunityEventRow[];
    },
  });

  const value = useMemo<CommunityContextValue>(() => {
    const rows = query.data ?? [];
    const published = rows.filter((r) => r.published);
    return {
      rows,
      calendarEvents: published.map(rowToCalendarEvent),
      isLoading: query.isLoading,
      isFetching: query.isFetching,
      refetch: async () => {
        await query.refetch();
      },
    };
  }, [query.data, query.isLoading, query.isFetching, query.refetch]);

  return <CommunityContext.Provider value={value}>{children}</CommunityContext.Provider>;
}

export function CommunityEventsProvider({ children }: { children: ReactNode }) {
  return (
    <PersistQueryClientProvider
      client={queryClient}
      persistOptions={{ persister: asyncStoragePersister }}
    >
      <CommunityEventsLoader>{children}</CommunityEventsLoader>
    </PersistQueryClientProvider>
  );
}

export function useCommunityEvents(): CommunityContextValue {
  return useContext(CommunityContext);
}

export function useSaveCommunityEvent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, input }: { id?: string; input: CommunityEventInput }) => {
      if (!supabase) throw new Error('Supabase is not configured.');
      if (id) {
        const { data, error } = await supabase
          .from('community_events')
          .update(input)
          .eq('id', id)
          .select()
          .single();
        if (error) throw new Error(error.message);
        return data as CommunityEventRow;
      }
      const { data, error } = await supabase
        .from('community_events')
        .insert(input)
        .select()
        .single();
      if (error) throw new Error(error.message);
      return data as CommunityEventRow;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: COMMUNITY_QUERY_KEY });
    },
  });
}

export function useDeleteCommunityEvent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      if (!supabase) throw new Error('Supabase is not configured.');
      const { error } = await supabase.from('community_events').delete().eq('id', id);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: COMMUNITY_QUERY_KEY });
    },
  });
}

/** Saves a whole list in one request, so either every event is added or none is. */
export function useInsertCommunityEvents() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (inputs: CommunityEventInput[]) => {
      if (!supabase) throw new Error('Supabase is not configured.');
      const { data, error } = await supabase.from('community_events').insert(inputs).select();
      if (error) throw new Error(error.message);
      return data as CommunityEventRow[];
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: COMMUNITY_QUERY_KEY });
    },
  });
}

/** Shows or hides events on everyone's calendar. */
export function usePublishCommunityEvents() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ ids, published }: { ids: string[]; published: boolean }) => {
      if (!supabase) throw new Error('Supabase is not configured.');
      const { data, error } = await supabase
        .from('community_events')
        .update({ published })
        .in('id', ids)
        .select('id');
      if (error) throw new Error(error.message);
      // The database quietly skips events this person may not change.
      if (data.length < ids.length) throw new Error('Some events could not be changed.');
    },
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: COMMUNITY_QUERY_KEY });
    },
  });
}

export function useDeleteCommunityEvents() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (ids: string[]) => {
      if (!supabase) throw new Error('Supabase is not configured.');
      const { error } = await supabase.from('community_events').delete().in('id', ids);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: COMMUNITY_QUERY_KEY });
    },
  });
}

/** Upload an optional event flyer image to the public `event-flyers` bucket. */
export async function uploadEventFlyer(uri: string, mimeType = 'image/jpeg'): Promise<string> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const ext = mimeType.includes('png') ? 'png' : mimeType.includes('webp') ? 'webp' : 'jpg';
  const fileName = `flyer-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

  const response = await fetch(uri);
  const blob = await response.blob();
  const arrayBuffer = await blob.arrayBuffer();

  const { error } = await supabase.storage
    .from('event-flyers')
    .upload(fileName, arrayBuffer, { contentType: mimeType, upsert: true });

  if (error) throw new Error(error.message);
  const { data } = supabase.storage.from('event-flyers').getPublicUrl(fileName);
  return data.publicUrl;
}
