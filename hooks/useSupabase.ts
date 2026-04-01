import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '../lib/supabase';
import { StoryService } from '../services/stories';
import { RequestService } from '../services/requests';
import { ChatService } from '../services/chat';
import { ProfileService } from '../services/profiles';
import { FeedService, FeedStory } from '../services/feed';
import { Database } from '../lib/database.types';

type Profile = Database['public']['Tables']['profiles']['Row'];

// ─── Current user profile ───
export function useProfile() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      setError(null);
      const p = await ProfileService.getMyProfile();
      setProfile(p);
    } catch (e: any) {
      setError(e?.message || 'Failed to load profile');
      console.warn('[useProfile]', e?.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { refresh(); }, []);

  return { profile, loading, refresh, setProfile };
}

// ─── Other user's profile ───
export function useUserProfile(userId: string | null) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!userId) { setLoading(false); return; }
    setError(null);
    ProfileService.getProfile(userId)
      .then(setProfile)
      .catch((e: any) => {
        setError(e?.message || 'Failed to load user profile');
        console.warn('[useUserProfile]', e?.message);
      })
      .finally(() => setLoading(false));
  }, [userId]);

  return { profile, loading, error };
}

// ─── Nearby stories ───
export function useNearbyStories(lat: number | null, lng: number | null, radiusM: number = 5000) {
  const [stories, setStories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (lat == null || lng == null) { setLoading(false); return; }
    setLoading(true);
    try {
      const data = await StoryService.getNearbyStories(lat, lng, radiusM);
      setStories(data);
    } catch (e: any) {
      console.warn('[useNearbyStories]', e?.message);
    } finally {
      setLoading(false);
    }
  }, [lat, lng, radiusM]);

  useEffect(() => { refresh(); }, [refresh]);

  return { stories, loading, refresh };
}

// ─── My stories ───
export function useMyStories() {
  const [stories, setStories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const data = await StoryService.getMyStories();
      setStories(data);
    } catch (e: any) {
      console.warn('[useMyStories]', e?.message);
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { refresh(); }, []);

  return { stories, loading, refresh };
}

// ─── Requests (incoming + sent) ───
export function useRequests() {
  const [incoming, setIncoming] = useState<any[]>([]);
  const [sent, setSent] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const [inc, snt] = await Promise.all([
        RequestService.getIncomingRequests(),
        RequestService.getSentRequests(),
      ]);
      setIncoming(inc);
      setSent(snt);
    } catch (e: any) {
      console.warn('[useRequests]', e?.message);
    } finally { setLoading(false); }
  }, []);

  useEffect(() => {
    refresh();
    let channel: ReturnType<typeof RequestService.subscribeToRequests> | null = null;
    supabase.auth.getUser().then(({ data: { user: u } }) => {
      if (!u) return;
      channel = RequestService.subscribeToRequests(u.id, () => refresh());
    });
    return () => {
      if (channel) supabase.removeChannel(channel);
    };
  }, []);

  return { incoming, sent, loading, refresh };
}

// ─── Conversations ───
export function useConversations() {
  const [conversations, setConversations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const data = await ChatService.getConversations();
      setConversations(data);
    } catch (e: any) {
      console.warn('[useConversations]', e?.message);
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { refresh(); }, []);

  return { conversations, loading, refresh };
}

// ─── Messages for a conversation ───
export function useMessages(conversationId: string | null) {
  const [messages, setMessages] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!conversationId) { setLoading(false); return; }
    try {
      const data = await ChatService.getMessages(conversationId);
      setMessages(data);
    } catch (e: any) {
      console.warn('[useMessages]', e?.message);
    } finally { setLoading(false); }
  }, [conversationId]);

  useEffect(() => {
    refresh();
    if (!conversationId) return;

    // Mark as read
    ChatService.markAsRead(conversationId).catch(() => {});

    // Realtime subscription for new messages
    const channel = ChatService.subscribeToMessages(conversationId, (msg) => {
      setMessages(prev => [...prev, msg]);
      ChatService.markAsRead(conversationId).catch(() => {});
    });

    return () => { supabase.removeChannel(channel); };
  }, [conversationId]);

  return { messages, loading, refresh, setMessages };
}

// ─── Smart Feed (ranked by algorithm) ───
export function useSmartFeed(lat: number | null, lng: number | null, interests: string[]) {
  const [stories, setStories] = useState<FeedStory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const lastFetch = useRef(0);

  const refresh = useCallback(async () => {
    if (lat == null || lng == null) { setLoading(false); return; }
    // Debounce: don't refetch within 5 seconds
    if (Date.now() - lastFetch.current < 5000) { setLoading(false); return; }
    setLoading(true);
    setError(null);
    try {
      const data = await FeedService.getSmartFeed(lat, lng, interests);
      setStories(data);
      lastFetch.current = Date.now();
    } catch (e: any) {
      setError(e.message || 'Failed to load feed');
    } finally {
      setLoading(false);
    }
  }, [lat, lng, [...interests].sort().join(',')]);

  useEffect(() => { refresh(); }, [refresh]);

  return { stories, loading, error, refresh };
}

// ─── Discover Feed (filtered) ───
export function useDiscoverFeed(
  lat: number | null,
  lng: number | null,
  category: string,
  search: string,
  radiusM: number = 10000,
) {
  const [stories, setStories] = useState<FeedStory[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (lat == null || lng == null) { setLoading(false); return; }
    setLoading(true);
    try {
      const data = await FeedService.getDiscoverFeed(lat, lng, { category, search, radiusM });
      setStories(data);
    } catch (e: any) {
      console.warn('[useDiscoverFeed]', e?.message);
    } finally { setLoading(false); }
  }, [lat, lng, category, search, radiusM]);

  useEffect(() => { refresh(); }, [refresh]);

  return { stories, loading, refresh };
}

// ─── User location ───
export function useLocation() {
  const [location, setLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const { Storage } = await import('../utils/storage');
        const saved = Storage.getObject<{ latitude: number; longitude: number }>('last_location');
        if (saved) {
          setLocation({ lat: saved.latitude, lng: saved.longitude });
        }

        const Location = await import('expo-location');
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status === 'granted') {
          const loc = await Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.Balanced,
          });
          const coords = { lat: loc.coords.latitude, lng: loc.coords.longitude };
          setLocation(coords);
          Storage.setObject('last_location', {
            latitude: coords.lat,
            longitude: coords.lng,
          });
        }
      } catch (e: any) {
        console.warn('[useLocation]', e?.message);
      } finally { setLoading(false); }
    })();
  }, []);

  return { location, loading };
}
