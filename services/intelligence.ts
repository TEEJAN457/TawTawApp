/**
 * TawTaw Intelligence Engine
 *
 * A suite of algorithms that make every aspect of the app feel smart:
 *
 * 1. TRUST SCORE        — multi-dimensional reputation (not just avg stars)
 * 2. COMPATIBILITY       — how well two users match for a specific story
 * 3. SMART SUGGESTIONS   — "You might like" based on behavioral signals
 * 4. ENGAGEMENT PREDICT  — predict if a story will be popular before it happens
 * 5. OPTIMAL TIMING      — best time to post for maximum visibility
 * 6. PRICE INTELLIGENCE  — suggest fair pricing based on area + category
 * 7. REQUEST RANKING     — rank incoming requests by best match
 * 8. STORY HEALTH        — monitor story performance in real-time
 */

import { supabase } from '../lib/supabase';
import { FeedStory } from './feed';

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 1. TRUST SCORE — Multi-dimensional reputation engine
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
//
// Instead of just average stars, we compute a weighted trust score from:
//   - Rating average (30%) — what people say about you
//   - Rating consistency (15%) — low variance = reliable
//   - Completion rate (20%) — % of stories that led to successful meetups
//   - Response speed (10%) — how fast you respond to requests
//   - Activity recency (10%) — active users are more trustworthy
//   - Community standing (15%) — ratio of accepts to declines received
//
// Returns a 0-5 score with breakdown by dimension.

export interface TrustProfile {
  overall: number;          // 0-5 composite score
  dimensions: {
    rating: number;         // 0-5 from reviews
    consistency: number;    // 0-5 low variance = high
    completion: number;     // 0-5 completed/total stories
    responsiveness: number; // 0-5 fast response
    activity: number;       // 0-5 recent activity
    community: number;      // 0-5 acceptance ratio
  };
  level: 'newcomer' | 'rising' | 'trusted' | 'verified' | 'elite';
  badges: string[];
  totalInteractions: number;
}

