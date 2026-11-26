# CollabSpace Frontend Rebuild — Execution Plan (5-Day Delivery)

## Context

**User Request Summary**
Scaffold and implement the CollabSpace frontend **from scratch** in `C:\Users\Ziad\Desktop\Projects_Githup\Collabspace` (currently contains only the brief, Figma files, and Postman collection). Build a polished, Vercel-deployable Next.js app matching the Figma design, wired to the real API at `https://collabspace.huma-volve.com`. This turn is **planning only**: no code, no file changes.

**Established Findings Used**
- Figma: Inter (Regular/Medium/SemiBold); Primary `#005AFB`, Secondary `#27272B`, Background `#F6F8FA`, White `#ffffff`; light card UI; **TOP navigation** (logo + Dashboard/Projects/Tasks/Chats/Meetings/Reports + global Search + notifications + user menu), no sidebar. Screen index (PDF p.4) covers Dashboard, Projects, Tasks, Chats, Meetings, Reports, Settings, plus Sign In/Sign Up (p.16–17).
- Postman: 86 endpoints / 13 modules; envelope `{ success, message, data, errors? }`; Bearer Sanctum token from `data.token`; roles Admin / Project Manager / Team Member.
- Raw-body-wins mismatches: Change Password → `password`/`password_confirmation`; Schedule Meeting → `participants`; Mark Attendance → `attendance:[{user_id,attended}]`; Generate Summary → `transcript`; AI Ask → `query`.
- Known working login: `abanoubtalaat555@gmail.com` / `NewPassword123`.
- Live reference routes: `/login`, `/`, `/projects`, `/projects/{id}` (Overview/Tasks/Teams/Files), `/tasks`, `/chats`, `/meetings`, `/reports`. Reference `/files` is 404.
- Real API is source of truth; typed service layer must support per-endpoint mock fallback. Chat is **REST-only polling** — no websockets.

**Uncertainties Resolved by Decision (override if desired)**
1. `/files` 404 in reference → **implement a real global `/files` page** (Figma p.66) in FU5; it is cheap and Figma-mandated.
2. Figma export has no numeric spacing/radius/breakpoints → **8px spacing scale, 12px card radius, 6px control radius, Tailwind sm/md/lg/xl breakpoints**; light-only (no dark mode).
3. Docs' Admin/PM credentials may be stale → **E2E uses the known Team Member credential** for read flows; write/admin flows verified with MSW fixtures + role-guard unit tests.
4. Chart library unspecified → **Recharts** (Figma uses bar/area charts). Tables → `@tanstack/react-table`.
5. Token storage → **httpOnly cookie** set by a Next.js auth route; all API traffic goes through one typed gateway route handler (no token in JS, no CORS issues).
6. No blocking questions remain; proceed on the above decisions.

---

## Stack & Project Structure

**Stack (locked):** Next.js 15 App Router · TypeScript `strict` · Tailwind CSS 3.4 + CSS variables · shadcn-style local primitives on Radix UI · TanStack Query v5 · React Hook Form + Zod + `@hookform/resolvers` · `lucide-react` · `recharts` · `@tanstack/react-table` · `date-fns` · `clsx` + `tailwind-merge` · `sonner` · MSW (per-endpoint mock fallback) · Vitest + React Testing Library · Playwright. Node 24 / npm 11 (npm only).

```
Collabspace/
├─ .env.example  .gitignore  eslint.config.mjs  middleware.ts
├─ next.config.ts  package.json  postcss.config.mjs  tailwind.config.ts
├─ tsconfig.json  vitest.config.ts  vitest.setup.ts  playwright.config.ts
├─ src/
│  ├─ app/
│  │  ├─ layout.tsx  globals.css  not-found.tsx  error.tsx  loading.tsx
│  │  ├─ (auth)/layout.tsx  (auth)/login/page.tsx  (auth)/signup/page.tsx
│  │  ├─ (app)/layout.tsx  (app)/page.tsx
│  │  ├─ (app)/projects/page.tsx  (app)/projects/[id]/layout.tsx
│  │  ├─ (app)/projects/[id]/page.tsx  (app)/projects/[id]/tasks/page.tsx
│  │  ├─ (app)/projects/[id]/teams/page.tsx  (app)/projects/[id]/files/page.tsx
│  │  ├─ (app)/tasks/page.tsx  (app)/chats/page.tsx  (app)/meetings/page.tsx
│  │  ├─ (app)/reports/page.tsx  (app)/files/page.tsx
│  │  ├─ (app)/settings/{profile,password,notifications,workspace,meetings,chat,users,ai,audit}/page.tsx
│  │  └─ api/auth/{login,logout,session}/route.ts  api/gateway/[...path]/route.ts
│  ├─ components/ui/**        (foundation-owned primitives)
│  ├─ components/layout/**    (top-nav, user-menu, notifications-popover, global-search, mobile-nav)
│  ├─ components/common/**    (page-header, data-table, pagination, stat-card, role-guard, states)
│  ├─ features/<module>/**    (feature-owned: components, hooks, views)
│  ├─ lib/api/{client,envelope,errors,queryKeys,config}.ts
│  ├─ lib/api/services/<module>.ts   (one file per owner)
│  ├─ lib/api/mocks/server.ts + fixtures/<module>.ts
│  ├─ lib/auth/{session,roles,permissions}.ts
│  ├─ lib/hooks/*  lib/utils/*
│  ├─ schemas/<module>.ts
│  └─ types/{api,entities}.d.ts
└─ tests/e2e/{auth,projects,kanban}.spec.ts  scripts/api-smoke.mjs
```

