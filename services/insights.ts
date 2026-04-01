/**
 * User Insights Engine
 *
 * Personal analytics dashboard — shows users how they're doing:
 *
 * 1. ACTIVITY STATS      — stories posted, requests, meetups this week/month
 * 2. REPUTATION TREND    — is your score going up or down?
 * 3. PEAK HOURS          — when you're most active and get best engagement
 * 4. CATEGORY BREAKDOWN  — what types of stories you engage with most
 * 5. SOCIAL GRAPH        — people you interact with most
 * 6. ACHIEVEMENTS        — milestone celebrations
 */

import { supabase } from '../lib/supabase';

export interface WeeklyStats {
  storiesPosted: number;
  requestsSent: number;
  requestsReceived: number;
  meetupsCompleted: number;
  messagesExchanged: number;
  avgRatingReceived: number | null;
  comparedToLastWeek: {
    stories: number;   // +2 means 2 more than last week
    meetups: number;
  };
}

export interface ReputationTrend {
  current: number;
  previousMonth: number;
  direction: 'up' | 'down' | 'stable';
  change: number;
  recentRatings: Array<{ rating: number; date: string }>;
}

export interface PeakHours {
  bestPostingHour: number;    // 0-23, when your stories get most requests
  bestPostingDay: string;     // "Friday", "Saturday", etc.
  yourActiveHours: number[];  // hours when you're most active
  insight: string;            // human-readable tip
}

export interface CategoryBreakdown {
  categories: Array<{
    name: string;
    count: number;
    percentage: number;
    trend: 'up' | 'down' | 'stable';
  }>;
  favorite: string;
  emerging: string | null; // category they're recently engaging with more
}

export interface TopConnection {
  userId: string;
  name: string;
  avatar: string | null;
  interactionCount: number;
  lastInteraction: string;
  sharedCategories: string[];
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  emoji: string;
  unlockedAt: string | null; // null = locked
  progress: number;          // 0-1
  target: number;
}

