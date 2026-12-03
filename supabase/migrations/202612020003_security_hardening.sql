-- Phase 2 Security Hardening:
-- 1. Prevent customers from escalating package_tier via direct PostgREST inserts/updates.
-- 2. Prevent customers from tampering with admin-controlled digital_cards.is_active.
-- 3. Tighten profile-photos storage object path depth to strictly <user_id>/<filename>.

create or replace function public.protect_customer_package_tier()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  claim_tier text := coalesce(auth.jwt() -> 'app_metadata' ->> 'package_tier', 'core');
begin
  if auth.role() = 'authenticated' then
    if tg_op = 'INSERT' then
      if claim_tier in ('core', 'core-plus', 'core-pro', 'select') then
        new.package_tier := claim_tier;
      else
        new.package_tier := 'core';
      end if;
    elsif tg_op = 'UPDATE' and new.package_tier is distinct from old.package_tier then
      raise exception 'Customers cannot modify package_tier directly.'
        using errcode = '42501';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists enforce_customer_package_tier on public.customer_profiles;
create trigger enforce_customer_package_tier
  before insert or update on public.customer_profiles
  for each row
  execute function public.protect_customer_package_tier();

create or replace function public.protect_digital_card_active_flag()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.role() = 'authenticated' then
    if tg_op = 'INSERT' then
      new.is_active := true;
    elsif tg_op = 'UPDATE' and new.is_active is distinct from old.is_active then
      raise exception 'Customers cannot modify card active status directly.'
        using errcode = '42501';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists enforce_digital_card_active_flag on public.digital_cards;
create trigger enforce_digital_card_active_flag
  before insert or update on public.digital_cards
  for each row
  execute function public.protect_digital_card_active_flag();

drop policy if exists "Customers can upload own profile photos" on storage.objects;
create policy "Customers can upload own profile photos"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'profile-photos'
    and array_length(storage.foldername(name), 1) = 1
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Customers can update own profile photos" on storage.objects;
create policy "Customers can update own profile photos"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'profile-photos'
    and array_length(storage.foldername(name), 1) = 1
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'profile-photos'
    and array_length(storage.foldername(name), 1) = 1
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Customers can delete own profile photos" on storage.objects;
create policy "Customers can delete own profile photos"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'profile-photos'
    and array_length(storage.foldername(name), 1) = 1
    and (storage.foldername(name))[1] = auth.uid()::text
  );
