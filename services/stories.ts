import { supabase } from '../lib/supabase';
import { Database, StoryCategory, MediaType } from '../lib/database.types';

type Story = Database['public']['Tables']['stories']['Row'];

export interface CreateStoryInput {
  category: StoryCategory;
  title: string;
  description?: string;
  mediaUri?: string;
  mediaType?: MediaType;
  seats?: number;
  price?: number;
  isFree?: boolean;
  latitude: number;
  longitude: number;
  visibilityRadiusM?: number;
  expirationHours?: number;
}

export const StoryService = {
  /** Create a new story */
  async createStory(input: CreateStoryInput) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    let mediaUrl: string | null = null;

    // Upload media if provided
    if (input.mediaUri && input.mediaType !== 'text') {
      const ext = (input.mediaUri.split('?')[0].split('.').pop() ?? 'jpg').toLowerCase();
      const path = `${user.id}/${Date.now()}.${ext}`;

      const response = await fetch(input.mediaUri);
      const blob = await response.blob();

      const contentType = input.mediaType === 'video' ? `video/${ext}` : `image/${ext}`;
      const { error: uploadError } = await supabase.storage
        .from('story-media')
        .upload(path, blob, { contentType });
      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('story-media')
        .getPublicUrl(path);
      mediaUrl = publicUrl;
    }

    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + (input.expirationHours ?? 3));

    const { data, error } = await (supabase
      .from('stories') as any)
      .insert({
        user_id: user.id,
        category: input.category,
        title: input.title,
        description: input.description,
        media_url: mediaUrl,
        media_type: input.mediaType ?? 'text',
        seats: input.seats ?? 2,
        price: input.price ?? 0,
        is_free: input.isFree ?? true,
        latitude: input.latitude,
        longitude: input.longitude,
        visibility_radius_m: input.visibilityRadiusM ?? 3000,
        expires_at: expiresAt.toISOString(),
      })
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  /** Get nearby stories using PostGIS */
  async getNearbyStories(latitude: number, longitude: number, radiusM: number = 5000) {
    const { data, error } = await (supabase
      .rpc as any)('nearby_stories', {
        user_lat: latitude,
        user_lng: longitude,
        radius_m: radiusM,
      });
    if (error) throw error;
    return data ?? [];
  },

  /** Get a single story by ID */
  async getStory(storyId: string) {
    const { data, error } = await supabase
      .from('stories')
      .select('*, profiles!stories_user_id_fkey(name, avatar_url, score)')
      .eq('id', storyId)
      .single();
    if (error) throw error;
    return data;
  },

  /** Get stories by the current user */
  async getMyStories() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const { data, error } = await supabase
      .from('stories')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });
    if (error) throw error;
    return data ?? [];
  },

  /** Deactivate (soft-delete) a story */
  async deactivateStory(storyId: string) {
    const { error } = await (supabase
      .from('stories') as any)
      .update({ is_active: false })
      .eq('id', storyId);
    if (error) throw error;
  },
};