**Ownership rule:** a task may write **only** its listed files. Cross-unit imports are read-only. Any new shared primitive must be created inside the unit's own `features/<module>/components/` and flagged for promotion; never edit `components/ui/**`, `components/layout/**`, `lib/api/core`, `middleware.ts`, or another unit's files.

---

## Foundation Phase (Wave 0 — exact files to create)

Blocking prerequisite: API client, envelope/error handling, auth session, gateway, role guards and top-nav layout must exist before any feature page.

1. **Tooling/config:** `package.json`, `tsconfig.json`, `next.config.ts`, `tailwind.config.ts`, `postcss.config.mjs`, `eslint.config.mjs`, `vitest.config.ts`, `vitest.setup.ts`, `playwright.config.ts`, `.env.example`, `.gitignore`.
2. **Design tokens & global styles:** `src/app/globals.css` (CSS vars for the 4 hex colors, Inter via `next/font`, spacing/radius scale), `tailwind.config.ts` theme extension.
3. **API core:** `src/lib/api/config.ts`, `envelope.ts` (unwrap `{success,message,data,errors}`), `client.ts` (`request<T>(endpoint, opts)` with per-endpoint `mockKey`, MSW fallback when `NEXT_PUBLIC_USE_MOCKS=true` or `MOCK_ENDPOINTS=key1,key2`), `errors.ts` (typed `ApiError`), `queryKeys.ts`, `mocks/server.ts`.
4. **Auth/session:** `src/app/api/auth/login/route.ts` (posts credentials upstream, sets httpOnly `collabspace_token` from `data.token` + non-sensitive `collabspace_role` cookie), `logout/route.ts`, `session/route.ts`, `src/app/api/gateway/[...path]/route.ts` (forward JSON/multipart to `/api/v1/*` with Bearer), `middleware.ts` (route protection + role gates), `src/lib/auth/{session,roles,permissions}.ts`, `src/lib/api/services/auth.ts`, `src/lib/api/services/notifications.ts`, `src/lib/hooks/use-auth.ts`.
5. **UI primitives:** all `src/components/ui/*.tsx` (button, input, label, textarea, select, checkbox, card, dialog, dropdown-menu, tabs, table, badge, avatar, skeleton, popover, tooltip, progress, separator, spinner, toast via `sonner`, empty-state, error-state).
6. **Shell & common:** `src/components/layout/{top-nav,user-menu,notifications-popover,global-search,mobile-nav}.tsx`, `src/components/common/{page-header,data-table,pagination,stat-card,role-guard,confirm-dialog}.tsx`, `src/app/layout.tsx`, `src/app/(app)/layout.tsx`, `src/app/(auth)/*`, `src/app/{not-found,error,loading}.tsx`, temporary placeholder `src/app/(app)/page.tsx` (handed to FU1).
7. **Types & utilities:** `src/types/{api,entities}.d.ts` (Project, Task, Team, User, Meeting, FileItem, Message, Notification, Report), `src/lib/utils/{cn,format,dates}.ts`, `src/lib/hooks/use-debounce.ts`.
8. **Test harness + auth E2E:** `vitest.setup.ts`, `tests/e2e/helpers/login.ts`, `tests/e2e/auth.spec.ts`, `scripts/api-smoke.mjs`.

---

## Task Dependency Graph

