# Supabase Architecture – TapToSaveMe Digital Card

This directory holds database migrations and seed scripts for Supabase PostgreSQL, Auth, and Storage.

## Planned Structure (Phase 2+)
- `migrations/` – Ordered SQL migrations for profiles, digital cards, packages, contacts, orders, staff roles, and Row Level Security (RLS) policies.
- `seed.sql` – Idempotent seed script for package definitions and initial configuration (no fake customer records).

## Security Principles
- Enable **Row Level Security (RLS)** on all customer-facing tables.
- Keep `SUPABASE_SERVICE_ROLE_KEY` strictly on the server.
- Enforce strict separation between `customer`, `admin`, and `super_admin` permissions.
