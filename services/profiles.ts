import { supabase } from '../lib/supabase';
import { Database } from '../lib/database.types';

type Profile = Database['public']['Tables']['profiles']['Row'];
type ProfileUpdate = Database['public']['Tables']['profiles']['Update'];

export const ProfileService = {
  /** Get a user's profile by ID */
  async getProfile(userId: string): Promise<Profile | null> {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();
    if (error && error.code !== 'PGRST116') throw error;
    return data;
  },

  /** Get the current user's profile */
  async getMyProfile(): Promise<Profile | null> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;
    return this.getProfile(user.id);
  },

  /** Update the current user's profile */
  async updateProfile(updates: ProfileUpdate) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const { data, error } = await (supabase
      .from('profiles') as any)
      .update(updates)
      .eq('id', user.id)
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  /** Upload avatar and update profile */
  async uploadAvatar(uri: string) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const ext = uri.split('.').pop() ?? 'jpg';
    const path = `${user.id}/avatar.${ext}`;

    const response = await fetch(uri);
    const blob = await response.blob();

    const { error: uploadError } = await supabase.storage
      .from('avatars')
      .upload(path, blob, { upsert: true, contentType: `image/${ext}` });
    if (uploadError) throw uploadError;

    const { data: { publicUrl } } = supabase.storage
      .from('avatars')
      .getPublicUrl(path);

    await this.updateProfile({ avatar_url: publicUrl });
    return publicUrl;
  },

  /** Set user interests (during onboarding) */
  async setInterests(interests: string[]) {
    return this.updateProfile({ interests });
  },

  /** Set user location */
  async setLocation(latitude: number, longitude: number, city?: string, radiusKm?: number) {
    const updates: ProfileUpdate = { latitude, longitude };
    if (city) updates.location = city;
    if (radiusKm) updates.search_radius_km = radiusKm;
    return this.updateProfile(updates);
  },
};
