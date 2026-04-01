/**
 * TawTaw Rituals Engine
 *
 * The systems that make users come back EVERY DAY.
 *
 * 1. DAILY PULSE        — 10-second check-in: "What are you open to tonight?"
 * 2. CREW CHAINS        — Auto-formed friend groups from repeated meetups
 * 3. RECURRING HOSTS    — "Aymen's Friday coffee" becomes a ritual
 * 4. MEMORY GRAPH       — "You've met 12 people, 4 became regulars"
 * 5. RELIABILITY SCORE  — Show-up rate, separate from star ratings
 * 6. MICRO-COMMITMENTS  — Confirm departure, arrival (reduces ghosting)
 * 7. MONTHLY REWIND     — Your social life in numbers + highlights
 */

import { supabase } from '../lib/supabase';
import { Storage } from '../utils/storage';

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 1. DAILY PULSE — The ritual that drives daily return
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
//
// "What are you open to tonight?" — takes 10 seconds.
// Feeds into the smart algorithm to personalize the feed THAT SESSION.
// Creates a lightweight investment loop every day.

export interface DailyPulse {
  mood: 'chill' | 'social' | 'adventurous' | 'productive' | 'spontaneous';
  budget: 'free' | 'low' | 'medium' | 'any';
  radius: number;         // km
  vibes: string[];        // selected category vibes
  timeWindow: 'now' | 'lunch' | 'afternoon' | 'tonight' | 'late';
  timestamp: string;
}

export const PULSE_MOODS = [
  { id: 'chill', label: 'Chill', emoji: '😌', color: '#2B8A7F' },
  { id: 'social', label: 'Social', emoji: '🎉', color: '#C24B6E' },
  { id: 'adventurous', label: 'Adventurous', emoji: '🔥', color: '#D4764E' },
  { id: 'productive', label: 'Productive', emoji: '💡', color: '#C8942A' },
  { id: 'spontaneous', label: 'Spontaneous', emoji: '✨', color: '#7B52AB' },
] as const;

export const PULSE_BUDGETS = [
  { id: 'free', label: 'Free only', emoji: '🆓' },
  { id: 'low', label: 'Under 10 TND', emoji: '💰' },
  { id: 'medium', label: 'Under 30 TND', emoji: '💵' },
  { id: 'any', label: 'No limit', emoji: '💎' },
] as const;

export const PULSE_TIMES = [
  { id: 'now', label: 'Right now', emoji: '⚡' },
  { id: 'lunch', label: 'Lunchtime', emoji: '🍽️' },
  { id: 'afternoon', label: 'This afternoon', emoji: '☀️' },
  { id: 'tonight', label: 'Tonight', emoji: '🌙' },
  { id: 'late', label: 'Late night', emoji: '🦉' },
] as const;

