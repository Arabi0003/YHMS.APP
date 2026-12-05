# Yalerima Technologies Limited: free deployment plan (Firebase Spark + Supabase free)

Public URL: https://yalerima-yhms.web.app (Firebase project `yalerima-yhms`, Spark plan, no billing).

## Architecture
- **Frontend (HMS):** Next.js static export (`out/`) on Firebase Hosting. No server, no middleware.
- **API:** all 29 former Next.js API routes run as ONE Supabase Edge Function, `api` (`supabase/functions/api`).
  The browser calls it with `Authorization: Bearer <Supabase access token>`; every handler re-verifies the token
  with Supabase Auth and applies the same school/role guards as before. The service-role key exists only inside the function runtime.
- **Database/Auth:** existing Supabase project (RLS unchanged by this work).
- **CI/CD:** `.github/workflows/deploy-hms.yml` runs tests, builds on Linux, and deploys only when the repo variable `DEPLOY_ENABLED=true`.

## Honest status
Tested here: router/CORS/bearer parsing, Deno-style import resolution, route guard check, URL mapping (12 tests).
NOT yet verified: Deno runtime start-up, `next build` static export, `tsc`, browser login against the live function, Firebase deploy.
First CI run is the real test; expect to fix small issues.

## One-time owner steps (no cost, no card)
1. Firebase service account for GitHub: `firebase init hosting:github` (choose repo `Arabi0003/YHMS.APP`, skip the workflow it offers to write)
   or create a key in Google Cloud for `yalerima-yhms` and save it as repo secret `FIREBASE_SERVICE_ACCOUNT_YALERIMA_YHMS`.
2. Supabase access token (Account > Access Tokens) saved as repo secret `SUPABASE_ACCESS_TOKEN`.
3. Optional Edge Function secret: `supabase secrets set ALLOWED_ORIGINS=https://yalerima-yhms.web.app --project-ref xbyalyffaebgxrsotdru`.
4. Set repo variable `DEPLOY_ENABLED` = `true` (Settings > Secrets and variables > Actions > Variables).
Free-tier limits apply (Supabase Edge Functions 500k calls/month; Firebase Hosting 10 GB storage / 360 MB per day transfer).

## HIFZ-MAINTENANCE (separate)
Not hosted publicly on static hosting. It uses server-side secrets, cookie sessions and scrypt, so it needs a server.
Free, realistic options in order: (1) run privately on the owner's computer (`npm run dev` on 127.0.0.1) - most secure, zero cost;
(2) a free Node host that allows commercial use (e.g. Netlify) once its production build passes and migrations 022-025 are approved;
(3) later port its API to a second Edge Function. Do not expose it before the owner login is tested.
