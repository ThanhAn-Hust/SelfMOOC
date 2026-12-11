# SelfMOOC Full Codebase Refactor & Responsive UI Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Eliminate critical authentication bypasses/IDORs, fix cross-role data collisions and dual-DB inconsistencies, enforce strict TypeScript/ESLint hygiene, rebuild broken pages into clean mobile-first responsive UIs, and replace theater tests with real Vitest + Playwright verification.

**Architecture:** Establish a single cryptographic auth boundary (`lib/auth.ts`) and standardized `ActionResult<T>` contract (`lib/action-result.ts`) consumed by all Next.js Server Actions and API routes. Enforce strict `Controller (Action: auth + Zod + revalidate) → Service (business rules + Postgres/MongoDB sync) → Model (DB queries)` layering, introduce reusable accessible UI primitives (`app/components/ui/`), and refactor every dashboard/page to Tailwind mobile-first responsive layouts with zero horizontal overflow across `375px`, `768px`, and `1280px+`.

**Tech Stack:** Next.js 16 (App Router, React 19), TypeScript 5 (strict), Tailwind CSS v4, PostgreSQL (`pg`), MongoDB (`mongodb` + GridFS), `jose` (JWT), `zod` v4, `bcryptjs`, `socket.io`, Vitest (new unit/integration runner), Playwright (E2E + responsive visual assertions).

## Global Constraints

- **No silent auth bypass:** `jwtVerify()` with a non-empty `process.env.JWT_SECRET` MUST be the only way to read session identity. Zero `token.split('.')[1]` base64 decoding anywhere in the repo.
- **Role + Ownership isolation:** Every query touching `notification`, `chat`, `submission`, `grade`, `class`, `course`, `document`, `question`, or `file` MUST verify both `user.id` AND `user.role` (and ownership/enrollment/parent-child relation) because `teacher`, `student`, and `parent` share overlapping numeric IDs (`1, 2, 3...`).
- **Strict Lint & Types:** `npx tsc --noEmit` MUST exit `0`; `npm run lint` MUST exit `0` with `0 errors` and `0 warnings` after re-enabling strict ESLint rules.
- **Responsive UI Standard:** Every page MUST pass `document.documentElement.scrollWidth <= window.innerWidth` at viewports `375×812` (mobile), `768×1024` (tablet), and `1280×800` (desktop), with touch targets ≥ `44px`, no clipped tables, no off-screen dropdowns/modals, and zero inline `style={{...}}` layout hacks.
- **No `window.alert()` / `window.confirm()`:** All notifications and destructive confirmations MUST use shared `ToastProvider` and `ConfirmDialog`.
- **Clean Repo:** No 0-byte placeholder files, no mid-file `import` statements, no leftover debug `console.log`, and no fake/tautological test assertions.

---

## File Structure Map

| Area | Create | Modify | Delete |
| :--- | :--- | :--- | :--- |
| **Core Infra** | `lib/auth.ts`, `lib/action-result.ts`, `lib/types.ts`, `vitest.config.ts` | `lib/db.ts`, `modules/auth/utils/auth.util.ts`, `eslint.config.mjs`, `package.json` | `selfmooc/.github/workflows/ci-cd.yml` (duplicate of repo-root workflow) |
| **API & Socket** | — | `app/api/files/[fileId]/route.ts`, `app/api/health/route.ts`, `socket-server.js` | — |
| **Modules (Backend)** | `modules/auth/services/otp.service.ts`, `modules/assignments/services/grading.service.ts`, `modules/assignments/services/assignment.service.ts`, `modules/classes/services/class.service.ts`, `modules/classes/services/enrollment.service.ts` | All `modules/*/controller/*.action.ts`, `modules/courses/services/document.service.ts`, `modules/courses/services/question.service.ts`, `modules/notifications/notification.action.ts`, `modules/chats/services/chat.service.ts` | — |
| **Shared UI** | `app/components/ui/ToastProvider.tsx`, `app/components/ui/ConfirmDialog.tsx`, `app/components/ui/EmptyState.tsx`, `app/components/ui/LoadingState.tsx` | `app/components/ui/Button.tsx` (was 0B), `app/components/ui/Modal.tsx` (was 0B), `app/globals.css`, `app/layout.tsx`, `app/(dashboard)/layout.tsx`, `app/components/layout/Header.tsx`, `app/components/layout/Sidebar.tsx` | `app/components/layout/Footer.tsx` (0B), `app/components/layout/Navbar.tsx` (0B) |
| **Responsive Pages** | `app/(dashboard)/courses/[courseId]/components/{CourseDocumentsTab,CourseQuestionsTab,QuestionForm}.tsx`, `app/(dashboard)/assignments/[assignmentId]/components/{ExamResultView,ExamTimer,ExamQuestionCard}.tsx`, `app/(dashboard)/chats/components/ChatShell.tsx` | `app/(dashboard)/schedule/page.tsx`, `app/(dashboard)/diary/page.tsx`, `app/(dashboard)/chats/layout.tsx`, `app/(dashboard)/chats/[contactId]/page.tsx`, `app/(dashboard)/family/page.tsx`, `app/(dashboard)/profile/page.tsx`, `app/(dashboard)/courses/page.tsx`, `app/(dashboard)/courses/[courseId]/page.tsx`, `app/(dashboard)/assignments/[assignmentId]/page.tsx`, `app/(dashboard)/classes/[classId]/{TeacherClassDetailPage,StudentClassDetailPage}.tsx`, `app/(dashboard)/classes/[classId]/tabs/ClassAttendanceTab.tsx`, `app/(dashboard)/components/{StudentDashboard,TeacherDashboard,ParentDashboard}.tsx`, `modules/assignments/hooks/useAntiCheat.ts` | — |
| **Tests** | `tests/unit/auth.test.ts`, `tests/unit/otp.test.ts`, `tests/unit/grading.test.ts`, `tests/unit/role-isolation.test.ts`, `tests/e2e/helpers/auth.ts`, `tests/e2e/responsive-matrix.spec.ts` | `tests/e2e/anti-cheat.spec.ts`, `tests/e2e/sidebar-responsive.spec.ts`, `tests/e2e/ui-consistency.spec.ts`, `../.github/workflows/ci-cd.yml` | — |

---

## Phase 1: Test Harness, Cryptographic Auth & Core Contracts

### Task 1: Setup Vitest & Standardized `ActionResult<T>` + Cryptographic Auth Guard

**Files:**
- Create: `vitest.config.ts`
- Create: `lib/action-result.ts`
- Create: `lib/auth.ts`
- Modify: `modules/auth/utils/auth.util.ts:1-25`
- Modify: `package.json` (add `vitest`, `@vitejs/plugin-react`, `"test:unit": "vitest run"`)
- Test: `tests/unit/auth.test.ts`

**Interfaces:**
- Produces (`lib/action-result.ts`):
  ```ts
  export type ActionResult<T = void> =
    | { success: true; data: T; message?: string }
    | { success: false; message: string; data?: never };
  export function ok<T>(data: T, message?: string): ActionResult<T>;
  export function fail(message: string): ActionResult<never>;
  ```
- Produces (`lib/auth.ts`):
  ```ts
  export type UserRole = 'student' | 'teacher' | 'parent';
  export async function getSessionUser(): Promise<AuthUser | null>;
  export async function requireAuth(allowedRoles?: readonly UserRole[]): Promise<AuthUser>;
  export class AuthError extends Error { readonly status: 401 | 403; }
  ```
- Produces (`modules/auth/utils/auth.util.ts`):
  ```ts
  export function getJwtSecret(): Uint8Array;
  export async function signToken(payload: AuthUser): Promise<string>;
  export async function verifyToken(token: string): Promise<AuthUser | null>;
  ```

- [ ] **Step 1: Install Vitest devDependency and create `vitest.config.ts`**

Run: `npm install -D vitest`

```ts
// vitest.config.ts
import { defineConfig } from 'vitest/config';
import path from 'path';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/unit/**/*.test.ts'],
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '.'),
    },
  },
});
```

Add `"test:unit": "vitest run"` to `package.json` scripts.

- [ ] **Step 2: Write failing unit tests for JWT signing/verification & forged token rejection**

