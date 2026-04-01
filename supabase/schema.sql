-- ============================================
-- TawTaw Supabase Schema
-- Run this in the Supabase SQL Editor
-- ============================================

-- Enable PostGIS for location queries
create extension if not exists postgis with schema extensions;

-- ============================================
-- ENUMS
-- ============================================

create type story_category as enum ('hangout', 'ride', 'tickets', 'event', 'service', 'activity');
create type media_type as enum ('text', 'photo', 'video');
create type request_status as enum ('pending', 'accepted', 'declined', 'completed');
create type activity_status as enum ('active', 'completed', 'cancelled');
create type user_plan as enum ('free', 'premium');

-- ============================================
-- PROFILES
-- ============================================

create table profiles (
  id uuid references auth.users on delete cascade primary key,
  phone text,
  name text not null,
  username text unique,
  bio text,
  avatar_url text,
  age int,
  location text,                        -- city name (e.g. "Tunis")
  latitude double precision,
  longitude double precision,
  search_radius_km int not null default 10,
  score numeric(3,2) not null default 0,
  meetups_count int not null default 0,
  stories_count int not null default 0,
  plan user_plan not null default 'free',
  looking_for text,
  reply_time text,
  interests text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Auto-create profile on signup
create or replace function handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, phone, name)
  values (new.id, new.phone, coalesce(new.raw_user_meta_data->>'name', 'User'));
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

-- Auto-update updated_at
create or replace function update_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger profiles_updated_at
  before update on profiles
  for each row execute function update_updated_at();

-- ============================================
-- STORIES (ephemeral, location-based)
-- ============================================

create table stories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id) on delete cascade not null,
  category story_category not null,
  title text not null,
  description text,
  media_url text,
  media_type media_type not null default 'text',
  seats int not null default 2,
  price numeric(10,2) not null default 0,
  is_free boolean not null default true,
  latitude double precision not null,
  longitude double precision not null,
  location geography(Point, 4326) generated always as (
    st_setsrid(st_makepoint(longitude, latitude), 4326)::geography
  ) stored,
  visibility_radius_m int not null default 3000,
  expires_at timestamptz not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create index stories_location_idx on stories using gist (location);
create index stories_active_idx on stories (is_active, expires_at) where is_active = true;
create index stories_user_id_idx on stories (user_id);

-- ============================================
-- REQUESTS (join a story)
-- ============================================

create table requests (
  id uuid primary key default gen_random_uuid(),
  story_id uuid references stories(id) on delete cascade not null,
  requester_id uuid references profiles(id) on delete cascade not null,
  message text,
  status request_status not null default 'pending',
  seen_at timestamptz,                    -- when story owner first saw this knock
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  -- one request per user per story
  unique(story_id, requester_id)
);

create index requests_story_id_idx on requests (story_id);
create index requests_requester_id_idx on requests (requester_id);

create trigger requests_updated_at
  before update on requests
  for each row execute function update_updated_at();

-- ============================================
-- CONVERSATIONS (created when request accepted)
-- ============================================

create table conversations (
  id uuid primary key default gen_random_uuid(),
  story_id uuid references stories(id) on delete set null,
  user1_id uuid references profiles(id) on delete cascade not null,
  user2_id uuid references profiles(id) on delete cascade not null,
  last_message text,
  last_message_at timestamptz,
  created_at timestamptz not null default now(),

  unique(story_id, user1_id, user2_id)
);

create index conversations_user1_idx on conversations (user1_id);
create index conversations_user2_idx on conversations (user2_id);

-- ============================================
-- MESSAGES
-- ============================================

create table messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid references conversations(id) on delete cascade not null,
  sender_id uuid references profiles(id) on delete cascade not null,
  text text not null,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index messages_conversation_idx on messages (conversation_id, created_at);

-- ============================================
-- RATINGS (legacy / compatibility)
-- ============================================

create table ratings (
  id uuid primary key default gen_random_uuid(),
  story_id uuid references stories(id) on delete set null,
  from_user_id uuid references profiles(id) on delete cascade not null,
  to_user_id uuid references profiles(id) on delete cascade not null,
  rating numeric(3,2) not null check (rating >= 1 and rating <= 5),
  review text,
  created_at timestamptz not null default now(),
  unique(story_id, from_user_id, to_user_id)
);

create index ratings_to_user_idx on ratings (to_user_id);
create index ratings_from_user_idx on ratings (from_user_id);
create index ratings_story_idx on ratings (story_id);

