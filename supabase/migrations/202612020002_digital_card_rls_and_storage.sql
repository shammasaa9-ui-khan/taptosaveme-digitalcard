-- Phase 2: Row Level Security (RLS) & Profile Photo Storage Policies

alter table public.card_designs enable row level security;
alter table public.customer_profiles enable row level security;
alter table public.digital_cards enable row level security;
alter table public.card_social_links enable row level security;

-- ============================================================================
-- 1. card_designs policies
-- ============================================================================
create policy "Anyone can view active card designs"
  on public.card_designs
  for select
  using (is_active = true);

-- ============================================================================
-- 2. customer_profiles policies
-- ============================================================================
create policy "Customers can view own profile"
  on public.customer_profiles
  for select
  to authenticated
  using (auth.uid() = user_id);

create policy "Public can view profiles of published active cards"
  on public.customer_profiles
  for select
  to anon, authenticated
  using (
    exists (
      select 1
      from public.digital_cards dc
      where dc.profile_id = customer_profiles.id
        and dc.is_published = true
        and dc.is_active = true
    )
  );

create policy "Customers can insert own profile"
  on public.customer_profiles
  for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "Customers can update own profile"
  on public.customer_profiles
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Customers can delete own profile"
  on public.customer_profiles
  for delete
  to authenticated
  using (auth.uid() = user_id);

-- ============================================================================
-- 3. digital_cards policies
-- ============================================================================
create policy "Customers can view own digital cards"
  on public.digital_cards
  for select
  to authenticated
  using (auth.uid() = user_id);

create policy "Public can view published active digital cards"
  on public.digital_cards
  for select
  to anon, authenticated
  using (is_published = true and is_active = true);

create policy "Customers can insert own digital cards"
  on public.digital_cards
  for insert
  to authenticated
  with check (
    auth.uid() = user_id
    and exists (
      select 1
      from public.customer_profiles cp
      where cp.id = digital_cards.profile_id
        and cp.user_id = auth.uid()
    )
  );

create policy "Customers can update own digital cards"
  on public.digital_cards
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and exists (
      select 1
      from public.customer_profiles cp
      where cp.id = digital_cards.profile_id
        and cp.user_id = auth.uid()
    )
  );

create policy "Customers can delete own digital cards"
  on public.digital_cards
  for delete
  to authenticated
  using (auth.uid() = user_id);

-- ============================================================================
-- 4. card_social_links policies
-- ============================================================================
create policy "Customers can view own social links"
  on public.card_social_links
  for select
  to authenticated
  using (auth.uid() = user_id);

create policy "Public can view social links of published active cards"
  on public.card_social_links
  for select
  to anon, authenticated
  using (
    exists (
      select 1
      from public.digital_cards dc
      where dc.id = card_social_links.card_id
        and dc.is_published = true
        and dc.is_active = true
    )
  );

create policy "Customers can insert own social links"
  on public.card_social_links
  for insert
  to authenticated
  with check (
    auth.uid() = user_id
    and exists (
      select 1
      from public.digital_cards dc
      where dc.id = card_social_links.card_id
        and dc.user_id = auth.uid()
    )
  );

create policy "Customers can update own social links"
  on public.card_social_links
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and exists (
      select 1
      from public.digital_cards dc
      where dc.id = card_social_links.card_id
        and dc.user_id = auth.uid()
    )
  );

create policy "Customers can delete own social links"
  on public.card_social_links
  for delete
  to authenticated
  using (auth.uid() = user_id);

-- ============================================================================
-- 5. Profile Photo Storage Bucket & Object Policies
-- ============================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'profile-photos',
  'profile-photos',
  true,
  2097152,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy "Public can view profile photos"
  on storage.objects
  for select
  to public
  using (bucket_id = 'profile-photos');

create policy "Customers can upload own profile photos"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'profile-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Customers can update own profile photos"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'profile-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'profile-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Customers can delete own profile photos"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'profile-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
