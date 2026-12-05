# YHMS: Alhifzul Qawiyy Hifz Management System

**Yalerima Technologies Limited.** One repository holds the whole system: the school app, its API, the database,
the separate maintenance console, and the documentation.

## Layout

| Folder / file | What it is |
| --- | --- |
| `src/` | **HMS web app** (Next.js, English and Arabic). Pages in `src/app/[locale]`, UI in `src/components`, Qur'an helpers in `src/lib`. |
| `messages/` | Translation files (`en.json`, `ar.json`). |
| `public/` | Official YHMS logo and static assets. |
| `supabase/functions/api/` | **HMS API** as one Supabase Edge Function: 29 routes, school/role guards, router and tests. Holds the privileged database key server-side only. |
| `database/` | SQL migrations. `021` to `025` are **not applied** to production; apply only with the owner's approval. |
| `maintenance/` | **HIFZ-MAINTENANCE**: separate, MFA-protected control console (own login, roles, audit log, releases, incidents, backups, app version policy). Not part of the static site. |
| `firebase.json`, `.firebaserc` | Free Firebase Hosting (Spark) config for `yalerima-yhms.web.app`. |
| `.github/workflows/deploy-hms.yml` | Test, build and (when enabled) deploy. |
| `scripts/` | Developer tooling: route-guard check, edge route generator, dev setup. |
| `tests/` | HMS unit tests. |
| `docs/` | `FREE-DEPLOYMENT.md` and other guides. |
| Root `*.md` | `PROJECT_CONTEXT`, `ARCHITECTURE`, `SECURITY`, `DATABASE_DOCUMENTATION`, `DEVELOPMENT_ROADMAP`, `CHANGELOG`. |

## How the pieces connect
Browser (Firebase Hosting, static) -> sends the user's Supabase token -> Edge Function `api` -> Supabase (Postgres, Auth, RLS).
HIFZ-MAINTENANCE reads and manages the same Supabase project through its own server, with its own `maint_*` tables.

## Commands
```bash
npm install
npm run test:guards      # every API route is guarded
npm run test:edge        # router, CORS and import checks for the Edge Function
npm run build            # static export to out/
cd maintenance && npm install && npm test
```
Never commit `.env.local` or any key. The only key in this repo is the Supabase *publishable* key, which is public by design.
