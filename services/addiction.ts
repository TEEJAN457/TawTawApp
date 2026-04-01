/**
 * TawTaw Addiction Layer
 *
 * The deep psychological hooks that make uninstalling feel like
 * deleting a part of your identity.
 *
 * 1. MYSTERY DROPS       — Variable reward engine (TikTok's secret)
 * 2. SOCIAL DNA           — Dynamic identity that evolves with behavior
 * 3. SOCIAL DEBT          — Gentle reciprocity pressure
 * 4. EXCLUSIVITY GATES    — Trust-locked premium stories
 * 5. LIFE LIVED METER     — "You didn't just scroll. You lived."
 * 6. PLANS CHAIN          — Viral invitation mechanic
 * 7. HOST PERSONALITY     — Behavioral archetypes
 * 8. ANTICIPATION ENGINE  — Future excitement > present reward
 */

import { supabase } from '../lib/supabase';
import { Storage } from '../utils/storage';
import { FeedStory } from './feed';

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 1. MYSTERY DROPS — Variable Reward Engine
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
//
// 1-2 times per day, surface a "surprise" story with special framing.
// The unpredictability of WHAT appears is the dopamine trigger.
// "🔥 A surprise just unlocked near you"
//
// Types: secret hangout, flash deal, exclusive invite, random kindness

export interface MysteryDrop {
  id: string;
  type: 'secret_hangout' | 'flash_deal' | 'exclusive_invite' | 'random_act' | 'hidden_gem';
  story: FeedStory;
  label: string;
  description: string;
  emoji: string;
  expiresIn: number;  // minutes
  rarity: 'common' | 'rare' | 'legendary';
}

