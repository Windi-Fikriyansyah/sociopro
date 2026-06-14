-- ============================================================================
-- SocialAI Pro — Database Schema (Phase 1 MVP)
-- Run this in the Supabase SQL Editor (or via the Supabase CLI migrations).
-- ============================================================================

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
do $$ begin
  create type api_key_status as enum ('active', 'inactive');
exception when duplicate_object then null; end $$;

do $$ begin
  create type account_status as enum ('connected', 'disconnected', 'error');
exception when duplicate_object then null; end $$;

do $$ begin
  create type post_status as enum ('draft', 'scheduled', 'publishing', 'published', 'failed', 'cancelled');
exception when duplicate_object then null; end $$;

do $$ begin
  create type interaction_source as enum ('comment', 'dm', 'whatsapp', 'broadcast_reply', 'mention', 'manual');
exception when duplicate_object then null; end $$;

do $$ begin
  create type lead_status as enum ('baru', 'diproses', 'deal', 'tidak_tertarik');
exception when duplicate_object then null; end $$;

do $$ begin
  create type broadcast_status as enum ('draft', 'scheduled', 'sending', 'sent', 'cancelled', 'failed');
exception when duplicate_object then null; end $$;

do $$ begin
  create type reply_mode as enum ('auto', 'semi', 'manual');
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------------------
-- Helper: updated_at trigger
-- ---------------------------------------------------------------------------
create or replace function set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

-- ---------------------------------------------------------------------------
-- user_profiles — extends auth.users
-- ---------------------------------------------------------------------------
create table if not exists public.user_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  business_name text,
  business_context text,        -- used to ground AI replies
  plan text not null default 'starter',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_user_profiles_updated on public.user_profiles;
create trigger trg_user_profiles_updated before update on public.user_profiles
  for each row execute function set_updated_at();

-- Auto-create a profile row when a new auth user is created
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.user_profiles (id, full_name)
  values (new.id, new.raw_user_meta_data->>'full_name')
  on conflict (id) do nothing;
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- api_keys — zernio API keys (encrypted at rest)
-- ---------------------------------------------------------------------------
create table if not exists public.api_keys (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  label text not null,
  key_encrypted text not null,          -- AES-256-GCM payload
  key_preview text not null,            -- e.g. sk_1234…cdef for display
  zernio_profile_id text,               -- default zernio profile to group accounts
  status api_key_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_api_keys_user on public.api_keys(user_id);

drop trigger if exists trg_api_keys_updated on public.api_keys;
create trigger trg_api_keys_updated before update on public.api_keys
  for each row execute function set_updated_at();

-- ---------------------------------------------------------------------------
-- social_accounts — connected platform accounts (max 2 per api_key)
-- ---------------------------------------------------------------------------
create table if not exists public.social_accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  api_key_id uuid not null references public.api_keys(id) on delete cascade,
  platform text not null,
  zernio_account_id text not null,
  username text,
  display_name text,
  avatar_url text,
  status account_status not null default 'connected',
  created_at timestamptz not null default now()
);
create index if not exists idx_social_accounts_user on public.social_accounts(user_id);
create index if not exists idx_social_accounts_key on public.social_accounts(api_key_id);

-- Business rule: enforce max 2 accounts per API key at the DB level.
create or replace function public.enforce_account_quota()
returns trigger as $$
declare
  cnt integer;
begin
  select count(*) into cnt from public.social_accounts where api_key_id = new.api_key_id;
  if cnt >= 2 then
    raise exception 'API key sudah penuh (maksimal 2 akun per API key).';
  end if;
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_account_quota on public.social_accounts;
create trigger trg_account_quota before insert on public.social_accounts
  for each row execute function public.enforce_account_quota();

-- ---------------------------------------------------------------------------
-- posts — scheduled / published content
-- ---------------------------------------------------------------------------
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  content text not null,
  media_urls text[] not null default '{}',
  title text,
  status post_status not null default 'draft',
  scheduled_for timestamptz,
  timezone text not null default 'Asia/Jakarta',
  zernio_post_id text,
  target_accounts uuid[] not null default '{}',  -- references social_accounts.id
  error_message text,
  retry_count int not null default 0,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_posts_user on public.posts(user_id);
create index if not exists idx_posts_status on public.posts(status);
create index if not exists idx_posts_scheduled on public.posts(scheduled_for);

drop trigger if exists trg_posts_updated on public.posts;
create trigger trg_posts_updated before update on public.posts
  for each row execute function set_updated_at();

-- ---------------------------------------------------------------------------
-- contacts — CRM mini (auto-saved leads)
-- ---------------------------------------------------------------------------
create table if not exists public.contacts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text,
  username text,
  phone text,
  email text,
  platform text,                          -- platform of origin
  first_source interaction_source,
  last_interaction_at timestamptz not null default now(),
  first_contact_at timestamptz not null default now(),
  tags text[] not null default '{}',
  lead_status lead_status not null default 'baru',
  priority_score int not null default 0,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Dedup keys: unique per user per (platform, username) or (phone)
  unique (user_id, platform, username),
  unique (user_id, phone)
);
create index if not exists idx_contacts_user on public.contacts(user_id);
create index if not exists idx_contacts_status on public.contacts(lead_status);