export const InsightsEngine = {
  /**
   * Get weekly activity stats with comparison to previous week
   */
  async getWeeklyStats(userId: string): Promise<WeeklyStats> {
    const now = new Date();
    const weekStart = new Date(now);
    weekStart.setDate(now.getDate() - 7);
    const prevWeekStart = new Date(weekStart);
    prevWeekStart.setDate(weekStart.getDate() - 7);

    const weekISO = weekStart.toISOString();
    const prevWeekISO = prevWeekStart.toISOString();

    const [stories, prevStories, reqsSent, reqsReceived, messages, ratings] = await Promise.all([
      (supabase.from('stories') as any).select('id').eq('user_id', userId).gte('created_at', weekISO),
      (supabase.from('stories') as any).select('id').eq('user_id', userId).gte('created_at', prevWeekISO).lt('created_at', weekISO),
      (supabase.from('requests') as any).select('id').eq('requester_id', userId).gte('created_at', weekISO),
      (supabase.from('requests') as any).select('id, status, story_id, stories!inner(user_id)').eq('stories.user_id', userId).gte('created_at', weekISO),
      (supabase.from('messages') as any).select('id').eq('sender_id', userId).gte('created_at', weekISO),
      (supabase.from('ratings') as any).select('rating').eq('to_user_id', userId).gte('created_at', weekISO),
    ]);

    const thisWeekStories = (stories.data || []).length;
    const prevWeekStories = (prevStories.data || []).length;
    const acceptedThisWeek = (reqsReceived.data || []).filter((r: any) => r.status === 'accepted').length;
    const ratingValues = (ratings.data || []).map((r: any) => Number(r.rating));

    return {
      storiesPosted: thisWeekStories,
      requestsSent: (reqsSent.data || []).length,
      requestsReceived: (reqsReceived.data || []).length,
      meetupsCompleted: acceptedThisWeek,
      messagesExchanged: (messages.data || []).length,
      avgRatingReceived: ratingValues.length > 0
        ? Math.round((ratingValues.reduce((a: number, b: number) => a + b, 0) / ratingValues.length) * 10) / 10
        : null,
      comparedToLastWeek: {
        stories: thisWeekStories - prevWeekStories,
        meetups: acceptedThisWeek, // Can't compare without prev week meetup data easily
      },
    };
  },

  /**
   * Track reputation trend over time
   */
  async getReputationTrend(userId: string): Promise<ReputationTrend> {
    const monthAgo = new Date();
    monthAgo.setMonth(monthAgo.getMonth() - 1);

    const [currentProfile, recentRatings, olderRatings] = await Promise.all([
      (supabase.from('profiles') as any).select('score').eq('id', userId).single(),
      (supabase.from('ratings') as any).select('rating, created_at').eq('to_user_id', userId).gte('created_at', monthAgo.toISOString()).order('created_at', { ascending: false }),
      (supabase.from('ratings') as any).select('rating').eq('to_user_id', userId).lt('created_at', monthAgo.toISOString()),
    ]);

    const current = Number(currentProfile.data?.score) || 0;
    const recentArr = (recentRatings.data || []) as any[];
    const olderArr = (olderRatings.data || []) as any[];

    const previousMonth = olderArr.length > 0
      ? olderArr.reduce((s: number, r: any) => s + Number(r.rating), 0) / olderArr.length
      : current;

    const change = Math.round((current - previousMonth) * 100) / 100;

    return {
      current,
      previousMonth: Math.round(previousMonth * 100) / 100,
      direction: change > 0.1 ? 'up' : change < -0.1 ? 'down' : 'stable',
      change,
      recentRatings: recentArr.slice(0, 10).map((r: any) => ({
        rating: Number(r.rating),
        date: r.created_at,
      })),
    };
  },

  /**
   * Discover peak activity hours
   */
  async getPeakHours(userId: string): Promise<PeakHours> {
    // Get all stories and their request counts by hour
    const { data: stories } = await (supabase.from('stories') as any)
      .select('id, created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(50);

    const hourCounts = new Array(24).fill(0);
    const dayCounts = new Array(7).fill(0);
    const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

    for (const s of (stories || []) as any[]) {
      const d = new Date(s.created_at);
      hourCounts[d.getHours()]++;
      dayCounts[d.getDay()]++;
    }

    const bestHour = hourCounts.indexOf(Math.max(...hourCounts));
    const bestDay = DAYS[dayCounts.indexOf(Math.max(...dayCounts))];
    const activeHours = hourCounts
      .map((count, hour) => ({ count, hour }))
      .filter(h => h.count > 0)
      .sort((a, b) => b.count - a.count)
      .slice(0, 5)
      .map(h => h.hour);

    // Generate insight
    let insight = '';
    if (bestHour >= 17 && bestHour <= 21) {
      insight = 'You\'re an evening poster — that\'s prime time! Most users browse between 6-9pm.';
    } else if (bestHour >= 11 && bestHour <= 14) {
      insight = 'Lunchtime poster! Good timing — people browse during breaks.';
    } else if (bestHour >= 6 && bestHour <= 9) {
      insight = 'Early bird! Morning posts have less competition but fewer viewers.';
    } else {
      insight = `You usually post around ${bestHour > 12 ? bestHour - 12 : bestHour}${bestHour >= 12 ? 'pm' : 'am'}. Try posting between 6-9pm for maximum reach.`;
    }

    return { bestPostingHour: bestHour, bestPostingDay: bestDay, yourActiveHours: activeHours, insight };
  },

  /**
   * Category engagement breakdown
   */
  async getCategoryBreakdown(userId: string): Promise<CategoryBreakdown> {
    const [storiesRes, requestsRes] = await Promise.all([
      (supabase.from('stories') as any).select('category, created_at').eq('user_id', userId),
      (supabase.from('requests') as any)
        .select('created_at, stories!inner(category)')
        .eq('requester_id', userId),
    ]);

    const catCounts = new Map<string, { total: number; recent: number }>();
    const twoWeeksAgo = Date.now() - 14 * 24 * 60 * 60 * 1000;

    for (const s of (storiesRes.data || []) as any[]) {
      const entry = catCounts.get(s.category) || { total: 0, recent: 0 };
      entry.total++;
      if (new Date(s.created_at).getTime() > twoWeeksAgo) entry.recent++;
      catCounts.set(s.category, entry);
    }
    for (const r of (requestsRes.data || []) as any[]) {
      const cat = r.stories?.category;
      if (!cat) continue;
      const entry = catCounts.get(cat) || { total: 0, recent: 0 };
      entry.total++;
      if (new Date(r.created_at).getTime() > twoWeeksAgo) entry.recent++;
      catCounts.set(cat, entry);
    }

    const totalAll = [...catCounts.values()].reduce((s, v) => s + v.total, 0) || 1;

    const categories = [...catCounts.entries()]
      .map(([name, { total, recent }]) => ({
        name,
        count: total,
        percentage: Math.round((total / totalAll) * 100),
        trend: (recent > total * 0.4 ? 'up' : recent < total * 0.15 ? 'down' : 'stable') as 'up' | 'down' | 'stable',
      }))
      .sort((a, b) => b.count - a.count);

    const favorite = categories[0]?.name || 'hangout';
    const emerging = categories.find(c => c.trend === 'up' && c.name !== favorite)?.name || null;

    return { categories, favorite, emerging };
  },

  /**
   * Top connections — people you interact with most
   */
  async getTopConnections(userId: string, limit = 5): Promise<TopConnection[]> {
    const { data: convos } = await (supabase.from('conversations') as any)
      .select(`
        id, last_message_at, story_id,
        user1:profiles!conversations_user1_id_fkey(id, name, avatar_url),
        user2:profiles!conversations_user2_id_fkey(id, name, avatar_url),
        stories(category)
      `)
      .or(`user1_id.eq.${userId},user2_id.eq.${userId}`)
      .order('last_message_at', { ascending: false, nullsFirst: false })
      .limit(20);

    // Count interactions per user
    const interactionMap = new Map<string, {
      name: string;
      avatar: string | null;
      count: number;
      lastAt: string;
      categories: Set<string>;
    }>();

    for (const c of (convos || []) as any[]) {
      const other = c.user1?.id === userId ? c.user2 : c.user1;
      if (!other) continue;

      const existing = interactionMap.get(other.id);
      if (existing) {
        existing.count++;
        if (c.stories?.category) existing.categories.add(c.stories.category);
        if (c.last_message_at > existing.lastAt) existing.lastAt = c.last_message_at;
      } else {
        interactionMap.set(other.id, {
          name: other.name,
          avatar: other.avatar_url,
          count: 1,
          lastAt: c.last_message_at || '',
          categories: new Set(c.stories?.category ? [c.stories.category] : []),
        });
      }
    }

    return [...interactionMap.entries()]
      .sort((a, b) => b[1].count - a[1].count)
      .slice(0, limit)
      .map(([id, data]) => ({
        userId: id,
        name: data.name,
        avatar: data.avatar,
        interactionCount: data.count,
        lastInteraction: data.lastAt,
        sharedCategories: [...data.categories],
      }));
  },

  /**
   * Achievement system — milestone tracking
   */
  async getAchievements(userId: string): Promise<Achievement[]> {
    const { data: profile } = await (supabase.from('profiles') as any)
      .select('meetups_count, stories_count, score, created_at')
      .eq('id', userId)
      .single();

    const { data: ratings } = await (supabase.from('ratings') as any)
      .select('id')
      .eq('to_user_id', userId);

    const p = profile as any || { meetups_count: 0, stories_count: 0, score: 0, created_at: new Date().toISOString() };
    const ratingCount = (ratings || []).length;
    const daysSinceJoined = (Date.now() - new Date(p.created_at).getTime()) / (24 * 60 * 60 * 1000);

    const achievements: Achievement[] = [
      {
        id: 'first_story',
        title: 'First Story',
        description: 'Post your very first story',
        emoji: '📖',
        unlockedAt: p.stories_count >= 1 ? p.created_at : null,
        progress: Math.min(1, p.stories_count / 1),
        target: 1,
      },
      {
        id: 'storyteller',
        title: 'Storyteller',
        description: 'Post 10 stories',
        emoji: '📚',
        unlockedAt: p.stories_count >= 10 ? new Date().toISOString() : null,
        progress: Math.min(1, p.stories_count / 10),
        target: 10,
      },
      {
        id: 'prolific',
        title: 'Prolific Creator',
        description: 'Post 50 stories',
        emoji: '🏆',
        unlockedAt: p.stories_count >= 50 ? new Date().toISOString() : null,
        progress: Math.min(1, p.stories_count / 50),
        target: 50,
      },
      {
        id: 'first_meetup',
        title: 'First Connection',
        description: 'Complete your first meetup',
        emoji: '🤝',
        unlockedAt: p.meetups_count >= 1 ? p.created_at : null,
        progress: Math.min(1, p.meetups_count / 1),
        target: 1,
      },
      {
        id: 'social_5',
        title: 'Social Starter',
        description: 'Complete 5 meetups',
        emoji: '🎯',
        unlockedAt: p.meetups_count >= 5 ? new Date().toISOString() : null,
        progress: Math.min(1, p.meetups_count / 5),
        target: 5,
      },
      {
        id: 'social_25',
        title: 'Social Butterfly',
        description: 'Complete 25 meetups',
        emoji: '🦋',
        unlockedAt: p.meetups_count >= 25 ? new Date().toISOString() : null,
        progress: Math.min(1, p.meetups_count / 25),
        target: 25,
      },
      {
        id: 'five_star',
        title: 'Five Star',
        description: 'Maintain a 4.8+ rating with 5+ reviews',
        emoji: '⭐',
        unlockedAt: Number(p.score) >= 4.8 && ratingCount >= 5 ? new Date().toISOString() : null,
        progress: Math.min(1, Number(p.score) / 4.8),
        target: 4.8,
      },
      {
        id: 'trusted',
        title: 'Trusted Member',
        description: 'Get rated by 10 different people',
        emoji: '🛡️',
        unlockedAt: ratingCount >= 10 ? new Date().toISOString() : null,
        progress: Math.min(1, ratingCount / 10),
        target: 10,
      },
      {
        id: 'veteran',
        title: 'TawTaw Veteran',
        description: 'Be a member for 30 days',
        emoji: '🎖️',
        unlockedAt: daysSinceJoined >= 30 ? new Date().toISOString() : null,
        progress: Math.min(1, daysSinceJoined / 30),
        target: 30,
      },
      {
        id: 'pioneer',
        title: 'Pioneer',
        description: 'Be a member for 90 days',
        emoji: '🚀',
        unlockedAt: daysSinceJoined >= 90 ? new Date().toISOString() : null,
        progress: Math.min(1, daysSinceJoined / 90),
        target: 90,
      },
    ];

    // Sort: unlocked first (recent), then locked by progress
    achievements.sort((a, b) => {
      if (a.unlockedAt && !b.unlockedAt) return -1;
      if (!a.unlockedAt && b.unlockedAt) return 1;
      return b.progress - a.progress;
    });

    return achievements;
  },
};