```ts
// tests/unit/auth.test.ts
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { signToken, verifyToken, getJwtSecret } from '@/modules/auth/utils/auth.util';
import type { AuthUser } from '@/modules/auth/models/auth.model';

const sampleUser: AuthUser = {
  id: 42,
  email: 'teacher@selfmooc.edu',
  name: 'Co Giao A',
  role: 'teacher',
  avatar_url: null,
};

describe('auth.util cryptographic verification', () => {
  const originalSecret = process.env.JWT_SECRET;

  beforeEach(() => {
    process.env.JWT_SECRET = 'super-strong-test-secret-32-bytes-minimum!!';
  });

  afterEach(() => {
    process.env.JWT_SECRET = originalSecret;
  });

  it('throws when JWT_SECRET is missing or too short', () => {
    delete process.env.JWT_SECRET;
    expect(() => getJwtSecret()).toThrow(/JWT_SECRET/);
    process.env.JWT_SECRET = 'short';
    expect(() => getJwtSecret()).toThrow(/JWT_SECRET/);
  });

  it('signs and verifies a valid AuthUser token', async () => {
    const token = await signToken(sampleUser);
    const verified = await verifyToken(token);
    expect(verified).toMatchObject({
      id: 42,
      email: 'teacher@selfmooc.edu',
      name: 'Co Giao A',
      role: 'teacher',
    });
  });

  it('rejects a forged unsigned base64 token (regression for getUserFromToken bypass)', async () => {
    const fakeHeader = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
    const fakePayload = Buffer.from(JSON.stringify({ id: 1, role: 'teacher', name: 'Hacker' })).toString('base64url');
    const forged = `${fakeHeader}.${fakePayload}.forged_signature`;
    const verified = await verifyToken(forged);
    expect(verified).toBeNull();
  });

  it('rejects token signed with a different secret', async () => {
    const token = await signToken(sampleUser);
    process.env.JWT_SECRET = 'another-completely-different-secret-key-32!!';
    const verified = await verifyToken(token);
    expect(verified).toBeNull();
  });
});
```

- [ ] **Step 3: Run test to verify it fails**

Run: `npx vitest run tests/unit/auth.test.ts`
Expected: FAIL (`getJwtSecret` not exported, missing secret does not throw).

- [ ] **Step 4: Implement `modules/auth/utils/auth.util.ts`, `lib/action-result.ts`, and `lib/auth.ts`**

```ts
// modules/auth/utils/auth.util.ts
import { SignJWT, jwtVerify } from 'jose';
import { AuthUser } from '../models/auth.model';

const MIN_SECRET_LENGTH = 16;

export function getJwtSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < MIN_SECRET_LENGTH) {
    throw new Error('JWT_SECRET environment variable must be set (min 16 chars)');
  }
  return new TextEncoder().encode(secret);
}

export async function signToken(payload: AuthUser): Promise<string> {
  return new SignJWT({
    id: payload.id,
    email: payload.email,
    name: payload.name,
    role: payload.role,
    avatar_url: payload.avatar_url ?? null,
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(getJwtSecret());
}

export async function verifyToken(token: string): Promise<AuthUser | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret(), {
      algorithms: ['HS256'],
    });
    if (
      typeof payload.id !== 'number' ||
      typeof payload.name !== 'string' ||
      (payload.role !== 'student' && payload.role !== 'teacher' && payload.role !== 'parent')
    ) {
      return null;
    }
    return {
      id: payload.id,
      email: typeof payload.email === 'string' ? payload.email : '',
      name: payload.name,
      role: payload.role,
      avatar_url: typeof payload.avatar_url === 'string' ? payload.avatar_url : null,
    };
  } catch {
    return null;
  }
}
```

```ts
// lib/action-result.ts
export type ActionResult<T = undefined> =
  | { success: true; data: T; message?: string }
  | { success: false; message: string; data?: never };

export function ok<T>(data: T, message?: string): ActionResult<T> {
  return message ? { success: true, data, message } : { success: true, data };
}

export function fail(message: string): ActionResult<never> {
  return { success: false, message };
}
```

```ts
// lib/auth.ts
import { cookies } from 'next/headers';
import { verifyToken } from '@/modules/auth/utils/auth.util';
import type { AuthUser } from '@/modules/auth/models/auth.model';

export type UserRole = AuthUser['role'];

export class AuthError extends Error {
  readonly status: 401 | 403;
  constructor(message: string, status: 401 | 403) {
    super(message);
    this.name = 'AuthError';
    this.status = status;
  }
}

export async function getSessionUser(): Promise<AuthUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get('session')?.value;
  if (!token) return null;
  return verifyToken(token);
}

export async function requireAuth(allowedRoles?: readonly UserRole[]): Promise<AuthUser> {
  const user = await getSessionUser();
  if (!user) {
    throw new AuthError('Chưa đăng nhập hoặc phiên đăng nhập đã hết hạn', 401);
  }
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    throw new AuthError('Bạn không có quyền thực hiện thao tác này', 403);
  }
  return user;
}
```

- [ ] **Step 5: Run unit tests to verify PASS**

Run: `npx vitest run tests/unit/auth.test.ts`
Expected: PASS (4/4 tests passing).

- [ ] **Step 6: Commit**

```bash
git add vitest.config.ts package.json package-lock.json lib/auth.ts lib/action-result.ts modules/auth/utils/auth.util.ts tests/unit/auth.test.ts
git commit -m "security: enforce cryptographic JWT verification and add requireAuth guard"
```

---

### Task 2: Replace All 16 `getUserFromToken()` Copies & Lock Down All Server Actions + Ownership Checks

**Files:**
- Modify: `app/(dashboard)/layout.tsx`
- Modify: `app/(dashboard)/page.tsx`
- Modify: `app/(dashboard)/classes/page.tsx`
- Modify: `app/(dashboard)/classes/[classId]/page.tsx`
- Modify: `app/(dashboard)/chats/layout.tsx`
- Modify: `modules/announcements/controller/announcement.action.ts`
- Modify: `modules/assignments/controller/assignment.action.ts`
- Modify: `modules/assignments/controller/submission.action.ts`
- Modify: `modules/assignments/controller/grading.action.ts`
- Modify: `modules/classes/controller/class.action.ts`
- Modify: `modules/classes/controller/dashboard.action.ts`
- Modify: `modules/classes/controller/schedule.action.ts`
- Modify: `modules/classes/controller/enrollment.action.ts`
- Modify: `modules/courses/controller/course.action.ts`
- Modify: `modules/courses/controller/document.action.ts`
- Modify: `modules/courses/controller/question.action.ts`
- Modify: `modules/family/controller/family.action.ts`
- Modify: `modules/profile/controller/profile.action.ts`
- Modify: `modules/notifications/notification.action.ts`
- Modify: `modules/chats/controller/chat.action.ts`

**Interfaces:**
- Consumes: `getSessionUser`, `requireAuth`, `AuthError` from `@/lib/auth`; `ok`, `fail` from `@/lib/action-result`.
- Produces: Every exported server action enforces `requireAuth(...)` AND resource ownership/enrollment check before reading/mutating DB.

- [ ] **Step 1: Replace `getUserFromToken` in Server Component layouts & pages**
  - In `app/(dashboard)/layout.tsx`, `app/(dashboard)/page.tsx`, `app/(dashboard)/classes/page.tsx`, `app/(dashboard)/classes/[classId]/page.tsx`: call `const user = await getSessionUser(); if (!user) redirect('/login');`.
  - In `app/(dashboard)/chats/layout.tsx`: call `const user = await getSessionUser(); if (!user) redirect('/login'); if (user.role === 'student') redirect('/');` (and delete unused `Sidebar`/`Header` imports).

