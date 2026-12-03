-- Phase 3 Final Security Cleanup:
-- Set an explicit, immutable search_path on public.set_updated_at()
-- without dropping or recreating any dependent triggers.

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = pg_catalog, pg_temp
as $$
begin
  new.updated_at = pg_catalog.now();
  return new;
end;
$$;