drop trigger if exists trg_contacts_updated on public.contacts;
create trigger trg_contacts_updated before update on public.contacts
  for each row execute function set_updated_at();

-- ---------------------------------------------------------------------------
-- conversations + messages — unified inbox (DM / WhatsApp)
-- ---------------------------------------------------------------------------
create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  social_account_id uuid references public.social_accounts(id) on delete set null,
  contact_id uuid references public.contacts(id) on delete set null,
  platform text not null,
  zernio_conversation_id text,
  participant_name text,
  participant_username text,
  last_message text,
  last_message_at timestamptz,
  status text not null default 'open',     -- open | ai_handled | needs_human | resolved
  is_ai_handled boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_conversations_user on public.conversations(user_id);

drop trigger if exists trg_conversations_updated on public.conversations;
create trigger trg_conversations_updated before update on public.conversations
  for each row execute function set_updated_at();

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  direction text not null,                 -- inbound | outbound
  body text not null,
  is_ai boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists idx_messages_conversation on public.messages(conversation_id);

-- ---------------------------------------------------------------------------
-- comments — incoming comments on posts
-- ---------------------------------------------------------------------------
create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  social_account_id uuid references public.social_accounts(id) on delete set null,
  contact_id uuid references public.contacts(id) on delete set null,
  platform text not null,
  zernio_comment_id text,
  zernio_post_id text,
  author_name text,
  author_username text,
  body text not null,
  ai_reply text,
  reply_status text not null default 'pending', -- pending | replied | skipped
  created_at timestamptz not null default now()
);
create index if not exists idx_comments_user on public.comments(user_id);

-- ---------------------------------------------------------------------------
-- broadcasts — WhatsApp bulk messaging
-- ---------------------------------------------------------------------------
create table if not exists public.broadcasts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  social_account_id uuid references public.social_accounts(id) on delete set null,
  name text not null,
  message text not null,
  template_name text,
  segment_tags text[] not null default '{}',
  status broadcast_status not null default 'draft',
  scheduled_at timestamptz,
  zernio_broadcast_id text,
  total_recipients int not null default 0,
  delivered int not null default 0,
  read_count int not null default 0,
  replied int not null default 0,
  failed int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_broadcasts_user on public.broadcasts(user_id);

drop trigger if exists trg_broadcasts_updated on public.broadcasts;
create trigger trg_broadcasts_updated before update on public.broadcasts
  for each row execute function set_updated_at();

-- ---------------------------------------------------------------------------
-- knowledge_base — documents/snippets used to ground AI
-- ---------------------------------------------------------------------------
create table if not exists public.knowledge_base (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  content text not null,
  created_at timestamptz not null default now()
);
create index if not exists idx_kb_user on public.knowledge_base(user_id);

-- ---------------------------------------------------------------------------
-- ai_settings — per-user AI reply configuration
-- ---------------------------------------------------------------------------
create table if not exists public.ai_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  comment_mode reply_mode not null default 'semi',
  dm_mode reply_mode not null default 'semi',
  language text not null default 'auto',          -- id | en | auto
  tone text not null default 'semi-formal',
  persona text,
  welcome_message text default 'Halo! Terima kasih sudah menghubungi kami. Ada yang bisa kami bantu? 😊',
  business_hours_start text default '08:00',
  business_hours_end text default '17:00',
  escalation_keywords text[] not null default array['manusia','agen','admin','komplain'],
  blacklist_words text[] not null default '{}',
  reply_delay_minutes int not null default 5,
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_ai_settings_updated on public.ai_settings;
create trigger trg_ai_settings_updated before update on public.ai_settings
  for each row execute function set_updated_at();

-- ---------------------------------------------------------------------------
-- audit_log — sensitive actions
-- ---------------------------------------------------------------------------
create table if not exists public.audit_log (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  action text not null,
  detail jsonb,
  created_at timestamptz not null default now()
);
create index if not exists idx_audit_user on public.audit_log(user_id);

-- ============================================================================
-- Row Level Security — every table is scoped to the owning user
-- ============================================================================
alter table public.user_profiles  enable row level security;
alter table public.api_keys       enable row level security;
alter table public.social_accounts enable row level security;
alter table public.posts          enable row level security;
alter table public.contacts       enable row level security;
alter table public.conversations  enable row level security;
alter table public.messages       enable row level security;
alter table public.comments       enable row level security;
alter table public.broadcasts     enable row level security;
alter table public.knowledge_base enable row level security;
alter table public.ai_settings    enable row level security;
alter table public.audit_log      enable row level security;

-- user_profiles uses id = auth.uid()
drop policy if exists "own profile" on public.user_profiles;
create policy "own profile" on public.user_profiles
  using (id = auth.uid()) with check (id = auth.uid());

-- ai_settings uses user_id = auth.uid()
drop policy if exists "own ai settings" on public.ai_settings;
create policy "own ai settings" on public.ai_settings
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Generic owner policy for the rest
do $$
declare t text;
begin
  foreach t in array array[
    'api_keys','social_accounts','posts','contacts','conversations',
    'messages','comments','broadcasts','knowledge_base','audit_log'
  ]
  loop
    execute format('drop policy if exists "owner all" on public.%I;', t);
    execute format(
      'create policy "owner all" on public.%I using (user_id = auth.uid()) with check (user_id = auth.uid());',
      t
    );
  end loop;
end $$;