- [ ] **Step 2: Lock down every previously open or IDOR-vulnerable Server Action**
  - `announcement.action.ts`:
    - `createAnnouncementAction`: `requireAuth(['teacher'])` + verify `class.teacher_id = user.id`.
    - `getAnnouncementsAction` & `getClassDetailAction`: `requireAuth()` + verify teacher owns class OR student is enrolled in class OR parent has child enrolled in class.
    - `updateAnnouncementAction` & `deleteAnnouncementAction`: `requireAuth(['teacher'])` + verify `announcement.teacher_id === user.id` in Mongo query filter (`{ _id: new ObjectId(announcementId), teacher_id: user.id }`).
  - `class.action.ts` & `enrollment.action.ts`:
    - Move all mid-file `import` statements to top of file.
    - `removeStudentAction`, `addStudentToClassAction`, `addStudentsToClassAction`, `saveBulkAttendanceAction`: `requireAuth(['teacher'])` + verify `SELECT 1 FROM class WHERE class_id = $1 AND teacher_id = $2`.
    - `getClassStudentsAction`, `getClassMaterialsAction`, `getClassAttendanceAction`, `getAttendanceHistoryAction`: `requireAuth()` + verify class membership/ownership.
    - Fix `enrollment.action.ts`: change `ON CONFLICT (student_code) DO UPDATE SET name = EXCLUDED.name` to `ON CONFLICT (student_code) DO NOTHING` (never overwrite an existing student's profile name during bulk import).
  - `course.action.ts`, `document.action.ts`, `question.action.ts`:
    - `getCourseQuestionsAction`: `requireAuth(['teacher'])` + verify `course.teacher_id = user.id` (prevents students from fetching correct answers!).
    - `getCourseDocsAction`: `requireAuth()` + verify teacher owns course OR student enrolled in class of course.
    - `getStudentClassGradesAction(studentId, classId)`: `requireAuth(['parent'])` + verify `SELECT 1 FROM parent_student WHERE parent_id = $1 AND student_id = $2`.
    - Fix `revalidatePath('/manage-courses')` → `revalidatePath('/courses')` in `updateCourseAction` & `deleteCourseAction`.
  - `assignment.action.ts`, `submission.action.ts`, `grading.action.ts`:
    - `getCourseIdOfClassAction`, `getAssignmentSelectedQuestionsAction`, `updateAssignmentAction`: `requireAuth(['teacher'])` + verify teacher owns class/assignment.
    - `getAssignmentForStudentAction` & `submitAssignmentAction`: `requireAuth(['student'])` + verify student is enrolled in `assignment.class_id`, enforce `due_date` (if past due, reject) AND enforce `max_attempts` inside `submitAssignmentAction` (not just on page load!).
    - `getSubmissionDetailAction` & `saveGradeAction`: `requireAuth(['teacher'])` + verify `assignment.created_by = user.id` (or `student` viewing own graded submission if needed).
  - `chat.action.ts`:
    - `getChatDetailsAction` & `sendMessageAction`: `requireAuth(['teacher', 'parent'])`; derive `tId` or `pId` from `user.id` (NEVER trust client-supplied `sender_id` or `senderRole`), and verify the teacher actually teaches a class that the parent's child is enrolled in.
  - `notification.action.ts`:
    - `getMyNotificationsAction`: `requireAuth()` + query `{ recipient_id: user.id, recipient_type: user.role }`.
    - `markAsReadAction(notifId)`: `requireAuth()` + validate `ObjectId.isValid(notifId)` + filter `{ _id: new ObjectId(notifId), recipient_id: user.id, recipient_type: user.role }`.

- [ ] **Step 3: Verify ZERO `getUserFromToken` or raw `token.split` remains**

Run:
```powershell
Select-String -Path (Get-ChildItem -Recurse -Path app,modules,lib -Include *.ts,*.tsx) -Pattern "getUserFromToken|token\.split"
```
Expected: Empty output (0 matches).

- [ ] **Step 4: Type-check and commit**

Run: `npx tsc --noEmit`
Expected: Exit code `0`.

```bash
git add app modules
git commit -m "security: enforce verified session auth and ownership checks across all server actions"
```

---

### Task 3: Secure OTP Flow, File Streaming API, Health Endpoint & Socket.IO Auth

**Files:**
- Create: `modules/auth/services/otp.service.ts`
- Modify: `modules/profile/controller/profile.action.ts`
- Modify: `app/api/files/[fileId]/route.ts`
- Modify: `app/api/health/route.ts`
- Modify: `socket-server.js`
- Test: `tests/unit/otp.test.ts`

**Interfaces:**
- Produces (`modules/auth/services/otp.service.ts`):
  ```ts
  export function generateOtpCode(): string; // 6-digit crypto.randomInt
  export async function signOtpToken(userId: number, role: UserRole, otpCode: string): Promise<string>;
  export async function verifyOtpToken(token: string, userId: number, role: UserRole, inputOtp: string): Promise<boolean>;
  ```

- [ ] **Step 1: Write failing unit tests for cryptographic OTP token service**

```ts
// tests/unit/otp.test.ts
import { describe, it, expect, beforeEach } from 'vitest';
import { generateOtpCode, signOtpToken, verifyOtpToken } from '@/modules/auth/services/otp.service';

describe('otp.service', () => {
  beforeEach(() => {
    process.env.JWT_SECRET = 'super-strong-test-secret-32-bytes-minimum!!';
  });

  it('generates 6-digit numeric OTP codes', () => {
    const code = generateOtpCode();
    expect(code).toMatch(/^\d{6}$/);
  });

  it('verifies matching OTP for the exact userId and role, and rejects wrong code/user', async () => {
    const code = generateOtpCode();
    const token = await signOtpToken(7, 'teacher', code);

    expect(token).not.toContain(code); // never plaintext
    expect(await verifyOtpToken(token, 7, 'teacher', code)).toBe(true);
    expect(await verifyOtpToken(token, 7, 'teacher', '000000')).toBe(false);
    expect(await verifyOtpToken(token, 8, 'teacher', code)).toBe(false);
    expect(await verifyOtpToken(token, 7, 'parent', code)).toBe(false);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/unit/otp.test.ts`
Expected: FAIL (module does not exist).

- [ ] **Step 3: Implement `otp.service.ts` and update `profile.action.ts`**

```ts
// modules/auth/services/otp.service.ts
import { randomInt, createHash, timingSafeEqual } from 'crypto';
import { SignJWT, jwtVerify } from 'jose';
import { getJwtSecret } from '../utils/auth.util';
import type { UserRole } from '@/lib/auth';

function hashOtp(userId: number, role: UserRole, otpCode: string): string {
  return createHash('sha256').update(`${role}:${userId}:${otpCode}`).digest('hex');
}

export function generateOtpCode(): string {
  return randomInt(100000, 1000000).toString();
}

export async function signOtpToken(userId: number, role: UserRole, otpCode: string): Promise<string> {
  return new SignJWT({ uid: userId, role, h: hashOtp(userId, role, otpCode) })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('5m')
    .sign(getJwtSecret());
}

export async function verifyOtpToken(
  token: string,
  userId: number,
  role: UserRole,
  inputOtp: string
): Promise<boolean> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret(), { algorithms: ['HS256'] });
    if (payload.uid !== userId || payload.role !== role || typeof payload.h !== 'string') {
      return false;
    }
    const expected = Buffer.from(payload.h, 'hex');
    const actual = Buffer.from(hashOtp(userId, role, inputOtp), 'hex');
    return expected.length === actual.length && timingSafeEqual(expected, actual);
  } catch {
    return false;
  }
}
```

Update `profile.action.ts` `requestOtpAction` / `changePasswordAction` to store `await signOtpToken(user.id, user.role, otpCode)` in `reset_otp` cookie with `sameSite: 'lax'`, and validate via `verifyOtpToken(...)`.

- [ ] **Step 4: Harden `app/api/files/[fileId]/route.ts` and `app/api/health/route.ts`**
  - In `app/api/files/[fileId]/route.ts`:
    - Type params properly: `{ params: Promise<{ fileId: string }> }`.
    - Call `const user = await getSessionUser(); if (!user) return new NextResponse('Unauthorized', { status: 401 });`.
    - Validate `ObjectId.isValid(fileIdString)` → return `400` if invalid.
    - Whitelist inline content types (`application/pdf`, `image/png`, `image/jpeg`, `image/webp`, `image/gif`, `video/mp4`); force `attachment` for everything else (blocks stored XSS via `.html`/`.svg`), add `'X-Content-Type-Options': 'nosniff'`.
    - Remove debug `console.log` statements.
  - In `app/api/health/route.ts`:
    - Do NOT return raw `pgError` / `mongoError` messages in HTTP response body (log server-side with `console.error`).
    - Return `{ status: healthy ? 'healthy' : 'degraded', ... }` with HTTP `200` if healthy or `503` if degraded (add `?warm=1` if Vercel keep-warm cron explicitly requires 200).

- [ ] **Step 5: Add JWT handshake auth to `socket-server.js`**
  - Verify session JWT using `jose` (`jwtVerify`) in `io.use(async (socket, next) => ...)` from `socket.handshake.auth?.token` or cookie header; attach `socket.data.user`.
  - Reject unauthenticated connections; validate `data.conversationId` is a non-empty string before emitting.
  - Read `CORS_ORIGIN` from env (default `http://localhost:3000` in dev, never `*` with credentials).

- [ ] **Step 6: Run tests and commit**

Run: `npx vitest run tests/unit/otp.test.ts` && `npx tsc --noEmit`
Expected: PASS.

```bash
git add modules/auth/services/otp.service.ts modules/profile/controller/profile.action.ts app/api/files/[fileId]/route.ts app/api/health/route.ts socket-server.js tests/unit/otp.test.ts
git commit -m "security: harden OTP cookie token, file streaming API, health endpoint, and socket auth"
```

---

## Phase 2: DB Reliability, Cross-Role Bug Fixes & Layering Cleanup

### Task 4: Fix `lib/db.ts` Pool/Reconnect Bugs & Dual-DB Rollback Consistency

**Files:**
- Modify: `lib/db.ts`
- Modify: `modules/courses/services/document.service.ts`
- Modify: `modules/courses/services/question.service.ts`
- Modify: `modules/assignments/models/submission.model.ts`
- Modify: `modules/assignments/services/grading.service.ts` (extract pure grading logic from `submission.action.ts` & `grading.action.ts`)
- Test: `tests/unit/grading.test.ts`

**Interfaces:**
- Produces (`lib/db.ts`):
  ```ts
  export function getPgPool(): Pool;
  export const pgPool: Pool; // lazy proxy or getter-backed pool cached in globalThis
  export async function getMongoClientPromise(): Promise<MongoClient>; // clears cache on reject
  export async function getMongoDb(): Promise<Db>;
  ```
- Produces (`modules/assignments/services/grading.service.ts`):
  ```ts
  export function autoGradeSubmission(
    questions: GradingQuestionInput[],
    studentAnswers: Record<number, unknown>
  ): AutoGradeOutput;
  ```

- [ ] **Step 1: Write failing unit tests for `autoGradeSubmission` (MCQ, True/False, Essay, missing answer, 0-maxScore edge case)**

```ts
// tests/unit/grading.test.ts
import { describe, it, expect } from 'vitest';
import { autoGradeSubmission } from '@/modules/assignments/services/grading.service';

describe('autoGradeSubmission', () => {
  it('grades multiple_choice and true_false accurately on 10-point scale', () => {
    const result = autoGradeSubmission(
      [
        {
          question_id: 1,
          question_type: 'multiple_choice',
          points: 2,
          options: [{ is_correct: false }, { is_correct: true }],
        },
        {
          question_id: 2,
          question_type: 'true_false',
          points: 2,
          correct_answer: true,
        },
      ],
      { 1: 1, 2: false }
    );

    expect(result.totalScore).toBe(2);
    expect(result.maxScore).toBe(4);
    expect(result.grade).toBe(5);
    expect(result.correctCount).toBe(1);
    expect(result.needsManualGrading).toBe(false);
    expect(result.status).toBe('graded');
  });

  it('marks submission as submitted when essay questions exist', () => {
    const result = autoGradeSubmission(
      [{ question_id: 10, question_type: 'essay', points: 5 }],
      { 10: 'My essay answer' }
    );
    expect(result.needsManualGrading).toBe(true);
    expect(result.status).toBe('submitted');
    expect(result.grade).toBe(0);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/unit/grading.test.ts`
Expected: FAIL (`grading.service.ts` does not exist).

- [ ] **Step 3: Refactor `lib/db.ts`, extract `grading.service.ts`, and add dual-DB compensation**
  - In `lib/db.ts`:
    - Cache `globalForPg.pgPool` in BOTH dev and production (critical for Vercel serverless warm reuse); lazily throw if `DATABASE_URL` missing on first use rather than crashing static Next.js build analysis.
    - In `getMongoClientPromise()`: wrap `client.connect().catch((err) => { globalForMongo._mongoClientPromise = undefined; throw err; })` so a transient network error never permanently poisons the singleton.
  - In `modules/courses/services/document.service.ts`:
    - Delete stray `import { file } from 'zod/v4/mini';`.
    - If `mongoDb.collection('document_content').insertOne(...)` throws after PG insert succeeds, compensate by deleting the PG row AND the GridFS file before rethrowing.
  - In `modules/courses/services/question.service.ts`:
    - Same compensating cleanup if Mongo insert fails after PG insert.
  - Implement `modules/assignments/services/grading.service.ts` and call it from `submission.action.ts`.

- [ ] **Step 4: Run unit tests & commit**

Run: `npx vitest run tests/unit/grading.test.ts` && `npx tsc --noEmit`
Expected: PASS.

```bash
git add lib/db.ts modules/courses/services/document.service.ts modules/courses/services/question.service.ts modules/assignments/services/grading.service.ts modules/assignments/controller/submission.action.ts tests/unit/grading.test.ts
git commit -m "refactor: harden db pool/mongo reconnect, add dual-db rollback, and extract grading service"
```

---

### Task 5: Fix Cross-Role Chat & Notification Bugs + Eliminate Dead Files & Raw Pool Boilerplate

**Files:**
- Modify: `modules/chats/services/chat.service.ts`
- Modify: `modules/chats/controller/chat.action.ts`
- Modify: `modules/notifications/notification.action.ts`
- Modify: `modules/classes/models/class.model.ts`
- Modify: `modules/classes/controller/class.action.ts`
- Modify: `modules/announcements/controller/announcement.action.ts`
- Modify: `modules/assignments/controller/assignment.action.ts`
- Delete: `app/components/layout/Footer.tsx` (0 bytes)
- Delete: `app/components/layout/Navbar.tsx` (0 bytes)
- Delete: `selfmooc/.github/workflows/ci-cd.yml` (duplicate; root repo already owns `.github/workflows/ci-cd.yml`)
- Test: `tests/unit/role-isolation.test.ts`

**Interfaces:**
- Produces (`modules/chats/services/chat.service.ts`):
  ```ts
  export interface ChatContact {
    contact_id: number;
    contact_name: string;
    student_id: number;
    student_name: string;
    sub_info: string;
  }
  export function isOwnMessage(
    msg: { sender_id: number | string; sender_role?: string },
    user: { id: number; role: UserRole }
  ): boolean;
  ```

- [ ] **Step 1: Write failing unit test for cross-role ID collision isolation (`teacher#1` vs `parent#1` vs `student#1`)**

```ts
// tests/unit/role-isolation.test.ts
import { describe, it, expect } from 'vitest';
import { isOwnMessage } from '@/modules/chats/utils/chat.util';

describe('cross-role ID isolation', () => {
  it('distinguishes teacher#1 from parent#1 when comparing chat message ownership', () => {
    const teacher = { id: 1, role: 'teacher' as const };
    const msgFromParent1 = { sender_id: 1, sender_role: 'parent' };
    const msgFromTeacher1 = { sender_id: 1, sender_role: 'teacher' };

    expect(isOwnMessage(msgFromParent1, teacher)).toBe(false);
    expect(isOwnMessage(msgFromTeacher1, teacher)).toBe(true);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/unit/role-isolation.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement `modules/chats/utils/chat.util.ts`, return real `student_id` in `chat.service.ts`, remove hardcoded `sId = 1`, and clean up dead files & raw SQL in controllers**
  - Create `modules/chats/utils/chat.util.ts` exporting `isOwnMessage`.
  - Update `getTeacherChatListService` / `getParentChatListService` in `chat.service.ts` to include `student_id` and `student_name` so links pass `/chats/${contact.contact_id}?studentId=${contact.student_id}` instead of hardcoding `sId = 1`.
  - Replace single-query `pgPool.connect() ... client.release()` blocks with `pgPool.query(...)` across `announcement.action.ts`, `assignment.action.ts`, `submission.action.ts`, `class.model.ts`.
  - Deduplicate `getClassMaterialsAction` to reuse `document.service.ts`.
  - Delete 0-byte `Footer.tsx`, `Navbar.tsx`, and duplicate `selfmooc/.github/workflows/ci-cd.yml`.

- [ ] **Step 4: Run tests & type-check, then commit**

Run: `npx vitest run` && `npx tsc --noEmit`
Expected: PASS.

```bash
git add -A
git commit -m "refactor: fix cross-role chat/notification ID collisions and remove dead files"
```

---

## Phase 3: Strict Type Safety & Zero-Warning ESLint

### Task 6: Define Shared Domain DTOs, Eliminate All 81 `any` Usages & Restore Strict ESLint

**Files:**
- Create: `lib/types.ts` (shared domain DTOs: `CourseDTO`, `ClassDTO`, `AssignmentDTO`, `QuestionDTO`, `SubmissionDTO`, `NotificationDTO`, `ChatMessageDTO`, `ScheduleItemDTO`, `StudentGradeDTO`)
- Modify: All remaining `modules/**/*.ts` and `app/**/*.tsx` files with `@typescript-eslint/no-explicit-any`, `no-unused-vars`, `prefer-const`, `react-hooks/set-state-in-effect`, `react-hooks/refs`
- Modify: `eslint.config.mjs` (remove warning downgrades so strict Next.js + TS rules fail on error)
- Modify: `postcss.config.mjs` (assign config to named variable before `export default` to clear `import/no-anonymous-default-export`)

- [ ] **Step 1: Create `lib/types.ts` with typed DTOs matching Postgres/Mongo serialized shapes**
  - Replace `useState<any[]>([])`, `catch (error: any)` → `catch (error: unknown)` with helper `getErrorMessage(err: unknown): string` in `lib/action-result.ts`.
  - Fix React 19 `react-hooks/set-state-in-effect` warnings by extracting async fetch callbacks cleanly inside `useEffect` (with cancellation flag `let cancelled = false`) instead of calling synchronous `setState` at the top of effects.

- [ ] **Step 2: Restore strict rules in `eslint.config.mjs`**

```js
// eslint.config.mjs
import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "socket-server.js",
  ]),
]);

