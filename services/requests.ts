import { supabase } from '../lib/supabase';
import { Database, RequestStatus } from '../lib/database.types';

type Request = Database['public']['Tables']['requests']['Row'];

export const RequestService = {
  /** Send a request to join a story */
  async sendRequest(storyId: string, message?: string) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const { data, error } = await (supabase
      .from('requests') as any)
      .insert({
        story_id: storyId,
        requester_id: user.id,
        message,
      })
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  /** Get incoming requests (on stories I own) */
  async getIncomingRequests() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const { data, error } = await supabase
      .from('requests')
      .select(`
        *,
        stories!inner(title, user_id),
        profiles!requests_requester_id_fkey(name, avatar_url, score)
      `)
      .eq('stories.user_id', user.id)
      .order('created_at', { ascending: false });
    if (error) throw error;
    return data ?? [];
  },

  /** Get sent requests (requests I made) */
  async getSentRequests() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const { data, error } = await supabase
      .from('requests')
      .select(`
        *,
        stories(title, user_id),
        profiles!requests_requester_id_fkey(name, avatar_url, score)
      `)
      .eq('requester_id', user.id)
      .order('created_at', { ascending: false });
    if (error) throw error;
    return data ?? [];
  },

  /** Accept or decline a request (story owner only) */
  async updateRequestStatus(requestId: string, status: 'accepted' | 'declined') {
    const { data, error } = await (supabase
      .from('requests') as any)
      .update({ status })
      .eq('id', requestId)
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  /** Mark requests as seen (when owner views incoming knocks) */
  async markAsSeen(requestIds: string[]) {
    if (requestIds.length === 0) return;
    const { error } = await (supabase
      .from('requests') as any)
      .update({ seen_at: new Date().toISOString() })
      .in('id', requestIds)
      .is('seen_at', null);
    if (error) throw error;
  },

  /** Cancel/withdraw a sent request (only if still pending) */
  async cancelRequest(requestId: string) {
    const { error } = await supabase
      .from('requests')
      .delete()
      .eq('id', requestId)
      .eq('status', 'pending');
    if (error) throw error;
  },

  /** Get average reply time for a user (as story owner) in minutes */
  async getAvgReplyTime(userId: string): Promise<number | null> {
    // Get requests on this user's stories that were accepted/declined
    const { data } = await (supabase
      .from('requests') as any)
      .select('created_at, updated_at, status, stories!inner(user_id)')
      .eq('stories.user_id', userId)
      .in('status', ['accepted', 'declined', 'completed']);

    if (!data || data.length === 0) return null;

    const times = data
      .filter((r: any) => r.updated_at && r.created_at)
      .map((r: any) => {
        const created = new Date(r.created_at).getTime();
        const updated = new Date(r.updated_at).getTime();
        return (updated - created) / 60000; // minutes
      })
      .filter((m: number) => m > 0 && m < 1440); // filter out > 24h outliers

    if (times.length === 0) return null;
    return Math.round(times.reduce((a: number, b: number) => a + b, 0) / times.length);
  },

  /** Subscribe to realtime request updates */
  subscribeToRequests(userId: string, onUpdate: (request: Request) => void) {
    return supabase
      .channel('requests-realtime')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'requests',
        },
        (payload) => {
          onUpdate(payload.new as Request);
        }
      )
      .subscribe();
  },
};
