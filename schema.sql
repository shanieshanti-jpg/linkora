-- Linkora starter schema for Supabase (Postgres)
-- Run in Supabase SQL Editor. Review policies before production launch.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null,
  display_name text not null,
  bio text default '',
  avatar_url text,
  created_at timestamptz default now()
);

create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  body text default '',
  media_url text,
  media_type text check (media_type in ('image','video') or media_type is null),
  created_at timestamptz default now()
);

create table if not exists public.post_likes (
  post_id uuid references public.posts(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete cascade,
  created_at timestamptz default now(),
  primary key (post_id, user_id)
);

create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  body text not null,
  created_at timestamptz default now()
);

create table if not exists public.follows (
  follower_id uuid references public.profiles(id) on delete cascade,
  following_id uuid references public.profiles(id) on delete cascade,
  created_at timestamptz default now(),
  primary key (follower_id, following_id),
  check (follower_id <> following_id)
);

create table if not exists public.stories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  media_url text not null,
  created_at timestamptz default now(),
  expires_at timestamptz not null
);

create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz default now()
);

create table if not exists public.conversation_members (
  conversation_id uuid references public.conversations(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete cascade,
  primary key (conversation_id, user_id)
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  body text not null,
  created_at timestamptz default now(),
  read_at timestamptz
);

alter table public.profiles enable row level security;
alter table public.posts enable row level security;
alter table public.post_likes enable row level security;
alter table public.comments enable row level security;
alter table public.follows enable row level security;
alter table public.stories enable row level security;
alter table public.conversations enable row level security;
alter table public.conversation_members enable row level security;
alter table public.messages enable row level security;

create policy "Profiles are visible to signed-in users" on public.profiles for select to authenticated using (true);
create policy "Users insert their own profile" on public.profiles for insert to authenticated with check (auth.uid() = id);
create policy "Users update their own profile" on public.profiles for update to authenticated using (auth.uid() = id);

create policy "Signed-in users read posts" on public.posts for select to authenticated using (true);
create policy "Users create their own posts" on public.posts for insert to authenticated with check (auth.uid() = user_id);
create policy "Users update their own posts" on public.posts for update to authenticated using (auth.uid() = user_id);
create policy "Users delete their own posts" on public.posts for delete to authenticated using (auth.uid() = user_id);

create policy "Signed-in users read likes" on public.post_likes for select to authenticated using (true);
create policy "Users add own likes" on public.post_likes for insert to authenticated with check (auth.uid() = user_id);
create policy "Users remove own likes" on public.post_likes for delete to authenticated using (auth.uid() = user_id);

create policy "Signed-in users read comments" on public.comments for select to authenticated using (true);
create policy "Users create own comments" on public.comments for insert to authenticated with check (auth.uid() = user_id);
create policy "Users delete own comments" on public.comments for delete to authenticated using (auth.uid() = user_id);

create policy "Signed-in users read follows" on public.follows for select to authenticated using (true);
create policy "Users follow as themselves" on public.follows for insert to authenticated with check (auth.uid() = follower_id);
create policy "Users unfollow as themselves" on public.follows for delete to authenticated using (auth.uid() = follower_id);

create policy "Signed-in users read active stories" on public.stories for select to authenticated using (expires_at > now());
create policy "Users create own stories" on public.stories for insert to authenticated with check (auth.uid() = user_id);
create policy "Users delete own stories" on public.stories for delete to authenticated using (auth.uid() = user_id);

create policy "Members see their conversations" on public.conversations for select to authenticated
using (exists (select 1 from public.conversation_members m where m.conversation_id = id and m.user_id = auth.uid()));
create policy "Members can read membership" on public.conversation_members for select to authenticated using (user_id = auth.uid());
create policy "Users can create membership for themselves" on public.conversation_members for insert to authenticated with check (user_id = auth.uid());
create policy "Members read messages" on public.messages for select to authenticated
using (exists (select 1 from public.conversation_members m where m.conversation_id = conversation_id and m.user_id = auth.uid()));
create policy "Members send messages as themselves" on public.messages for insert to authenticated
with check (auth.uid() = sender_id and exists (select 1 from public.conversation_members m where m.conversation_id = conversation_id and m.user_id = auth.uid()));

-- Storage bucket setup: create a private/public bucket named "linkora-media" in Storage.
-- Add storage policies that restrict uploads to authenticated users and their own user folder.