export default eslintConfig;
```

- [ ] **Step 3: Verify 0 lint errors, 0 warnings, and clean `tsc` + `next build`**

Run: `npm run lint` && `npx tsc --noEmit`
Expected: `0 errors, 0 warnings`, exit code `0`.

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "chore: eliminate all any types, add domain DTOs, and enforce strict eslint"
```

---

## Phase 4: Shared UI Primitives, Design System & Global Shell Responsiveness

### Task 7: Build Accessible Shared UI Primitives (`Button`, `Modal`, `ConfirmDialog`, `ToastProvider`) & Fix `globals.css` / `Header.tsx` / `Sidebar.tsx`

**Files:**
- Modify: `app/components/ui/Button.tsx` (replace 0-byte file)
- Modify: `app/components/ui/Modal.tsx` (replace 0-byte file)
- Create: `app/components/ui/ConfirmDialog.tsx`
- Create: `app/components/ui/ToastProvider.tsx`
- Create: `app/components/ui/EmptyState.tsx`
- Modify: `app/globals.css`
- Modify: `app/layout.tsx` (wrap app in `<ToastProvider>`)
- Modify: `app/components/layout/Header.tsx`
- Modify: `app/components/layout/Sidebar.tsx`

**Interfaces:**
- Produces:
  - `Button`: variants `'primary' | 'secondary' | 'danger' | 'ghost'`, sizes `'sm' | 'md' | 'lg'`, `isLoading?: boolean`.
  - `Modal`: `{ open: boolean; onClose: () => void; title: string; maxWidth?: 'sm' | 'md' | 'lg' | 'xl'; children: React.ReactNode }` — Escape key close, backdrop click close, `max-h-[90dvh] overflow-y-auto`, responsive padding `p-4 sm:p-6`.
  - `ConfirmDialog`: `{ open: boolean; title: string; description: string; confirmLabel?: string; variant?: 'danger' | 'primary'; onConfirm: () => void; onCancel: () => void }`.
  - `useToast()`: `{ toast: (message: string, type?: 'success' | 'error' | 'info') => void }`.

