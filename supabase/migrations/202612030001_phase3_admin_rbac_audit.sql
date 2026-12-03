-- Phase 3: Super Admin, Admin & Staff Management System (RBAC, Packages, Customer Suspension, Audit Logs)

-- ============================================================================
-- 1. Non-exposed private schema for RBAC helper functions & auth triggers
-- ============================================================================
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated, anon;

-- ============================================================================
-- 2. Staff Members table (authoritative DB store for staff roles & status)
-- ============================================================================
create table if not exists public.staff_members (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users (id) on delete cascade,
  email text not null,
  full_name text not null default '',
  role text not null
    check (
      role in (
        'super_admin',
        'admin',
        'main_executive',
        'sales_manager',
        'employee',
        'creators'
      )
    ),
  is_active boolean not null default true,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_staff_members_role_active
  on public.staff_members (role, is_active);

create index if not exists idx_staff_members_email_lower
  on public.staff_members (lower(email));

drop trigger if exists set_staff_members_updated_at on public.staff_members;
create trigger set_staff_members_updated_at
  before update on public.staff_members
  for each row
  execute function public.set_updated_at();

-- ============================================================================
-- 3. Private RBAC helper functions (never exposed via PostgREST)
-- ============================================================================
create or replace function private.current_user_role()
returns text
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  uid uuid := auth.uid();
  staff_role text;
  staff_active boolean;
  jwt_role text;
begin
  if uid is null then
    return 'anon';
  end if;

  select sm.role, sm.is_active
  into staff_role, staff_active
  from public.staff_members sm
  where sm.user_id = uid
  limit 1;

  if found then
    if staff_active is true then
      return staff_role;
    else
      return 'customer';
    end if;
  end if;

  jwt_role := auth.jwt() -> 'app_metadata' ->> 'role';
  if jwt_role in (
    'super_admin',
    'admin',
    'main_executive',
    'sales_manager',
    'employee',
    'creators'
  ) then
    return jwt_role;
  end if;

  return 'customer';
end;
$$;

create or replace function private.is_staff_role()
returns boolean
language sql
stable
security definer
set search_path = private, pg_temp
as $$
  select private.current_user_role() in (
    'super_admin',
    'admin',
    'main_executive',
    'sales_manager',
    'employee',
    'creators'
  );
$$;

create or replace function private.has_staff_permission(required_permission text)
returns boolean
language plpgsql
stable
security definer
set search_path = private, pg_temp
as $$
declare
  v_role text := private.current_user_role();
begin
  if v_role = 'super_admin' then
    return true;
  end if;

  if v_role in ('admin', 'main_executive') then
    return required_permission in (
      'admin:dashboard',
      'customers:view',
      'customers:manage_status',
      'cards:view',
      'cards:publish',
      'cards:manage_status'
    );
  end if;

  if v_role = 'sales_manager' then
    return required_permission in (
      'admin:dashboard',
      'customers:view',
      'cards:view',
      'packages:view'
    );
  end if;

  if v_role = 'employee' then
    return required_permission in (
      'admin:dashboard',
      'customers:view',
      'cards:view'
    );
  end if;

  if v_role = 'creators' then
    return required_permission in (
      'admin:dashboard',
      'cards:view',
      'cards:publish'
    );
  end if;

  return false;
end;
$$;

revoke all on function private.current_user_role() from public;
revoke all on function private.is_staff_role() from public;
revoke all on function private.has_staff_permission(text) from public;
grant execute on function private.current_user_role() to authenticated, anon;
grant execute on function private.is_staff_role() to authenticated, anon;
grant execute on function private.has_staff_permission(text) to authenticated, anon;

-- Prevent a Super Admin from demoting, deactivating, or deleting themselves
create or replace function private.prevent_self_super_admin_lockout()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if tg_op = 'DELETE' then
    if old.user_id = auth.uid() and old.role = 'super_admin' then
      raise exception 'Super Admin cannot delete their own staff record.'
        using errcode = '42501';
    end if;
    return old;
  end if;

  if tg_op = 'UPDATE' then
    if old.user_id = auth.uid() and old.role = 'super_admin' then
      if new.role <> 'super_admin' or new.is_active is false then
        raise exception 'Super Admin cannot demote or deactivate themselves.'
          using errcode = '42501';
      end if;
    end if;
    return new;
  end if;

  return new;
end;
$$;

drop trigger if exists guard_self_super_admin_staff on public.staff_members;
create trigger guard_self_super_admin_staff
  before update or delete on public.staff_members
  for each row
  execute function private.prevent_self_super_admin_lockout();

-- RLS on staff_members
grant select, insert, update, delete on table public.staff_members to authenticated;
grant all on table public.staff_members to service_role;
alter table public.staff_members enable row level security;

drop policy if exists "Staff can view own staff record" on public.staff_members;
create policy "Staff can view own staff record"
  on public.staff_members
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Super Admin can view all staff members" on public.staff_members;
create policy "Super Admin can view all staff members"
  on public.staff_members
  for select
  to authenticated
  using (private.current_user_role() = 'super_admin');

drop policy if exists "Super Admin can insert staff members" on public.staff_members;
create policy "Super Admin can insert staff members"
  on public.staff_members
  for insert
  to authenticated
  with check (private.current_user_role() = 'super_admin');

drop policy if exists "Super Admin can update staff members" on public.staff_members;
create policy "Super Admin can update staff members"
  on public.staff_members
  for update
  to authenticated
  using (private.current_user_role() = 'super_admin')
  with check (private.current_user_role() = 'super_admin');

drop policy if exists "Super Admin can delete staff members" on public.staff_members;
create policy "Super Admin can delete staff members"
  on public.staff_members
  for delete
  to authenticated
  using (private.current_user_role() = 'super_admin');

-- ============================================================================
-- 4. Customer suspension support & profile schema updates
-- ============================================================================
alter table public.customer_profiles
  add column if not exists is_active boolean not null default true,
  add column if not exists suspended_at timestamptz;

create index if not exists idx_customer_profiles_status_tier_created
  on public.customer_profiles (is_active, package_tier, created_at desc);

-- ============================================================================
-- 5. Package Configs table (centrally configurable, invariant-enforced)
-- ============================================================================
create table if not exists public.package_configs (
  package_id text primary key
    check (package_id in ('core', 'core-plus', 'core-pro', 'select')),
  name text not null,
  tagline text not null,
  allow_customer_dashboard boolean not null,
  max_cards integer not null check (max_cards >= 1 and max_cards <= 100),
  allowed_designs text[] not null,
  allow_qr_download boolean not null default true,
  allow_social_links boolean not null default true,
  allow_custom_slug boolean not null default true,
  updated_at timestamptz not null default timezone('utc', now()),
  constraint enforce_dashboard_package_rule check (
    (package_id in ('core', 'core-plus') and allow_customer_dashboard = false)
    or
    (package_id in ('core-pro', 'select') and allow_customer_dashboard = true)
  )
);

drop trigger if exists set_package_configs_updated_at on public.package_configs;
create trigger set_package_configs_updated_at
  before update on public.package_configs
  for each row
  execute function public.set_updated_at();

insert into public.package_configs (
  package_id,
  name,
  tagline,
  allow_customer_dashboard,
  max_cards,
  allowed_designs,
  allow_qr_download,
  allow_social_links,
  allow_custom_slug
)
values
  (
    'core',
    'Core',
    'Essential NFC and digital profile foundation.',
    false,
    1,
    array['signature-violet', 'minimal-white', 'executive-slate', 'glass-prism', 'royal-gradient'],
    true,
    true,
    true
  ),
  (
    'core-plus',
    'Core Plus',
    'Expanded profile customization for active professionals.',
    false,
    3,
    array['signature-violet', 'minimal-white', 'executive-slate', 'glass-prism', 'royal-gradient'],
    true,
    true,
    true
  ),
  (
    'core-pro',
    'Core Pro',
    'Advanced branding and lead capture capabilities.',
    true,
    5,
    array['signature-violet', 'minimal-white', 'executive-slate', 'glass-prism', 'royal-gradient'],
    true,
    true,
    true
  ),
  (
    'select',
    'Select',
    'Tailored digital card experience for teams and executives.',
    true,
    10,
    array['signature-violet', 'minimal-white', 'executive-slate', 'glass-prism', 'royal-gradient'],
    true,
    true,
    true
  )
on conflict (package_id) do nothing;

grant select, update on table public.package_configs to authenticated;
grant all on table public.package_configs to service_role;
alter table public.package_configs enable row level security;

drop policy if exists "Authenticated users can view package configs" on public.package_configs;
create policy "Authenticated users can view package configs"
  on public.package_configs
  for select
  to authenticated
  using (true);

drop policy if exists "Super Admin can update package configs" on public.package_configs;
create policy "Super Admin can update package configs"
  on public.package_configs
  for update
  to authenticated
  using (private.current_user_role() = 'super_admin')
  with check (private.current_user_role() = 'super_admin');

-- ============================================================================
-- 6. Admin Audit Logs table (immutable log of administrative actions)
-- ============================================================================
create table if not exists public.admin_audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid not null references auth.users (id) on delete cascade,
  actor_email text not null,
  actor_role text not null,
  action text not null,
  target_type text not null,
  target_id text not null,
  target_label text not null default '',
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_admin_audit_logs_created_at
  on public.admin_audit_logs (created_at desc);

create index if not exists idx_admin_audit_logs_actor_created
  on public.admin_audit_logs (actor_user_id, created_at desc);

grant select, insert on table public.admin_audit_logs to authenticated;
grant all on table public.admin_audit_logs to service_role;
alter table public.admin_audit_logs enable row level security;

drop policy if exists "Super Admin can view audit logs" on public.admin_audit_logs;
create policy "Super Admin can view audit logs"
  on public.admin_audit_logs
  for select
  to authenticated
  using (private.has_staff_permission('audit:view'));

drop policy if exists "Staff can insert own audit logs" on public.admin_audit_logs;
create policy "Staff can insert own audit logs"
  on public.admin_audit_logs
  for insert
  to authenticated
  with check (
    private.is_staff_role()
    and (select auth.uid()) = actor_user_id
  );

-- ============================================================================
-- 7. Update hardening triggers to enforce staff permissions cleanly
-- ============================================================================
create or replace function public.protect_customer_package_tier()
returns trigger
language plpgsql
security definer
set search_path = public, private, pg_temp
as $$
declare
  claim_tier text := coalesce(auth.jwt() -> 'app_metadata' ->> 'package_tier', 'core');
  uid uuid := auth.uid();
begin
  if uid is not null then
    if tg_op = 'INSERT' then
      if not private.has_staff_permission('customers:manage_package') then
        if claim_tier in ('core', 'core-plus', 'core-pro', 'select') then
          new.package_tier := claim_tier;
        else
          new.package_tier := 'core';
        end if;
      end if;

      if not private.has_staff_permission('customers:manage_status') then
        new.is_active := true;
        new.suspended_at := null;
      end if;
    elsif tg_op = 'UPDATE' then
      if new.package_tier is distinct from old.package_tier
         and not private.has_staff_permission('customers:manage_package') then
        raise exception 'Only Super Admin can modify customer package_tier.'
          using errcode = '42501';
      end if;

      if (new.is_active is distinct from old.is_active or new.suspended_at is distinct from old.suspended_at)
         and not private.has_staff_permission('customers:manage_status') then
        raise exception 'Only authorized staff can change customer active status.'
          using errcode = '42501';
      end if;
    end if;
  end if;

  return new;
end;
$$;

create or replace function public.protect_digital_card_active_flag()
returns trigger
language plpgsql
security definer
set search_path = public, private, pg_temp
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is not null then
    if tg_op = 'INSERT' then
      if not private.has_staff_permission('cards:manage_status') then
        new.is_active := true;
      end if;
    elsif tg_op = 'UPDATE' then
      if new.is_active is distinct from old.is_active
         and not private.has_staff_permission('cards:manage_status') then
        raise exception 'Only authorized staff can modify card active status.'
          using errcode = '42501';
      end if;

      if new.is_published is distinct from old.is_published
         and new.user_id <> uid
         and not private.has_staff_permission('cards:publish') then
        raise exception 'Only authorized staff or the card owner can change publish status.'
          using errcode = '42501';
      end if;
    end if;
  end if;

  return new;
end;
$$;

revoke execute on function public.protect_customer_package_tier() from public, anon, authenticated;
revoke execute on function public.protect_digital_card_active_flag() from public, anon, authenticated;

-- ============================================================================
-- 8. Staff/Admin RLS policies on Phase 2 tables + customer suspension guard
-- ============================================================================
drop policy if exists "Customers can update own profile" on public.customer_profiles;
create policy "Customers can update own profile"
  on public.customer_profiles
  for update
  to authenticated
  using ((select auth.uid()) = user_id and is_active = true)
  with check ((select auth.uid()) = user_id and is_active = true);

drop policy if exists "Staff with permission can view customer profiles" on public.customer_profiles;
create policy "Staff with permission can view customer profiles"
  on public.customer_profiles
  for select
  to authenticated
  using (private.has_staff_permission('customers:view'));

drop policy if exists "Authorized staff can update customer profiles" on public.customer_profiles;
create policy "Authorized staff can update customer profiles"
  on public.customer_profiles
  for update
  to authenticated
  using (
    private.has_staff_permission('customers:manage_status')
    or private.has_staff_permission('customers:manage_package')
  )
  with check (
    private.has_staff_permission('customers:manage_status')
    or private.has_staff_permission('customers:manage_package')
  );

drop policy if exists "Customers can insert own digital cards" on public.digital_cards;
create policy "Customers can insert own digital cards"
  on public.digital_cards
  for insert
  to authenticated
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1
      from public.customer_profiles cp
      where cp.id = digital_cards.profile_id
        and cp.user_id = (select auth.uid())
        and cp.is_active = true
    )
  );

