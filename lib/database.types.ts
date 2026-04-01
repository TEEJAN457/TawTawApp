export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type StoryCategory = 'hangout' | 'ride' | 'tickets' | 'event' | 'service' | 'activity';
export type MediaType = 'text' | 'photo' | 'video';
export type RequestStatus = 'pending' | 'accepted' | 'declined' | 'completed';
export type ActivityStatus = 'active' | 'completed' | 'cancelled';
export type UserPlan = 'free' | 'premium';

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          phone: string | null;
          name: string;
          username: string | null;
          bio: string | null;
          avatar_url: string | null;
          age: number | null;
          location: string | null;
          latitude: number | null;
          longitude: number | null;
          search_radius_km: number;
          score: number;
          meetups_count: number;
          stories_count: number;
          plan: UserPlan;
          looking_for: string | null;
          reply_time: string | null;
          interests: string[];
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          phone?: string | null;
          name: string;
          username?: string | null;
          bio?: string | null;
          avatar_url?: string | null;
          age?: number | null;
          location?: string | null;
          latitude?: number | null;
          longitude?: number | null;
          search_radius_km?: number;
          score?: number;
          meetups_count?: number;
          stories_count?: number;
          plan?: UserPlan;
          looking_for?: string | null;
          reply_time?: string | null;
          interests?: string[];
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          phone?: string | null;
          name?: string;
          username?: string | null;
          bio?: string | null;
          avatar_url?: string | null;
          age?: number | null;
          location?: string | null;
          latitude?: number | null;
          longitude?: number | null;
          search_radius_km?: number;
          score?: number;
          meetups_count?: number;
          stories_count?: number;
          plan?: UserPlan;
          looking_for?: string | null;
          reply_time?: string | null;
          interests?: string[];
          updated_at?: string;
        };
      };
      stories: {
        Row: {
          id: string;
          user_id: string;
          category: StoryCategory;
          title: string;
          description: string | null;
          media_url: string | null;
          media_type: MediaType;
          seats: number;
          price: number;
          is_free: boolean;
          latitude: number;
          longitude: number;
          visibility_radius_m: number;
          expires_at: string;
          is_active: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          category: StoryCategory;
          title: string;
          description?: string | null;
          media_url?: string | null;
          media_type?: MediaType;
          seats?: number;
          price?: number;
          is_free?: boolean;
          latitude: number;
          longitude: number;
          visibility_radius_m?: number;
          expires_at: string;
          is_active?: boolean;
          created_at?: string;
        };
        Update: {
          category?: StoryCategory;
          title?: string;
          description?: string | null;
          media_url?: string | null;
          media_type?: MediaType;
          seats?: number;
          price?: number;
          is_free?: boolean;
          latitude?: number;
          longitude?: number;
          visibility_radius_m?: number;
          expires_at?: string;
          is_active?: boolean;
        };
      };
      requests: {
        Row: {
          id: string;
          story_id: string;
          requester_id: string;
          message: string | null;
          status: RequestStatus;
          seen_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          story_id: string;
          requester_id: string;
          message?: string | null;
          status?: RequestStatus;
          seen_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          status?: RequestStatus;
          seen_at?: string | null;
          updated_at?: string;
        };
      };
      conversations: {
        Row: {
          id: string;
          story_id: string;
          user1_id: string;
          user2_id: string;
          last_message: string | null;
          last_message_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          story_id: string;
          user1_id: string;
          user2_id: string;
          last_message?: string | null;
          last_message_at?: string | null;
          created_at?: string;
        };
        Update: {
          last_message?: string | null;
          last_message_at?: string | null;
        };
      };
      messages: {
        Row: {
          id: string;
          conversation_id: string;
          sender_id: string;
          text: string;
          read_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          conversation_id: string;
          sender_id: string;
          text: string;
          read_at?: string | null;
          created_at?: string;
        };
        Update: {
          read_at?: string | null;
        };
      };
      reviews: {
        Row: {
          id: string;
          story_id: string;
          request_id: string;
          reviewer_id: string;
          reviewee_id: string;
          flame_rating: number; // 1-5
          vibe_tags: string[];  // tag IDs
          note: string | null;
          category: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          story_id: string;
          request_id: string;
          reviewer_id: string;
          reviewee_id: string;
          flame_rating: number;
          vibe_tags?: string[];
          note?: string | null;
          category?: string;
          created_at?: string;
        };
        Update: {
          flame_rating?: number;
          vibe_tags?: string[];
          note?: string | null;
        };
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      nearby_stories: {
        Args: {
          user_lat: number;
          user_lng: number;
          radius_m: number;
        };
        Returns: Array<
          Database['public']['Tables']['stories']['Row'] & {
            distance_m: number;
            user_name: string;
            user_avatar: string | null;
            user_score: number;
          }
        >;
      };
    };
    Enums: {
      story_category: StoryCategory;
      media_type: MediaType;
      request_status: RequestStatus;
      activity_status: ActivityStatus;
      user_plan: UserPlan;
    };
  };
}