| Task | Depends On | Reason |
|------|------------|--------|
| T0 Foundation | None | All pages need client, auth, tokens, shell, primitives and types |
| T1 Dashboard, Reports & AI | T0 | Consumes gateway, shell, entities, chart/table primitives |
| T2 Projects & Workflows | T0 | Consumes shell, project entity types, role guards |
| T3 Tasks & Kanban | T0, T2 | Needs `projects/[id]/layout.tsx` tab shell from T2; project filter options |
| T4 Teams & Roles | T0, T2 | Renders inside project detail tab layout from T2 |
| T5 Files & Global Files | T0, T2 | Renders inside project detail tab layout from T2 |
| T6 Chat & Meetings | T0, T2 | Project-scoped views need project context/types from T0/T2 |
| T7 Profile, Settings & Admin | T0 | Independent forms; uses auth session + role guards |
| T8 Integration, QA & Deploy Prep | T1–T7 | Needs all routes present for build, Playwright and visual QA |

**Critical path:** T0 → T2 → T3/T4/T5 → T8.

---

## Parallel Execution Graph

```
Wave 1 (blocking):
└── T0 Foundation

Wave 2 (start together after T0):
├── T1 Dashboard, Reports & AI
├── T2 Projects & Workflows        <-- must land projects/[id]/layout.tsx first
└── T7 Profile, Settings & Admin

Wave 3 (start together after T2 layout lands):
├── T3 Tasks & Kanban
├── T4 Teams & Roles
├── T5 Files & Global Files
└── T6 Chat & Meetings

Wave 4 (after all features):
└── T8 Integration, QA & Deploy Prep
```

Estimated speedup vs sequential: ~55–60%. T1 and T7 need no T2 output.

---

## Tasks

### Task 0: Foundation — API core, auth, shell, design system, test harness
**Description:** Create all files in the Foundation Phase list. Implement the gateway proxy with JSON + multipart forwarding and Bearer injection; httpOnly cookie auth; `permissions.can(user, action, resource)` for Admin-only, Admin+PM, Admin+Project Creator, Admin+Team Lead and author-only gates; top-nav shell matching Figma; typed envelope client with MSW per-endpoint fallback; login/signup pages with React Hook Form + Zod; 8px/12px design tokens; Vitest and Playwright setup.
**Delegation Recommendation:**
- Category: `deep-high` — cross-cutting architecture decisions (token handling, gateway, mock fallback) have no in-repo precedent and must be settled from invariants.
- Skills: [`programming`, `frontend`, `ui-styling`, `ui-ux-pro-max`]
**Depends On:** None
**Acceptance Criteria:**
- `npm run typecheck`, `npm run lint`, `npm run build` all pass on a clean scaffold.
- `client.request` unit tests (red→green) prove envelope unwrap, `ApiError` mapping on `success:false`/422, and MSW fallback toggling per endpoint key.
- Gateway unit test proves Bearer header injection and multipart passthrough; gateway never accepts a client-supplied token.
- Middleware unit tests prove: unauthenticated redirect to `/login`; Admin-only route blocked for Team Member; PM allowed on create-project routes; author-only message edit gate.
- `/login` renders on desktop + mobile, submits with Zod validation, sets cookie on success, redirects to `/`; `tests/e2e/auth.spec.ts` passes with the known Team Member credential.
- Top nav shows all 6 links, global Search, notifications, user menu with Profile/Password/Notifications/Workspace/Meetings/Chat settings + Sign out.

### Task 1: Dashboard, Reports & AI Assistant
**Description:** Build `/` dashboard from `/api/v1/dashboard` (KPI cards, Project Overview chart, Active Projects, Recent Files, Deadlines & Tasks, Teams Status, Upcoming Meetings, AI Assistant) and `/reports` from the 5 reports endpoints. Implement `POST /ai/ask` with the raw `query` field. Use Figma p.12/18/19/22 and p.52/56/57 layouts.
**Delegation Recommendation:** Category `deep-low`; Skills [`programming`, `frontend`, `ui-styling`, `ui-ux-pro-max`].
**Depends On:** T0
**Acceptance Criteria:**
- Vitest tests written first for `dashboard.ts`/`reports.ts` mapping and `aiAsk` payload (`query`, not `prompt`); all green.
- Dashboard renders with loading skeletons, empty state, and error retry; KPI values/units formatted from API data, never hard-coded.
- Reports page renders Project Progress, Completion Rates, Worker Activity Rate, Detailed Reports form with report-type and period selects.
- AI Assistant submit sends `{ query }` and renders answer/error/loading; no websocket code.
- Responsive: 4→2→1 KPI grid, charts resize; zero horizontal overflow at 375px.

