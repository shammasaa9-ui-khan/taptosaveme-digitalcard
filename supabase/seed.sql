-- TapToSaveMe Digital Card - Seed Script (Phase 2)
-- Seeds the five card design templates idempotently.
-- Do not insert fake customer or card records.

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
on conflict (slug) do update
set
  name = excluded.name,
  description = excluded.description,
  is_active = excluded.is_active,
  sort_order = excluded.sort_order;
