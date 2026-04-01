/**
 * Smart Notification Engine
 *
 * Intelligent notification management that respects user attention:
 *
 * 1. PRIORITY RANKING   — not all notifications are equal
 * 2. SMART BATCHING     — group related notifications
 * 3. QUIET HOURS        — respect sleep and focus time
 * 4. RELEVANCE DECAY    — expired story notifications auto-dismiss
 * 5. ACTION PROMPTS     — nudge users at the right moment
 */

import { supabase } from '../lib/supabase';

export type NotifType =
  | 'request_received'     // someone wants to join your story
  | 'request_accepted'     // your request was accepted
  | 'request_declined'     // your request was declined
  | 'new_message'          // new chat message
  | 'story_expiring'       // your story is about to expire
  | 'story_trending'       // your story is getting lots of requests
  | 'rate_reminder'        // reminder to rate after meetup
  | 'new_story_nearby'     // interesting story appeared nearby
  | 'connection_posted'    // someone you've met posted a new story
  | 'weekly_recap'         // weekly activity summary
  | 'achievement_unlocked' // new achievement earned
  | 'trust_level_up';      // trust level increased

export interface SmartNotification {
  id: string;
  type: NotifType;
  priority: 'critical' | 'high' | 'medium' | 'low';
  title: string;
  body: string;
  emoji: string;
  data: Record<string, any>;
  groupKey: string | null;    // for batching related notifications
  expiresAt: string | null;   // auto-dismiss after this time
  actionLabel: string | null; // CTA text
  actionRoute: string | null; // deep link
  createdAt: string;
}

// ─── Priority Matrix ───
const PRIORITY_MAP: Record<NotifType, SmartNotification['priority']> = {
  request_received: 'high',
  request_accepted: 'critical',    // user is waiting for this!
  request_declined: 'medium',
  new_message: 'high',
  story_expiring: 'medium',
  story_trending: 'medium',
  rate_reminder: 'low',
  new_story_nearby: 'low',
  connection_posted: 'medium',
  weekly_recap: 'low',
  achievement_unlocked: 'medium',
  trust_level_up: 'medium',
};

// ─── Emoji Map ───
const EMOJI_MAP: Record<NotifType, string> = {
  request_received: '🙋',
  request_accepted: '🎉',
  request_declined: '😔',
  new_message: '💬',
  story_expiring: '⏰',
  story_trending: '🔥',
  rate_reminder: '⭐',
  new_story_nearby: '📍',
  connection_posted: '👋',
  weekly_recap: '📊',
  achievement_unlocked: '🏆',
  trust_level_up: '🛡️',
};

