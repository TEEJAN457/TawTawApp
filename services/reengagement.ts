/**
 * TawTaw Re-engagement Engine
 *
 * Philosophy: Never say "come back."
 * Always say "something is happening."
 *
 * Detects churn signals and generates win-back sequences.
 */

import { supabase } from '../lib/supabase';
import { Storage } from '../utils/storage';

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// CHURN DETECTION — Know before they leave
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

export interface ChurnSignal {
  risk: 'low' | 'medium' | 'high' | 'critical';
  signals: string[];
  daysSinceLastAction: number;
  suggestedAction: WinbackMessage;
}

export interface WinbackMessage {
  day: number;            // days since inactivity
  title: string;
  body: string;
  type: 'curiosity' | 'social' | 'fomo' | 'surprise' | 'recap';
  deepLink: string | null;
}

// ── Win-back sequence — escalating curiosity ──
const WINBACK_SEQUENCE: WinbackMessage[] = [
  {
    day: 3,
    title: '👀 Things changed around you',
    body: 'New stories appeared in your area since you were last here',
    type: 'curiosity',
    deepLink: '/(tabs)',
  },
  {
    day: 5,
    title: '🔥 People like you are active now',
    body: 'Your neighborhood is buzzing tonight',
    type: 'social',
    deepLink: '/(tabs)/discover',
  },
  {
    day: 7,
    title: '🎁 Something unexpected is waiting',
    body: 'We spotted something that matches your vibe perfectly',
    type: 'surprise',
    deepLink: '/(tabs)',
  },
  {
    day: 14,
    title: '📊 Your month so far',
    body: 'See what happened in your area while you were away',
    type: 'recap',
    deepLink: '/(tabs)/profile',
  },
  {
    day: 21,
    title: '🌙 A quiet night nearby — be the spark',
    body: 'Your area needs someone to start something. Could be you.',
    type: 'fomo',
    deepLink: '/(tabs)/create',
  },
  {
    day: 30,
    title: '💛 We saved your spot',
    body: 'Your trust score, connections, and memories are all still here',
    type: 'social',
    deepLink: '/(tabs)/profile',
  },
];

export const ReengagementEngine = {
  /** Detect churn risk for a user */
  async detectChurnRisk(userId: string): Promise<ChurnSignal> {
    const signals: string[] = [];

    // Check last activity
    const [storiesRes, requestsRes, messagesRes] = await Promise.all([
      (supabase.from('stories') as any)
        .select('created_at')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(1),
      (supabase.from('requests') as any)
        .select('created_at')
        .eq('requester_id', userId)
        .order('created_at', { ascending: false })
        .limit(1),
      (supabase.from('messages') as any)
        .select('created_at')
        .eq('sender_id', userId)
        .order('created_at', { ascending: false })
        .limit(1),
    ]);

    const dates = [
      (storiesRes.data?.[0] as any)?.created_at,
      (requestsRes.data?.[0] as any)?.created_at,
      (messagesRes.data?.[0] as any)?.created_at,
    ].filter(Boolean).map(d => new Date(d).getTime());

    const lastAction = dates.length > 0 ? Math.max(...dates) : 0;
    const daysSince = lastAction > 0
      ? Math.floor((Date.now() - lastAction) / (24 * 60 * 60 * 1000))
      : 999;

    // Signals
    if (daysSince >= 3) signals.push('No activity in 3+ days');
    if (daysSince >= 7) signals.push('Silent for a week');
    if (daysSince >= 14) signals.push('Two weeks without engagement');

    // Check declining pattern
    const lastAppOpen = Storage.getString('last_app_open');
    if (lastAppOpen) {
      const daysSinceOpen = (Date.now() - Number(lastAppOpen)) / (24 * 60 * 60 * 1000);
      if (daysSinceOpen >= 3) signals.push('App not opened recently');
    }

    // Determine risk level
    let risk: ChurnSignal['risk'] = 'low';
    if (daysSince >= 14) risk = 'critical';
    else if (daysSince >= 7) risk = 'high';
    else if (daysSince >= 3) risk = 'medium';

    // Get appropriate win-back message
    const message = WINBACK_SEQUENCE.find(m => m.day <= daysSince) || WINBACK_SEQUENCE[0];

    return { risk, signals, daysSinceLastAction: daysSince, suggestedAction: message };
  },

  /** Get the right win-back message for current inactivity */
  getWinbackMessage(daysSinceLastAction: number): WinbackMessage {
    // Find the closest match (largest day that's <= actual days)
    const sorted = [...WINBACK_SEQUENCE].sort((a, b) => b.day - a.day);
    return sorted.find(m => m.day <= daysSinceLastAction) || WINBACK_SEQUENCE[0];
  },

  /** Check if we should show a "welcome back" moment */
  shouldShowWelcomeBack(): { show: boolean; message: string; daysMissed: number } {
    const lastOpen = Storage.getString('last_app_open');
    if (!lastOpen) return { show: false, message: '', daysMissed: 0 };

    const daysSince = (Date.now() - Number(lastOpen)) / (24 * 60 * 60 * 1000);

    if (daysSince >= 3 && daysSince < 7) {
      return {
        show: true,
        message: 'Welcome back! A few things happened while you were away.',
        daysMissed: Math.floor(daysSince),
      };
    }
    if (daysSince >= 7 && daysSince < 30) {
      return {
        show: true,
        message: `You were gone ${Math.floor(daysSince)} days — but your connections remembered you.`,
        daysMissed: Math.floor(daysSince),
      };
    }
    if (daysSince >= 30) {
      return {
        show: true,
        message: 'It\'s been a while! Your profile, trust score, and memories are all still here.',
        daysMissed: Math.floor(daysSince),
      };
    }

    return { show: false, message: '', daysMissed: 0 };
  },

  /** Track session for churn detection */
  trackSession() {
    Storage.setString('last_app_open', String(Date.now()));

    // Track daily opens for pattern detection
    const today = new Date().toISOString().split('T')[0];
    const opens = Storage.getObject<Record<string, number>>('daily_opens') || {};
    opens[today] = (opens[today] || 0) + 1;

    // Keep only last 30 days
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    for (const key of Object.keys(opens)) {
      if (key < thirtyDaysAgo) delete opens[key];
    }
    Storage.setObject('daily_opens', opens);
  },

  /** Get engagement trend (for internal analytics) */
  getEngagementTrend(): { trend: 'growing' | 'stable' | 'declining'; weeklyOpens: number } {
    const opens = Storage.getObject<Record<string, number>>('daily_opens') || {};
    const days = Object.keys(opens).sort();

    if (days.length < 7) return { trend: 'stable', weeklyOpens: days.length };

    const lastWeek = days.slice(-7);
    const prevWeek = days.slice(-14, -7);

    const lastWeekTotal = lastWeek.reduce((s, d) => s + (opens[d] || 0), 0);
    const prevWeekTotal = prevWeek.reduce((s, d) => s + (opens[d] || 0), 0);

    let trend: 'growing' | 'stable' | 'declining' = 'stable';
    if (lastWeekTotal > prevWeekTotal * 1.2) trend = 'growing';
    else if (lastWeekTotal < prevWeekTotal * 0.7) trend = 'declining';

    return { trend, weeklyOpens: lastWeekTotal };
  },
};