### Task 2: Projects & Workflows
**Description:** Build `/projects` (filterable table: name, dates, status, files, teams, priority; search; sort; Add Project), `/projects/[id]/layout.tsx` (tab shell Overview/Tasks/Teams/Files with Links to sibling routes), `/projects/[id]` Overview (description, progress chart, product details, team members), and Create Project modal. Services use `GET/POST/PUT/DELETE /projects`, `/projects/{id}/overview`, `/projects/{id}/teams`. Gate create on Admin+PM, delete on Admin+Creator.
**Delegation Recommendation:** Category `deep-low`; Skills [`programming`, `frontend`, `ui-styling`, `ui-ux-pro-max`].
**Depends On:** T0
**Acceptance Criteria:**
- Vitest tests first for Zod create-project schema, query-param serialization (`status`, `priority`, `search`, `sort`, `page`, `per_page`), and role-gate calls; all green.
- `src/app/(app)/projects/[id]/layout.tsx` exists with the 4 tab links and is stable for T3/T4/T5 to build under.
- List table has loading skeleton, empty state, error state, pagination, and working filters.
- Create Project modal validates fields, sends `teams:[ids]` + `members:[{user_id,role}]`, shows toast on success and invalidates queries.
- Delete action is hidden/disabled for unauthorized roles.

### Task 3: Tasks & Kanban
**Description:** Build `/tasks` (All tasks / My tasks filters, filter chips, table view, timeline) and `/projects/[id]/tasks` (4-column Kanban: To Do / In Progress / In Review / Completed with drag-and-drop via `PATCH /tasks/{id}/status`), Create Task modal, Task Details panel, table view, timeline view. Use `/tasks`, `/projects/{id}/tasks/kanban`, `/tasks/{id}`, `/tasks/{id}/assign`.
**Delegation Recommendation:** Category `deep-low`; Skills [`programming`, `frontend`, `ui-styling`, `ui-ux-pro-max`].
**Depends On:** T0, T2
**Acceptance Criteria:**
- Vitest tests first for status mapping (`Pending→pending`, etc.), filter serialization, and optimistic update rollback on failed status PATCH; all green.
- Kanban loads from `/projects/{id}/tasks/kanban`; drag-drop is optimistic with rollback + error toast.
- Card shows priority, due date, progress, assignee; Add Task per column; views switch between board/table/timeline.
- Loading/empty/error states for every view; 4→2→1 column responsive behavior.
- `tests/e2e/kanban.spec.ts` (may run against MSW fixture) passes: load board, move a card, assert UI reflects new status.

### Task 4: Teams & Roles
**Description:** Build `/projects/[id]/teams` (team groups with leader + member task ratios like `12/20`, progress %, project team assignment) and a lightweight `/teams` list. Use `GET /team-roles`, `GET/POST/PUT/DELETE /teams`, `/teams/{id}/members`, `/projects/{id}/teams`, `POST /projects/{id}/teams`, `DELETE /projects/{id}/teams/{teamId}`. Gate delete team Admin-only; update team Admin+Team Lead; create team Admin+PM.
**Delegation Recommendation:** Category `deep-low`; Skills [`programming`, `frontend`, `ui-styling`, `ui-ux-pro-max`].
**Depends On:** T0, T2
**Acceptance Criteria:**
- Vitest tests first for role-label mapping from `/team-roles` and permission checks; all green.
- Project Teams tab renders assigned teams with leader badge and task ratio; assign/remove team mutates correctly.
- Create Team modal sends `members:[{user_id,role_in_team}]`; invalid role surfaces API 422 message.
- Unauthorized actions hidden or disabled; no client-side-only security assumption (gateway/middleware also gate).

### Task 5: Files & Global Files
**Description:** Build `/files` (global file list with search/filters — decision: implement properly) and `/projects/[id]/files` (Recent Files + All Files grid, folders and file filter, Upload, Download, Delete). Use `GET /files`, `GET /files/{id}`, `GET /files/{id}/download`, `DELETE /files/{id}`, `POST /files` multipart with `project_id` or `task_id`.
**Delegation Recommendation:** Category `deep-low`; Skills [`programming`, `frontend`, `ui-styling`, `ui-ux-pro-max`].
**Depends On:** T0, T2
**Acceptance Criteria:**
- Vitest tests first for file filters, MIME/size formatting, and multipart body construction; all green.
- Both file views render with loading/empty/error states; download triggers real `/files/{id}/download` via gateway.
- Upload validates ≤20MB client-side, shows progress, invalidates file queries on success.
- Delete uses confirm dialog and refreshes list.