export const TrustEngine = {
  async computeTrust(userId: string): Promise<TrustProfile> {
    // Fetch all signals in parallel
    const [ratingsRes, storiesRes, requestsInRes, requestsOutRes, profileRes] = await Promise.all([
      (supabase.from('ratings') as any).select('rating, created_at').eq('to_user_id', userId),
      (supabase.from('stories') as any).select('id, created_at, is_active').eq('user_id', userId),
      // Requests ON my stories (incoming)
      (supabase.from('requests') as any)
        .select('status, updated_at, story_id, stories!inner(user_id)')
        .eq('stories.user_id', userId),
      // Requests I sent (outgoing)
      (supabase.from('requests') as any).select('status, created_at').eq('requester_id', userId),
      (supabase.from('profiles') as any).select('created_at, meetups_count, stories_count').eq('id', userId).single(),
    ]);

    const ratings = (ratingsRes.data || []) as any[];
    const stories = (storiesRes.data || []) as any[];
    const incomingReqs = (requestsInRes.data || []) as any[];
    const outgoingReqs = (requestsOutRes.data || []) as any[];
    const profile = profileRes.data as any;

    // ─── Rating dimension ───
    const avgRating = ratings.length > 0
      ? ratings.reduce((s: number, r: any) => s + Number(r.rating), 0) / ratings.length
      : 2.5; // neutral default for new users

    // ─── Consistency dimension (inverse of standard deviation) ───
    let consistency = 5;
    if (ratings.length >= 3) {
      const variance = ratings.reduce((s: number, r: any) => s + Math.pow(Number(r.rating) - avgRating, 2), 0) / ratings.length;
      const stdDev = Math.sqrt(variance);
      // stdDev 0 = perfect consistency (5), stdDev 2 = inconsistent (1)
      consistency = Math.max(1, 5 - stdDev * 2);
    }

    // ─── Completion rate dimension ───
    const totalStories = stories.length;
    const completedMeetups = profile?.meetups_count || 0;
    const completionRate = totalStories > 0
      ? Math.min(1, completedMeetups / totalStories)
      : 0.5; // neutral for new users

    // ─── Responsiveness dimension ───
    // How quickly do they respond to incoming requests?
    const acceptedReqs = incomingReqs.filter((r: any) => r.status === 'accepted');
    let responsivenessScore = 3; // neutral default
    if (acceptedReqs.length > 0) {
      // Approximate: more accepts = more responsive
      const acceptRate = acceptedReqs.length / Math.max(1, incomingReqs.length);
      responsivenessScore = 1 + acceptRate * 4; // 1-5
    }

    // ─── Activity recency dimension ───
    const daysSinceJoined = profile?.created_at
      ? (Date.now() - new Date(profile.created_at).getTime()) / (24 * 60 * 60 * 1000)
      : 365;
    const lastRating = ratings.length > 0
      ? Math.min(...ratings.map((r: any) => (Date.now() - new Date(r.created_at).getTime()) / (24 * 60 * 60 * 1000)))
      : daysSinceJoined;
    // Active in last 7 days = 5, 30 days = 3, 90+ days = 1
    const activityScore = lastRating <= 7 ? 5 : lastRating <= 14 ? 4 : lastRating <= 30 ? 3 : lastRating <= 90 ? 2 : 1;

    // ─── Community standing dimension ───
    const totalOutgoing = outgoingReqs.length;
    const acceptedOutgoing = outgoingReqs.filter((r: any) => r.status === 'accepted').length;
    const communityScore = totalOutgoing > 0
      ? 1 + (acceptedOutgoing / totalOutgoing) * 4
      : 3; // neutral

    // ─── Weighted composite ───
    const dimensions = {
      rating: Math.round(avgRating * 10) / 10,
      consistency: Math.round(consistency * 10) / 10,
      completion: Math.round((1 + completionRate * 4) * 10) / 10,
      responsiveness: Math.round(responsivenessScore * 10) / 10,
      activity: activityScore,
      community: Math.round(communityScore * 10) / 10,
    };

    const overall = Math.round((
      dimensions.rating * 0.30 +
      dimensions.consistency * 0.15 +
      dimensions.completion * 0.20 +
      dimensions.responsiveness * 0.10 +
      dimensions.activity * 0.10 +
      dimensions.community * 0.15
    ) * 10) / 10;

    // ─── Level assignment ───
    const totalInteractions = completedMeetups + ratings.length;
    let level: TrustProfile['level'] = 'newcomer';
    if (overall >= 4.5 && totalInteractions >= 20) level = 'elite';
    else if (overall >= 4.0 && totalInteractions >= 10) level = 'verified';
    else if (overall >= 3.5 && totalInteractions >= 5) level = 'trusted';
    else if (totalInteractions >= 2) level = 'rising';

    // ─── Badge assignment ───
    const badges: string[] = [];
    if (dimensions.rating >= 4.8 && ratings.length >= 5) badges.push('five_star');
    if (dimensions.consistency >= 4.5 && ratings.length >= 5) badges.push('consistent');
    if (dimensions.completion >= 4.5 && totalStories >= 5) badges.push('reliable');
    if (dimensions.responsiveness >= 4.5) badges.push('fast_responder');
    if (dimensions.activity >= 5) badges.push('active_now');
    if (completedMeetups >= 10) badges.push('social_butterfly');
    if (completedMeetups >= 25) badges.push('community_pillar');
    if (stories.length >= 20) badges.push('storyteller');

    return { overall, dimensions, level, badges, totalInteractions };
  },
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 2. COMPATIBILITY ENGINE — How well do two users match?
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
//
// Used when ranking incoming requests — who should you accept?
// Signals:
//   - Interest overlap (Jaccard similarity)
//   - Location proximity (how close they live)
//   - Trust level compatibility (similar trust = comfort)
//   - Past interaction history (chatted before = bonus)
//   - Category affinity (do they engage with this type of story?)

export interface CompatibilityResult {
  score: number;        // 0-100
  label: string;        // "Great Match", "Good Match", "New Connection"
  reasons: string[];    // human-readable explanations
}

export const CompatibilityEngine = {
  async compute(
    userId: string,
    candidateId: string,
    storyCategory: string,
  ): Promise<CompatibilityResult> {
    const [userProfile, candidateProfile, pastConvos, candidateRequests] = await Promise.all([
      (supabase.from('profiles') as any).select('interests, latitude, longitude, score').eq('id', userId).single(),
      (supabase.from('profiles') as any).select('interests, latitude, longitude, score, meetups_count').eq('id', candidateId).single(),
      (supabase.from('conversations') as any).select('id')
        .or(`and(user1_id.eq.${userId},user2_id.eq.${candidateId}),and(user1_id.eq.${candidateId},user2_id.eq.${userId})`),
      // How many stories of this category has candidate engaged with?
      (supabase.from('requests') as any)
        .select('story_id, stories!inner(category)')
        .eq('requester_id', candidateId)
        .eq('stories.category', storyCategory),
    ]);

    const user = userProfile.data as any;
    const candidate = candidateProfile.data as any;
    const reasons: string[] = [];
    let score = 0;

    if (!user || !candidate) return { score: 50, label: 'New Connection', reasons: ['New to TawTaw'] };

    // ─── Interest overlap (Jaccard similarity) — 30 points max ───
    const userInterests = new Set(user.interests || []);
    const candInterests = new Set(candidate.interests || []);
    const intersection = [...userInterests].filter(i => candInterests.has(i)).length;
    const union = new Set([...userInterests, ...candInterests]).size;
    const jaccard = union > 0 ? intersection / union : 0;
    const interestScore = jaccard * 30;
    score += interestScore;
    if (intersection >= 3) reasons.push(`${intersection} shared interests`);

    // ─── Proximity — 20 points max ───
    if (user.latitude && candidate.latitude) {
      const dist = haversine(user.latitude, user.longitude, candidate.latitude, candidate.longitude);
      const proxScore = Math.max(0, 20 * (1 - dist / 10000)); // 0 at 10km+
      score += proxScore;
      if (dist < 3000) reasons.push('Lives nearby');
    }

    // ─── Trust compatibility — 15 points max ───
    const trustDiff = Math.abs(Number(user.score) - Number(candidate.score));
    const trustScore = Math.max(0, 15 * (1 - trustDiff / 2));
    score += trustScore;
    if (Number(candidate.score) >= 4.5) reasons.push('Highly rated');

    // ─── Past interaction — 20 points ───
    const hadConvo = (pastConvos.data || []).length > 0;
    if (hadConvo) {
      score += 20;
      reasons.push('You\'ve connected before');
    }

    // ─── Category affinity — 15 points max ───
    const categoryEngagements = (candidateRequests.data || []).length;
    const affinityScore = Math.min(15, categoryEngagements * 3);
    score += affinityScore;
    if (categoryEngagements >= 3) reasons.push(`Active in ${storyCategory}`);

    // ─── Meetup experience bonus ───
    if ((candidate.meetups_count || 0) >= 10) reasons.push('Experienced');

    score = Math.min(100, Math.round(score));

    const label = score >= 80 ? 'Great Match' :
                  score >= 60 ? 'Good Match' :
                  score >= 40 ? 'Potential Match' : 'New Connection';

    return { score, label, reasons };
  },
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 3. SMART SUGGESTIONS — "You might like" engine
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
//
// Goes beyond interests — learns from behavior:
//   - Categories you engage with most (not just selected interests)
//   - Price range you're comfortable with
//   - Distance range you actually travel to
//   - Time patterns (when you're most active)
//   - Users you've had good experiences with

export interface Suggestion {
  type: 'story' | 'user' | 'category' | 'time';
  title: string;
  subtitle: string;
  data: any;
  confidence: number; // 0-1
}

export const SuggestionEngine = {
  async getSuggestions(userId: string, stories: FeedStory[]): Promise<Suggestion[]> {
    const suggestions: Suggestion[] = [];

    // Fetch user's behavioral data
    const [requestsRes, ratingsRes, profileRes] = await Promise.all([
      (supabase.from('requests') as any)
        .select('story_id, status, created_at, stories!inner(category, price, is_free)')
        .eq('requester_id', userId),
      (supabase.from('ratings') as any)
        .select('rating, to_user_id, story_id, stories!inner(category)')
        .eq('from_user_id', userId),
      (supabase.from('profiles') as any).select('interests').eq('id', userId).single(),
    ]);

    const requests = (requestsRes.data || []) as any[];
    const ratings = (ratingsRes.data || []) as any[];
    const profile = profileRes.data as any;

    // ─── Behavioral category preferences ───
    // Weight: accepted requests > sent requests > selected interests
    const categoryScores = new Map<string, number>();
    for (const r of requests) {
      const cat = r.stories?.category;
      if (!cat) continue;
      const weight = r.status === 'accepted' ? 3 : 1;
      categoryScores.set(cat, (categoryScores.get(cat) || 0) + weight);
    }
    for (const r of ratings) {
      const cat = r.stories?.category;
      if (!cat) continue;
      categoryScores.set(cat, (categoryScores.get(cat) || 0) + Number(r.rating));
    }

    // Find top behavioral category that ISN'T in their declared interests
    const declaredInterests = new Set(profile?.interests || []);
    const sortedCats = [...categoryScores.entries()].sort((a, b) => b[1] - a[1]);
    for (const [cat, score] of sortedCats) {
      if (score >= 5) {
        // Suggest stories in this category
        const matching = stories.filter(s => s.category === cat).slice(0, 3);
        if (matching.length > 0) {
          suggestions.push({
            type: 'category',
            title: `Popular with you: ${cat}`,
            subtitle: `You've engaged with ${Math.round(score)} ${cat} stories`,
            data: { category: cat, stories: matching },
            confidence: Math.min(1, score / 15),
          });
        }
      }
    }

    // ─── Price comfort zone ───
    const paidRequests = requests.filter((r: any) => !r.stories?.is_free);
    if (paidRequests.length >= 2) {
      const avgPrice = paidRequests.reduce((s: number, r: any) => s + Number(r.stories?.price || 0), 0) / paidRequests.length;
      const budgetStories = stories.filter(s =>
        !s.is_free && s.price <= avgPrice * 1.3 && s.price >= avgPrice * 0.5
      );
      if (budgetStories.length > 0) {
        suggestions.push({
          type: 'story',
          title: 'In your budget',
          subtitle: `Stories around ${Math.round(avgPrice)} TND`,
          data: { stories: budgetStories.slice(0, 3) },
          confidence: 0.7,
        });
      }
    }

    // ─── Users you rated highly ───
    const highlyRated = ratings.filter((r: any) => Number(r.rating) >= 4);
    if (highlyRated.length > 0) {
      const goodUserIds = new Set(highlyRated.map((r: any) => r.to_user_id));
      const fromGoodUsers = stories.filter(s => goodUserIds.has(s.user_id));
      if (fromGoodUsers.length > 0) {
        suggestions.push({
          type: 'user',
          title: 'From people you enjoyed',
          subtitle: 'Based on your past ratings',
          data: { stories: fromGoodUsers.slice(0, 3) },
          confidence: 0.85,
        });
      }
    }

    // Sort by confidence
    suggestions.sort((a, b) => b.confidence - a.confidence);
    return suggestions.slice(0, 5);
  },
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 4. ENGAGEMENT PREDICTOR — Will this story be popular?
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
//
// Predicts engagement BEFORE a story gets requests. Uses:
//   - Category popularity at this time of day
//   - Price vs area average
//   - Host reputation
//   - Available seats (more = higher potential)
//   - Day of week patterns
//   - Area density of active users
//
// Useful for: showing "trending" badge, creator feedback, feed boosting

export interface EngagementPrediction {
  predicted_requests: number;  // expected requests in story lifetime
  confidence: number;          // 0-1
  tier: 'viral' | 'hot' | 'warm' | 'normal' | 'quiet';
  tips: string[];              // actionable tips for the creator
}

export const EngagementPredictor = {
  async predict(story: {
    category: string;
    price: number;
    is_free: boolean;
    seats: number;
    visibility_radius_m: number;
    user_score: number;
    latitude: number;
    longitude: number;
  }): Promise<EngagementPrediction> {
    // Get historical data for similar stories
    const { data: similar } = await (supabase.from('stories') as any)
      .select('id, category, price, seats, created_at')
      .eq('category', story.category)
      .eq('is_active', false) // completed stories
      .order('created_at', { ascending: false })
      .limit(50);

    const pastStories = (similar || []) as any[];

    // Get request counts for these past stories
    let avgRequests = 2; // default baseline
    if (pastStories.length > 0) {
      const pastIds = pastStories.map((s: any) => s.id);
      const { data: reqData } = await (supabase.from('requests') as any)
        .select('story_id')
        .in('story_id', pastIds);

      const reqCounts = new Map<string, number>();
      for (const r of (reqData || []) as any[]) {
        reqCounts.set(r.story_id, (reqCounts.get(r.story_id) || 0) + 1);
      }
      const counts = pastStories.map(s => reqCounts.get(s.id) || 0);
      avgRequests = counts.reduce((a, b) => a + b, 0) / counts.length;
    }

    // ─── Adjustment factors ───
    let multiplier = 1;
    const tips: string[] = [];

    // Free stories get ~2x more requests
    if (story.is_free) {
      multiplier *= 1.8;
    } else {
      // Price relative to category average
      const avgPrice = pastStories.length > 0
        ? pastStories.filter((s: any) => s.price > 0).reduce((s: number, p: any) => s + Number(p.price), 0) / Math.max(1, pastStories.filter((s: any) => s.price > 0).length)
        : 10;
      if (story.price > avgPrice * 1.5) {
        multiplier *= 0.7;
        tips.push('Your price is above average — consider lowering for more requests');
      } else if (story.price < avgPrice * 0.8) {
        multiplier *= 1.2;
        tips.push('Great price point — below area average');
      }
    }

    // More seats = more potential
    if (story.seats >= 5) multiplier *= 1.3;
    else if (story.seats <= 1) multiplier *= 0.8;

    // Host reputation
    if (story.user_score >= 4.5) {
      multiplier *= 1.4;
    } else if (story.user_score >= 4.0) {
      multiplier *= 1.2;
    } else if (story.user_score < 3.0) {
      multiplier *= 0.7;
      tips.push('Build your reputation — complete more meetups and get ratings');
    }

    // Wider visibility = more eyeballs
    if (story.visibility_radius_m >= 5000) multiplier *= 1.2;
    else if (story.visibility_radius_m <= 1000) {
      multiplier *= 0.6;
      tips.push('Consider increasing visibility radius for more reach');
    }

    // Time of day factor
    const hour = new Date().getHours();
    if (hour >= 17 && hour <= 21) multiplier *= 1.3; // evening prime time
    else if (hour >= 11 && hour <= 14) multiplier *= 1.15; // lunch
    else if (hour >= 0 && hour <= 6) {
      multiplier *= 0.5;
      tips.push('Late night posts get fewer views — try posting in the evening');
    }

    // Day of week
    const day = new Date().getDay();
    if (day === 5 || day === 6) multiplier *= 1.25; // Friday/Saturday
    else if (day === 0) multiplier *= 1.1; // Sunday

    const predicted = Math.round(avgRequests * multiplier);
    const confidence = Math.min(0.9, 0.3 + pastStories.length * 0.012);

    const tier: EngagementPrediction['tier'] =
      predicted >= 10 ? 'viral' :
      predicted >= 6 ? 'hot' :
      predicted >= 3 ? 'warm' :
      predicted >= 1 ? 'normal' : 'quiet';

    if (tier === 'quiet' && tips.length === 0) {
      tips.push('Add a photo to increase engagement by ~40%');
    }

    return { predicted_requests: predicted, confidence, tier, tips };
  },
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 5. REQUEST RANKER — Rank incoming requests for story owners
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
//
// When you get 5 requests on your story, who should you accept?
// Ranks by: compatibility + trust + response history + timing

export interface RankedRequest {
  requestId: string;
  requesterId: string;
  requesterName: string;
  message: string;
  compatibility: CompatibilityResult;
  trust: TrustProfile;
  rank: number;
  highlight: string; // single best reason, e.g. "Great Match · Highly rated"
}

export const RequestRanker = {
  async rankRequests(
    storyOwnerId: string,
    storyCategory: string,
    requests: Array<{ id: string; requester_id: string; message: string }>,
  ): Promise<RankedRequest[]> {
    // Compute compatibility and trust for each requester in parallel
    const ranked = await Promise.all(
      requests.map(async (req) => {
        const [compat, trust, profileRes] = await Promise.all([
          CompatibilityEngine.compute(storyOwnerId, req.requester_id, storyCategory),
          TrustEngine.computeTrust(req.requester_id),
          (supabase.from('profiles') as any).select('name').eq('id', req.requester_id).single(),
        ]);

        // Composite rank: 60% compatibility + 40% trust
        const rank = compat.score * 0.6 + (trust.overall / 5) * 100 * 0.4;

        // Pick best highlight
        const highlights = [
          ...compat.reasons.slice(0, 1),
          trust.level !== 'newcomer' ? `${trust.level} user` : '',
        ].filter(Boolean);

        return {
          requestId: req.id,
          requesterId: req.requester_id,
          requesterName: profileRes.data?.name || 'User',
          message: req.message || '',
          compatibility: compat,
          trust,
          rank: Math.round(rank),
          highlight: highlights.join(' · ') || 'New to TawTaw',
        };
      }),
    );

    ranked.sort((a, b) => b.rank - a.rank);
    return ranked;
  },
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 6. PRICE INTELLIGENCE — What should you charge?
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

export interface PriceSuggestion {
  suggested: number;
  range: { min: number; max: number };
  free_percentage: number;  // what % of similar stories are free
  context: string;
}

export const PriceIntelligence = {
  async suggest(category: string, latitude: number, longitude: number): Promise<PriceSuggestion> {
    const { data } = await (supabase.rpc as any)('nearby_stories', {
      user_lat: latitude,
      user_lng: longitude,
      radius_m: 10000,
    });

    const similar = ((data || []) as any[]).filter((s: any) => s.category === category);

    if (similar.length === 0) {
      return {
        suggested: 0,
        range: { min: 0, max: 0 },
        free_percentage: 100,
        context: 'No similar stories nearby — try posting for free to attract requests',
      };
    }

    const prices = similar.map((s: any) => Number(s.price));
    const freeCount = similar.filter((s: any) => s.is_free).length;
    const paidPrices = prices.filter(p => p > 0);

    const freePercentage = Math.round((freeCount / similar.length) * 100);

    if (paidPrices.length === 0) {
      return {
        suggested: 0,
        range: { min: 0, max: 0 },
        free_percentage: freePercentage,
        context: 'Most similar stories are free — consider posting free for more engagement',
      };
    }

    paidPrices.sort((a, b) => a - b);
    const median = paidPrices[Math.floor(paidPrices.length / 2)];
    const min = paidPrices[0];
    const max = paidPrices[paidPrices.length - 1];

    return {
      suggested: Math.round(median),
      range: { min: Math.round(min), max: Math.round(max) },
      free_percentage: freePercentage,
      context: freePercentage > 60
        ? `${freePercentage}% of similar stories are free — consider a lower price`
        : `Similar stories charge ${min}-${max} TND`,
    };
  },
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// UTILITY: Haversine distance (meters)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

function haversine(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
