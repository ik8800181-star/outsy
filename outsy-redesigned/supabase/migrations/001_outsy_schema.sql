-- Outsy Complete PostgreSQL / Supabase Migration Script
-- Tables: profiles, categories, interests, activities, activity_members,
--         join_requests, saved_activities, notifications, feedback, reports

create extension if not exists "pgcrypto";

-- 1. PROFILES
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null default '',
  username text unique not null,
  avatar_url text default '',
  city text default 'Lahore',
  bio text default '',
  interests text[] not null default '{}',
  privacy_public_profile boolean not null default true,
  privacy_show_city boolean not null default true,
  privacy_allow_invites boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_profiles_username on public.profiles(username);
create index if not exists idx_profiles_city on public.profiles(city);

-- 2. CATEGORIES
create table if not exists public.categories (
  id serial primary key,
  slug text unique not null,
  name text not null,
  parent_group text not null check (parent_group in ('Sports & Fitness', 'Social', 'Creative', 'Learning & Exploration')),
  description text default ''
);

-- 3. INTERESTS
create table if not exists public.interests (
  id serial primary key,
  slug text unique not null,
  label text not null
);

-- 4. ACTIVITIES
create table if not exists public.activities (
  id uuid primary key default gen_random_uuid(),
  host_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(title) between 3 and 120),
  category_slug text not null references public.categories(slug),
  parent_group text not null,
  description text not null,
  activity_date date not null,
  activity_time text not null,
  duration_minutes int not null default 120 check (duration_minutes > 0),
  city text not null,
  venue text not null,
  max_participants int not null default 8 check (max_participants between 2 and 100),
  skill_level text not null default 'All Levels' check (skill_level in ('All Levels', 'Beginner', 'Intermediate', 'Advanced')),
  estimated_budget_pkr int not null default 0 check (estimated_budget_pkr >= 0),
  budget_label text not null default 'Free',
  environment text not null default 'Outdoor' check (environment in ('Indoor', 'Outdoor')),
  energy_level text not null default 'Moderate' check (energy_level in ('Relaxed', 'Moderate', 'Active', 'Very energetic')),
  social_mode text not null default 'Meet new people',
  image_url text default '',
  status text not null default 'upcoming' check (status in ('upcoming', 'completed', 'cancelled')),
  is_demo_sample boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_activities_city on public.activities(city);
create index if not exists idx_activities_date on public.activities(activity_date);
create index if not exists idx_activities_category on public.activities(category_slug);
create index if not exists idx_activities_host on public.activities(host_id);
create index if not exists idx_activities_status on public.activities(status);

