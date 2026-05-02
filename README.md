# CivilOS Vehicles

This is a lean full-stack `Next.js 14` + `Supabase` implementation of the CivilOS Developer test task. It includes email/password authentication, row-level security on PostgreSQL, REST APIs for vehicle CRUD, and realtime list updates on `/vehicles`.

## Stack

- `Next.js 14` App Router with TypeScript
- `Supabase Auth` for signup/login
- `Supabase Postgres` with RLS policies
- `Supabase Realtime` for no-refresh vehicle updates
- `Vercel`-ready deployment setup

## Local setup

1. Install dependencies:

```bash
npm install
```

2. Copy `.env.example` to `.env.local` and fill in:

```bash
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

3. In Supabase SQL Editor, run [`supabase/schema.sql`](./supabase/schema.sql).

4. In Supabase Auth settings:
   - enable Email auth
   - add `http://localhost:3000/auth/callback` and your deployed `/auth/callback` URL as redirect URLs
   - optionally disable email confirmation for the fastest reviewer flow, or keep it enabled and confirm through the callback route

5. Start the app:

```bash
npm run dev
```

## Required pages and APIs

- `/login`
- `/signup`
- `/vehicles`
- `GET /api/vehicles`
- `POST /api/vehicles`
- `GET /api/vehicles/:id`
- `PATCH /api/vehicles/:id`
- `DELETE /api/vehicles/:id`

## Database and row-level security

`public.vehicles` stores:

- `id uuid primary key`
- `rego text`
- `country text check ('AU' | 'NZ')`
- `owner_id uuid references auth.users(id)`
- `created_at timestamptz`

RLS is enforced in PostgreSQL, not just in the UI:

- `select` only where `owner_id = auth.uid()`
- `insert` only with `owner_id = auth.uid()`
- `update` only where `owner_id = auth.uid()`
- `delete` only where `owner_id = auth.uid()`

The API layer also scopes every query to the signed-in user, so authorization is enforced twice: once in application code for clarity, and once in the database for safety.

## Realtime approach

The `/vehicles` screen subscribes to Supabase Postgres changes on `public.vehicles`, filtered by the current `owner_id`. Any insert, update, or delete triggers a client refresh of the list without a full page reload. This keeps the implementation simple, works cleanly with Supabase, and demonstrates a real server-driven update path rather than a frontend-only optimistic trick.

## What I would do with more time

I would add automated integration tests around auth, API authorization, and the RLS assumptions so the most important security guarantees are continuously verified. The current implementation keeps the server logic compact, but a production version should have Playwright coverage for login flows and API tests that exercise cross-user access attempts end to end.

I would also improve the product finish around error states, loading transitions, and environment automation. That includes a more polished edit/delete experience, stronger empty/error states, and a repeatable deployment workflow with a seeded demo project, CI checks, and better observability for auth and realtime failures once the app is live on Vercel.
