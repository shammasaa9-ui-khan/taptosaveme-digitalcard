-- Phase 2 Audit Hardening:
-- 1. Restrict storage.objects SELECT policy on profile-photos so customers can only
--    list/query their own <user_id>/<filename> objects (public URLs still work via public bucket).
-- 2. Ensure the five card_designs records exist idempotently even if seed.sql has not been run manually.

drop policy if exists "Public can view profile photos" on storage.objects;
drop policy if exists "Customers can view own profile photos" on storage.objects;
create policy "Customers can view own profile photos"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'profile-photos'
    and array_length(storage.foldername(name), 1) = 1
    and (storage.foldername(name))[1] = auth.uid()::text
  );

insert into public.card_designs (slug, name, description, is_active, sort_order)
values
  (
    'signature-violet',
    'Signature Violet',
    'Deep royal purple surface with crisp white typography.',
    true,
    1
  ),
  (
    'minimal-white',
    'Minimal White',
    'Clean editorial white card with subtle violet accents.',
    true,
    2
  ),
  (
    'executive-slate',
    'Executive Slate',
    'High-contrast dark profile tailored for leadership.',
    true,
    3
  ),
  (
    'glass-prism',
    'Glass Prism',
    'Layered translucent finish with soft lavender highlights.',
    true,
    4
  ),
  (
    'royal-gradient',
    'Royal Gradient',
    'Vibrant purple gradient crafted for modern creators.',
    true,
    5
  )
on conflict (slug) do nothing;