### Task 6: Collaboration — Chat & Meetings
**Description:** Build `/chats` (Inbox/DMs, project chat, channels, threads, file attachments, in-chat search) using REST-only polling (`refetchInterval: 15000`) and the 7 chat endpoints; and `/meetings` (calendar/Upcoming, Create meeting modal with `participants`, invite participants, meeting detail with AI Summary / Note / Comments, Generate Summary with `transcript`, Mark Attendance with `attendance:[{user_id,attended}]`, Convert action items to tasks). Author-only edit message gate; no websockets.
**Delegation Recommendation:** Category `deep-low`; Skills [`programming`, `frontend`, `ui-styling`, `ui-ux-pro-max`].
**Depends On:** T0, T2
**Acceptance Criteria:**
- Vitest tests first prove all 5 raw-body-wins payloads used by this unit (`participants`, `attendance`, `transcript`, plus `query` delegated to T1) are sent verbatim; all green.
- Chat uses REST polling only — grep of owned files contains no `WebSocket`, `socket.io`, or `pusher` references.
- Threaded replies, edit (author/Admin only), delete, mark-read, unread count all wired; loading/empty/error states present.
- Meetings calendar shows upcoming events; create, attendance, generate summary, apply fix/convert-to-task wired with loading/error handling.

### Task 7: Profile, Settings & Admin
**Description:** Build `/settings/profile`, `/settings/password`, `/settings/notifications`, `/settings/workspace`, `/settings/meetings`, `/settings/chat`, `/settings/users` (Admin CRUD), `/settings/ai` (Admin AI settings), `/settings/audit` (Admin/PM audit logs), plus a profile popover page. Use profile endpoints (`/auth/me`, multipart `/auth/profile`, `/auth/profile/avatar`, change password with raw `password`/`password_confirmation`, `/auth/profile/tasks`, `/auth/profile/files`), `/users/*`, `/ai/settings`, `/audit-logs`.
**Delegation Recommendation:** Category `deep-low`; Skills [`programming`, `frontend`, `ui-styling`, `ui-ux-pro-max`].
**Depends On:** T0
**Acceptance Criteria:**
- Vitest tests first for all form schemas, avatar constraints (jpg/png/webp, ≤2MB), and change-password payload key names; all green.
- Every settings page has save/loading/error/success states; password change sends `password` + `password_confirmation`.
- Admin-only pages (`/settings/users`, `/settings/ai`) are route-gated and UI-hidden for PM/Member; audit logs visible to Admin+PM.
- This unit never blocks P0: all its files are independent of T1–T6.

### Task 8: Integration, QA & Deploy Prep
**Description:** Integrate all routes, run full verification, fix cross-cutting defects, polish responsive states, and confirm Vercel deployability. Add `tests/e2e/projects.spec.ts`; run Playwright auth/project/kanban smoke; run visual QA on desktop/mobile; verify env docs and build output.
**Delegation Recommendation:** Category `deep-low`; Skills [`programming`, `playwright`, `visual-qa`, `review-work`, `refactor`].
**Depends On:** T1, T2, T3, T4, T5, T6, T7
**Acceptance Criteria:**
- `npm run lint`, `npm run typecheck`, `npm test -- --run`, `npm run build`, `npx playwright test` all pass with zero errors.
- Playwright smoke covers login, projects list/detail, and kanban status update.
- All P0 flows show loading/empty/error states; role guards verified for Admin/PM/Member; no horizontal overflow at 375px.
- `next build` succeeds with `NEXT_PUBLIC_API_BASE_URL` set; `.env.example` documents every required variable; no secrets committed.
- Deploy preview is ready (actual `vercel deploy` only on explicit user request).

---

## Commit Strategy

Atomic, conventional commits; **one unit per commit pair**, never mix units. TDD red→green is represented as two commits per unit:

