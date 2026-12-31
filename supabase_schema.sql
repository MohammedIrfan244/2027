-- ============================================================================
-- NYE 2027 — Supabase Schema (Zero-Auth, Realtime + Storage)
-- Paste this directly into the Supabase SQL Editor and run it.
-- ============================================================================

-- 1. Messages Table (Global Chat + 1-on-1 DMs)
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  room_id text not null, -- 'global' or sorted DM pair 'dm_<id1>_<id2>'
  sender_id text not null,
  sender_name text not null,
  sender_avatar text not null,
  content text,
  media_url text,
  media_type text, -- e.g. 'image', 'video', 'audio', 'file'
  created_at timestamptz not null default now()
);

create index if not exists messages_room_created_idx
  on public.messages (room_id, created_at asc);

-- 2. Gifts Table (Personal Stash + Sent + Opened)
create table if not exists public.gifts (
  id uuid primary key default gen_random_uuid(),
  sender_id text not null,
  sender_name text not null,
  recipient_id text,
  recipient_name text,
  label text not null,
  wrap_style text not null default 'kraft',
  ribbon_style text not null default 'crimson',
  stickers jsonb not null default '[]'::jsonb,
  signature text not null,
  signature_font text not null default 'caveat',
  message_text text,
  media_url text,
  media_type text,
  status text not null default 'stashed' check (status in ('stashed', 'sent', 'opened')),
  created_at timestamptz not null default now(),
  sent_at timestamptz
);

create index if not exists gifts_sender_status_idx
  on public.gifts (sender_id, status);

create index if not exists gifts_recipient_status_idx
  on public.gifts (recipient_id, status);

-- 3. Gift Boxes Table (Shareable Book Portals)
create table if not exists public.gift_boxes (
  id uuid primary key default gen_random_uuid(),
  creator_id text not null,
  creator_name text not null,
  recipient_name text not null,
  title text not null,
  wrap_style text not null default 'kraft',
  ribbon_style text not null default 'crimson',
  stamps jsonb not null default '[]'::jsonb,
  signature text not null,
  signature_font text not null default 'caveat',
  pages jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists gift_boxes_creator_idx
  on public.gift_boxes (creator_id, created_at desc);

-- 4. Enable Realtime Publication on messages & gifts
alter publication supabase_realtime add table public.messages;
alter publication supabase_realtime add table public.gifts;

-- 5. Disable RLS & grant table permissions for Zero-Auth instant access
alter table public.messages disable row level security;
alter table public.gifts disable row level security;
alter table public.gift_boxes disable row level security;

grant usage on schema public to anon, authenticated;
grant all on table public.messages to anon, authenticated;
grant all on table public.gifts to anon, authenticated;
grant all on table public.gift_boxes to anon, authenticated;

-- 5. Create 'media' Storage Bucket (public, 15 MB limit) & permissive policies
insert into storage.buckets (id, name, public, file_size_limit)
values ('media', 'media', true, 15728640)
on conflict (id) do update
  set public = true,
      file_size_limit = 15728640;

-- Permissive storage policies for the 'media' bucket (no-auth app)
drop policy if exists "Public Read Media" on storage.objects;
create policy "Public Read Media"
  on storage.objects for select
  using (bucket_id = 'media');

drop policy if exists "Public Insert Media" on storage.objects;
create policy "Public Insert Media"
  on storage.objects for insert
  with check (bucket_id = 'media');

drop policy if exists "Public Update Media" on storage.objects;
create policy "Public Update Media"
  on storage.objects for update
  using (bucket_id = 'media');

drop policy if exists "Public Delete Media" on storage.objects;
create policy "Public Delete Media"
  on storage.objects for delete
  using (bucket_id = 'media');