export const NotificationEngine = {
  /**
   * Build a notification object with smart defaults
   */
  build(
    type: NotifType,
    data: Record<string, any>,
  ): SmartNotification {
    const priority = PRIORITY_MAP[type];
    const emoji = EMOJI_MAP[type];
    let title = '';
    let body = '';
    let groupKey: string | null = null;
    let expiresAt: string | null = null;
    let actionLabel: string | null = null;
    let actionRoute: string | null = null;

    switch (type) {
      case 'request_received':
        title = `${data.requesterName} wants to join`;
        body = `"${data.storyTitle}" — ${data.message || 'tap to respond'}`;
        groupKey = `requests:${data.storyId}`;
        expiresAt = data.storyExpiresAt;
        actionLabel = 'View Request';
        actionRoute = '/(tabs)/requests';
        break;

      case 'request_accepted':
        title = 'You\'re in! 🎉';
        body = `${data.ownerName} accepted your request for "${data.storyTitle}"`;
        actionLabel = 'Start Chatting';
        actionRoute = `/chat?conversationId=${data.conversationId}&userName=${data.ownerName}`;
        break;

      case 'request_declined':
        title = 'Request declined';
        body = `${data.ownerName} couldn't accept for "${data.storyTitle}"`;
        actionRoute = '/(tabs)/discover';
        actionLabel = 'Find More';
        break;

      case 'new_message':
        title = data.senderName;
        body = data.text?.length > 80 ? data.text.slice(0, 80) + '...' : data.text;
        groupKey = `chat:${data.conversationId}`;
        actionLabel = 'Reply';
        actionRoute = `/chat?conversationId=${data.conversationId}&userName=${data.senderName}`;
        break;

      case 'story_expiring':
        title = 'Your story is expiring soon';
        body = `"${data.storyTitle}" expires in ${data.minutesLeft} minutes`;
        expiresAt = data.storyExpiresAt;
        actionLabel = 'Extend or Close';
        actionRoute = `/(tabs)`;
        break;

      case 'story_trending':
        title = 'Your story is trending! 🔥';
        body = `"${data.storyTitle}" has ${data.requestCount} requests`;
        groupKey = `trending:${data.storyId}`;
        actionLabel = 'View Requests';
        actionRoute = '/(tabs)/requests';
        break;

      case 'rate_reminder':
        title = 'How was it?';
        body = `Rate your experience with ${data.otherName} for "${data.storyTitle}"`;
        actionLabel = 'Rate Now';
        actionRoute = `/user-profile?userId=${data.otherUserId}`;
        break;

      case 'new_story_nearby':
        title = 'New nearby';
        body = `${data.userName} posted "${data.storyTitle}" — ${data.distance}`;
        expiresAt = data.storyExpiresAt;
        actionLabel = 'Check it out';
        actionRoute = `/story-detail?storyId=${data.storyId}`;
        break;

      case 'connection_posted':
        title = `${data.userName} posted something new`;
        body = `"${data.storyTitle}" — you've connected before`;
        expiresAt = data.storyExpiresAt;
        actionLabel = 'View';
        actionRoute = `/story-detail?storyId=${data.storyId}`;
        break;

      case 'weekly_recap':
        title = 'Your weekly recap 📊';
        body = `${data.meetups} meetups, ${data.stories} stories, ${data.rating} avg rating`;
        actionLabel = 'See Details';
        actionRoute = '/(tabs)/profile';
        break;

      case 'achievement_unlocked':
        title = `Achievement unlocked! ${data.emoji}`;
        body = data.title;
        actionLabel = 'View';
        actionRoute = '/(tabs)/profile';
        break;

      case 'trust_level_up':
        title = 'Trust level up! 🛡️';
        body = `You're now a ${data.newLevel} member`;
        actionLabel = 'See Profile';
        actionRoute = '/(tabs)/profile';
        break;
    }

    return {
      id: `${type}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      type,
      priority,
      title,
      body,
      emoji,
      data,
      groupKey,
      expiresAt,
      actionLabel,
      actionRoute,
      createdAt: new Date().toISOString(),
    };
  },

  /**
   * Smart batching — group notifications to reduce spam
   */
  batch(notifications: SmartNotification[]): SmartNotification[] {
    const groups = new Map<string, SmartNotification[]>();
    const ungrouped: SmartNotification[] = [];

    for (const n of notifications) {
      if (n.groupKey) {
        const group = groups.get(n.groupKey) || [];
        group.push(n);
        groups.set(n.groupKey, group);
      } else {
        ungrouped.push(n);
      }
    }

    const result: SmartNotification[] = [...ungrouped];

    for (const [key, group] of groups) {
      if (group.length === 1) {
        result.push(group[0]);
      } else {
        // Merge into a single summary notification
        const first = group[0];
        const merged: SmartNotification = {
          ...first,
          id: `batch-${key}-${Date.now()}`,
          body: group.length <= 3
            ? group.map(n => n.body).join(' · ')
            : `${group[0].body} and ${group.length - 1} more`,
          data: { ...first.data, batchCount: group.length, items: group.map(n => n.data) },
        };
        result.push(merged);
      }
    }

    // Sort by priority then recency
    const priorityOrder = { critical: 0, high: 1, medium: 2, low: 3 };
    result.sort((a, b) => {
      const pDiff = priorityOrder[a.priority] - priorityOrder[b.priority];
      if (pDiff !== 0) return pDiff;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

    return result;
  },

  /**
   * Filter out expired/irrelevant notifications
   */
  filterRelevant(notifications: SmartNotification[]): SmartNotification[] {
    const now = Date.now();
    return notifications.filter(n => {
      // Remove expired
      if (n.expiresAt && new Date(n.expiresAt).getTime() < now) return false;
      return true;
    });
  },

  /**
   * Check if we should send right now (quiet hours check)
   */
  shouldSendNow(priority: SmartNotification['priority']): boolean {
    const hour = new Date().getHours();
    const isQuietHours = hour >= 23 || hour < 7;

    // Critical always goes through
    if (priority === 'critical') return true;
    // High goes through except deep night (1-6am)
    if (priority === 'high') return !(hour >= 1 && hour < 6);
    // Medium/low respects quiet hours
    if (isQuietHours) return false;
    return true;
  },

  /**
   * Generate contextual action nudges
   */
  async getActionNudges(userId: string): Promise<SmartNotification[]> {
    const nudges: SmartNotification[] = [];

    // Check for unresponded requests (older than 1 hour)
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    const { data: pendingReqs } = await (supabase.from('requests') as any)
      .select('id, message, created_at, stories!inner(title, user_id)')
      .eq('stories.user_id', userId)
      .eq('status', 'pending')
      .lt('created_at', oneHourAgo);

    if ((pendingReqs || []).length > 0) {
      nudges.push(this.build('request_received', {
        requesterName: `${(pendingReqs || []).length} people`,
        storyTitle: 'your stories',
        message: `${(pendingReqs || []).length} pending requests waiting for your response`,
      }));
    }

    // Check for unrated completed meetups
    const { data: unrated } = await (supabase.from('conversations') as any)
      .select(`
        id, story_id,
        stories(title, expires_at, user_id),
        user1:profiles!conversations_user1_id_fkey(id, name),
        user2:profiles!conversations_user2_id_fkey(id, name)
      `)
      .or(`user1_id.eq.${userId},user2_id.eq.${userId}`)
      .not('stories', 'is', null);

    for (const conv of (unrated || []) as any[]) {
      if (!conv.stories?.expires_at) continue;
      const expired = new Date(conv.stories.expires_at).getTime() < Date.now();
      if (!expired) continue;

      const otherUser = conv.user1?.id === userId ? conv.user2 : conv.user1;
      if (!otherUser) continue;

      // Check if already rated
      const { data: existing } = await (supabase.from('ratings') as any)
        .select('id')
        .eq('from_user_id', userId)
        .eq('to_user_id', otherUser.id)
        .eq('story_id', conv.story_id)
        .maybeSingle();

      if (!existing) {
        nudges.push(this.build('rate_reminder', {
          otherName: otherUser.name,
          otherUserId: otherUser.id,
          storyTitle: conv.stories.title,
          storyId: conv.story_id,
        }));
      }
    }

    return nudges.slice(0, 5); // Max 5 nudges at a time
  },
};
