import { supabase } from '../lib/supabase';

export const RatingService = {
  /** Rate a user after a meetup */
  async rateUser(storyId: string, toUserId: string, rating: number, review?: string) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const { data, error } = await (supabase
      .from('ratings') as any)
      .insert({
        story_id: storyId,
        from_user_id: user.id,
        to_user_id: toUserId,
        rating,
        review,
      })
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  /** Get ratings for a user */
  async getUserRatings(userId: string) {
    const { data, error } = await supabase
      .from('ratings')
      .select(`
        *,
        profiles!ratings_from_user_id_fkey(name, avatar_url)
      `)
      .eq('to_user_id', userId)
      .order('created_at', { ascending: false });
    if (error) throw error;
    return data ?? [];
  },
};