const DROP_TEMPLATES: Record<MysteryDrop['type'], { labels: string[]; descriptions: string[]; emoji: string }> = {
  secret_hangout: {
    labels: ['Secret Spot', 'Hidden Hangout', 'Underground Meet'],
    descriptions: [
      'Someone nearby just opened a secret spot',
      'A hidden hangout just appeared',
      'This one\'s not on the main feed',
    ],
    emoji: '🔮',
  },
  flash_deal: {
    labels: ['Flash Deal', 'Lightning Offer', 'Quick Grab'],
    descriptions: [
      'This won\'t last long — grab it',
      'Price just dropped for the next 30 minutes',
      'Someone\'s giving away spots fast',
    ],
    emoji: '⚡',
  },
  exclusive_invite: {
    labels: ['Exclusive Invite', 'VIP Access', 'Inner Circle'],
    descriptions: [
      'Only a few people can see this',
      'Selected for you based on your vibe',
      'High-trust members only',
    ],
    emoji: '👑',
  },
  random_act: {
    labels: ['Random Kindness', 'Pay It Forward', 'Good Vibes'],
    descriptions: [
      'Someone\'s doing something nice nearby',
      'A feel-good moment just appeared',
      'The city just got a little warmer',
    ],
    emoji: '💛',
  },
  hidden_gem: {
    labels: ['Hidden Gem', 'Local Secret', 'Off Radar'],
    descriptions: [
      'This doesn\'t show up for everyone',
      'Spotted something special near you',
      'The algorithm found you a gem',
    ],
    emoji: '💎',
  },
};

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export const MysteryEngine = {
  /**
   * Generate a mystery drop from available stories.
   * Call this 1-2x per day when user opens the feed.
   */
  generateDrop(stories: FeedStory[]): MysteryDrop | null {
    // Check cooldown — max 2 drops per day
    const today = new Date().toISOString().split('T')[0];
    const dropCount = Storage.getNumber(`drops_${today}`);
    if (dropCount >= 2) return null;

    // Check if enough time since last drop (min 4 hours)
    const lastDrop = Storage.getNumber('last_drop_time');
    if (lastDrop && Date.now() - lastDrop < 4 * 60 * 60 * 1000) return null;

    if (stories.length === 0) return null;

    // Pick a story that ISN'T at the top of the feed (surprise factor)
    const candidates = stories.slice(Math.floor(stories.length * 0.3));
    if (candidates.length === 0) return null;

    const story = pick(candidates);

    // Determine drop type based on story properties
    let type: MysteryDrop['type'];
    if (story.is_free && story.seats >= 5) type = 'random_act';
    else if (story.price > 0 && story._signals.urgency > 0.5) type = 'flash_deal';
    else if (story.user_score >= 4.5) type = 'exclusive_invite';
    else if (story._signals.proximity > 0.7) type = 'hidden_gem';
    else type = 'secret_hangout';

    const template = DROP_TEMPLATES[type];

    // Rarity based on engagement prediction
    const rarity: MysteryDrop['rarity'] =
      story._signals.engagement > 0.6 ? 'legendary' :
      story._signals.engagement > 0.3 ? 'rare' : 'common';

    // Save drop
    Storage.setNumber(`drops_${today}`, dropCount + 1);
    Storage.setNumber('last_drop_time', Date.now());

    return {
      id: `drop-${Date.now()}`,
      type,
      story,
      label: pick(template.labels),
      description: pick(template.descriptions),
      emoji: template.emoji,
      expiresIn: Math.max(15, Math.floor((new Date(story.expires_at).getTime() - Date.now()) / 60000)),
      rarity,
    };
  },

  /** Check if we should show a drop right now */
  shouldShowDrop(): boolean {
    const today = new Date().toISOString().split('T')[0];
    const count = Storage.getNumber(`drops_${today}`);
    const lastTime = Storage.getNumber('last_drop_time');
    return count < 2 && (!lastTime || Date.now() - lastTime >= 4 * 60 * 60 * 1000);
  },
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 2. SOCIAL DNA — Dynamic Identity System
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
//
// Not a static bio — an evolving identity that reflects WHO you are.
// "Night Explorer 🌙" "Spontaneous Connector ⚡" "Weekend Warrior 🏄"
// Changes based on actual behavior. Users feel SEEN.

export interface SocialDNA {
  primaryArchetype: Archetype;
  secondaryArchetype: Archetype | null;
  traits: Trait[];
  title: string;           // "Night Explorer"
  emoji: string;           // "🌙"
  description: string;     // "You come alive after dark"
  evolution: {             // how their DNA has changed
    previous: string | null;
    changedAt: string | null;
  };
}

interface Archetype {
  id: string;
  name: string;
  emoji: string;
  description: string;
  triggers: string[];  // what behaviors activate this
}

interface Trait {
  id: string;
  label: string;
  strength: number; // 0-1
}

const ARCHETYPES: Archetype[] = [
  {
    id: 'night_explorer',
    name: 'Night Explorer',
    emoji: '🌙',
    description: 'You come alive after dark',
    triggers: ['evening_stories', 'night_activity', 'event_heavy'],
  },
  {
    id: 'early_riser',
    name: 'Early Riser',
    emoji: '🌅',
    description: 'First one out, setting the tone',
    triggers: ['morning_stories', 'dawn_activity'],
  },
  {
    id: 'spontaneous_spark',
    name: 'Spontaneous Spark',
    emoji: '⚡',
    description: 'You don\'t plan — you just go',
    triggers: ['quick_posts', 'fast_requests', 'varied_categories'],
  },
  {
    id: 'social_architect',
    name: 'Social Architect',
    emoji: '🏗️',
    description: 'You build connections, not just attend',
    triggers: ['frequent_host', 'high_accept_rate', 'many_connections'],
  },
  {
    id: 'adventure_seeker',
    name: 'Adventure Seeker',
    emoji: '🔥',
    description: 'If it\'s new, you\'re there',
    triggers: ['activity_heavy', 'wide_radius', 'varied_categories'],
  },
  {
    id: 'culture_vulture',
    name: 'Culture Vulture',
    emoji: '🎭',
    description: 'Events, art, music — that\'s your scene',
    triggers: ['event_heavy', 'tickets_heavy'],
  },
  {
    id: 'road_warrior',
    name: 'Road Warrior',
    emoji: '🚗',
    description: 'Always on the move, always sharing rides',
    triggers: ['ride_heavy', 'wide_radius'],
  },
  {
    id: 'community_pillar',
    name: 'Community Pillar',
    emoji: '🛡️',
    description: 'Everyone knows you. Everyone trusts you.',
    triggers: ['high_trust', 'many_meetups', 'high_ratings'],
  },
  {
    id: 'weekend_warrior',
    name: 'Weekend Warrior',
    emoji: '🏄',
    description: 'Mon-Fri: quiet. Sat-Sun: unstoppable.',
    triggers: ['weekend_activity', 'activity_heavy'],
  },
  {
    id: 'generous_soul',
    name: 'Generous Soul',
    emoji: '💛',
    description: 'Most of what you share is free',
    triggers: ['free_stories', 'service_heavy', 'high_accept_rate'],
  },
];

export const SocialDNAEngine = {
  async compute(userId: string): Promise<SocialDNA> {
    const [storiesRes, requestsRes, profileRes, ratingsRes] = await Promise.all([
      (supabase.from('stories') as any)
        .select('category, created_at, price, is_free')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(50),
      (supabase.from('requests') as any)
        .select('status, created_at, stories!inner(category)')
        .eq('requester_id', userId)
        .limit(50),
      (supabase.from('profiles') as any)
        .select('score, meetups_count, stories_count, search_radius_km')
        .eq('id', userId)
        .single(),
      (supabase.from('ratings') as any)
        .select('rating')
        .eq('to_user_id', userId),
    ]);

    const stories = (storiesRes.data || []) as any[];
    const requests = (requestsRes.data || []) as any[];
    const profile = (profileRes.data || {}) as any;
    const ratings = (ratingsRes.data || []) as any[];

    // ── Compute behavioral signals ──
    const signals = new Map<string, number>();

    // Time patterns
    const eveningStories = stories.filter((s: any) => {
      const h = new Date(s.created_at).getHours();
      return h >= 17 && h <= 23;
    }).length;
    const morningStories = stories.filter((s: any) => {
      const h = new Date(s.created_at).getHours();
      return h >= 5 && h < 12;
    }).length;
    const weekendStories = stories.filter((s: any) => {
      const d = new Date(s.created_at).getDay();
      return d === 5 || d === 6 || d === 0;
    }).length;

    if (eveningStories > stories.length * 0.5) signals.set('evening_stories', 1);
    if (eveningStories > stories.length * 0.3) signals.set('night_activity', 0.7);
    if (morningStories > stories.length * 0.4) signals.set('morning_stories', 1);
    if (morningStories > stories.length * 0.3) signals.set('dawn_activity', 0.7);
    if (weekendStories > stories.length * 0.5) signals.set('weekend_activity', 1);

    // Category patterns
    const catCounts: Record<string, number> = {};
    for (const s of stories) catCounts[s.category] = (catCounts[s.category] || 0) + 1;
    for (const r of requests) {
      const cat = r.stories?.category;
      if (cat) catCounts[cat] = (catCounts[cat] || 0) + 1;
    }
    const total = Object.values(catCounts).reduce((a, b) => a + b, 0) || 1;

    if ((catCounts.event || 0) / total > 0.3) signals.set('event_heavy', 1);
    if ((catCounts.activity || 0) / total > 0.3) signals.set('activity_heavy', 1);
    if ((catCounts.ride || 0) / total > 0.3) signals.set('ride_heavy', 1);
    if ((catCounts.service || 0) / total > 0.3) signals.set('service_heavy', 1);
    if ((catCounts.tickets || 0) / total > 0.25) signals.set('tickets_heavy', 1);

    // Behavioral patterns
    const uniqueCats = Object.keys(catCounts).length;
    if (uniqueCats >= 4) signals.set('varied_categories', 1);
    if (stories.length >= 10) signals.set('frequent_host', 1);
    if (profile.search_radius_km >= 25) signals.set('wide_radius', 1);
    if (Number(profile.score) >= 4.5 && ratings.length >= 5) signals.set('high_trust', 1);
    if (Number(profile.score) >= 4.0) signals.set('high_ratings', 1);
    if (profile.meetups_count >= 10) signals.set('many_meetups', 1);
    if (profile.meetups_count >= 5) signals.set('many_connections', 1);

    const freeStories = stories.filter((s: any) => s.is_free).length;
    if (freeStories > stories.length * 0.6) signals.set('free_stories', 1);

    const acceptedRequests = requests.filter((r: any) => r.status === 'accepted').length;
    if (requests.length > 0 && acceptedRequests / requests.length > 0.6) {
      signals.set('high_accept_rate', 1);
    }

    // Quick posting (average time between stories < 2 days)
    if (stories.length >= 3) {
      const first = new Date(stories[stories.length - 1].created_at).getTime();
      const last = new Date(stories[0].created_at).getTime();
      const avgGap = (last - first) / stories.length / (24 * 60 * 60 * 1000);
      if (avgGap < 2) signals.set('quick_posts', 1);
      if (avgGap < 1) signals.set('fast_requests', 1);
    }

    // ── Score each archetype ──
    const scores = ARCHETYPES.map(arch => {
      const score = arch.triggers.reduce((s, trigger) => s + (signals.get(trigger) || 0), 0);
      return { archetype: arch, score: score / arch.triggers.length };
    }).sort((a, b) => b.score - a.score);

    const primary = scores[0].archetype;
    const secondary = scores[1].score > 0.3 ? scores[1].archetype : null;

    // ── Compute traits ──
    const traits: Trait[] = [
      { id: 'spontaneity', label: 'Spontaneity', strength: signals.has('quick_posts') ? 0.9 : signals.has('varied_categories') ? 0.6 : 0.3 },
      { id: 'reliability', label: 'Reliability', strength: signals.has('high_trust') ? 0.95 : signals.has('many_meetups') ? 0.7 : 0.4 },
      { id: 'sociability', label: 'Sociability', strength: Math.min(1, (profile.meetups_count || 0) / 20) },
      { id: 'generosity', label: 'Generosity', strength: signals.has('free_stories') ? 0.85 : 0.4 },
      { id: 'adventurousness', label: 'Adventure', strength: signals.has('activity_heavy') || signals.has('wide_radius') ? 0.8 : 0.3 },
    ];

    // Check if archetype changed
    const prevDNA = Storage.getString('social_dna_archetype');
    const evolution = {
      previous: prevDNA && prevDNA !== primary.id ? prevDNA : null,
      changedAt: prevDNA && prevDNA !== primary.id ? new Date().toISOString() : null,
    };
    Storage.setString('social_dna_archetype', primary.id);

    return {
      primaryArchetype: primary,
      secondaryArchetype: secondary,
      traits,
      title: primary.name,
      emoji: primary.emoji,
      description: primary.description,
      evolution,
    };
  },
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 3. SOCIAL DEBT — Gentle Reciprocity Pressure
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
//
// Not aggressive. Subtle indicators:
// "⚡ 2 people are waiting for your reply"
// Slight trust impact if consistently ignored.

export interface DebtStatus {
  pendingReplies: number;      // unread messages
  pendingRequests: number;     // unanswered requests on your stories
  overdueSince: string | null; // oldest unanswered item
  urgency: 'none' | 'gentle' | 'nudge' | 'urgent';
  message: string | null;
}

export const SocialDebtEngine = {
  async getDebtStatus(userId: string): Promise<DebtStatus> {
    const [unreadRes, pendingReqRes] = await Promise.all([
      // Unread messages in my conversations
      (supabase.from('messages') as any)
        .select('id, created_at, conversation_id')
        .neq('sender_id', userId)
        .is('read_at', null)
        .order('created_at', { ascending: true })
        .limit(20),
      // Pending requests on my stories
      (supabase.from('requests') as any)
        .select('id, created_at, stories!inner(user_id)')
        .eq('stories.user_id', userId)
        .eq('status', 'pending')
        .order('created_at', { ascending: true }),
    ]);

    // Filter to only messages in user's conversations
    const unread = (unreadRes.data || []) as any[];
    const pendingReqs = (pendingReqRes.data || []) as any[];

    const pendingReplies = unread.length;
    const pendingRequests = pendingReqs.length;
    const total = pendingReplies + pendingRequests;

    // Find oldest unanswered
    const oldestUnread = unread[0]?.created_at;
    const oldestReq = pendingReqs[0]?.created_at;
    const overdueSince = oldestUnread && oldestReq
      ? (oldestUnread < oldestReq ? oldestUnread : oldestReq)
      : oldestUnread || oldestReq || null;

    // Determine urgency
    let urgency: DebtStatus['urgency'] = 'none';
    let message: string | null = null;

    if (total === 0) {
      urgency = 'none';
    } else if (total <= 2) {
      urgency = 'gentle';
      message = total === 1
        ? 'Someone\'s waiting for you'
        : `${total} people are waiting for you`;
    } else if (total <= 5) {
      urgency = 'nudge';
      message = `${total} people haven't heard back yet`;
    } else {
      urgency = 'urgent';
      message = `${total} unanswered — your reliability score may be affected`;
    }

    // Check how old the oldest one is
    if (overdueSince) {
      const hoursOld = (Date.now() - new Date(overdueSince).getTime()) / (60 * 60 * 1000);
      if (hoursOld > 24 && urgency !== 'urgent') {
        urgency = 'urgent';
        message = 'You have messages over 24h old — respond to protect your score';
      }
    }

    return { pendingReplies, pendingRequests, overdueSince, urgency, message };
  },
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 4. EXCLUSIVITY GATES — Trust-locked stories
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
//
// Some stories require minimum trust level to see/request.
// Creates aspiration: "I need to level up to access that"

export interface ExclusivityConfig {
  minTrustLevel: 'anyone' | 'rising' | 'trusted' | 'verified' | 'elite';
  minReliability: number;  // 0-100
  requiresInvite: boolean;
  maxAttendees: number;
}

const TRUST_LEVELS = ['anyone', 'rising', 'trusted', 'verified', 'elite'];

export const ExclusivityEngine = {
  /** Check if a user can access a gated story */
  canAccess(
    userTrustLevel: string,
    userReliability: number,
    gate: ExclusivityConfig,
  ): { allowed: boolean; reason: string | null } {
    const userIdx = TRUST_LEVELS.indexOf(userTrustLevel);
    const requiredIdx = TRUST_LEVELS.indexOf(gate.minTrustLevel);

    if (userIdx < requiredIdx) {
      return {
        allowed: false,
        reason: `Requires ${gate.minTrustLevel} trust level. You're ${userTrustLevel}.`,
      };
    }

    if (userReliability < gate.minReliability) {
      return {
        allowed: false,
        reason: `Requires ${gate.minReliability}% reliability. You're at ${userReliability}%.`,
      };
    }

    return { allowed: true, reason: null };
  },

  /** Generate gate label for UI */
  getGateLabel(gate: ExclusivityConfig): string | null {
    if (gate.minTrustLevel === 'anyone' && gate.minReliability === 0) return null;

    if (gate.minTrustLevel === 'verified' || gate.minTrustLevel === 'elite') {
      return `${gate.minTrustLevel.charAt(0).toUpperCase() + gate.minTrustLevel.slice(1)} only`;
    }
    if (gate.minReliability >= 80) return 'Reliable members only';
    if (gate.minTrustLevel !== 'anyone') return `${gate.minTrustLevel}+ required`;
    return null;
  },
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 5. LIFE LIVED METER — "You didn't just scroll. You lived."
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

export interface LifeScore {
  score: number;            // 0-100
  level: string;            // "Spectator", "Participant", "Connector", "Legend"
  peopleMet: number;
  experiencesJoined: number;
  storiesShared: number;
  hoursOutside: number;     // estimated from meetup durations
  message: string;          // "You're not just scrolling. You're living."
  nextMilestone: { label: string; progress: number };
}

export const LifeMeter = {
  async compute(userId: string): Promise<LifeScore> {
    const { data: profile } = await (supabase.from('profiles') as any)
      .select('meetups_count, stories_count')
      .eq('id', userId)
      .single();

    const { data: convos } = await (supabase.from('conversations') as any)
      .select('id')
      .or(`user1_id.eq.${userId},user2_id.eq.${userId}`);

    const p = (profile || { meetups_count: 0, stories_count: 0 }) as any;
    const peopleMet = (convos || []).length;
    const meetups = p.meetups_count || 0;
    const stories = p.stories_count || 0;

    // Estimate hours outside (avg 2h per meetup)
    const hoursOutside = meetups * 2;

    // Compute life score (weighted)
    const rawScore =
      peopleMet * 4 +       // people are the most valuable
      meetups * 3 +          // experiences matter
      stories * 1 +          // creating counts
      hoursOutside * 0.5;    // time invested

    const score = Math.min(100, Math.round(rawScore));

    // Level
    let level: string;
    let message: string;
    if (score >= 80) {
      level = 'Legend';
      message = 'Your city knows you. You\'re a legend.';
    } else if (score >= 50) {
      level = 'Connector';
      message = 'You\'re building real connections. Keep going.';
    } else if (score >= 20) {
      level = 'Participant';
      message = 'You\'re not just scrolling. You\'re living.';
    } else {
      level = 'Spectator';
      message = 'Your adventure is just beginning.';
    }

    // Next milestone
    const milestones = [
      { threshold: 10, label: 'Meet 3 people' },
      { threshold: 25, label: 'Join 5 experiences' },
      { threshold: 50, label: 'Connect with 10 people' },
      { threshold: 75, label: 'Host 10 stories' },
      { threshold: 100, label: 'Become a Legend' },
    ];

    const next = milestones.find(m => m.threshold > score) || milestones[milestones.length - 1];
    const prevThreshold = milestones.filter(m => m.threshold <= score).pop()?.threshold || 0;
    const progress = (score - prevThreshold) / (next.threshold - prevThreshold);

    return {
      score,
      level,
      peopleMet,
      experiencesJoined: meetups,
      storiesShared: stories,
      hoursOutside,
      message,
      nextMilestone: { label: next.label, progress: Math.min(1, progress) },
    };
  },
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 6. PLANS CHAIN — Viral Invitation Mechanic
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
//
// If A invites B, and B joins → chain continues.
// Breaking the chain is visible. Creates social obligation + FOMO.
// "Your plans chain with Sara: 4 meetups in a row!"

export interface PlansChain {
  partnerId: string;
  partnerName: string;
  chainLength: number;
  lastMeetup: string;
  status: 'active' | 'at_risk' | 'broken';
  message: string;
}

export const PlansChainEngine = {
  async getChains(userId: string): Promise<PlansChain[]> {
    const { data: convos } = await (supabase.from('conversations') as any)
      .select(`
        user1_id, user2_id, last_message_at,
        user1:profiles!conversations_user1_id_fkey(name),
        user2:profiles!conversations_user2_id_fkey(name)
      `)
      .or(`user1_id.eq.${userId},user2_id.eq.${userId}`)
      .order('last_message_at', { ascending: false });

    // Count sequential meetups per partner
    const partnerCounts = new Map<string, { count: number; name: string; lastAt: string }>();

    for (const c of (convos || []) as any[]) {
      const isUser1 = c.user1_id === userId;
      const partnerId = isUser1 ? c.user2_id : c.user1_id;
      const partnerName = isUser1 ? c.user2?.name : c.user1?.name;

      const entry = partnerCounts.get(partnerId) || { count: 0, name: partnerName || 'User', lastAt: '' };
      entry.count++;
      if (c.last_message_at > entry.lastAt) entry.lastAt = c.last_message_at;
      partnerCounts.set(partnerId, entry);
    }

    // Only return chains of 2+ meetups
    return [...partnerCounts.entries()]
      .filter(([_, data]) => data.count >= 2)
      .map(([partnerId, data]) => {
        const daysSinceLast = data.lastAt
          ? (Date.now() - new Date(data.lastAt).getTime()) / (24 * 60 * 60 * 1000)
          : 999;

        let status: PlansChain['status'] = 'active';
        let message = `${data.count} meetups together!`;

        if (daysSinceLast > 14) {
          status = 'broken';
          message = `Chain broken — last meetup ${Math.floor(daysSinceLast)} days ago`;
        } else if (daysSinceLast > 7) {
          status = 'at_risk';
          message = `Chain at risk — meet up soon to keep it going!`;
        }

        return {
          partnerId,
          partnerName: data.name,
          chainLength: data.count,
          lastMeetup: data.lastAt,
          status,
          message,
        };
      })
      .sort((a, b) => b.chainLength - a.chainLength);
  },
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 7. HOST PERSONALITY — Behavioral Archetypes for Hosts
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

export interface HostPersonality {
  type: string;
  label: string;
  emoji: string;
  description: string;
}

const HOST_TYPES: HostPersonality[] = [
  { type: 'reliable_rock', label: 'Reliable Rock', emoji: '🪨', description: 'Always shows up, always delivers' },
  { type: 'fun_chaos', label: 'Fun Chaos', emoji: '🎪', description: 'Unpredictable but unforgettable' },
  { type: 'meticulous_planner', label: 'The Planner', emoji: '📋', description: 'Everything organized, nothing left to chance' },
  { type: 'warm_welcomer', label: 'Warm Welcomer', emoji: '🤗', description: 'Makes everyone feel at home' },
  { type: 'adventure_guide', label: 'Adventure Guide', emoji: '🧭', description: 'Takes you places you\'d never find alone' },
];

export const HostPersonalityEngine = {
  compute(ratings: Array<{ rating: number; review: string | null }>, reliability: number, storiesCount: number): HostPersonality {
    const avgRating = ratings.length > 0
      ? ratings.reduce((s, r) => s + r.rating, 0) / ratings.length
      : 3;

    // Analyze review keywords
    const allReviews = ratings.map(r => r.review || '').join(' ').toLowerCase();
    const funWords = (allReviews.match(/fun|amazing|crazy|wild|unforgettable|epic/g) || []).length;
    const organizedWords = (allReviews.match(/organized|smooth|planned|prepared|punctual/g) || []).length;
    const warmWords = (allReviews.match(/nice|warm|welcoming|friendly|comfortable|great company/g) || []).length;

    if (reliability >= 90 && avgRating >= 4.5) return HOST_TYPES[0]; // Reliable Rock
    if (funWords > organizedWords && funWords > warmWords) return HOST_TYPES[1]; // Fun Chaos
    if (organizedWords > funWords) return HOST_TYPES[2]; // Planner
    if (warmWords > funWords) return HOST_TYPES[3]; // Warm Welcomer
    if (storiesCount >= 15) return HOST_TYPES[4]; // Adventure Guide

    return HOST_TYPES[0]; // Default: Reliable Rock
  },
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 8. ANTICIPATION ENGINE — Future excitement
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
//
// "Anticipation is often stronger than the reward itself"
// Show users what MIGHT happen, not just what IS happening.

export interface AnticipationCard {
  type: 'upcoming' | 'prediction' | 'tease' | 'countdown';
  title: string;
  subtitle: string;
  emoji: string;
  expiresAt: string | null;
}

export const AnticipationEngine = {
  generate(context: {
    dayOfWeek: number;
    hour: number;
    userInterests: string[];
    recentCategories: string[];
  }): AnticipationCard[] {
    const cards: AnticipationCard[] = [];
    const { dayOfWeek, hour, userInterests } = context;

    // Friday afternoon → weekend anticipation
    if (dayOfWeek === 5 && hour >= 12 && hour < 18) {
      cards.push({
        type: 'tease',
        title: 'Weekend is building up',
        subtitle: 'Evening plans are about to drop. Stay tuned.',
        emoji: '🌅',
        expiresAt: null,
      });
    }

    // Thursday → weekend countdown
    if (dayOfWeek === 4) {
      cards.push({
        type: 'countdown',
        title: 'Weekend in 1 day',
        subtitle: 'Top hosts are planning their Friday posts right now',
        emoji: '⏳',
        expiresAt: null,
      });
    }

    // Morning → evening anticipation
    if (hour >= 7 && hour < 12) {
      cards.push({
        type: 'prediction',
        title: 'Tonight\'s forecast',
        subtitle: 'Based on your area, expect 5-8 new stories by evening',
        emoji: '🔮',
        expiresAt: null,
      });
    }

    // If user likes events → tease upcoming events
    if (userInterests.includes('concerts') || userInterests.includes('festivals')) {
      cards.push({
        type: 'upcoming',
        title: 'Event season is heating up',
        subtitle: 'Keep your eyes on the feed this weekend',
        emoji: '🎪',
        expiresAt: null,
      });
    }

    // Saturday morning → afternoon anticipation
    if (dayOfWeek === 6 && hour >= 8 && hour < 14) {
      cards.push({
        type: 'tease',
        title: 'Saturday afternoon incoming',
        subtitle: 'The best spontaneous plans happen after lunch',
        emoji: '☀️',
        expiresAt: null,
      });
    }

    return cards.slice(0, 2);
  },
};
