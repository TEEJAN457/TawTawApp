/**
 * TawTaw Smart Feed Algorithm
 *
 * Ranks stories using a multi-signal scoring system:
 *
 * 1. INTEREST MATCH     — stories matching user's selected interests rank higher
 * 2. PROXIMITY          — closer stories score exponentially higher
 * 3. FRESHNESS          — recently posted stories get a decay-resistant boost
 * 4. URGENCY            — stories about to expire get an urgency bump
 * 5. HOST REPUTATION    — higher-rated hosts surface first
 * 6. ENGAGEMENT         — stories with more requests are "hot"
 * 7. SEAT SCARCITY      — few seats left = FOMO boost
 * 8. CATEGORY DIVERSITY — prevents feed from being all one category
 * 9. PRICE SIGNAL       — free stories get a slight boost (lower barrier)
 *
 * Each signal is normalized to 0-1 and weighted. Final score determines order.
 */

import { supabase } from '../lib/supabase';
import { StoryCategory } from '../lib/database.types';
import { getInterestCategories } from '../constants/interests';

// ─── Signal Weights (tune these to shape the feed) ───
const W = {
  interest:   0.25,  // category matches user interests
  proximity:  0.22,  // closer = better
  freshness:  0.15,  // newer = better
  urgency:    0.12,  // expiring soon = FOMO
  reputation: 0.10,  // host trust score
  engagement: 0.06,  // request count / social proof
  scarcity:   0.05,  // few seats left
  diversity:  0.03,  // category spread bonus
  price:      0.02,  // free stories slight boost
};

// ─── Types ───
export interface FeedStory {
  id: string;
  user_id: string;
  user_name: string;
  user_avatar: string | null;
  user_score: number;
  category: StoryCategory;
  title: string;
  description: string | null;
  media_url: string | null;
  media_type: string;
  seats: number;
  price: number;
  is_free: boolean;
  latitude: number;
  longitude: number;
  visibility_radius_m: number;
  expires_at: string;
  created_at: string;
  distance_m: number;
  // Computed by algorithm
  _score: number;
  _signals: Record<string, number>;
  // UI helpers
  distance_label: string;
  expires_label: string;
  time_ago: string;
  request_count: number;
}

// ─── Helpers ───

function clamp(v: number, min = 0, max = 1) {
  return Math.max(min, Math.min(max, v));
}

/** Exponential decay: 1.0 at 0m, ~0.5 at halfLife, ~0 at 3x halfLife */
function proximityScore(distanceM: number, halfLifeM = 2000): number {
  return Math.exp(-0.693 * distanceM / halfLifeM);
}

/** Linear decay from 1 → 0 over maxAgeMs */
function freshnessScore(createdAt: string, maxAgeMs = 24 * 60 * 60 * 1000): number {
  const age = Date.now() - new Date(createdAt).getTime();
  return clamp(1 - age / maxAgeMs);
}

/** Urgency peaks when story is about to expire (last 20% of lifetime) */
function urgencyScore(createdAt: string, expiresAt: string): number {
  const total = new Date(expiresAt).getTime() - new Date(createdAt).getTime();
  const remaining = new Date(expiresAt).getTime() - Date.now();
  if (remaining <= 0 || total <= 0) return 0;
  const pctRemaining = remaining / total;
  // Boost when < 20% time left, peaks at 0%
  if (pctRemaining > 0.2) return 0;
  return clamp(1 - pctRemaining / 0.2);
}

/** Normalize score 0-5 → 0-1 */
function reputationScore(userScore: number): number {
  return clamp(userScore / 5);
}

/** Logarithmic engagement: diminishing returns after ~10 requests */
function engagementScore(requestCount: number): number {
  return clamp(Math.log2(requestCount + 1) / Math.log2(16)); // 15 requests = 1.0
}

/** Scarcity: fewer seats = more urgency */
function scarcityScore(seats: number, requestCount: number): number {
  const remaining = Math.max(0, seats - requestCount);
  if (seats <= 1) return 1;
  return clamp(1 - remaining / seats);
}