export const PulseService = {
  /** Save today's pulse */
  savePulse(pulse: DailyPulse) {
    const key = `pulse_${new Date().toISOString().split('T')[0]}`;
    Storage.setObject(key, pulse);
    Storage.setString('last_pulse_date', new Date().toISOString().split('T')[0]);
  },

  /** Get today's pulse (if already set) */
  getTodaysPulse(): DailyPulse | null {
    const today = new Date().toISOString().split('T')[0];
    const key = `pulse_${today}`;
    return Storage.getObject<DailyPulse>(key);
  },

  /** Has user done today's pulse? */
  hasPulsedToday(): boolean {
    const lastDate = Storage.getString('last_pulse_date');
    const today = new Date().toISOString().split('T')[0];
    return lastDate === today;
  },

  /** Get the smart time suggestion based on current hour */
  getSuggestedTime(): typeof PULSE_TIMES[number] {
    const h = new Date().getHours();
    if (h >= 5 && h < 11) return PULSE_TIMES[1]; // lunch
    if (h >= 11 && h < 15) return PULSE_TIMES[2]; // afternoon
    if (h >= 15 && h < 20) return PULSE_TIMES[3]; // tonight
    if (h >= 20) return PULSE_TIMES[4]; // late
    return PULSE_TIMES[0]; // now
  },

  /** Map pulse to feed algorithm weights */
  pulseToFeedWeights(pulse: DailyPulse) {
    const moodCategories: Record<string, string[]> = {
      chill: ['hangout', 'activity'],
      social: ['hangout', 'event'],
      adventurous: ['activity', 'event', 'ride'],
      productive: ['service', 'ride'],
      spontaneous: ['hangout', 'event', 'activity', 'tickets'],
    };

    const maxPrice: Record<string, number> = {
      free: 0,
      low: 10,
      medium: 30,
      any: 99999,
    };

    return {
      boostedCategories: moodCategories[pulse.mood] || [],
      maxPrice: maxPrice[pulse.budget],
      radiusM: pulse.radius * 1000,
      vibes: pulse.vibes,
    };
  },
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 2. CREW CHAINS — Auto-formed friend groups
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
//
// If 2+ people keep joining each other's stories (3+ times),
// TawTaw auto-detects a "Crew" and gives it a name + shared streaks.
// This creates social obligation — "Your crew is active tonight!"

export interface Crew {
  id: string;
  name: string;
  members: Array<{ userId: string; name: string; avatar: string | null }>;
  meetupCount: number;
  lastActive: string;
  streak: number;
  favoriteCategory: string;
  formedAt: string;
}

export const CrewService = {
  /** Detect potential crews from interaction history */
  async detectCrews(userId: string): Promise<Crew[]> {
    // Get all conversations (each represents a connection)
    const { data: convos } = await (supabase.from('conversations') as any)
      .select(`
        id, story_id, user1_id, user2_id, last_message_at,
        stories(category)
      `)
      .or(`user1_id.eq.${userId},user2_id.eq.${userId}`)
      .order('last_message_at', { ascending: false });

    if (!convos || convos.length < 2) return [];

    // Count interactions per other user
    const interactions = new Map<string, { count: number; categories: string[]; lastAt: string }>();

    for (const c of convos as any[]) {
      const otherId = c.user1_id === userId ? c.user2_id : c.user1_id;
      const entry = interactions.get(otherId) || { count: 0, categories: [], lastAt: '' };
      entry.count++;
      if (c.stories?.category) entry.categories.push(c.stories.category);
      if (!entry.lastAt || c.last_message_at > entry.lastAt) entry.lastAt = c.last_message_at;
      interactions.set(otherId, entry);
    }

    // Find users with 3+ interactions (these form a crew)
    const crewMembers = [...interactions.entries()]
      .filter(([_, data]) => data.count >= 3)
      .sort((a, b) => b[1].count - a[1].count);

    if (crewMembers.length === 0) return [];

    // Fetch profiles for crew members
    const memberIds = crewMembers.map(([id]) => id);
    const { data: profiles } = await (supabase.from('profiles') as any)
      .select('id, name, avatar_url')
      .in('id', memberIds);

    const profileMap = new Map((profiles || []).map((p: any) => [p.id, p]));

    // Build crew(s)
    const crews: Crew[] = [];

    // Group 1: all frequent connections as one crew
    if (crewMembers.length >= 2) {
      const members = crewMembers.slice(0, 5).map(([id, data]) => {
        const profile = profileMap.get(id) as any;
        return {
          userId: id,
          name: profile?.name || 'User',
          avatar: profile?.avatar_url || null,
        };
      });

      const allCats = crewMembers.flatMap(([_, d]) => d.categories);
      const catFreq = new Map<string, number>();
      for (const c of allCats) catFreq.set(c, (catFreq.get(c) || 0) + 1);
      const favCat = [...catFreq.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || 'hangout';

      const totalMeetups = crewMembers.reduce((s, [_, d]) => s + d.count, 0);
      const lastActive = crewMembers.reduce((latest, [_, d]) => d.lastAt > latest ? d.lastAt : latest, '');

      crews.push({
        id: `crew-${userId}-main`,
        name: generateCrewName(members.map(m => m.name), favCat),
        members,
        meetupCount: totalMeetups,
        lastActive,
        streak: Math.min(totalMeetups, 7), // approximate
        favoriteCategory: favCat,
        formedAt: new Date().toISOString(),
      });
    }

    return crews;
  },
};

function generateCrewName(names: string[], category: string): string {
  const categoryNames: Record<string, string[]> = {
    hangout: ['Coffee Crew', 'The Regulars', 'Hangout Squad'],
    ride: ['Road Trip Gang', 'Carpool Crew', 'The Riders'],
    event: ['Night Out Crew', 'Event Squad', 'The Party'],
    tickets: ['Front Row Gang', 'The Fans', 'Section 7'],
    service: ['Skill Share', 'The Helpers', 'Workshop Crew'],
    activity: ['Active Squad', 'Fitness Crew', 'Adventure Team'],
  };

  const options = categoryNames[category] || ['The Squad', 'The Crew', 'The Gang'];
  if (names.length <= 3) {
    return `${names.join(' & ')}`;
  }
  return options[Math.floor(Math.random() * options.length)];
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 3. RECURRING HOSTS — "Aymen's Friday Coffee"
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

export interface RecurringEvent {
  id: string;
  hostId: string;
  hostName: string;
  title: string;
  category: string;
  dayOfWeek: number;  // 0=Sun, 6=Sat
  timeHint: string;   // "evening", "morning"
  timesHosted: number;
  followers: number;
  lastHosted: string;
}

export const RecurringService = {
  /** Detect recurring patterns in a user's stories */
  async detectRecurring(userId: string): Promise<RecurringEvent[]> {
    const { data: stories } = await (supabase.from('stories') as any)
      .select('id, title, category, created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(50);

    if (!stories || stories.length < 3) return [];

    const { data: profile } = await (supabase.from('profiles') as any)
      .select('name')
      .eq('id', userId)
      .single();

    // Group by category + day of week
    const patterns = new Map<string, { count: number; titles: string[]; days: number[]; hours: number[] }>();

    for (const s of stories as any[]) {
      const d = new Date(s.created_at);
      const key = `${s.category}-${d.getDay()}`;
      const entry = patterns.get(key) || { count: 0, titles: [], days: [], hours: [] };
      entry.count++;
      entry.titles.push(s.title);
      entry.days.push(d.getDay());
      entry.hours.push(d.getHours());
      patterns.set(key, entry);
    }

    // Find patterns with 3+ occurrences on same day
    const recurring: RecurringEvent[] = [];
    const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

    for (const [key, data] of patterns) {
      if (data.count < 3) continue;

      const [category, dayStr] = key.split('-');
      const day = parseInt(dayStr);
      const avgHour = data.hours.reduce((a, b) => a + b, 0) / data.hours.length;
      const timeHint = avgHour < 12 ? 'morning' : avgHour < 17 ? 'afternoon' : 'evening';

      // Most common title
      const titleFreq = new Map<string, number>();
      for (const t of data.titles) titleFreq.set(t, (titleFreq.get(t) || 0) + 1);
      const bestTitle = [...titleFreq.entries()].sort((a, b) => b[1] - a[1])[0][0];

      recurring.push({
        id: `recurring-${key}`,
        hostId: userId,
        hostName: (profile as any)?.name || 'Host',
        title: `${(profile as any)?.name || 'Host'}'s ${DAYS[day]} ${bestTitle}`,
        category,
        dayOfWeek: day,
        timeHint,
        timesHosted: data.count,
        followers: 0, // would need a followers table
        lastHosted: stories[0].created_at,
      });
    }

    return recurring.sort((a, b) => b.timesHosted - a.timesHosted);
  },

  /** Prompt: "Run this back next week?" */
  shouldPromptRerun(story: { category: string; created_at: string }, userId: string): boolean {
    // Check if user has hosted similar stories before
    const key = `rerun_prompted_${story.category}`;
    const lastPrompted = Storage.getString(key);
    if (lastPrompted) {
      const daysSince = (Date.now() - Number(lastPrompted)) / (24 * 60 * 60 * 1000);
      if (daysSince < 3) return false; // don't ask too often
    }
    return true;
  },

  markRerunPrompted(category: string) {
    Storage.setString(`rerun_prompted_${category}`, String(Date.now()));
  },
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 4. MEMORY GRAPH — Your social life reflected back
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

export interface MemoryGraph {
  totalPeopleMet: number;
  repeatConnections: number;   // people met 2+ times
  favoriteCategory: string;
  topNeighborhoods: string[];
  meetupsByCategory: Record<string, number>;
  monthlyMeetups: Array<{ month: string; count: number }>;
  longestConnection: { name: string; meetups: number } | null;
  highlights: string[];        // human-readable insights
}

export const MemoryService = {
  async getMemoryGraph(userId: string): Promise<MemoryGraph> {
    const [convosRes, storiesRes, profileRes] = await Promise.all([
      (supabase.from('conversations') as any)
        .select('user1_id, user2_id, story_id, created_at, stories(category, latitude, longitude)')
        .or(`user1_id.eq.${userId},user2_id.eq.${userId}`),
      (supabase.from('stories') as any)
        .select('id, category, created_at, latitude, longitude')
        .eq('user_id', userId),
      (supabase.from('profiles') as any)
        .select('meetups_count')
        .eq('id', userId)
        .single(),
    ]);

    const convos = (convosRes.data || []) as any[];
    const stories = (storiesRes.data || []) as any[];

    // Count unique people met
    const peopleMet = new Map<string, number>();
    for (const c of convos) {
      const otherId = c.user1_id === userId ? c.user2_id : c.user1_id;
      peopleMet.set(otherId, (peopleMet.get(otherId) || 0) + 1);
    }

    // Category breakdown
    const catCounts: Record<string, number> = {};
    for (const c of convos) {
      const cat = c.stories?.category;
      if (cat) catCounts[cat] = (catCounts[cat] || 0) + 1;
    }
    for (const s of stories) {
      catCounts[s.category] = (catCounts[s.category] || 0) + 1;
    }

    // Monthly meetups (last 6 months)
    const monthlyMap = new Map<string, number>();
    const allDates = [...convos.map((c: any) => c.created_at), ...stories.map((s: any) => s.created_at)];
    for (const d of allDates) {
      const month = d?.slice(0, 7); // "2026-03"
      if (month) monthlyMap.set(month, (monthlyMap.get(month) || 0) + 1);
    }

    const monthlyMeetups = [...monthlyMap.entries()]
      .sort((a, b) => a[0].localeCompare(b[0]))
      .slice(-6)
      .map(([month, count]) => ({ month, count }));

    // Repeat connections
    const repeatCount = [...peopleMet.values()].filter(c => c >= 2).length;

    // Longest connection
    let longestConnection: MemoryGraph['longestConnection'] = null;
    const topPerson = [...peopleMet.entries()].sort((a, b) => b[1] - a[1])[0];
    if (topPerson && topPerson[1] >= 2) {
      const { data: topProfile } = await (supabase.from('profiles') as any)
        .select('name')
        .eq('id', topPerson[0])
        .single();
      longestConnection = {
        name: (topProfile as any)?.name || 'Someone',
        meetups: topPerson[1],
      };
    }

    // Favorite category
    const favCat = Object.entries(catCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || 'hangout';

    // Generate highlights
    const highlights: string[] = [];
    const totalPeople = peopleMet.size;
    if (totalPeople > 0) highlights.push(`You've met ${totalPeople} ${totalPeople === 1 ? 'person' : 'people'} through TawTaw`);
    if (repeatCount > 0) highlights.push(`${repeatCount} became repeat connections`);
    if (longestConnection) highlights.push(`Your strongest connection: ${longestConnection.name} (${longestConnection.meetups} meetups)`);
    if (favCat) highlights.push(`Your favorite: ${favCat} (${catCounts[favCat] || 0} times)`);

    return {
      totalPeopleMet: totalPeople,
      repeatConnections: repeatCount,
      favoriteCategory: favCat,
      topNeighborhoods: [], // would need reverse geocoding
      meetupsByCategory: catCounts,
      monthlyMeetups,
      longestConnection,
      highlights,
    };
  },
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 5. RELIABILITY SCORE — Separate from star ratings
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
//
// Did they actually show up? This is different from "was it fun?"
// Tracks: confirmation rate, on-time rate, cancellation history

export interface ReliabilityProfile {
  score: number;         // 0-100
  label: string;         // "Very Reliable", "Reliable", etc.
  showUpRate: number;    // % of accepted requests they actually attended
  cancelRate: number;    // % cancelled after accepting
  totalAccepted: number;
  totalCompleted: number;
  totalCancelled: number;
}

export const ReliabilityService = {
  async getReliability(userId: string): Promise<ReliabilityProfile> {
    // Get all requests this user accepted (as requester)
    const { data: accepted } = await (supabase.from('requests') as any)
      .select('id, status, story_id, stories!inner(expires_at, is_active)')
      .eq('requester_id', userId)
      .eq('status', 'accepted');

    // Get stories they created that had accepted requests
    const { data: hosted } = await (supabase.from('requests') as any)
      .select('id, status, stories!inner(user_id, expires_at, is_active)')
      .eq('stories.user_id', userId)
      .eq('status', 'accepted');

    const allAccepted = [...(accepted || []), ...(hosted || [])] as any[];
    const total = allAccepted.length;

    if (total === 0) {
      return {
        score: 50, // neutral for new users
        label: 'New',
        showUpRate: 0,
        cancelRate: 0,
        totalAccepted: 0,
        totalCompleted: 0,
        totalCancelled: 0,
      };
    }

    // Stories that expired (meetup presumably happened)
    const completed = allAccepted.filter((r: any) =>
      r.stories && new Date(r.stories.expires_at).getTime() < Date.now()
    ).length;

    // Cancelled = stories that were deactivated early
    const cancelled = allAccepted.filter((r: any) =>
      r.stories && !r.stories.is_active && new Date(r.stories.expires_at).getTime() > Date.now()
    ).length;

    const showUpRate = total > 0 ? Math.round((completed / total) * 100) : 0;
    const cancelRate = total > 0 ? Math.round((cancelled / total) * 100) : 0;
    const score = Math.min(100, Math.max(0, showUpRate - cancelRate * 2));

    let label = 'New';
    if (score >= 90) label = 'Very Reliable';
    else if (score >= 75) label = 'Reliable';
    else if (score >= 50) label = 'Average';
    else if (score >= 25) label = 'Inconsistent';
    else label = 'Unreliable';

    return {
      score,
      label,
      showUpRate,
      cancelRate,
      totalAccepted: total,
      totalCompleted: completed,
      totalCancelled: cancelled,
    };
  },
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 6. MICRO-COMMITMENTS — Reduce ghosting
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

export type CommitmentStep = 'confirmed' | 'preparing' | 'on_my_way' | 'arrived' | 'completed';

export const COMMITMENT_STEPS: Array<{
  id: CommitmentStep;
  label: string;
  emoji: string;
  prompt: string;
}> = [
  { id: 'confirmed', label: 'Confirmed', emoji: '✅', prompt: 'Confirm you\'re going' },
  { id: 'preparing', label: 'Getting Ready', emoji: '👔', prompt: 'Getting ready?' },
  { id: 'on_my_way', label: 'On My Way', emoji: '🚗', prompt: 'Heading out?' },
  { id: 'arrived', label: 'I\'m Here', emoji: '📍', prompt: 'You\'re there!' },
  { id: 'completed', label: 'Done!', emoji: '🎉', prompt: 'How was it?' },
];

export const CommitmentService = {
  /** Save commitment step for a meetup */
  saveStep(conversationId: string, step: CommitmentStep) {
    Storage.setString(`commitment_${conversationId}`, step);
    Storage.setString(`commitment_${conversationId}_time`, new Date().toISOString());
  },

  /** Get current step */
  getStep(conversationId: string): CommitmentStep | null {
    return Storage.getString(`commitment_${conversationId}`) as CommitmentStep | null;
  },

  /** Get the next suggested step */
  getNextStep(conversationId: string): typeof COMMITMENT_STEPS[number] | null {
    const current = this.getStep(conversationId);
    if (!current) return COMMITMENT_STEPS[0];

    const idx = COMMITMENT_STEPS.findIndex(s => s.id === current);
    if (idx < COMMITMENT_STEPS.length - 1) return COMMITMENT_STEPS[idx + 1];
    return null;
  },
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 7. MONTHLY REWIND — Your social life in review
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

export interface MonthlyRewind {
  month: string;
  peopleMet: number;
  storiesPosted: number;
  meetupsCompleted: number;
  favoriteCategory: string;
  totalDistance: string;     // "12.5 km traveled"
  bestRating: number;
  topConnection: string;
  highlights: string[];
  shareCard: {              // for social sharing
    headline: string;
    stats: string[];
  };
}

export const RewindService = {
  async getMonthlyRewind(userId: string, month?: string): Promise<MonthlyRewind> {
    const targetMonth = month || new Date().toISOString().slice(0, 7);
    const startDate = `${targetMonth}-01T00:00:00.000Z`;
    const endDate = new Date(new Date(startDate).setMonth(new Date(startDate).getMonth() + 1)).toISOString();

    const [storiesRes, convosRes, ratingsRes] = await Promise.all([
      (supabase.from('stories') as any)
        .select('id, category, latitude, longitude')
        .eq('user_id', userId)
        .gte('created_at', startDate)
        .lt('created_at', endDate),
      (supabase.from('conversations') as any)
        .select('user1_id, user2_id, stories(category)')
        .or(`user1_id.eq.${userId},user2_id.eq.${userId}`)
        .gte('created_at', startDate)
        .lt('created_at', endDate),
      (supabase.from('ratings') as any)
        .select('rating')
        .eq('to_user_id', userId)
        .gte('created_at', startDate)
        .lt('created_at', endDate),
    ]);

    const stories = (storiesRes.data || []) as any[];
    const convos = (convosRes.data || []) as any[];
    const ratings = (ratingsRes.data || []) as any[];

    const peopleMet = new Set(convos.map((c: any) =>
      c.user1_id === userId ? c.user2_id : c.user1_id
    )).size;

    const catCounts: Record<string, number> = {};
    for (const s of stories) catCounts[s.category] = (catCounts[s.category] || 0) + 1;
    for (const c of convos) {
      const cat = c.stories?.category;
      if (cat) catCounts[cat] = (catCounts[cat] || 0) + 1;
    }
    const favCat = Object.entries(catCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || 'hangout';

    const bestRating = ratings.length > 0
      ? Math.max(...ratings.map((r: any) => Number(r.rating)))
      : 0;

    const monthName = new Date(startDate).toLocaleString('en', { month: 'long', year: 'numeric' });

    const highlights: string[] = [];
    if (peopleMet > 0) highlights.push(`Met ${peopleMet} new ${peopleMet === 1 ? 'person' : 'people'}`);
    if (stories.length > 0) highlights.push(`Posted ${stories.length} stories`);
    if (bestRating >= 5) highlights.push(`Got a perfect 5-star rating!`);
    if (convos.length >= 5) highlights.push(`${convos.length} connections made`);

    return {
      month: monthName,
      peopleMet,
      storiesPosted: stories.length,
      meetupsCompleted: convos.length,
      favoriteCategory: favCat,
      totalDistance: '—', // would need distance calculation
      bestRating,
      topConnection: '',
      highlights,
      shareCard: {
        headline: `My ${monthName} on TawTaw`,
        stats: [
          `${peopleMet} people met`,
          `${stories.length} stories posted`,
          `${convos.length} meetups`,
          `Favorite: ${favCat}`,
        ],
      },
    };
  },
};
