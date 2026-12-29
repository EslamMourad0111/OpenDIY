-- ============================================================
-- OpenDIY — Supabase schema (Auth profiles + user data sync)
-- ------------------------------------------------------------
-- Run this whole file once in the Supabase SQL Editor.
-- It is idempotent: running it again is safe.
--
-- Security model: Row Level Security (RLS) is enabled on every
-- table and each policy only lets a signed-in user touch rows
-- that belong to them (auth.uid()). The public anon/publishable
-- key in the frontend is safe because of these policies.
-- NEVER expose the service_role key in the frontend or GitHub.
-- ============================================================

-- ---------- profiles ----------
create table if not exists public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  avatar_url   text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- ---------- user_state (full local-state snapshot as JSON) ----------
-- Mirrors the browser localStorage state:
--   { saved: [0..9], favorites: [0..9], progress: {...},
--     guides: {...}, cart: { "index-variant": qty } }
create table if not exists public.user_state (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  state      jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- ---------- saved_projects (normalized, queryable) ----------
create table if not exists public.saved_projects (
  user_id      uuid not null references auth.users (id) on delete cascade,
  project_slug text not null check (char_length(project_slug) between 1 and 80),
  created_at   timestamptz not null default now(),
  primary key (user_id, project_slug)
);

-- ---------- favorites / wishlist (normalized, queryable) ----------
create table if not exists public.favorites (
  user_id      uuid not null references auth.users (id) on delete cascade,
  project_slug text not null check (char_length(project_slug) between 1 and 80),
  created_at   timestamptz not null default now(),
  primary key (user_id, project_slug)
);

-- ---------- cart_items (normalized, queryable) ----------
-- variant: 1 = DIY kit, 2 = ready-made
create table if not exists public.cart_items (
  user_id      uuid not null references auth.users (id) on delete cascade,
  project_slug text not null check (char_length(project_slug) between 1 and 80),
  variant      smallint not null check (variant in (1, 2)),
  quantity     integer not null check (quantity > 0),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  primary key (user_id, project_slug, variant)
);

-- ---------- updated_at maintenance ----------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists user_state_set_updated_at on public.user_state;
create trigger user_state_set_updated_at
  before update on public.user_state
  for each row execute function public.set_updated_at();

drop trigger if exists cart_items_set_updated_at on public.cart_items;
create trigger cart_items_set_updated_at
  before update on public.cart_items
  for each row execute function public.set_updated_at();

-- ---------- auto-create a profile for every new auth user ----------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name, avatar_url)
  values (
    new.id,
    coalesce(
      new.raw_user_meta_data ->> 'full_name',
      new.raw_user_meta_data ->> 'name',
      new.raw_user_meta_data ->> 'display_name',
      split_part(new.email, '@', 1)
    ),
    coalesce(
      new.raw_user_meta_data ->> 'avatar_url',
      new.raw_user_meta_data ->> 'picture'
    )
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Backfill profiles for users who signed up before this schema ran.
insert into public.profiles (id, display_name, avatar_url)
select
  u.id,
  coalesce(
    u.raw_user_meta_data ->> 'full_name',
    u.raw_user_meta_data ->> 'name',
    u.raw_user_meta_data ->> 'display_name',
    split_part(u.email, '@', 1)
  ),
  coalesce(
    u.raw_user_meta_data ->> 'avatar_url',
    u.raw_user_meta_data ->> 'picture'
  )
from auth.users u
on conflict (id) do nothing;

-- ---------- Row Level Security: owner-only access ----------
alter table public.profiles       enable row level security;
alter table public.user_state     enable row level security;
alter table public.saved_projects enable row level security;
alter table public.favorites      enable row level security;
alter table public.cart_items     enable row level security;

-- profiles
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
  for select using (auth.uid() = id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles
  for insert with check (auth.uid() = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "profiles_delete_own" on public.profiles;
create policy "profiles_delete_own" on public.profiles
  for delete using (auth.uid() = id);

-- user_state
drop policy if exists "user_state_select_own" on public.user_state;
create policy "user_state_select_own" on public.user_state
  for select using (auth.uid() = user_id);

drop policy if exists "user_state_insert_own" on public.user_state;
create policy "user_state_insert_own" on public.user_state
  for insert with check (auth.uid() = user_id);

drop policy if exists "user_state_update_own" on public.user_state;
create policy "user_state_update_own" on public.user_state
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "user_state_delete_own" on public.user_state;
create policy "user_state_delete_own" on public.user_state
  for delete using (auth.uid() = user_id);

-- saved_projects
drop policy if exists "saved_projects_select_own" on public.saved_projects;
create policy "saved_projects_select_own" on public.saved_projects
  for select using (auth.uid() = user_id);

drop policy if exists "saved_projects_insert_own" on public.saved_projects;
create policy "saved_projects_insert_own" on public.saved_projects
  for insert with check (auth.uid() = user_id);

drop policy if exists "saved_projects_update_own" on public.saved_projects;
create policy "saved_projects_update_own" on public.saved_projects
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "saved_projects_delete_own" on public.saved_projects;
create policy "saved_projects_delete_own" on public.saved_projects
  for delete using (auth.uid() = user_id);

-- favorites
drop policy if exists "favorites_select_own" on public.favorites;
create policy "favorites_select_own" on public.favorites
  for select using (auth.uid() = user_id);

drop policy if exists "favorites_insert_own" on public.favorites;
create policy "favorites_insert_own" on public.favorites
  for insert with check (auth.uid() = user_id);

drop policy if exists "favorites_update_own" on public.favorites;
create policy "favorites_update_own" on public.favorites
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "favorites_delete_own" on public.favorites;
create policy "favorites_delete_own" on public.favorites
  for delete using (auth.uid() = user_id);

-- cart_items
drop policy if exists "cart_items_select_own" on public.cart_items;
create policy "cart_items_select_own" on public.cart_items
  for select using (auth.uid() = user_id);

drop policy if exists "cart_items_insert_own" on public.cart_items;
create policy "cart_items_insert_own" on public.cart_items
  for insert with check (auth.uid() = user_id);

drop policy if exists "cart_items_update_own" on public.cart_items;
create policy "cart_items_update_own" on public.cart_items
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "cart_items_delete_own" on public.cart_items;
create policy "cart_items_delete_own" on public.cart_items
  for delete using (auth.uid() = user_id);