-- ============================================
-- REVIEWS (TawTaw Flame System)
-- ============================================

create table reviews (
  id uuid primary key default gen_random_uuid(),
  story_id uuid references stories(id) on delete set null,
  request_id uuid references requests(id) on delete set null,
  reviewer_id uuid references profiles(id) on delete cascade not null,
  reviewee_id uuid references profiles(id) on delete cascade not null,
  flame_rating int not null check (flame_rating >= 1 and flame_rating <= 5),
  vibe_tags text[] not null default '{}',
  note text,
  category story_category,
  created_at timestamptz not null default now(),

  -- one review per user per request
  unique(request_id, reviewer_id)
);

create index reviews_reviewee_idx on reviews (reviewee_id);
create index reviews_story_idx on reviews (story_id);

-- Recalculate Karma score — weighted average (recent reviews matter more)
create or replace function recalculate_karma()
returns trigger as $$
declare
  new_score numeric;
begin
  select coalesce(
    round(
      sum(flame_rating * weight) / nullif(sum(weight), 0),
      2
    ),
    0
  )
  into new_score
  from (
    select
      flame_rating,
      -- Decay: reviews older than 90 days get half weight
      case
        when created_at > now() - interval '90 days' then 1.0
        when created_at > now() - interval '180 days' then 0.6
        else 0.3
      end as weight
    from reviews
    where reviewee_id = new.reviewee_id
  ) weighted;

  update profiles
  set score = new_score,
      meetups_count = (
        select count(distinct story_id)
        from reviews
        where reviewee_id = new.reviewee_id or reviewer_id = new.reviewee_id
      )
  where id = new.reviewee_id;

  return new;
end;
$$ language plpgsql security definer;

create trigger on_review_created
  after insert on reviews
  for each row execute function recalculate_karma();

-- ============================================
-- FUNCTIONS
-- ============================================

-- Find nearby active stories within a radius
create or replace function nearby_stories(
  user_lat double precision,
  user_lng double precision,
  radius_m int default 5000
)
returns table (
  id uuid,
  user_id uuid,
  category story_category,
  title text,
  description text,
  media_url text,
  media_type media_type,
  seats int,
  price numeric,
  is_free boolean,
  latitude double precision,
  longitude double precision,
  visibility_radius_m int,
  expires_at timestamptz,
  is_active boolean,
  created_at timestamptz,
  distance_m double precision,
  user_name text,
  user_avatar text,
  user_score numeric
)
language sql stable
as $$
  select
    s.id, s.user_id, s.category, s.title, s.description,
    s.media_url, s.media_type, s.seats, s.price, s.is_free,
    s.latitude, s.longitude, s.visibility_radius_m,
    s.expires_at, s.is_active, s.created_at,
    st_distance(
      s.location,
      st_setsrid(st_makepoint(user_lng, user_lat), 4326)::geography
    ) as distance_m,
    p.name as user_name,
    p.avatar_url as user_avatar,
    p.score as user_score
  from stories s
  join profiles p on p.id = s.user_id
  where s.is_active = true
    and s.expires_at > now()
    and st_dwithin(
      s.location,
      st_setsrid(st_makepoint(user_lng, user_lat), 4326)::geography,
      greatest(radius_m, s.visibility_radius_m)
    )
  order by distance_m asc;
$$;

-- Increment stories_count when a story is created
create or replace function increment_stories_count()
returns trigger as $$
begin
  update profiles
  set stories_count = stories_count + 1
  where id = new.user_id;
  return new;
end;
$$ language plpgsql security definer;

create trigger on_story_created
  after insert on stories
  for each row execute function increment_stories_count();

-- Increment meetups_count when a request is accepted
create or replace function increment_meetups_on_accept()
returns trigger as $$
begin
  if new.status = 'accepted' and old.status = 'pending' then
    -- Increment for both the requester and the story owner
    update profiles set meetups_count = meetups_count + 1
    where id = new.requester_id;

    update profiles set meetups_count = meetups_count + 1
    where id = (select user_id from stories where id = new.story_id);

    -- Auto-create a conversation
    insert into conversations (story_id, user1_id, user2_id)
    values (
      new.story_id,
      least(new.requester_id, (select user_id from stories where id = new.story_id)),
      greatest(new.requester_id, (select user_id from stories where id = new.story_id))
    )
    on conflict do nothing;
  end if;
  return new;
end;
$$ language plpgsql security definer;

