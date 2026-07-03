# Chitra Cars — Attendance

Internal attendance-management web app for Chitra Cars. React + Vite + TypeScript +
Tailwind on the frontend; **Supabase** (Postgres + Auth + RLS) as the backend.

See `CLAUDE.md` for the how, `prd.md` for the what, `DESIGN.md` for the UI system.

## Setup

```bash
npm install
cp .env.example .env.local   # then paste your anon key (already done in dev)
npm run dev
```

Environment (`.env.local`, gitignored):

- `VITE_SUPABASE_URL` — `https://zpowfnliwolihqabause.supabase.co`
- `VITE_SUPABASE_ANON_KEY` — the **anon / public** key from Dashboard → Project
  Settings → API. Never put the `service_role` key here.

## Commands

```bash
npm run dev         # dev server
npm run build       # production build
npm run typecheck   # tsc --noEmit
npm run lint        # oxlint
```

## Backend (Supabase)

All DB access goes through `src/data/` (`supabase.ts` is the only `createClient`).
The schema + RLS live in `supabase/migrations/` and are the source of truth — no
dashboard-only changes.

### Apply migrations

```bash
npx supabase login
npx supabase link --project-ref zpowfnliwolihqabause
npx supabase db push
```

(Or paste each file in `supabase/migrations/` into the Dashboard SQL editor in
filename order.)

### Regenerate TS types after a schema change

```bash
npx supabase gen types typescript --project-id zpowfnliwolihqabause > src/types/database.types.ts
```

(`src/types/database.types.ts` is generated from the live schema. Regenerate it after
any migration so the data layer stays in sync.)

A manager account is already seeded for testing: **lakshit0056+owner@gmail.com** /
**ChitraOwner#2026**. Change or remove it before real use.

### Bootstrapping the first manager

RLS lets only managers write the employee roster, so the very first manager must be
seeded manually:

1. Create the user in Dashboard → Authentication → Users (email + password).
2. In the SQL editor, insert their employee row with the manager role:

   ```sql
   insert into employees (auth_user_id, name, role)
   values ('<auth-user-uuid>', 'Owner Name', 'manager');
   ```

After that, the manager can add employees through the app.

## Security model (non-negotiable)

- RLS on every table; role lives in the DB, not client state.
- Employees can never update/delete attendance history (no such policy exists).
- Server sets check-in time (`now()` in a trigger) — client timestamps are ignored.
- Every manager correction and leave decision writes an `audit_log` row via trigger.