drop policy if exists "Customers can update own digital cards" on public.digital_cards;
create policy "Customers can update own digital cards"
  on public.digital_cards
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1
      from public.customer_profiles cp
      where cp.id = digital_cards.profile_id
        and cp.user_id = (select auth.uid())
        and cp.is_active = true
    )
  );

drop policy if exists "Staff with permission can view digital cards" on public.digital_cards;
create policy "Staff with permission can view digital cards"
  on public.digital_cards
  for select
  to authenticated
  using (private.has_staff_permission('cards:view'));

drop policy if exists "Authorized staff can update digital cards" on public.digital_cards;
create policy "Authorized staff can update digital cards"
  on public.digital_cards
  for update
  to authenticated
  using (
    private.has_staff_permission('cards:publish')
    or private.has_staff_permission('cards:manage_status')
  )
  with check (
    private.has_staff_permission('cards:publish')
    or private.has_staff_permission('cards:manage_status')
  );

drop policy if exists "Staff with permission can view card social links" on public.card_social_links;
create policy "Staff with permission can view card social links"
  on public.card_social_links
  for select
  to authenticated
  using (private.has_staff_permission('cards:view'));

drop policy if exists "Staff can view all card designs" on public.card_designs;
create policy "Staff can view all card designs"
  on public.card_designs
  for select
  to authenticated
  using (private.is_staff_role());

