import { supabase } from '../lib/supabase';

/**
 * TawTaw Smart Reminders
 * Lightweight in-app reminder system — no push notifications needed.
 * Checks conditions and returns reminder prompts for the UI to display.
 */

export interface Reminder {
  id: string;
  type: 'safety_checkin' | 'complete_deal' | 'leave_review' | 'respond_knock';
  title: string;
  subtitle: string;
  icon: string; // Ionicons name
  color: string;
  action: 'review' | 'complete' | 'chat' | 'requests';
  params?: Record<string, string>;
}

export const ReminderService = {
  /** Get all active reminders for the current user */
  async getReminders(): Promise<Reminder[]> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return [];

    const reminders: Reminder[] = [];

    // 1. Stale accepted requests (accepted > 2 hours ago, not completed)
    const { data: staleAccepted } = await (supabase
      .from('requests') as any)
      .select('id, story_id, requester_id, updated_at, stories(title, user_id), profiles!requests_requester_id_fkey(name)')
      .eq('status', 'accepted')
      .lt('updated_at', new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString());

    for (const req of (staleAccepted || [])) {
      const isOwner = req.stories?.user_id === user.id;
      const isRequester = req.requester_id === user.id;
      if (!isOwner && !isRequester) continue;

      const otherName = isOwner ? req.profiles?.name : 'the host';

      // Safety check-in (2+ hours since accepted)
      reminders.push({
        id: `safety_${req.id}`,
        type: 'safety_checkin',
        title: 'All good? 🤝',
        subtitle: `How did it go with ${otherName}?`,
        icon: 'shield-checkmark-outline',
        color: '#3D9970',
        action: 'complete',
        params: { requestId: req.id },
      });

      // Complete deal reminder (same requests, different message)
      const hoursSince = (Date.now() - new Date(req.updated_at).getTime()) / 3600000;
      if (hoursSince > 6) {
        reminders.push({
          id: `complete_${req.id}`,
          type: 'complete_deal',
          title: 'Time to wrap up?',
          subtitle: `Mark your deal for "${req.stories?.title}" as complete`,
          icon: 'checkmark-circle-outline',
          color: '#FF9800',
          action: 'chat',
          params: { requestId: req.id, userId: isOwner ? req.requester_id : req.stories?.user_id },
        });
      }
    }

    // 2. Completed deals without reviews (completed but no review from this user)
    const { data: completedNoReview } = await (supabase
      .from('requests') as any)
      .select('id, story_id, requester_id, stories(title, user_id, category), profiles!requests_requester_id_fkey(name)')
      .eq('status', 'completed');

    for (const req of (completedNoReview || [])) {
      const isOwner = req.stories?.user_id === user.id;
      const isRequester = req.requester_id === user.id;
      if (!isOwner && !isRequester) continue;

      const revieweeId = isOwner ? req.requester_id : req.stories?.user_id;

      // Check if already reviewed
      const { data: existingReview } = await (supabase
        .from('reviews') as any)
        .select('id')
        .eq('request_id', req.id)
        .eq('reviewer_id', user.id)
        .maybeSingle();

      if (!existingReview) {
        reminders.push({
          id: `review_${req.id}`,
          type: 'leave_review',
          title: 'Leave a 🔥 review',
          subtitle: `Rate your experience with ${isOwner ? req.profiles?.name : 'the host'}`,
          icon: 'flame-outline',
          color: '#F4511E',
          action: 'review',
          params: {
            requestId: req.id,
            revieweeId,
            revieweeName: isOwner ? req.profiles?.name : 'Host',
            storyId: req.story_id,
            category: req.stories?.category || 'hangout',
            storyTitle: req.stories?.title || 'Story',
          },
        });
      }
    }

    // 3. Unanswered incoming knocks (pending > 30 min)
    const { data: unansweredKnocks } = await (supabase
      .from('requests') as any)
      .select('id, created_at, profiles!requests_requester_id_fkey(name), stories!inner(user_id)')
      .eq('status', 'pending')
      .eq('stories.user_id', user.id)
      .lt('created_at', new Date(Date.now() - 30 * 60 * 1000).toISOString());

    if (unansweredKnocks && unansweredKnocks.length > 0) {
      reminders.push({
        id: 'respond_knocks',
        type: 'respond_knock',
        title: `${unansweredKnocks.length} knock${unansweredKnocks.length > 1 ? 's' : ''} waiting`,
        subtitle: 'People are interested — don\'t leave them hanging!',
        icon: 'hand-left-outline',
        color: '#C8942A',
        action: 'requests',
      });
    }

    return reminders;
  },
};
