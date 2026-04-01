// ============================================
// PERSISTENT LOCAL STORAGE
// Uses AsyncStorage (persists across app restarts)
// with an in-memory cache for sync reads
// ============================================

import AsyncStorage from '@react-native-async-storage/async-storage';

// In-memory cache for instant sync reads
const cache = new Map<string, string>();
let cacheLoaded = false;

// Load all keys into cache on startup
export async function initStorage() {
  try {
    const keys = await AsyncStorage.getAllKeys();
    if (keys.length > 0) {
      const pairs = await AsyncStorage.multiGet(keys);
      pairs.forEach(([key, value]) => {
        if (value !== null) cache.set(key, value);
      });
    }
    cacheLoaded = true;
  } catch {
    cacheLoaded = true;
  }
}

export const Storage = {
  // Sync reads (from cache — call initStorage() on app start first)
  getString: (key: string): string | undefined => cache.get(key),

  getBool: (key: string): boolean => cache.get(key) === 'true',

  getNumber: (key: string): number => Number(cache.get(key)) || 0,

  getObject: <T>(key: string): T | null => {
    const str = cache.get(key);
    if (!str) return null;
    try { return JSON.parse(str); } catch { return null; }
  },

  has: (key: string): boolean => cache.has(key),

  // Writes go to both cache (instant) and AsyncStorage (persistent)
  setString: (key: string, value: string) => {
    cache.set(key, value);
    AsyncStorage.setItem(key, value).catch(() => {});
  },

  setBool: (key: string, value: boolean) => {
    cache.set(key, String(value));
    AsyncStorage.setItem(key, String(value)).catch(() => {});
  },

  setNumber: (key: string, value: number) => {
    cache.set(key, String(value));
    AsyncStorage.setItem(key, String(value)).catch(() => {});
  },

  setObject: (key: string, value: any) => {
    const str = JSON.stringify(value);
    cache.set(key, str);
    AsyncStorage.setItem(key, str).catch(() => {});
  },

  delete: (key: string) => {
    cache.delete(key);
    AsyncStorage.removeItem(key).catch(() => {});
  },

  clearAll: () => {
    cache.clear();
    AsyncStorage.clear().catch(() => {});
  },

  // Async read (bypasses cache, reads from disk)
  getStringAsync: (key: string) => AsyncStorage.getItem(key),

  isReady: () => cacheLoaded,
};

export const StorageKeys = {
  ONBOARDING_COMPLETE: 'onboarding_complete',
  USER_INTERESTS: 'user_interests',
  SEEN_STORIES: 'seen_stories',
  DRAFT_STORY: 'draft_story',
  SEARCH_HISTORY: 'search_history',
  NOTIFICATION_PREFS: 'notification_prefs',
  LAST_LOCATION: 'last_location',
  THEME_MODE: 'theme_mode',
} as const;
