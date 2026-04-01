/**
 * TawTaw Safety System
 *
 * Philosophy: Safety should feel like PROTECTION, not friction.
 * Never make safety feel like a barrier to using the app.
 *
 * 1. MEETUP CHECKPOINTS   — Confirm arrival, flag mismatches
 * 2. EMERGENCY SYSTEM     — One-tap share location + info
 * 3. REPUTATION DECAY     — No-show = heavy penalty, ghosting = light
 * 4. REPORT SYSTEM        — Quick, categorized, with follow-up
 * 5. TRUST GATES          — Category sensitivity (private = higher trust)
 * 6. BEHAVIORAL FLAGS     — Auto-detect suspicious patterns
 */

import { supabase } from '../lib/supabase';
import { Storage } from '../utils/storage';

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 1. MEETUP CHECKPOINTS — "Are you there?"
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

export interface MeetupCheck {
  conversationId: string;
  storyId: string;
  status: 'pending' | 'confirmed_going' | 'arrived' | 'completed' | 'no_show' | 'cancelled';
  confirmedAt: string | null;
  arrivedAt: string | null;
  completedAt: string | null;
}

export const MeetupCheckService = {
  /** Mark intent to attend */
  confirmGoing(conversationId: string) {
    const check: MeetupCheck = {
      conversationId,
      storyId: '',
      status: 'confirmed_going',
      confirmedAt: new Date().toISOString(),
      arrivedAt: null,
      completedAt: null,
    };
    Storage.setObject(`meetup_check_${conversationId}`, check);
    return check;
  },

  /** Mark arrival */
  markArrived(conversationId: string) {
    const check = Storage.getObject<MeetupCheck>(`meetup_check_${conversationId}`);
    if (check) {
      check.status = 'arrived';
      check.arrivedAt = new Date().toISOString();
      Storage.setObject(`meetup_check_${conversationId}`, check);
    }
  },

  /** Mark completed */
  markCompleted(conversationId: string) {
    const check = Storage.getObject<MeetupCheck>(`meetup_check_${conversationId}`);
    if (check) {
      check.status = 'completed';
      check.completedAt = new Date().toISOString();
      Storage.setObject(`meetup_check_${conversationId}`, check);
    }
  },

  /** Get current status */
  getStatus(conversationId: string): MeetupCheck | null {
    return Storage.getObject<MeetupCheck>(`meetup_check_${conversationId}`);
  },

  /** Check if user should be prompted */
  shouldPrompt(conversationId: string, storyExpiresAt: string): 'confirm' | 'arrived' | 'complete' | null {
    const check = this.getStatus(conversationId);
    const expiresMs = new Date(storyExpiresAt).getTime();
    const now = Date.now();
    const hoursUntilExpiry = (expiresMs - now) / (60 * 60 * 1000);

    if (!check && hoursUntilExpiry <= 2 && hoursUntilExpiry > 0) return 'confirm';
    if (check?.status === 'confirmed_going' && hoursUntilExpiry <= 0.5) return 'arrived';
    if (check?.status === 'arrived' && now > expiresMs) return 'complete';
    return null;
  },
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 2. EMERGENCY SYSTEM — One tap to safety
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

export interface EmergencyInfo {
  userId: string;
  userName: string;
  meetingWith: string;
  storyTitle: string;
  location: { lat: number; lng: number } | null;
  timestamp: string;
  conversationId: string;
}

export const EmergencyService = {
  /** Prepare emergency info for sharing */
  prepareEmergencyInfo(params: {
    userId: string;
    userName: string;
    meetingWith: string;
    storyTitle: string;
    latitude?: number;
    longitude?: number;
    conversationId: string;
  }): EmergencyInfo {
    return {
      userId: params.userId,
      userName: params.userName,
      meetingWith: params.meetingWith,
      storyTitle: params.storyTitle,
      location: params.latitude && params.longitude
        ? { lat: params.latitude, lng: params.longitude }
        : null,
      timestamp: new Date().toISOString(),
      conversationId: params.conversationId,
    };
  },

  /** Generate shareable safety message */
  generateSafetyMessage(info: EmergencyInfo): string {
    const locationStr = info.location
      ? `Location: https://maps.google.com/?q=${info.location.lat},${info.location.lng}`
      : 'Location: not shared';

    return [
      `🆘 TawTaw Safety Check`,
      ``,
      `I'm meeting someone through TawTaw:`,
      `• Meeting: ${info.meetingWith}`,
      `• Activity: ${info.storyTitle}`,
      `• Time: ${new Date(info.timestamp).toLocaleString()}`,
      `• ${locationStr}`,
      ``,
      `If you don't hear from me, please check in.`,
    ].join('\n');
  },

  /** Store emergency contacts */
  setEmergencyContacts(contacts: Array<{ name: string; phone: string }>) {
    Storage.setObject('emergency_contacts', contacts);
  },

  /** Get emergency contacts */
  getEmergencyContacts(): Array<{ name: string; phone: string }> {
    return Storage.getObject<Array<{ name: string; phone: string }>>('emergency_contacts') || [];
  },
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 3. REPUTATION DECAY — Actions have consequences
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

export interface ReputationPenalty {
  type: 'no_show' | 'ghost' | 'cancel_late' | 'report_received';
  severity: 'light' | 'medium' | 'heavy';
  scorePenalty: number;    // points to subtract from reliability
  description: string;
  cooldownHours: number;   // how long before penalty fades
}

const PENALTIES: Record<string, ReputationPenalty> = {
  no_show: {
    type: 'no_show',
    severity: 'heavy',
    scorePenalty: 15,
    description: 'No-show at a meetup',
    cooldownHours: 168, // 1 week
  },
  ghost: {
    type: 'ghost',
    severity: 'light',
    scorePenalty: 5,
    description: 'Stopped responding after accepting',
    cooldownHours: 72, // 3 days
  },
  cancel_late: {
    type: 'cancel_late',
    severity: 'medium',
    scorePenalty: 10,
    description: 'Cancelled within 1 hour of meetup',
    cooldownHours: 120, // 5 days
  },
  report_received: {
    type: 'report_received',
    severity: 'heavy',
    scorePenalty: 20,
    description: 'Received a user report',
    cooldownHours: 336, // 2 weeks
  },
};

export const ReputationDecayService = {
  /** Apply a penalty */
  applyPenalty(userId: string, penaltyType: string) {
    const penalty = PENALTIES[penaltyType];
    if (!penalty) return;

    const penalties = Storage.getObject<Array<{ type: string; appliedAt: string }>>(`penalties_${userId}`) || [];
    penalties.push({ type: penaltyType, appliedAt: new Date().toISOString() });
    Storage.setObject(`penalties_${userId}`, penalties);
  },

  /** Get active penalties (not yet expired) */
  getActivePenalties(userId: string): ReputationPenalty[] {
    const penalties = Storage.getObject<Array<{ type: string; appliedAt: string }>>(`penalties_${userId}`) || [];
    const now = Date.now();

    return penalties
      .filter(p => {
        const penalty = PENALTIES[p.type];
        if (!penalty) return false;
        const expiresAt = new Date(p.appliedAt).getTime() + penalty.cooldownHours * 60 * 60 * 1000;
        return expiresAt > now;
      })
      .map(p => PENALTIES[p.type])
      .filter(Boolean) as ReputationPenalty[];
  },

  /** Calculate total penalty score */
  getTotalPenalty(userId: string): number {
    return this.getActivePenalties(userId).reduce((sum, p) => sum + p.scorePenalty, 0);
  },
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 4. REPORT SYSTEM — Quick, categorized
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

export interface Report {
  id: string;
  reporterId: string;
  reportedUserId: string;
  storyId: string | null;
  category: ReportCategory;
  description: string;
  status: 'pending' | 'reviewed' | 'resolved';
  createdAt: string;
}

export type ReportCategory =
  | 'no_show'
  | 'inappropriate_behavior'
  | 'fake_profile'
  | 'harassment'
  | 'scam'
  | 'spam'
  | 'safety_concern'
  | 'other';

export const REPORT_CATEGORIES: Array<{ id: ReportCategory; label: string; emoji: string; description: string }> = [
  { id: 'no_show', label: 'No Show', emoji: '👻', description: 'They didn\'t show up to the meetup' },
  { id: 'inappropriate_behavior', label: 'Inappropriate Behavior', emoji: '🚫', description: 'They behaved inappropriately during the meetup' },
  { id: 'fake_profile', label: 'Fake Profile', emoji: '🎭', description: 'This person isn\'t who they say they are' },
  { id: 'harassment', label: 'Harassment', emoji: '⚠️', description: 'They sent harassing or threatening messages' },
  { id: 'scam', label: 'Scam', emoji: '🚨', description: 'They tried to scam or deceive me' },
  { id: 'spam', label: 'Spam', emoji: '📧', description: 'They\'re posting spam or irrelevant content' },
  { id: 'safety_concern', label: 'Safety Concern', emoji: '🛡️', description: 'I felt unsafe during our interaction' },
  { id: 'other', label: 'Other', emoji: '📝', description: 'Something else happened' },
];

export const ReportService = {
  /** Submit a report */
  async submitReport(params: {
    reporterId: string;
    reportedUserId: string;
    storyId?: string;
    category: ReportCategory;
    description: string;
  }): Promise<boolean> {
    // In production, store in a reports table in Supabase
    // For now, we log and apply immediate reputation effect
    console.log('📋 Report submitted:', params);

    // Apply reputation decay to reported user
    ReputationDecayService.applyPenalty(params.reportedUserId, 'report_received');

    return true;
  },

  /** Block a user */
  blockUser(userId: string) {
    const blocked = Storage.getObject<string[]>('blocked_users') || [];
    if (!blocked.includes(userId)) {
      blocked.push(userId);
      Storage.setObject('blocked_users', blocked);
    }
  },

  /** Check if user is blocked */
  isBlocked(userId: string): boolean {
    const blocked = Storage.getObject<string[]>('blocked_users') || [];
    return blocked.includes(userId);
  },

  /** Unblock a user */
  unblockUser(userId: string) {
    const blocked = Storage.getObject<string[]>('blocked_users') || [];
    Storage.setObject('blocked_users', blocked.filter(id => id !== userId));
  },
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 5. CATEGORY SENSITIVITY — Private needs higher trust
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

export const CategorySafety = {
  /** Get minimum trust level for a category */
  getMinTrust(category: string, seats: number): string {
    // 1-on-1 meetups need higher trust
    if (seats <= 2) {
      if (['hangout', 'service'].includes(category)) return 'rising';
      return 'anyone';
    }

    // Group activities are safer
    return 'anyone';
  },

  /** Get safety tips for a category */
  getSafetyTips(category: string): string[] {
    const tips: Record<string, string[]> = {
      hangout: [
        'Meet in a public place first',
        'Share your plans with a friend',
        'Trust your instincts',
      ],
      ride: [
        'Share your trip details with someone',
        'Check the driver\'s trust score',
        'Sit in the back if you prefer',
      ],
      event: [
        'Verify the event details independently',
        'Go with someone you know if possible',
      ],
      service: [
        'Meet in a public space for first sessions',
        'Agree on terms before meeting',
        'Check reviews from other users',
      ],
      activity: [
        'Let someone know where you\'re going',
        'Bring your phone fully charged',
        'Check the host\'s activity history',
      ],
      tickets: [
        'Verify tickets before paying',
        'Meet in a public place to exchange',
        'Use in-app payment when available',
      ],
    };

    return tips[category] || tips.hangout;
  },
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 6. BEHAVIORAL FLAGS — Auto-detect suspicious patterns
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

export interface BehaviorFlag {
  type: string;
  severity: 'info' | 'warning' | 'danger';
  message: string;
}

export const BehaviorDetector = {
  /** Check a user's behavior for red flags */
  async checkUser(userId: string): Promise<BehaviorFlag[]> {
    const flags: BehaviorFlag[] = [];

    const [profileRes, storiesRes, ratingsRes] = await Promise.all([
      (supabase.from('profiles') as any).select('created_at, stories_count, meetups_count, score').eq('id', userId).single(),
      (supabase.from('stories') as any).select('id, created_at, price').eq('user_id', userId).order('created_at', { ascending: false }).limit(20),
      (supabase.from('ratings') as any).select('rating').eq('to_user_id', userId),
    ]);

    const profile = (profileRes.data || {}) as any;
    const stories = (storiesRes.data || []) as any[];
    const ratings = (ratingsRes.data || []) as any[];

    // New account posting expensive content
    const daysSinceJoined = (Date.now() - new Date(profile.created_at || Date.now()).getTime()) / (24 * 60 * 60 * 1000);
    const hasExpensiveStories = stories.some((s: any) => Number(s.price) > 50);
    if (daysSinceJoined < 3 && hasExpensiveStories) {
      flags.push({ type: 'new_expensive', severity: 'warning', message: 'New account with high-priced stories' });
    }

    // Spam posting (5+ stories in 1 hour)
    if (stories.length >= 5) {
      const firstFive = stories.slice(0, 5);
      const timeSpan = new Date(firstFive[0].created_at).getTime() - new Date(firstFive[4].created_at).getTime();
      if (timeSpan < 60 * 60 * 1000) {
        flags.push({ type: 'spam_posting', severity: 'warning', message: 'Rapid posting detected' });
      }
    }

    // Consistently low ratings
    if (ratings.length >= 5) {
      const avgRating = ratings.reduce((s: number, r: any) => s + Number(r.rating), 0) / ratings.length;
      if (avgRating < 2.5) {
        flags.push({ type: 'low_ratings', severity: 'danger', message: 'Consistently poor ratings from multiple users' });
      }
    }

    // Many stories, zero meetups (possibly fake)
    if (profile.stories_count >= 10 && profile.meetups_count === 0) {
      flags.push({ type: 'no_meetups', severity: 'info', message: 'Many stories posted but no completed meetups' });
    }

    return flags;
  },
};
