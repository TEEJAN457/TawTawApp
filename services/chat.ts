import { supabase } from '../lib/supabase';
import { Database } from '../lib/database.types';

type Message = Database['public']['Tables']['messages']['Row'];
type Conversation = Database['public']['Tables']['conversations']['Row'];

export const ChatService = {
  /** Get all conversations for the current user */
  async getConversations() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const { data, error } = await supabase
      .from('conversations')
      .select(`
        *,
        user1:profiles!conversations_user1_id_fkey(id, name, avatar_url, score),
        user2:profiles!conversations_user2_id_fkey(id, name, avatar_url, score),
        stories(title, category)
      `)
      .or(`user1_id.eq.${user.id},user2_id.eq.${user.id}`)
      .order('last_message_at', { ascending: false, nullsFirst: false });
    if (error) throw error;
    return data ?? [];
  },

  /** Get messages in a conversation */
  async getMessages(conversationId: string, limit: number = 50, before?: string) {
    let query = supabase
      .from('messages')
      .select('*')
      .eq('conversation_id', conversationId)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (before) {
      query = query.lt('created_at', before);
    }

    const { data, error } = await query;
    if (error) throw error;
    return (data ?? []).reverse();
  },

  /** Send a message */
  async sendMessage(conversationId: string, text: string) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const { data, error } = await (supabase
      .from('messages') as any)
      .insert({
        conversation_id: conversationId,
        sender_id: user.id,
        text,
      })
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  /** Mark messages as read */
  async markAsRead(conversationId: string) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const { error } = await (supabase
      .from('messages') as any)
      .update({ read_at: new Date().toISOString() })
      .eq('conversation_id', conversationId)
      .neq('sender_id', user.id)
      .is('read_at', null);
    if (error) throw error;
  },

  /** Get unread message count */
  async getUnreadCount() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    // Step 1: get conversation IDs for this user
    const { data: convos, error: convoError } = await supabase
      .from('conversations')
      .select('id')
      .or(`user1_id.eq.${user.id},user2_id.eq.${user.id}`);
    if (convoError) throw convoError;

    const convoIds = (convos ?? []).map((c: any) => c.id);
    if (convoIds.length === 0) return 0;

    // Step 2: count unread messages in those conversations
    const { count, error } = await supabase
      .from('messages')
      .select('*', { count: 'exact', head: true })
      .neq('sender_id', user.id)
      .is('read_at', null)
      .in('conversation_id', convoIds);
    if (error) throw error;
    return count ?? 0;
  },

  /** Subscribe to new messages in a conversation */
  subscribeToMessages(conversationId: string, onMessage: (message: Message) => void) {
    return supabase
      .channel(`messages:${conversationId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${conversationId}`,
        },
        (payload) => {
          onMessage(payload.new as Message);
        }
      )
      .subscribe();
  },

  /** Subscribe to conversation list updates */
  subscribeToConversations(userId: string, onUpdate: (conversation: Conversation) => void) {
    return supabase
      .channel('conversations-realtime')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'conversations',
        },
        (payload) => {
          const conv = payload.new as Conversation;
          if (conv.user1_id === userId || conv.user2_id === userId) {
            onUpdate(conv);
          }
        }
      )
      .subscribe();
  },
};
