-- Phase 2: Digital Card Generator & Public Profile Schema
-- Tables: card_designs, customer_profiles, digital_cards, card_social_links

create extension if not exists "pgcrypto";

-- Automatic updated_at trigger helper
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- 1. Card Designs (5 configurable templates)
create table if not exists public.card_designs (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text not null default '',
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create trigger set_card_designs_updated_at
  before update on public.card_designs
  for each row
  execute function public.set_updated_at();

-- 2. Customer Profiles
create table if not exists public.customer_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users (id) on delete cascade,
  package_tier text not null default 'core'
    check (package_tier in ('core', 'core-plus', 'core-pro', 'select')),
  full_name text not null default '',
  designation text not null default '',
  company_name text not null default '',
  avatar_url text,
  avatar_path text,
  phone text not null default '',
  whatsapp text not null default '',
  email text not null default '',
  website text not null default '',
  address text not null default '',
  bio text not null default '',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_customer_profiles_user_id
  on public.customer_profiles (user_id);

create trigger set_customer_profiles_updated_at
  before update on public.customer_profiles
  for each row
  execute function public.set_updated_at();

-- 3. Digital Cards
create table if not exists public.digital_cards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  profile_id uuid not null references public.customer_profiles (id) on delete cascade,
  design_id uuid not null references public.card_designs (id) on delete restrict,
  slug text not null unique
    check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  title text not null default 'My Digital Card',
  is_published boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_digital_cards_user_id
  on public.digital_cards (user_id);

create index if not exists idx_digital_cards_profile_id
  on public.digital_cards (profile_id);

create index if not exists idx_digital_cards_public_lookup
  on public.digital_cards (slug)
  where is_published = true and is_active = true;

create trigger set_digital_cards_updated_at
  before update on public.digital_cards
  for each row
  execute function public.set_updated_at();

-- 4. Card Social Links
create table if not exists public.card_social_links (
  id uuid primary key default gen_random_uuid(),
  card_id uuid not null references public.digital_cards (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  platform text not null
    check (platform in ('instagram', 'facebook', 'linkedin', 'youtube')),
  url text not null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (card_id, platform)
);

create index if not exists idx_card_social_links_card_id
  on public.card_social_links (card_id);

create index if not exists idx_card_social_links_user_id
  on public.card_social_links (user_id);

create trigger set_card_social_links_updated_at
  before update on public.card_social_links
  for each row
  execute function public.set_updated_at();