create trigger on_request_accepted
  after update on requests
  for each row execute function increment_meetups_on_accept();

-- Update conversation last_message on new message
create or replace function update_conversation_last_message()
returns trigger as $$
begin
  update conversations
  set last_message = new.text,
      last_message_at = new.created_at
  where id = new.conversation_id;
  return new;
end;
$$ language plpgsql security definer;

create trigger on_message_sent
  after insert on messages
  for each row execute function update_conversation_last_message();

-- ============================================
-- ROW LEVEL SECURITY
-- ============================================

alter table profiles enable row level security;
alter table stories enable row level security;
alter table requests enable row level security;
alter table conversations enable row level security;
alter table messages enable row level security;
alter table ratings enable row level security;
alter table reviews enable row level security;

-- PROFILES: anyone can read, only own profile can be updated
create policy "Profiles are viewable by everyone"
  on profiles for select using (true);

create policy "Users can update own profile"
  on profiles for update using (auth.uid() = id);

create policy "Users can insert own profile"
  on profiles for insert with check (auth.uid() = id);

-- STORIES: anyone can read active stories, only owner can insert/update
create policy "Active stories are viewable by everyone"
  on stories for select using (true);

create policy "Users can create own stories"
  on stories for insert with check (auth.uid() = user_id);

create policy "Users can update own stories"
  on stories for update using (auth.uid() = user_id);

create policy "Users can delete own stories"
  on stories for delete using (auth.uid() = user_id);

-- REQUESTS: story owner sees incoming, requester sees their own
create policy "Users can view requests on their stories"
  on requests for select using (
    auth.uid() = requester_id
    or auth.uid() in (select user_id from stories where id = story_id)
  );

create policy "Users can create requests"
  on requests for insert with check (auth.uid() = requester_id);

create policy "Story owners can update request status"
  on requests for update using (
    auth.uid() in (select user_id from stories where id = story_id)
  );

-- CONVERSATIONS: only participants can view
create policy "Users can view own conversations"
  on conversations for select using (
    auth.uid() = user1_id or auth.uid() = user2_id
  );

-- MESSAGES: only conversation participants can read/write
create policy "Users can view messages in their conversations"
  on messages for select using (
    conversation_id in (
      select id from conversations
      where user1_id = auth.uid() or user2_id = auth.uid()
    )
  );

create policy "Users can send messages in their conversations"
  on messages for insert with check (
    auth.uid() = sender_id
    and conversation_id in (
      select id from conversations
      where user1_id = auth.uid() or user2_id = auth.uid()
    )
  );

create policy "Users can mark messages as read"
  on messages for update using (
    auth.uid() != sender_id
    and conversation_id in (
      select id from conversations
      where user1_id = auth.uid() or user2_id = auth.uid()
    )
  );

-- RATINGS: anyone can read, only involved users can write
create policy "Ratings are viewable by everyone"
  on ratings for select using (true);

create policy "Users can create ratings"
  on ratings for insert with check (auth.uid() = from_user_id);

-- REVIEWS: anyone can read, only reviewer can create
create policy "Reviews are viewable by everyone"
  on reviews for select using (true);

create policy "Users can create reviews"
  on reviews for insert with check (auth.uid() = reviewer_id);

-- ============================================
-- STORAGE BUCKETS
-- ============================================

-- Run these in Supabase Dashboard > Storage or via API:
-- 1. Create bucket "avatars" (public)
-- 2. Create bucket "story-media" (public)

-- Storage policies (run in SQL editor):
insert into storage.buckets (id, name, public) values ('avatars', 'avatars', true);
insert into storage.buckets (id, name, public) values ('story-media', 'story-media', true);

create policy "Avatar images are publicly accessible"
  on storage.objects for select using (bucket_id = 'avatars');

create policy "Users can upload their own avatar"
  on storage.objects for insert with check (
    bucket_id = 'avatars' and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "Users can update their own avatar"
  on storage.objects for update using (
    bucket_id = 'avatars' and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "Story media is publicly accessible"
  on storage.objects for select using (bucket_id = 'story-media');

create policy "Users can upload story media"
  on storage.objects for insert with check (
    bucket_id = 'story-media' and auth.uid()::text = (storage.foldername(name))[1]
  );

-- ============================================
-- REALTIME
-- ============================================

-- Enable realtime for messages and requests
alter publication supabase_realtime add table messages;
alter publication supabase_realtime add table requests;
alter publication supabase_realtime add table conversations;
