> Yalerima Technologies Limited - Yalerima Hifz Management System (YHMS) and HIFZ-MAINTENANCE

# YHMS — Project Context & Development Record

**Last Updated:** Audit Log Module & API Instrumentation Complete  
**Repository:** `https://github.com/Arabi0003/alhifz.git` (`main` branch)

---

## 1. Technical Architecture & Tech Stack

- **Framework:** Next.js 16.4.3 (App Router) with `next-intl` bilingual support (EN / AR RTL)
- **Database & Auth:** Supabase PostgreSQL with RLS, Server-side Admin Client, Cookie Auth (`requireSuperAdmin`)
- **Realtime:** Supabase Realtime enabled on `audit_logs`
- **UI & Styling:** Tailwind CSS, Glassmorphism design system, Lucide React icons, Skeleton Loaders
- **Build & Deploy:** Next.js `--webpack` target deployed to Vercel

---

## 2. Completed Modules & Database Schema

### A. Attendance Management Module
- **DB Table:** `public.attendance_records` (Migration `010_attendance.sql`)
- **API Routes:** `/api/admin/attendance` (GET, POST batch upsert, PATCH), `/api/admin/attendance/stats`
- **Component:** `src/components/admin/AttendanceManagement.tsx`
- **Audit Instrumented:** Yes — batch attendance entries & single updates logged

### B. Support Requests Module
- **DB Tables:** `public.support_requests`, `public.support_messages` (Migration `011_support_requests.sql`)
- **API Route:** `/api/admin/support` (GET with filter, POST create request, PATCH respond/status change)
- **Component:** `src/components/admin/SupportManagement.tsx`
- **Audit Instrumented:** Yes — ticket creations, status changes, and responses logged

### C. Live Audit Log System
- **DB Table:** `public.audit_logs` (Migration `012_audit_log.sql`) — Immutable activity log (no UPDATE or DELETE policies)
- **Realtime:** Enabled via `ALTER PUBLICATION supabase_realtime ADD TABLE public.audit_logs;`
- **Utility:** `src/lib/audit.ts` (`logAudit()` function with sensitive key sanitization)
- **API Route:** `/api/admin/audit` (GET with pagination, module/action/date/search filtering; POST/PUT/DELETE blocked 405)
- **Component:** `src/components/admin/AuditLogManagement.tsx`
  - **Live Feed View:** Supabase Realtime stream of system events
  - **Search & Filter View:** Search term, module, action, date range, paginated table
  - **Statistics View:** Summary cards, events by module, events by action, top active users
- **Audit Instrumented Routes:** `classes`, `groups`, `attendance`, `support`

---

## 3. Core Admin Dashboard Features

- **Tab Persistence:** Search param sync (`?tab=`) using `useSearchParams()` wrapped in `<Suspense>`
- **Bilingual Support:** Full English and Arabic (RTL) translations for all pages
- **YHMS AI Chatbot:** Knowledge base widget (`src/components/chatbot/YHMSChat.tsx`, `/api/chat`)
- **Auth Fixes:** Router redirect bugs fixed via `@/i18n/navigation`

---

## 4. Development Summary

All 3 admin modules specified in our development target are **100% complete, fully validated, and committed to `alhifz/main`**.
## Module 4: Assignment Management (Hifz & Academic)
- **Status**: Implemented, integrated, and verified in production build (`npm run build`).
- **SQL Migration**: `database/013_assignments.sql`
  - Tables: `assignments`, `assignment_recipients`, `assignment_submissions`, `assignment_assessments`
  - RLS Policies: School isolation via `yhms_can_manage_school(school_id)`, target recipient filtering, student self-service submission access, parent student link read-only access.
- **Qur'an Data Helper**:
  - `src/data/quran-surahs.json`: Metadata for all 114 Surahs (Arabic name, English name, Ayah count, revelation type).
  - `src/lib/quran.ts`: Surah metadata provider & `formatQuranRef` validator.
- **API Routes**:
  - `GET /api/admin/assignments`: Search, filter by category & status, paginated.
  - `POST /api/admin/assignments`: Create assignment & recipients; logged to `audit_logs`.
  - `PATCH /api/admin/assignments`: Update assignment details/status; logged to `audit_logs`.
  - `DELETE /api/admin/assignments`: Delete assignment; logged to `audit_logs`.
  - `GET /api/admin/assignments/submissions`: Review queue for student submissions.
  - `POST /api/admin/assignments/submissions`: Submit student recitation/progress.
  - `PATCH /api/admin/assignments/submissions`: Record teacher assessment & scoring rubric (Memorisation, Fluency, Tajweed, Makharij).
- **UI Component**:
  - `src/components/admin/AssignmentManagement.tsx`: Dashboard stats, interactive assignment creation modal with dynamic Surah/Ayah picker, review queue, assessment rubric modal, EN/AR RTL support, glassmorphism styling.
- **Dashboard Integration**: Wired to `/en/admin?tab=assignments` and `/ar/admin?tab=assignments`.
## Module 5: Helpdesk & Support Request Management
- **Status**: Enhanced, verified, and integrated in production build (`npm run build`).
- **SQL Migration**: `database/014_support_enhancements.sql`
  - Extended categories check constraint: `login_access`, `password_reset`, `student_management`, `teacher_management`, `classes_groups`, `quran_hifz`, `murajaah_revision`, `attendance`, `assignments_submissions`, `recitation_audio`, `parent_portal`, `student_portal`, `notifications`, `reports_results`, `financial_fees`, `technical`, `data_correction`, `feedback`, `general`, `other`.
- **Knowledge Base Data**: `src/data/support-faq.json` (Structured Q&A for common YHMS questions in English & Arabic).
- **API Route**: `src/app/api/admin/support/route.ts`
  - GET: Filter tickets by status, priority, category, search, and date ranges; calculates SLA stats (total, open, in-progress, urgent, resolved).
  - POST: Create ticket with unique reference auto-generator (`SR-YYMMDD-XXXX`) and audit logging.
  - PATCH: Status transitions, priority updates, staff assignment, public replies, and internal staff notes (`is_internal`) with audit logging.
- **UI Component**: `src/components/admin/SupportManagement.tsx`
  - Helpdesk statistics cards, ticket queue with search and filters, ticket workspace modal with public vs internal staff note conversation history, Knowledge Base FAQ tab, EN/AR RTL support, glassmorphism design.
- **Dashboard Integration**: Wired to `/en/admin?tab=support` and `/ar/admin?tab=support`.

---
## Phase 2 Development Record
- **Repo:** destination `Arabi0003/YHMS.APP` (empty at import). This working copy was initialised from the ZIP snapshot
  (tag `baseline-snapshot`); original Git history was unavailable. PROJECT_CONTEXT above names `alhifz.git` as an earlier remote.
- **Step 1 (partial): security.** See SECURITY.md and CHANGELOG.md. Guard in `src/lib/auth/school-guard.ts`; migration 021.
- **Not yet verified:** `npm run build`, lint, runtime behaviour with real accounts, migration 021 on a real database.
- **Docs maintained:** ARCHITECTURE.md, DEVELOPMENT_ROADMAP.md, CHANGELOG.md, SECURITY.md, DATABASE_DOCUMENTATION.md.

- **Step 2 (started):** `maintenance/` app + migration 022 + `scripts/setup-dev.sh`. 10 crypto/TOTP tests pass; everything that needs
  Next/Supabase is unrun. Owner is bootstrapped with `maintenance/scripts/create-owner.ts` (no password in repo).