- [ ] **Step 1: Fix `app/globals.css`**
  - Remove broken `@media (prefers-color-scheme: dark)` block that sets `#0a0a0a` body background under light cards.
  - Set `font-family: var(--font-geist-sans), system-ui, sans-serif;` so Next.js Geist font actually renders.
  - Add clean `.custom-scrollbar` utility so all existing scrollbar classes work consistently.

- [ ] **Step 2: Implement `Button`, `Modal`, `ConfirmDialog`, `ToastProvider`, `EmptyState` and mount `ToastProvider` in `app/layout.tsx`**

- [ ] **Step 3: Refactor `Header.tsx` & `Sidebar.tsx` for true mobile responsiveness**
  - In `Header.tsx`:
    - Remove fake `isDarkMode` toggle button and dead `searchQuery` / `handleSearch` code.
    - Fix notification dropdown: replace hardcoded `w-[420px] bg-slate-800` with responsive light-themed `fixed sm:absolute inset-x-4 sm:inset-x-auto sm:right-0 top-16 sm:top-auto sm:mt-3 sm:w-96 bg-white border-2 border-sky-100 rounded-2xl shadow-xl z-50`.
    - Add click-outside & `Escape` handler to close notification dropdown.
    - Ensure header padding/gaps fit `375px` comfortably (`px-3 sm:px-6 lg:px-8 gap-2 sm:gap-4`, avatar `w-10 h-10 sm:w-12 sm:h-12`).
  - In `Sidebar.tsx`:
    - Fix active-route highlight so nested routes stay active: `const isActive = item.path === '/' ? pathname === '/' : pathname.startsWith(item.path);`.
    - Ensure mobile drawer uses `h-dvh` and locks background scroll when open.

- [ ] **Step 4: Verify lint + typecheck & commit**

Run: `npm run lint` && `npx tsc --noEmit`
Expected: PASS.

```bash
git add app/globals.css app/layout.tsx app/components
git commit -m "ui: add shared UI primitives, fix globals.css, and make Header/Sidebar fully responsive"
```

---

### Task 8: Responsive Rewrite of Broken Pages (`Schedule`, `Chats`, `Diary`, `Attendance`, `Dashboards`, `Family`, `Class Detail`)

**Files:**
- Modify: `app/(dashboard)/schedule/page.tsx`
- Create: `app/(dashboard)/chats/components/ChatShell.tsx`
- Modify: `app/(dashboard)/chats/layout.tsx`
- Modify: `app/(dashboard)/chats/[contactId]/page.tsx`
- Modify: `app/(dashboard)/diary/page.tsx`
- Modify: `app/(dashboard)/classes/[classId]/tabs/ClassAttendanceTab.tsx`
- Modify: `app/(dashboard)/classes/[classId]/StudentClassDetailPage.tsx`
- Modify: `app/(dashboard)/classes/[classId]/TeacherClassDetailPage.tsx`
- Modify: `app/(dashboard)/family/page.tsx`
- Modify: `app/(dashboard)/components/StudentDashboard.tsx`
- Modify: `app/(dashboard)/components/TeacherDashboard.tsx`
- Modify: `app/(dashboard)/components/ParentDashboard.tsx`

- [ ] **Step 1: Rewrite `app/(dashboard)/schedule/page.tsx` (100% Tailwind, mobile-first)**
  - Remove ALL inline `style={{...}}`.
  - Mobile (`< md`): horizontal pill day-selector (`T2 | T3 | T4 | T5 | T6`, auto-selecting today Mon–Fri or T2 on weekends) rendering stacked Morning ("Buổi sáng") and Afternoon ("Buổi chiều") cards with zero horizontal scroll.
  - Tablet/Desktop (`md+`): clean 5-column timetable grid (`grid-cols-[56px_repeat(5,minmax(0,1fr))]`) with proper responsive header (Back button in flex header row, NOT `position: absolute` overlapping the title).

- [ ] **Step 2: Make `Chats` responsive master-detail (`ChatShell.tsx`, `chats/layout.tsx`, `chats/[contactId]/page.tsx`)**
  - On mobile (`< md`): when on `/chats` (no `contactId`), show full-width Contact List; when on `/chats/[contactId]`, hide Contact List and show full-width Chat Thread with a `⬅ Danh sách` back button in the chat header.
  - On desktop (`md+`): side-by-side layout (`md:w-72 lg:w-80` contact list + `flex-1` chat thread) with `h-[calc(100dvh-7rem)]`.
  - In `chats/[contactId]/page.tsx`: replace module-level `let socket: any` with `useRef<Socket | null>(null)`, read `studentId` from searchParams (no hardcoded `sId: 1`), persist via `sendMessageAction` FIRST and only emit/append on success, use `isOwnMessage(m, user)` for left/right bubble alignment, make message bubbles `max-w-[85%] sm:max-w-[70%]`, and responsive input bar with `min-w-0`.

- [ ] **Step 3: Fix responsive tables in `diary/page.tsx` & `ClassAttendanceTab.tsx`**
  - `diary/page.tsx`: render clean card list on `< md` (`md:hidden space-y-3`) and `overflow-x-auto` table on `md+` (`hidden md:block`).
  - `ClassAttendanceTab.tsx`: wrap BOTH attendance table AND history table in `overflow-x-auto` with `min-w-[600px]` (and compact mobile cell padding `p-3 sm:p-4`).