function formatDistance(meters: number): string {
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${(meters / 1000).toFixed(1)} km`;
}

function formatTimeAgo(dateStr: string): string {
  const diffMs = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

function formatExpiry(expiresAt: string): string {
  const remaining = new Date(expiresAt).getTime() - Date.now();
  if (remaining <= 0) return 'Expired';
  const mins = Math.floor(remaining / 60000);
  if (mins < 60) return `${mins} min left`;
  const hrs = Math.floor(mins / 60);
  const remMins = mins % 60;
  if (hrs < 24) return remMins > 0 ? `${hrs}h ${remMins}m left` : `${hrs}h left`;
  return `${Math.floor(hrs / 24)}d left`;
}

// ─── Category diversity: penalize clusters ───
function applyDiversityBonus(stories: FeedStory[]): void {
  const seen = new Map<string, number>();
  for (const s of stories) {
    const count = seen.get(s.category) || 0;
    // First of category: full bonus, second: half, third+: none
    const bonus = count === 0 ? 1 : count === 1 ? 0.5 : 0;
    s._signals.diversity = bonus;
    s._score += W.diversity * bonus;
    seen.set(s.category, count + 1);
  }
}

// ─── Main Feed Algorithm ───

export const FeedService = {
  /**
   * Fetch and rank stories for the home feed.
   * Returns stories sorted by composite score.
   */
  async getSmartFeed(
    latitude: number,
    longitude: number,
    userInterests: string[],
    radiusM: number = 10000,
  ): Promise<FeedStory[]> {
    // 1. Fetch nearby active stories with distance
    const { data: rawStories, error } = await (supabase.rpc as any)('nearby_stories', {
      user_lat: latitude,
      user_lng: longitude,
      radius_m: radiusM,
    });
    if (error) throw error;
    if (!rawStories || rawStories.length === 0) return [];

    // 2. Fetch request counts for all stories in one query
    const storyIds = rawStories.map((s: any) => s.id);
    const { data: requestCounts } = await (supabase
      .from('requests') as any)
      .select('story_id')
      .in('story_id', storyIds);

    const countMap = new Map<string, number>();
    for (const r of (requestCounts || []) as any[]) {
      countMap.set(r.story_id, (countMap.get(r.story_id) || 0) + 1);
    }

    // 3. Get user's interest categories for matching
    const interestCats = getInterestCategories(userInterests);

    // 4. Score each story
    const scored: FeedStory[] = rawStories
      .filter((s: any) => new Date(s.expires_at).getTime() > Date.now())
      .map((s: any) => {
        const reqCount = countMap.get(s.id) || 0;

        const signals = {
          interest:   interestCats.includes(s.category) ? 1 : 0,
          proximity:  proximityScore(s.distance_m),
          freshness:  freshnessScore(s.created_at),
          urgency:    urgencyScore(s.created_at, s.expires_at),
          reputation: reputationScore(Number(s.user_score) || 0),
          engagement: engagementScore(reqCount),
          scarcity:   scarcityScore(s.seats, reqCount),
          diversity:  0, // applied after initial sort
          price:      s.is_free ? 1 : 0,
        };

        // Weighted sum (without diversity — applied later)
        const score =
          W.interest   * signals.interest +
          W.proximity  * signals.proximity +
          W.freshness  * signals.freshness +
          W.urgency    * signals.urgency +
          W.reputation * signals.reputation +
          W.engagement * signals.engagement +
          W.scarcity   * signals.scarcity +
          W.price      * signals.price;

        return {
          id: s.id,
          user_id: s.user_id,
          user_name: s.user_name,
          user_avatar: s.user_avatar,
          user_score: Number(s.user_score) || 0,
          category: s.category,
          title: s.title,
          description: s.description,
          media_url: s.media_url,
          media_type: s.media_type,
          seats: s.seats,
          price: Number(s.price) || 0,
          is_free: s.is_free,
          latitude: s.latitude,
          longitude: s.longitude,
          visibility_radius_m: s.visibility_radius_m,
          expires_at: s.expires_at,
          created_at: s.created_at,
          distance_m: s.distance_m,
          _score: score,
          _signals: signals,
          distance_label: formatDistance(s.distance_m),
          expires_label: formatExpiry(s.expires_at),
          time_ago: formatTimeAgo(s.created_at),
          request_count: reqCount,
        } as FeedStory;
      });

    // 5. Sort by score descending
    scored.sort((a, b) => b._score - a._score);

    // 6. Apply diversity bonus (re-ranks slightly to avoid category clusters)
    applyDiversityBonus(scored);
    scored.sort((a, b) => b._score - a._score);

    return scored;
  },

  /**
   * Get stories for discover tab with category/search filtering.
   * Uses the same smart ranking but allows explicit filters.
   */
  async getDiscoverFeed(
    latitude: number,
    longitude: number,
    options: {
      category?: string;
      search?: string;
      radiusM?: number;
    } = {},
  ): Promise<FeedStory[]> {
    const stories = await this.getSmartFeed(latitude, longitude, [], options.radiusM || 10000);

    let filtered = stories;

    if (options.category && options.category !== 'all') {
      filtered = filtered.filter(s => s.category === options.category);
    }

    if (options.search?.trim()) {
      const q = options.search.toLowerCase();
      filtered = filtered.filter(s =>
        s.title.toLowerCase().includes(q) ||
        (s.description || '').toLowerCase().includes(q) ||
        s.user_name.toLowerCase().includes(q)
      );
    }

    return filtered;
  },

  /**
   * Get "hot" stories — highest engagement in the area.
   * Used for trending sections.
   */
  async getHotStories(
    latitude: number,
    longitude: number,
    limit: number = 4,
  ): Promise<FeedStory[]> {
    const stories = await this.getSmartFeed(latitude, longitude, []);
    // Re-rank by engagement + urgency
    stories.sort((a, b) =>
      (b._signals.engagement + b._signals.urgency) -
      (a._signals.engagement + a._signals.urgency)
    );
    return stories.slice(0, limit);
  },

  /**
   * Get stories from users the current user has interacted with before.
   * "From people you know" section.
   */
  async getFromConnections(
    latitude: number,
    longitude: number,
    userId: string,
  ): Promise<FeedStory[]> {
    // Get users we've had conversations with
    const { data: convos } = await (supabase
      .from('conversations') as any)
      .select('user1_id, user2_id')
      .or(`user1_id.eq.${userId},user2_id.eq.${userId}`);

    const connectedIds = new Set<string>();
    for (const c of (convos || []) as any[]) {
      if (c.user1_id !== userId) connectedIds.add(c.user1_id);
      if (c.user2_id !== userId) connectedIds.add(c.user2_id);
    }

    if (connectedIds.size === 0) return [];

    const allStories = await this.getSmartFeed(latitude, longitude, []);
    return allStories.filter(s => connectedIds.has(s.user_id));
  },
};
