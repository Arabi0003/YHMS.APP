# HIFZ-MAINTENANCE
Control and maintenance platform for the Yalerima Hifz Management System.
**Yalerima Technologies Limited** - © all rights reserved.

Separate Next.js app (port 3100) with its own staff identities, MFA, sessions and audit trail. It shares only the Supabase
project with the HMS; school users can never sign in here.

## Run locally (Cortex Terminal)
```bash
cd ~/YHMS.APP/maintenance
cp .env.example .env.local          # fill NEXT_PUBLIC_SUPABASE_URL, key, SUPABASE_SECRET_KEY, MAINT_ENC_KEY (openssl rand -base64 32)
npm install
npm test                            # unit tests
npm run typecheck && npm run build
set -a; . ./.env.local; set +a
npm run enroll-owner                # creates the owner, shows QR/manual key, confirms your 6-digit code, prints recovery codes once
npm run dev                         # http://localhost:3100
```
Apply migrations 021-024 to a **staging** database first (`database/`), review them, then production with approval.

## Palette
Electric Blue, Electric Green and White; logo = the official Yalerima Hifz Management System logo.
