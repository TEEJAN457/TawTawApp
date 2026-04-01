import { supabase } from '../lib/supabase';
import { Database } from '../lib/database.types';

type Review = Database['public']['Tables']['reviews']['Row'];
type ReviewInsert = Database['public']['Tables']['reviews']['Insert'];

export const ReviewService = {
  /** Submit a flame review for a completed deal */
  async submitReview(review: ReviewInsert): Promise<Review> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const { data, error } = await (supabase
      .from('reviews') as any)
      .insert({
        ...review,
        reviewer_id: user.id,
      })
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  /** Get all reviews for a user (as reviewee) */
  async getReviewsForUser(userId: string): Promise<Review[]> {
    const { data, error } = await (supabase
      .from('reviews') as any)
      .select('*, reviewer:profiles!reviewer_id(name, avatar_url)')
      .eq('reviewee_id', userId)
      .order('created_at', { ascending: false });
    if (error) throw error;
    return data || [];
  },

  /** Get a user's top vibe tags (most frequently received) */
  async getTopTags(userId: string, limit = 3): Promise<{ tag: string; count: number }[]> {
    const { data, error } = await (supabase
      .from('reviews') as any)
      .select('vibe_tags')
      .eq('reviewee_id', userId);
    if (error) throw error;

    // Count tag frequency
    const tagCounts: Record<string, number> = {};
    for (const review of (data || [])) {
      for (const tag of (review.vibe_tags || [])) {
        tagCounts[tag] = (tagCounts[tag] || 0) + 1;
      }
    }

    return Object.entries(tagCounts)
      .map(([tag, count]) => ({ tag, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, limit);
  },

  /** Check if current user can review (request must be 'completed' + not already reviewed) */
  async canReview(requestId: string): Promise<{ canReview: boolean; reason?: string }> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return { canReview: false, reason: 'Not authenticated' };

    // Check request is completed
    const { data: request } = await (supabase
      .from('requests') as any)
      .select('status, story_id, requester_id')
      .eq('id', requestId)
      .single();

    if (!request) return { canReview: false, reason: 'Request not found' };
    if (request.status !== 'completed') return { canReview: false, reason: 'Deal not completed yet' };

    // Check not already reviewed
    const { data: existing } = await (supabase
      .from('reviews') as any)
      .select('id')
      .eq('request_id', requestId)
      .eq('reviewer_id', user.id)
      .maybeSingle();

    if (existing) return { canReview: false, reason: 'Already reviewed' };

    return { canReview: true };
  },

  /** Mark a request as completed (either party can trigger) */
  async markCompleted(requestId: string): Promise<void> {
    const { error } = await (supabase
      .from('requests') as any)
      .update({ status: 'completed' })
      .eq('id', requestId);
    if (error) throw error;
  },

  /** Get the other user in a request (to know who to review) */
  async getReviewTarget(requestId: string): Promise<{ userId: string; name: string; storyId: string; category: string } | null> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;

    const { data } = await (supabase
      .from('requests') as any)
      .select('story_id, requester_id, stories(user_id, category, title)')
      .eq('id', requestId)
      .single();

    if (!data) return null;

    const story = data.stories;
    const storyOwnerId = story?.user_id;
    const requesterId = data.requester_id;

    // If I'm the requester, review the story owner. If I'm the owner, review the requester.
    const targetId = user.id === requesterId ? storyOwnerId : requesterId;

    const { data: profile } = await (supabase
      .from('profiles') as any)
      .select('name')
      .eq('id', targetId)
      .single();

    return {
      userId: targetId,
      name: profile?.name || 'User',
      storyId: data.story_id,
      category: story?.category || 'hangout',
    };
  },

  /** Get average flame rating for a user */
  async getAverageFlame(userId: string): Promise<{ average: number; total: number }> {
    const { data, error } = await (supabase
      .from('reviews') as any)
      .select('flame_rating')
      .eq('reviewee_id', userId);
    if (error) throw error;

    const reviews = data || [];
    if (reviews.length === 0) return { average: 0, total: 0 };

    const sum = reviews.reduce((acc: number, r: any) => acc + r.flame_rating, 0);
    return {
      average: Math.round((sum / reviews.length) * 10) / 10,
      total: reviews.length,
    };
  },
};
