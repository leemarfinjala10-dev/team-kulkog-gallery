-- TEAM KULKOG - OLD LANDFILL FIGHTERS
-- Run this once in Supabase → SQL Editor.
-- Every table starts EMPTY: there is no seed data anywhere.

create extension if not exists "pgcrypto";

-- ────────────────────────────── tables ──────────────────────────────
create table if not exists public.photos (
  id              uuid primary key default gen_random_uuid(),
  caption         text check (caption is null or char_length(caption) <= 200),
  storage_prefix  text not null,
  width           integer not null default 1,
  height          integer not null default 1,
  blur            text,
  dominant_color  text default '#1a1a1a',
  comments_count  integer not null default 0,
  sort_order      bigint not null default 0,
  created_at      timestamptz not null default now()
);

create table if not exists public.comments (
  id          uuid primary key default gen_random_uuid(),
  photo_id    uuid not null references public.photos(id) on delete cascade,
  nickname    text not null check (char_length(nickname) between 1 and 24),
  text        text not null check (char_length(text) between 1 and 300),
  client_id   text not null check (char_length(client_id) between 1 and 64),
  created_at  timestamptz not null default now()
);

create table if not exists public.reactions (
  photo_id  uuid not null references public.photos(id) on delete cascade,
  emoji     text not null check (emoji in ('❤️', '👏', '🔥', '😂')),
  count     integer not null default 0 check (count >= 0),
  primary key (photo_id, emoji)
);

create table if not exists public.messages (
  id          uuid primary key default gen_random_uuid(),
  nickname    text not null check (char_length(nickname) between 1 and 24),
  text        text not null check (char_length(text) between 1 and 300),
  client_id   text not null check (char_length(client_id) between 1 and 64),
  created_at  timestamptz not null default now()
);

-- ────────────────────────────── indexes ─────────────────────────────
create index if not exists photos_sort_idx on public.photos (sort_order desc, created_at desc);
create index if not exists comments_photo_created_idx on public.comments (photo_id, created_at desc);
create index if not exists comments_photo_idx on public.comments (photo_id);
create index if not exists comments_created_idx on public.comments (created_at desc);
create index if not exists messages_created_idx on public.messages (created_at desc);

-- ────────────────────── comment counter trigger ─────────────────────
create or replace function public.tk_comments_count()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if (tg_op = 'INSERT') then
    update public.photos
       set comments_count = comments_count + 1
     where id = new.photo_id;
    return new;
  elsif (tg_op = 'DELETE') then
    update public.photos
       set comments_count = greatest(0, comments_count - 1)
     where id = old.photo_id;
    return old;
  end if;
  return null;
end;
$$;

drop trigger if exists comments_count_ins on public.comments;
create trigger comments_count_ins
after insert on public.comments
for each row execute function public.tk_comments_count();

drop trigger if exists comments_count_del on public.comments;
create trigger comments_count_del
after delete on public.comments
for each row execute function public.tk_comments_count();

-- ───────────────── reactions a single tap ───────────────────────────
create or replace function public.bump_reaction(p_photo_id uuid, p_emoji text, p_delta integer)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_emoji not in ('❤️', '👏', '🔥', '😂') then
    raise exception 'invalid emoji';
  end if;

  insert into public.reactions (photo_id, emoji, count)
  values (p_photo_id, p_emoji, greatest(0, p_delta))
  on conflict (photo_id, emoji)
  do update set count = greatest(0, public.reactions.count + p_delta);
end;
$$;

-- ─────────────────────── row level security ─────────────────────────
alter table public.photos    enable row level security;
alter table public.comments  enable row level security;
alter table public.reactions enable row level security;
alter table public.messages  enable row level security;

-- Public read only. All writes go through the server (service role key),
-- so the browser can never write to these tables directly.
drop policy if exists "photos public read" on public.photos;
create policy "photos public read" on public.photos for select using (true);

drop policy if exists "comments public read" on public.comments;
create policy "comments public read" on public.comments for select using (true);

drop policy if exists "reactions public read" on public.reactions;
create policy "reactions public read" on public.reactions for select using (true);

drop policy if exists "messages public read" on public.messages;
create policy "messages public read" on public.messages for select using (true);

-- ───────────────────────── realtime (chat) ──────────────────────────
-- Realtime only needs the messages table.
do $$
begin
  alter publication supabase_realtime add table public.messages;
exception
  when duplicate_object then null;
  when undefined_object then null;
end;
$$;

-- ───────────────────────────── storage ──────────────────────────────
-- The app creates this bucket automatically on the first upload,
-- but you can also make it by hand: Storage → New bucket → "photos" → Public.
insert into storage.buckets (id, name, public)
values ('photos', 'photos', true)
on conflict (id) do nothing;

drop policy if exists "photos bucket public read" on storage.objects;
create policy "photos bucket public read"
  on storage.objects for select
  using (bucket_id = 'photos');