-- 5. ACTIVITY MEMBERS
create table if not exists public.activity_members (
  id uuid primary key default gen_random_uuid(),
  activity_id uuid not null references public.activities(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null default 'participant' check (role in ('host', 'participant')),
  joined_at timestamptz not null default now(),
  unique(activity_id, user_id)
);

create index if not exists idx_activity_members_activity on public.activity_members(activity_id);
create index if not exists idx_activity_members_user on public.activity_members(user_id);

-- 6. JOIN REQUESTS
create table if not exists public.join_requests (
  id uuid primary key default gen_random_uuid(),
  activity_id uuid not null references public.activities(id) on delete cascade,
  requester_id uuid not null references public.profiles(id) on delete cascade,
  message text default '',
  status text not null default 'pending' check (status in ('pending', 'accepted', 'rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(activity_id, requester_id)
);

create index if not exists idx_join_requests_activity on public.join_requests(activity_id);
create index if not exists idx_join_requests_requester on public.join_requests(requester_id);

-- 7. SAVED ACTIVITIES
create table if not exists public.saved_activities (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  activity_id uuid not null references public.activities(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique(user_id, activity_id)
);

create index if not exists idx_saved_activities_user on public.saved_activities(user_id);

-- 8. NOTIFICATIONS
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  type text not null check (type in (
    'join_request', 'request_accepted', 'request_rejected',
    'activity_reminder', 'activity_update', 'activity_cancelled', 'new_participant'
  )),
  title text not null,
  body text not null,
  related_activity_id uuid references public.activities(id) on delete set null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_notifications_user on public.notifications(user_id, is_read);

-- 9. FEEDBACK
create table if not exists public.feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  category text not null default 'general',
  message text not null,
  rating int check (rating between 1 and 5),
  created_at timestamptz not null default now()
);

-- 10. REPORTS
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  activity_id uuid references public.activities(id) on delete set null,
  reported_user_id uuid references public.profiles(id) on delete set null,
  reason text not null,
  details text default '',
  status text not null default 'open' check (status in ('open', 'reviewed')),
  created_at timestamptz not null default now()
);

-- ==========================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ==========================================
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.interests enable row level security;
alter table public.activities enable row level security;
alter table public.activity_members enable row level security;
alter table public.join_requests enable row level security;
alter table public.saved_activities enable row level security;
alter table public.notifications enable row level security;
alter table public.feedback enable row level security;
alter table public.reports enable row level security;

-- Profiles
create policy "Public profiles are readable" on public.profiles
  for select using (privacy_public_profile = true or auth.uid() = id);
create policy "Users insert own profile" on public.profiles
  for insert with check (auth.uid() = id);
create policy "Users update own profile" on public.profiles
  for update using (auth.uid() = id);

-- Categories & Interests (read-only public reference)
create policy "Categories public read" on public.categories for select using (true);
create policy "Interests public read" on public.interests for select using (true);

-- Activities
create policy "Activities readable by everyone" on public.activities
  for select using (true);
create policy "Authenticated users can create activities" on public.activities
  for insert with check (auth.uid() = host_id);
create policy "Hosts can update own activities" on public.activities
  for update using (auth.uid() = host_id);
create policy "Hosts can delete own activities" on public.activities
  for delete using (auth.uid() = host_id);

-- Activity Members
create policy "Activity members readable" on public.activity_members
  for select using (true);
create policy "Users or hosts can add members" on public.activity_members
  for insert with check (
    auth.uid() = user_id
    or exists (select 1 from public.activities a where a.id = activity_id and a.host_id = auth.uid())
  );
create policy "Users can leave or hosts can remove" on public.activity_members
  for delete using (
    auth.uid() = user_id
    or exists (select 1 from public.activities a where a.id = activity_id and a.host_id = auth.uid())
  );

-- Join Requests
create policy "Requesters and hosts read join requests" on public.join_requests
  for select using (
    auth.uid() = requester_id
    or exists (select 1 from public.activities a where a.id = activity_id and a.host_id = auth.uid())
  );
create policy "Users create own join request" on public.join_requests
  for insert with check (auth.uid() = requester_id);
create policy "Hosts update join request status" on public.join_requests
  for update using (
    exists (select 1 from public.activities a where a.id = activity_id and a.host_id = auth.uid())
  );
create policy "Requesters delete own pending request" on public.join_requests
  for delete using (auth.uid() = requester_id);

-- Saved Activities
create policy "Users manage own saved activities" on public.saved_activities
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Notifications
create policy "Users read/update own notifications" on public.notifications
  for select using (auth.uid() = user_id);
create policy "Users mark own notifications read" on public.notifications
  for update using (auth.uid() = user_id);
create policy "Authenticated users create notifications" on public.notifications
  for insert with check (auth.uid() is not null);

-- Feedback & Reports
create policy "Authenticated users submit feedback" on public.feedback
  for insert with check (auth.uid() = user_id or user_id is null);
create policy "Users submit reports" on public.reports
  for insert with check (auth.uid() = reporter_id);

-- ==========================================
-- SEED REFERENCE DATA (Categories & Interests)
-- ==========================================
insert into public.categories (slug, name, parent_group) values
  ('cricket', 'Cricket', 'Sports & Fitness'),
  ('football', 'Football', 'Sports & Fitness'),
  ('basketball', 'Basketball', 'Sports & Fitness'),
  ('badminton', 'Badminton', 'Sports & Fitness'),
  ('tennis', 'Tennis', 'Sports & Fitness'),
  ('running', 'Running', 'Sports & Fitness'),
  ('cycling', 'Cycling', 'Sports & Fitness'),
  ('hiking', 'Hiking', 'Sports & Fitness'),
  ('gym', 'Gym', 'Sports & Fitness'),
  ('yoga', 'Yoga', 'Sports & Fitness'),
  ('group-hangouts', 'Group Hangouts', 'Social'),
  ('cafe-meetups', 'Cafe Meetups', 'Social'),
  ('board-games', 'Board Games', 'Social'),
  ('food-exploration', 'Food Exploration', 'Social'),
  ('movie-meetups', 'Movie Meetups', 'Social'),
  ('community-gatherings', 'Community Gatherings', 'Social'),
  ('photography', 'Photography', 'Creative'),
  ('painting', 'Painting', 'Creative'),
  ('sketching', 'Sketching', 'Creative'),
  ('music', 'Music', 'Creative'),
  ('content-creation', 'Content Creation', 'Creative'),
  ('book-clubs', 'Book Clubs', 'Learning & Exploration'),
  ('coding-meetups', 'Coding Meetups', 'Learning & Exploration'),
  ('workshops', 'Workshops', 'Learning & Exploration'),
  ('language-exchange', 'Language Exchange', 'Learning & Exploration'),
  ('educational-events', 'Educational Events', 'Learning & Exploration'),
  ('city-exploration', 'City Exploration', 'Learning & Exploration')
on conflict (slug) do nothing;

insert into public.interests (slug, label) values
  ('sports', 'Sports'),
  ('fitness', 'Fitness'),
  ('food', 'Food'),
  ('learning', 'Learning'),
  ('creativity', 'Creativity'),
  ('exploration', 'Exploration'),
  ('entertainment', 'Entertainment'),
  ('social-activities', 'Social activities')
on conflict (slug) do nothing;

-- ==========================================
-- STORAGE BUCKETS (Run in Supabase SQL Editor)
-- ==========================================
insert into storage.buckets (id, name, public)
values ('outsy-media', 'outsy-media', true)
on conflict (id) do nothing;

create policy "Public read outsy media" on storage.objects
  for select using (bucket_id = 'outsy-media');
create policy "Authenticated upload outsy media" on storage.objects
  for insert with check (bucket_id = 'outsy-media' and auth.role() = 'authenticated');