- [ ] **Step 4: Fix responsive layouts & dead buttons on Class Detail, Family & Dashboards**
  - `StudentClassDetailPage.tsx`: responsive header (`flex-col sm:flex-row p-5 sm:p-8 text-2xl sm:text-4xl`), scrollable tab bar (`flex gap-2 overflow-x-auto max-w-full`).
  - `family/page.tsx`: change modal stats grid `grid-cols-3` → `grid-cols-1 sm:grid-cols-3`, use shared `<Modal>` and `useToast()` instead of `alert()`.
  - `StudentDashboard.tsx`: remove all inline `style={{...}}`, fix permanently-hidden "Vào lớp" button (wrap in real `<Link href="/classes/${item.class_id}">`), make card header stack cleanly on mobile (`flex-col sm:flex-row`).
  - `TeacherDashboard.tsx`: remove inline styles, wire "Thao tác nhanh" buttons to real `<Link>` routes (`/classes`, `/courses`, `/grading`, `/schedule`).
  - `ParentDashboard.tsx`: wire "Nhắn tin cho GV" → `/chats`, "Xem chi tiết học tập" / "Liên Kết Ngay" → `/family`, load real notifications via `getMyNotificationsAction()` instead of static fake HTML.

- [ ] **Step 5: Verify lint + typecheck & commit**

Run: `npm run lint` && `npx tsc --noEmit`
Expected: PASS.

```bash
git add app/(dashboard)
git commit -m "ui: make schedule, chats, diary, attendance, family, and dashboards fully responsive"
```

---

### Task 9: Decompose Monolithic Pages (`CourseDetail`, `TakeAssignment`, `Courses`, `Profile`, `Login`), Replace All `alert()/confirm()`, & Polish `useAntiCheat`

**Files:**
- Create: `app/(dashboard)/courses/[courseId]/components/CourseDocumentsTab.tsx`
- Create: `app/(dashboard)/courses/[courseId]/components/CourseQuestionsTab.tsx`
- Create: `app/(dashboard)/courses/[courseId]/components/QuestionForm.tsx`
- Modify: `app/(dashboard)/courses/[courseId]/page.tsx`
- Create: `app/(dashboard)/assignments/[assignmentId]/components/ExamResultView.tsx`
- Create: `app/(dashboard)/assignments/[assignmentId]/components/ExamQuestionCard.tsx`
- Create: `app/(dashboard)/assignments/[assignmentId]/components/ExamNavigator.tsx`
- Modify: `app/(dashboard)/assignments/[assignmentId]/page.tsx`
- Modify: `modules/assignments/hooks/useAntiCheat.ts`
- Modify: `app/(dashboard)/courses/page.tsx`
- Modify: `app/(dashboard)/profile/page.tsx`
- Modify: `app/(dashboard)/classes/TeacherClassesPage.tsx`
- Modify: `app/(dashboard)/classes/[classId]/tabs/{ClassQuizzesTab,ClassAnnouncementTab,ClassScheduleTab,ClassStudentTab}.tsx`
- Modify: `app/(dashboard)/grading/[submissionId]/page.tsx`

- [ ] **Step 1: Split `courses/[courseId]/page.tsx` (486 LOC → ~90 LOC shell + 3 focused components)**
  - Replace all `alert()` / `window.confirm()` with `useToast()` + `<ConfirmDialog>`.
  - Ensure form grids stack cleanly on mobile (`grid-cols-1 md:grid-cols-2`).

- [ ] **Step 2: Split `assignments/[assignmentId]/page.tsx` (329 LOC → ~120 LOC shell + 3 components) & fix bugs**
  - **Fix timer bug**: run a single `setInterval` when `hasTimeLimit && !resultData && !isLoading` (do NOT put `timeLeft` in `useEffect` dependency array); auto-submit when `timeLeft` reaches `0`.
  - **Auto-save exam draft**: persist/restore `answers` in `localStorage` keyed by `exam_draft_${assignmentId}` and clear on successful submit.
  - **Mobile exam UX**: sticky compact top bar on `< lg` showing timer + progress + collapsible question navigator drawer so students on phones don't have to scroll past 20 question buttons.
  - **Polish `useAntiCheat.ts`**: keep F12/Ctrl+Shift+I/J/C/U/S/P, contextmenu, copy/cut, visibilitychange, blur; raise DevTools dimension threshold to `220px` and require 2 consecutive checks to avoid false positives on zoomed screens/browser sidebars; wire `fullscreenchange` exit warning cleanly when already entered fullscreen.

- [ ] **Step 3: Replace all remaining `window.alert()` / `window.confirm()` calls across `courses`, `profile`, `classes`, `grading`**
  - Verify with grep: `Select-String ... -Pattern "\b(alert|confirm)\("` returns `0` matches in `app/`.

- [ ] **Step 4: Verify lint, type-check & build, then commit**

Run: `npm run lint` && `npx tsc --noEmit` && `npm run build`
Expected: All 3 exit `0`.

```bash
git add app modules
git commit -m "refactor: decompose monolithic pages, replace alert/confirm, fix exam timer and anti-cheat"
```

---

## Phase 5: Real E2E + Responsive Matrix Tests & CI Enforcement

### Task 10: Replace Theater Playwright Specs with Real Functional & Responsive Tests + Update Root CI

**Files:**
- Create: `tests/e2e/helpers/auth.ts` (mints real signed JWT session cookie using `JWT_SECRET` via `jose` for E2E without brittle DB seeding where possible, plus login UI helper)
- Create: `tests/e2e/responsive-matrix.spec.ts`
- Modify: `tests/e2e/anti-cheat.spec.ts`
- Modify: `tests/e2e/sidebar-responsive.spec.ts`
- Modify: `tests/e2e/ui-consistency.spec.ts`
- Modify: `../.github/workflows/ci-cd.yml` (add `npm run test:unit` step before E2E)

- [ ] **Step 1: Create `tests/e2e/helpers/auth.ts` to inject valid signed `session` cookies for `student`, `teacher`, `parent` AND test forged-cookie rejection**

```ts
// tests/e2e/helpers/auth.ts
import { SignJWT } from 'jose';
import type { BrowserContext } from '@playwright/test';

export async function injectSessionCookie(
  context: BrowserContext,
  user: { id: number; email: string; name: string; role: 'student' | 'teacher' | 'parent' },
  baseURL = 'http://localhost:3000'
) {
  const secret = new TextEncoder().encode(
    process.env.JWT_SECRET || 'ci-test-secret-key-1234567890'
  );
  const token = await new SignJWT(user)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('1h')
    .sign(secret);

  await context.addCookies([
    {
      name: 'session',
      value: token,
      url: baseURL,
      httpOnly: true,
      sameSite: 'Lax',
    },
  ]);
}
```

- [ ] **Step 2: Rewrite `tests/e2e/sidebar-responsive.spec.ts` & add `tests/e2e/responsive-matrix.spec.ts`**
  - Verify unauthenticated & forged-cookie requests to `/` and `/courses` redirect to `/login` (real E2E regression test for Phase 1!).
  - At `375×812` (mobile), `768×1024` (tablet), and `1280×800` (desktop):
    - Assert `document.documentElement.scrollWidth <= window.innerWidth` on `/login`, `/` (with authenticated cookie), `/schedule`, `/diary`, `/profile`, `/chats`.
    - On mobile `375×812`: click `[data-testid="sidebar-toggle-btn"]`, verify `[data-testid="main-sidebar"]` becomes visible inside viewport (`boundingBox.x >= 0`), click `[data-testid="sidebar-backdrop"]`, verify it slides out (`boundingBox.x < 0`).
    - On mobile `375×812`: open Header notification bell, assert dropdown fits completely inside viewport (`box.x >= 0 && box.x + box.width <= 375`).

- [ ] **Step 3: Rewrite `tests/e2e/anti-cheat.spec.ts` with real assertions (zero `typeof x === 'boolean'` tautologies)**
  - Add a dedicated unit test or real Playwright test mounting `useAntiCheat` (or hitting exam page with mocked action response) verifying:
    - `F12` event has `defaultPrevented === true` and increments `violationCount` to `1`.
    - `contextmenu` has `defaultPrevented === true` and increments `violationCount` to `2`.
    - 3rd violation (`visibilitychange` with `hidden = true`) triggers `onDisqualify` callback and renders the disqualification banner.

- [ ] **Step 4: Run full verification suite & update CI**

