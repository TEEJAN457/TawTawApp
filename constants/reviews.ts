// ============================================
// TAWTAW FLAME REVIEW SYSTEM
// Branded rating: Flames (not stars)
// Category-specific vibe tags
// ============================================

import { Brand } from './theme';

// ─── Flame Levels ───
export type FlameLevel = 1 | 2 | 3 | 4 | 5;

export interface FlameDef {
  level: FlameLevel;
  name: string;
  label: string;       // what shows under the flames
  color: string;       // flame tint at this level
  colorLight: string;  // background tint
  emoji: string;       // fallback
}

export const FLAME_LEVELS: FlameDef[] = [
  { level: 1, name: 'spark',   label: 'Spark',   color: '#9E9E9E', colorLight: '#F0F0F0', emoji: '🕯️' },
  { level: 2, name: 'warm',    label: 'Warm',    color: '#FFB74D', colorLight: '#FFF3E0', emoji: '🔆' },
  { level: 3, name: 'lit',     label: 'Lit',     color: '#FF9800', colorLight: '#FFF8E1', emoji: '🔥' },
  { level: 4, name: 'fire',    label: 'Fire',    color: '#F4511E', colorLight: '#FBE9E7', emoji: '🔥' },
  { level: 5, name: 'blazing', label: 'Blazing', color: '#D32F2F', colorLight: '#FFEBEE', emoji: '🔥' },
];

export const getFlameLevel = (level: FlameLevel): FlameDef =>
  FLAME_LEVELS[level - 1];

export const getFlameColor = (level: FlameLevel): string =>
  FLAME_LEVELS[level - 1].color;

// ─── Vibe Tags — category-specific ───
export interface VibeTag {
  id: string;
  label: string;
  icon: string; // Ionicons name
}

export const VIBE_TAGS: Record<string, VibeTag[]> = {
  hangout: [
    { id: 'good_vibes',    label: 'Good Vibes',    icon: 'sparkles-outline' },
    { id: 'real_one',      label: 'Real One',       icon: 'heart-outline' },
    { id: 'great_talker',  label: 'Great Talker',   icon: 'chatbubble-outline' },
    { id: 'made_my_day',   label: 'Made My Day',    icon: 'sunny-outline' },
    { id: 'chill_energy',  label: 'Chill Energy',   icon: 'leaf-outline' },
    { id: 'funny',         label: 'Funny AF',       icon: 'happy-outline' },
  ],
  ride: [
    { id: 'smooth_ride',   label: 'Smooth Ride',    icon: 'car-sport-outline' },
    { id: 'on_time',       label: 'On Time',        icon: 'time-outline' },
    { id: 'good_music',    label: 'Good Music',     icon: 'musical-notes-outline' },
    { id: 'safe_driver',   label: 'Safe Driver',    icon: 'shield-checkmark-outline' },
    { id: 'great_convo',   label: 'Great Convo',    icon: 'chatbubble-outline' },
    { id: 'clean_car',     label: 'Clean Car',      icon: 'sparkles-outline' },
  ],
  tickets: [
    { id: 'legit_tickets', label: 'Legit Tickets',  icon: 'checkmark-circle-outline' },
    { id: 'fair_price',    label: 'Fair Price',     icon: 'cash-outline' },
    { id: 'fast_handoff',  label: 'Fast Handoff',   icon: 'flash-outline' },
    { id: 'great_seats',   label: 'Great Seats',    icon: 'star-outline' },
    { id: 'trustworthy',   label: 'Trustworthy',    icon: 'shield-outline' },
  ],
  event: [
    { id: 'party_starter', label: 'Party Starter',  icon: 'sparkles-outline' },
    { id: 'great_energy',  label: 'Great Energy',   icon: 'flash-outline' },
    { id: 'knew_the_spot', label: 'Knew the Spot',  icon: 'location-outline' },
    { id: 'good_crowd',    label: 'Good Crowd',     icon: 'people-outline' },
    { id: 'unforgettable', label: 'Unforgettable',  icon: 'diamond-outline' },
  ],
  service: [
    { id: 'super_pro',     label: 'Super Pro',      icon: 'briefcase-outline' },
    { id: 'fair_deal',     label: 'Fair Deal',      icon: 'cash-outline' },
    { id: 'fast_clean',    label: 'Fast & Clean',   icon: 'flash-outline' },
    { id: 'trusted',       label: 'Trusted',        icon: 'shield-checkmark-outline' },
    { id: 'skilled',       label: 'Skilled',        icon: 'construct-outline' },
    { id: 'went_extra',    label: 'Went Extra',     icon: 'trophy-outline' },
  ],
  activity: [
    { id: 'great_partner', label: 'Great Partner',  icon: 'people-outline' },
    { id: 'pushed_me',     label: 'Pushed Me',      icon: 'trending-up-outline' },
    { id: 'fun_energy',    label: 'Fun Energy',     icon: 'happy-outline' },
    { id: 'down_for_anything', label: 'Down for Anything', icon: 'rocket-outline' },
    { id: 'motivating',    label: 'Motivating',     icon: 'flame-outline' },
  ],
};

// Universal tags that appear for ALL categories
export const UNIVERSAL_TAGS: VibeTag[] = [
  { id: 'respectful',   label: 'Respectful',    icon: 'hand-left-outline' },
  { id: 'punctual',     label: 'Punctual',       icon: 'time-outline' },
  { id: 'friendly',     label: 'Friendly',       icon: 'heart-outline' },
];

/** Get vibe tags for a category (category-specific + universal) */
export const getVibeTagsForCategory = (category: string): VibeTag[] => [
  ...(VIBE_TAGS[category] || VIBE_TAGS.hangout),
  ...UNIVERSAL_TAGS,
];

/** Get a single vibe tag by ID across all categories */
export const getVibeTagById = (tagId: string): VibeTag | undefined => {
  for (const tags of Object.values(VIBE_TAGS)) {
    const found = tags.find(t => t.id === tagId);
    if (found) return found;
  }
  return UNIVERSAL_TAGS.find(t => t.id === tagId);
};
