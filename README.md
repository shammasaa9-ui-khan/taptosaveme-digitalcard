# TapToSaveMe Digital Card

Phase 1 architectural foundation for the **TapToSaveMe Digital Card** platform — an NFC and digital business card application built with Next.js App Router, TypeScript, Tailwind CSS, and Supabase.

## Technology Stack

- **Framework**: Next.js 16 (App Router, Turbopack)
- **Language**: TypeScript
- **Styling**: Tailwind CSS v4
- **Backend / Auth / Storage**: Supabase (`@supabase/supabase-js`, `@supabase/ssr`)
- **Icons**: Lucide React (`lucide-react`)

## Project Structure

- `src/app/` – Application routes, layouts, route groups, and API handlers
  - `(marketing)/` – Public pages (`/`, `/about`, `/features`, `/contact`)
  - `(auth)/` – Authentication pages (`/login`, `/register`, `/forgot-password`, `/callback`)
  - `dashboard/` – Customer portal (`/dashboard`, `/dashboard/profile`, `/dashboard/my-card`, `/dashboard/contacts`, `/dashboard/settings`)
  - `card/[slug]/` – Public NFC / digital card profile route
  - `admin/` – Admin portal (`/admin`, `/admin/customers`, `/admin/digital-cards`)
  - `super-admin/` – Super Admin portal (`/super-admin`, `/super-admin/customers`, `/super-admin/digital-cards`, `/super-admin/packages`, `/super-admin/orders`, `/super-admin/staff`, `/super-admin/settings`)
  - `api/webhooks/` – Placeholder endpoint for future E-commerce integrations
- `src/components/` – Reusable UI primitives (`ui/`), shared layouts (`layout/`), domain placeholders (`marketing/`, `auth/`, `dashboard/`, `digital-card/`, `admin/`), and shared utilities (`shared/`)
- `src/features/` – Feature-based domain modules (`authentication`, `customers`, `digital-cards`, `packages`, `contacts`, `staff`, `integrations`)
- `src/lib/` – Supabase browser/server/proxy clients, server-side auth guards, RBAC & package permission contracts, validations, and utilities
- `src/hooks/` – Client React hooks
- `src/types/` – Shared TypeScript types
- `src/config/` – Site metadata, environment helpers, and portal navigation configuration
- `src/constants/` – Role constants, route paths, 5 card design identifiers, and 4 package tier identifiers (`Core`, `Core Plus`, `Core Pro`, `Select`)
- `src/proxy.ts` – Next.js 16 request proxy (replacement for deprecated `middleware.ts`) refreshing Supabase sessions and protecting portal routes
- `public/` – Static assets (`images/`, `fonts/`, `favicon.ico`)
- `supabase/` – Database migrations directory, seed placeholder, and Supabase notes
- `tests/` – Automated `unit/` and `integration/` test directories

## Security & Architecture Rules

- **Server Components by default**; `"use client"` is used only for interactive navigation and UI state.
- **Server-side RBAC**: Customer, Admin, and Super Admin layouts enforce authentication and role verification on the server via `requireRole()` in `src/lib/auth/guards.ts`, backed by `src/proxy.ts`.
- **Role Isolation**: Customer permissions (`customer`) and administrator permissions (`admin`, `super_admin`) are strictly separated.
- **Credential Hygiene**: `SUPABASE_SERVICE_ROLE_KEY` is restricted strictly to server-only helpers (`createSupabaseAdminClient` in `src/lib/supabase/server.ts`) and never exposed to client bundles.

## Environment Setup

1. Copy `.env.example` to `.env.local`:
   ```bash
   cp .env.example .env.local
   ```
2. Populate `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY`.
3. Install dependencies and start the development server:
   ```bash
   npm install
   npm run dev
   ```

## Validation Commands

```bash
npx next typegen && npx tsc --noEmit
npm run lint
npm run build
```

> **Note**: Package permissions, Supabase SQL migrations, customer dashboards, the Digital Card Generator, and E-commerce webhook processing are intentionally deferred beyond Phase 1.