Run:
```powershell
npm run lint
npx tsc --noEmit
npm run test:unit
npm run build
npm run test:e2e
```
Expected: Every single command exits `0`, `0` lint warnings, all unit tests & Playwright E2E tests pass.

- [ ] **Step 5: Commit**

```bash
git add tests ../.github/workflows/ci-cd.yml
git commit -m "test: replace theater e2e tests with real auth, anti-cheat, and responsive matrix tests"
```

---

## Phase 6: Production Hardening — OWASP, Server-Enforced Exam Integrity & Hallmark UI Redesign

### Task 11: OWASP Security Headers, Rate Limiting, Token Revocation & Audit Logging

**Files:**
- Modify: `next.config.ts`
- Create: `lib/rate-limit.ts`
- Create: `lib/turnstile.ts`
- Create: `lib/audit.ts`
- Modify: `modules/auth/utils/auth.util.ts`
- Modify: `modules/auth/controller/auth.action.ts`
- Modify: `modules/profile/controller/profile.action.ts`
- Test: `tests/unit/rate-limit.test.ts`

- [ ] **Step 1: Add OWASP Security Headers in `next.config.ts`**
  - Configure `async headers()` returning `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, and a baseline `Content-Security-Policy` (`default-src 'self'`, allowing configured Socket URL in `connect-src`).

- [ ] **Step 2: Implement sliding-window `lib/rate-limit.ts` & `lib/turnstile.ts`**
  - Support Upstash Redis (`UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN`) in production with an automatic in-memory sliding-window fallback for local dev/tests.
  - Apply rate limits to `loginAction` (5/min), `registerAction` (3/10min), `requestOtpAction` (3/15min), `changePasswordAction` (5/15min + max OTP attempt lockout), and `submitAssignmentAction`.
  - Add Cloudflare Turnstile server verification in `lib/turnstile.ts` for public `loginAction` & `registerAction` (bypassed only when `TURNSTILE_SECRET_KEY` is unset in local/CI test env).

- [ ] **Step 3: Add `token_version` revocation & `lib/audit.ts`**
  - Check `token_version` against DB during session verification and increment `token_version` on password change or account deactivation (`is_active = false`) so old JWTs are revoked immediately.
  - Create `lib/audit.ts` to record immutable security events (`login_failed`, `password_changed`, `grade_updated`, `submission_disqualified`, `class_deleted`).

- [ ] **Step 4: Write unit tests for rate-limit threshold & window reset, run `tsc`, and commit**

Run: `npx vitest run tests/unit/rate-limit.test.ts` && `npx tsc --noEmit`
Expected: PASS.

---

### Task 12: Server-Enforced Exam Integrity (Anti-Cheat Beyond Client JS)

**Files:**
- Create: `migrations/001_exam_sessions.sql`
- Create: `modules/assignments/services/exam-session.service.ts`
- Modify: `modules/assignments/controller/assignment.action.ts`
- Modify: `modules/assignments/controller/submission.action.ts`
- Modify: `modules/assignments/hooks/useAntiCheat.ts`
- Modify: `app/(dashboard)/assignments/[assignmentId]/page.tsx`
- Test: `tests/unit/exam-session.test.ts`

> **Anti-Pattern Warning (Do NOT implement):** Do NOT add client-side AES/XOR encryption of JSON payloads in React. Any key shipped in browser JS is trivially extracted via devtools/breakpoints and adds complexity without real security over HTTPS/TLS 1.3 + Zero-Trust server validation.

- [ ] **Step 1: Add `exam_session` & `exam_violation_log` SQL tables (`migrations/001_exam_sessions.sql`)**
  - `exam_session`: `session_id`, `assignment_id`, `student_id`, `started_at`, `expires_at`, `status` (`'in_progress' | 'submitted' | 'disqualified'`), `violation_count`.
  - `exam_violation_log`: `id`, `session_id`, `reason`, `created_at`.

- [ ] **Step 2: Implement server-side exam session & atomic submit**
  - Start or resume `exam_session` on server when student opens an exam; compute `remainingSec` from `expires_at - now()` on server so F5 cannot reset the timer or violation count.
  - Add `reportExamViolationAction(sessionId, reason)` to persist violations server-side and atomically flip `status = 'disqualified'` when `violation_count >= max_violations`.
  - Make `submitAssignmentAction` ignore client `timeSpentSec`, enforce `now() <= expires_at + 30s`, and use an atomic SQL update (`UPDATE exam_session SET status = 'submitted' WHERE session_id = $1 AND student_id = $2 AND status = 'in_progress' RETURNING *`) to defeat parallel race-condition submissions.

- [ ] **Step 3: Deterministic per-student shuffling & `strict_proctoring` flow**
  - Deterministically shuffle questions and MCQ options per student on server seeded by `HMAC(JWT_SECRET, assignmentId + ':' + studentId)` (never sending `is_correct`, `correct_answer`, or `rubric` to the browser).
  - Add explicit `strict_proctoring` flag & pre-exam rules modal so Fullscreen activates on a real user click.

- [ ] **Step 4: Unit test deterministic shuffling, server timer expiration, and violation threshold disqualification**

Run: `npx vitest run tests/unit/exam-session.test.ts` && `npx tsc --noEmit`
Expected: PASS.

---

### Task 13: Upload Hardening, Presigned File Storage, DB Migrations & Pagination

**Files:**
- Create: `lib/file-validation.ts`
- Modify: `modules/courses/controller/document.action.ts`
- Modify: `app/api/files/[fileId]/route.ts`
- Create: `migrations/002_indexes.sql`
- Create: `scripts/ensure-mongo-indexes.ts`
- Test: `tests/unit/file-validation.test.ts`

- [ ] **Step 1: Implement `validateFileMagicBytes(buffer, allowedTypes)` & `MAX_UPLOAD_BYTES` (15 MB) in `lib/file-validation.ts`**
  - Reject spoofed MIME types or extensions (e.g. `.html`, `.svg`, or executables disguised as `.pdf`/`.png`).

- [ ] **Step 2: Harden `app/api/files/[fileId]/route.ts` & define `StorageProvider` for Presigned URLs**
  - Enforce ownership/enrollment authorization before streaming files and issue short-lived HMAC signed URLs (5–10 min TTL).
  - Define a `StorageProvider` interface to migrate large PDFs/videos from MongoDB GridFS to Cloudflare R2 / AWS S3 Presigned URLs so Vercel Serverless functions do not buffer large streams in memory.

- [ ] **Step 3: Add DB indexes, pagination & Socket deployment boundary**
  - Create `migrations/002_indexes.sql` and `scripts/ensure-mongo-indexes.ts` (`notification: { recipient_id: 1, recipient_type: 1, created_at: -1 }`, `validation: { pg_submission_id: 1 }`, `chat_messages: { conversation_id: 1, created_at: 1 }`).
  - Add offset/cursor pagination on courses, submissions, notifications, and students lists.
  - Document deployment boundary for `socket-server.js` (dedicated Node host like Railway/Fly.io with `wss://`, or serverless Realtime provider) since Vercel Serverless does not host persistent WebSockets.

- [ ] **Step 4: Unit test magic-byte validator against valid PDF/PNG/JPEG and spoofed HTML/SVG buffers**

Run: `npx vitest run tests/unit/file-validation.test.ts` && `npx tsc --noEmit`
Expected: PASS.

---

### Task 14: "Paper & Chalkboard" Design System, UI Conventions & Anti-Slop Redesign

**Files:**
- Create: `DESIGN.md` (locked custom design system & UI convention spec)
- Modify: `package.json` (add `lucide-react`)
- Modify: `app/globals.css`
- Modify: `app/layout.tsx`
- Modify: `app/login/page.tsx`
- Modify: `app/components/layout/{Sidebar,Header}.tsx`
- Modify: `app/(dashboard)/page.tsx`
- Modify: `app/(dashboard)/assignments/[assignmentId]/page.tsx`
- Modify: `app/(dashboard)/schedule/page.tsx`
- Modify: `app/(dashboard)/courses/page.tsx`