-- ============================================================================
-- 9. Auto-provision customer_profiles on new auth.users signup + backfill
-- ============================================================================
create or replace function private.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  app_role text := coalesce(new.raw_app_meta_data ->> 'role', 'customer');
  tier text := coalesce(new.raw_app_meta_data ->> 'package_tier', 'core');
begin
  if app_role <> 'customer' then
    return new;
  end if;

  if tier not in ('core', 'core-plus', 'core-pro', 'select') then
    tier := 'core';
  end if;

  insert into public.customer_profiles (
    user_id,
    package_tier,
    full_name,
    email,
    is_active,
    created_at
  )
  values (
    new.id,
    tier,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    coalesce(new.email, ''),
    true,
    coalesce(new.created_at, timezone('utc', now()))
  )
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created_profile on auth.users;
create trigger on_auth_user_created_profile
  after insert on auth.users
  for each row
  execute function private.handle_new_auth_user();

insert into public.customer_profiles (
  user_id,
  package_tier,
  full_name,
  email,
  is_active,
  created_at
)
select
  u.id,
  case
    when (u.raw_app_meta_data ->> 'package_tier') in ('core', 'core-plus', 'core-pro', 'select')
      then (u.raw_app_meta_data ->> 'package_tier')
    else 'core'
  end,
  coalesce(u.raw_user_meta_data ->> 'full_name', ''),
  coalesce(u.email, ''),
  true,
  coalesce(u.created_at, timezone('utc', now()))
from auth.users u
where coalesce(u.raw_app_meta_data ->> 'role', 'customer') = 'customer'
  and not exists (
    select 1 from public.staff_members sm where sm.user_id = u.id
  )
on conflict (user_id) do nothing;
