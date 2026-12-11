# SelfMOOC — Operational Handoff (`agent.md`)

## 1. Architecture & File Map
- **Stack:** Next.js 16 (App Router, React 19), TypeScript 5 (strict), Tailwind CSS v4, PostgreSQL (`pg`), MongoDB (`mongodb` + GridFS), `jose` (HS256 JWT), `zod` v4, `socket.io`, Vitest, Playwright.
- **Auth & Access:**
  - `modules/auth/utils/auth.util.ts`: `getJwtSecret()`, `signToken()`, `verifyToken()`.
  - `lib/auth.ts`: `getSessionUser()` (verifies JWT + DB `is_active`/`token_version`), `requireAuth(allowedRoles?)`, `AuthError`.
  - `lib/access.ts`: `isTeacherOfClass`, `canAccessClass`, `isTeacherOfCourse`, `canAccessCourse`, `isParentOfStudent`, `canTeacherChatWithParent`.
  - `lib/rate-limit.ts`, `lib/turnstile.ts`, `lib/audit.ts`: sliding-window rate limiting (Upstash Redis or in-memory), Turnstile verification, and immutable Mongo `security_audit_log`.
- **Dual-DB & Storage:**
  - `lib/db.ts`: lazy `pgPool` proxy + self-healing `getMongoClientPromise()` / `getMongoDb()`.
  - `lib/file-validation.ts` & `lib/storage.ts`: 15 MB limit + magic-byte validation (`validateFileMagicBytes`) and HMAC signed file URLs (`signFileAccessUrl` / `verifyFileAccessSignature`), streamed via `app/api/files/[fileId]/route.ts`.
  - `socket-server.js`: standalone Socket.IO server with JWT handshake auth. Must be hosted on a dedicated persistent Node host (Railway/Fly.io/Render over `wss://`), NOT Vercel Serverless.
- **Modules (`Controller → Service → Model`):**
  - `modules/auth/`, `modules/profile/`, `modules/classes/`, `modules/courses/`, `modules/assignments/` (includes `grading.service.ts` & `exam-session.service.ts`), `modules/announcements/`, `modules/chats/`, `modules/family/`, `modules/notifications/`.
- **Design System (`DESIGN.md` & `app/globals.css`):**
  - **Paper & Chalkboard** tokens (`--bg-canvas: #F7F5F0`, `--brand-primary: #1F5E5B`, `--brand-accent: #D4652A`), `Bricolage_Grotesque` + `Be_Vietnam_Pro` + `JetBrains_Mono`, `lucide-react` icons, `overflow-x: clip`, `:focus-visible`, `prefers-reduced-motion`.

## 2. Common Workflows
- **Add a Server Action:**
  1. Call `const user = await requireAuth([...roles])` from `@/lib/auth`.
  2. Verify ownership/membership via `@/lib/access`.
  3. Validate input with `zod` v4 and return `{ success, message, data }`.
- **Add a DB Migration:**
  1. Add numbered SQL file under `migrations/` (e.g. `003_*.sql`).
  2. Update `scripts/ensure-mongo-indexes.ts` for any new MongoDB query patterns.
- **Add a UI Page:**
  1. Keep `app/**/page.tsx` under 400 lines (extract subcomponents into `./components/`).
  2. Use `ToastProvider` (`useToast`) and `ConfirmDialog` (never `window.alert`/`window.confirm`).
  3. Use `matchesVietnamese()` from `@/lib/search` for Vietnamese accent-insensitive filtering.

## 3. Fragile Invariants & Protecting Tests
- **Never decode JWTs with `token.split('.')[1]`:** Always use `getSessionUser()` / `requireAuth()`.
- **Cross-role ID isolation:** `teacher`, `student`, and `parent` share overlapping numeric IDs (`1, 2, 3...`). Always scope queries and UI checks by both `id` AND `role` (e.g. `isOwnMessage(msg, user)` in `modules/chats/utils/chat.util.ts` and `recipient_type` in `notification.action.ts`).
- **Scroll & Sticky Anchor Boundary:** `html, body` use `overflow-x: clip` (never `overflow-x: hidden` or `100vw`). Exam question anchors use `scroll-mt-36` so jumping from the navigator clears the sticky exam top bar.
- **Server-Enforced Exam Integrity:** `exam-session.service.ts` computes `expires_at` on the server, atomically claims submissions, and deterministically shuffles questions/options per `(assignmentId, studentId)` via HMAC seed.
- **Isolated E2E Env:** `playwright.config.ts` injects `.env.test` defaults (`reuseExistingServer: false`) so E2E runs never mutate `.env.local` or production DBs.

## 4. CI Verification Commands
```bash
node scripts/ci/check-guardrails.mjs
npm run lint
npx tsc --noEmit
npm run test:unit
npm run build
npm run test:e2e
```