- [ ] **Step 1: Define "Paper & Chalkboard" Design Tokens (`app/globals.css` & `DESIGN.md`)**
  - Declare all color, radius, and typography tokens in `:root` (zero raw hex/font literals outside tokens):
    ```css
    :root {
      --bg-canvas: #F7F5F0;
      --bg-surface: #FFFFFF;
      --bg-subtle: #EFECE4;
      --border-subtle: #E4DFD3;
      --border-strong: #CFC8B8;

      --ink-primary: #1C1B18;
      --ink-secondary: #4A463E;
      --ink-muted: #6B665C;

      --brand-primary: #1F5E5B;
      --brand-primary-hover: #184C49;
      --brand-tint: #E6F0EF;

      --brand-accent: #D4652A;
      --brand-accent-tint: #FBECE3;

      --status-success: #2B7A4B;
      --status-danger: #C43E3E;
      --status-warning: #B7791F;

      --radius-sm: 6px;
      --radius-md: 10px;
      --radius-lg: 14px;
    }
    ```
  - Enforce `overflow-x: clip` on `html, body` (never `hidden`, never `100vw`).
  - Add `:focus-visible { outline: 2px solid var(--brand-primary); outline-offset: 2px; }` on all interactive controls and `@media (prefers-reduced-motion: reduce)` fallback.

- [ ] **Step 2: Configure Vietnamese-Complete Typography (`app/layout.tsx`)**
  - Load Google Fonts via `next/font/google`: `Bricolage_Grotesque` (`--font-display`), `Be_Vietnam_Pro` (`--font-sans`), and `JetBrains_Mono` (`--font-mono`).
  - Enforce 5-level typographic scale:
    - Page Title: `22px` mobile / `26px` desktop (`font-semibold`, `tracking-[-0.02em]`)
    - Section Title: `17–18px` (`font-semibold`)
    - Card / Item Title: `15px` (`font-medium`)
    - Body: `14–15px` (`leading-relaxed`)
    - Caption / Table Header / Label: `12–13px`, sentence case (ban `uppercase tracking-widest` eyebrows)
  - Require `font-mono tabular-nums` on grades, exam timers, student codes, and question counters.

- [ ] **Step 3: Enforce Strict Anti-Slop UI Conventions (`DESIGN.md`) & Redesign Priority Screens**
  - **90 / 8 / 2 Color Discipline:** 90% neutral canvas/surface/ink, 8% `--brand-primary`, 2% `--brand-accent` & semantic states. Ban rainbow per-tab/per-card color themes and purple-to-blue gradients; distinguish 3 roles solely via a compact Sidebar role pill and role-specific navigation.
  - **Surfaces & Borders:** Strictly use `--radius-sm` / `--radius-md` / `--radius-lg` (ban `rounded-3xl`, `rounded-[2rem]`, `rounded-[3rem]`). Use `1px solid var(--border-subtle)` borders instead of heavy shadows (ban `border-4`, `border-b-8`, fake 3D `shadow-[0_6px_0_...]`, and nested card-in-card — separate sub-items with `divide-y` or `--bg-subtle`).
  - **Icons & Motion:** Install `lucide-react` (`strokeWidth={1.75}`, sizes `16px` inline, `18–20px` nav, `28–32px` empty state). Ban all UI emojis (`🚀`, `📚`, `🔔`, `🏠`, `🚪`, etc.), ban `transition-all`, `animate-bounce`, `animate-ping`, and login background blobs; allow only `150ms ease-out` transitions on `color`, `background-color`, `border-color`, `opacity`, and `transform`.
  - **Layout & Focus Exam Mode:** Apply `max-w-6xl` for dashboards/lists/schedule, `max-w-3xl` for forms/profile/grading, and `max-w-4xl` for a distraction-free Exam Mode with a minimal sticky top bar (title, timer, submit) detached from the dashboard Sidebar/Header. Standardize Page Header (title + 1-sentence subtitle left, max 1 primary action right, stacking cleanly on mobile), touch targets `>= 44px`, and responsive tables/chat/schedule layouts.
  - Apply across `app/login/page.tsx`, `Sidebar.tsx`, `Header.tsx`, dashboards, `schedule/page.tsx`, `courses/page.tsx`, and `assignments/[assignmentId]/page.tsx`.

- [ ] **Step 4: Verify Design System, Build, Sloplint & Responsive Matrix**
  - Run `npm run lint`, `npx tsc --noEmit`, and `npm run build` (all must exit `0`).
  - Run Hallmark `sloplint.mjs --render` against `http://localhost:3000` (or audit against `DESIGN.md`) and fix every `FAIL` / resolve every `REFLEX`.
  - Re-run Playwright responsive matrix across `375px`, `768px`, and `1280px`.

---

### Task 15: Automated CI Guardrails, Vietnamese Search/WebKit Craft & KKPF-Style Handoff (`agent.md`)

**Files:**
- Create: `scripts/ci/check-guardrails.mjs`
- Create: `lib/search.ts`
- Create: `tests/unit/search.test.ts`
- Modify: `playwright.config.ts`
- Modify: `../.github/workflows/ci-cd.yml`
- Modify: `app/(dashboard)/assignments/[assignmentId]/components/ExamQuestionCard.tsx`
- Modify: `agent.md`

- [ ] **Step 1: Add automated static guardrail script (`scripts/ci/check-guardrails.mjs`) & wire into CI**
  - Enforce before `npm run lint` in `../.github/workflows/ci-cd.yml`:
    - Every `app/**/page.tsx` file is `<= 400` lines (prevents monolithic page bloat).
    - Zero occurrences of `token.split`, `window.alert(`, `window.confirm(`, `dangerouslySetInnerHTML`, `eval(`, `rounded-[3rem]`, `border-b-8`.
    - Zero raw UI emoji icons inside `app/components/layout/`.

- [ ] **Step 2: Vietnamese accent-insensitive search (`lib/search.ts`) & exam anchor craft**
  - Implement `normalizeVietnamese(text: string): string` using NFD diacritic stripping + `đ/Đ → d` replacement, and cover it with `tests/unit/search.test.ts` (e.g., `"toan"` matches `"Toán học"`, `"duong"` matches `"Đường"`).
  - Apply `normalizeVietnamese` across class, course, student, and question-bank search/filter inputs.
  - Add `scroll-margin-top` to exam question anchors in `ExamQuestionCard.tsx` so jumping to a question from the navigator never hides its header behind the sticky exam top bar.

- [ ] **Step 3: Isolate E2E environment, add WebKit iOS checks & file magic-byte verification**
  - Configure `playwright.config.ts` and CI to load an isolated `.env.test` / explicit test environment so running `npm run test:e2e` never reads `.env.local` or mutates live Neon/MongoDB Atlas data.
  - Add a Playwright WebKit project targeting mobile iOS viewport/keyboard behavior on Chat (`chats/[contactId]`) and Exam essay input.
  - Assert real file magic bytes (`%PDF-`, `\x89PNG`) and `Content-Type` on `/api/files/[fileId]` responses in E2E/integration tests so misconfigured routes can never return HTML disguised as a downloadable file.

- [ ] **Step 4: Rewrite `agent.md` in concise KKPF handoff format**
  - Replace the bloated generic `agent.md` with a crisp operational handoff document containing:
    1. **Architecture & File Map** (routes, modules, dual-DB ownership, storage & socket boundaries).
    2. **Common Workflows** (adding a module, server action, DB migration, or UI screen).
    3. **Fragile Invariants & Protecting Tests** (JWT signature verification, cross-role ID isolation, scroll-lock boundary between Dashboard and Focus Exam/Public pages, server exam timer, iOS chat viewport).
    4. **Copy-Paste CI Verification Commands** (`check-guardrails.mjs`, `lint`, `tsc --noEmit`, `test:unit`, `build`, `test:e2e`).

---

## Self-Review Summary

- **Spec coverage:** Security/Auth (Tasks 1–3), DB & Cross-role bugs (Tasks 4–5), Type/ESLint strictness (Task 6), Shared UI + full Responsive UI across mobile/tablet/desktop (Tasks 7–9), Real unit + E2E + responsive matrix tests & CI (Task 10), OWASP & Rate Limiting/Audit (Task 11), Server-enforced Exam Integrity (Task 12), Upload/Storage/Indexes/Pagination (Task 13), "Paper & Chalkboard" Design System & Anti-Slop UI Redesign (Task 14), and Automated CI Guardrails, Vietnamese Search/WebKit Craft & KKPF-Style Handoff (Task 15).
- **Zero placeholders:** Every task specifies exact files, exported interfaces, concrete code/fixes, and exact verification commands.
- **Type consistency:** `AuthUser`, `UserRole`, `ActionResult<T>`, `ok`/`fail`, `getSessionUser`/`requireAuth`, `isOwnMessage`, `autoGradeSubmission`, and `useToast` signatures match consistently across all tasks.