1. `test(foundation): add envelope, gateway and auth guard specs` (red)
2. `feat(foundation): add typed gateway client, httpOnly auth, top-nav shell and tokens` (green)
3. `chore: configure Next.js, Tailwind, Vitest and Playwright` (may be folded into #2)
4. `test(dashboard): add dashboard, reports and AI payload specs` → `feat(dashboard): implement dashboard, reports and AI assistant`
5. `test(projects): add project CRUD and role gate specs` → `feat(projects): implement project list, detail tabs and create flow`
6. `test(tasks): add kanban status mapping and rollback specs` → `feat(tasks): implement kanban, table and timeline views`
7. `test(teams): add team role mapping specs` → `feat(teams): implement teams list, project teams and role gates`
8. `test(files): add file filter and multipart specs` → `feat(files): implement global and project file views`
9. `test(chat): add raw-body payload specs` → `feat(chat): implement REST-polled chat and meetings with AI summaries`
10. `test(settings): add form schema and permission specs` → `feat(settings): implement profile, settings and admin pages`
11. `test(e2e): add projects smoke test` → `fix: integrate and polish responsive and error states`

Rules: red commits may fail implementation assertions but must still lint/typecheck; green commits and `feat` commits must pass `lint + typecheck + unit tests`. Never commit secrets, `.env.local`, or generated `.next/`.

---

## Success Criteria

Verification commands (run from `C:\Users\Ziad\Desktop\Projects_Githup\Collabspace`):

```
npm install
npm run lint
npm run typecheck                 # tsc --noEmit
npm test -- --run                 # Vitest
npm run build                     # production build
npx playwright test               # auth / projects / kanban smoke
node scripts/api-smoke.mjs        # optional: real API health with login creds
npm run dev                       # manual QA at http://localhost:3000
```

Expected results: zero TypeScript errors; zero lint errors; all unit and E2E tests green; `next build` succeeds; all Figma P0 screens reachable via confirmed routes; `grep -r "WebSocket|socket.io|pusher" src` returns nothing; no unguarded Admin-only endpoint call from non-Admin roles.

---

## TODO List

### Wave 1 (Start Immediately — No Dependencies)
- [ ] **T0. Foundation — API core, auth, shell, design system, test harness**. Depends: None. Blocks: T1–T7. Category `deep-high`. Skills [`programming`, `frontend`, `ui-styling`, `ui-ux-pro-max`]. QA: `npm run lint && npm run typecheck && npm run build && npm test -- --run && npx playwright test tests/e2e/auth.spec.ts`

### Wave 2 (After Wave 1 Completes)
- [ ] **T1. Dashboard, Reports & AI Assistant**. Depends T0. Category `deep-low`. QA: `npm run typecheck && npm test -- --run -- dashboard reports` + visually verify KPI grid at 375px and 1440px
- [ ] **T2. Projects & Workflows**. Depends T0. Blocks T3–T6, T8. Category `deep-low`. QA: `npm run typecheck && npm test -- --run -- projects`; confirm tab layout file exists before Wave 3 starts
- [ ] **T7. Profile, Settings & Admin**. Depends T0. Category `deep-low`. QA: `npm run typecheck && npm test -- --run -- settings`; verify Admin-only routes redirect for Member

### Wave 3 (After T2 Layout Lands)
- [ ] **T3. Tasks & Kanban**. Depends T0, T2. Category `deep-low`. QA: `npm test -- --run -- tasks && npx playwright test tests/e2e/kanban.spec.ts`
- [ ] **T4. Teams & Roles**. Depends T0, T2. Category `deep-low`. QA: `npm run typecheck && npm test -- --run -- teams`
- [ ] **T5. Files & Global Files**. Depends T0, T2. Category `deep-low`. QA: `npm run typecheck && npm test -- --run -- files`
- [ ] **T6. Collaboration — Chat & Meetings**. Depends T0, T2. Category `deep-low`. QA: `npm test -- --run -- chat meetings`; assert no websocket references in owned files

### Wave 4 (After All Features)
- [ ] **T8. Integration, QA & Deploy Prep**. Depends T1–T7. Category `deep-low`. QA: `npm run lint && npm run typecheck && npm test -- --run && npm run build && npx playwright test`

## Execution Instructions

1. **Wave 1**: one blocking task — `task(category="deep-high", load_skills=["programming","frontend","ui-styling","ui-ux-pro-max"], run_in_background=false, prompt="Task T0: Foundation ...")`. Do not start other waves until its acceptance criteria pass.
2. **Wave 2**: fire in parallel T1, T2, T7 (`run_in_background=true`).
3. **Wave 3**: after T2's `projects/[id]/layout.tsx` lands, fire T3, T4, T5, T6 in parallel.
4. **Wave 4**: run T8 after all feature tasks complete; one gate reviewer only, then fix and re-verify.
5. **Final**: inspect `git status`/`git diff`, then commit atomically using the Commit Strategy above (only if the user explicitly requests commits).
