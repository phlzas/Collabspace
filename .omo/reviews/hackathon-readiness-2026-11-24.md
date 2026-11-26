# CollabSpace hackathon readiness

Review date: 24 November 2026  
Demo deadline: 27 November 2026

## Scope reviewed

- Product brief and 66-page CollabSpace design PDF, including the information architecture, dashboard, sign-in, sign-up, project, task, chat, meeting, reports, and file screens.
- Postman API collection and configured API base URL.
- Next.js routes and shared auth/API boundaries, responsive CSS, React Query defaults, and loading/error states.
- Live app sign-in and read-only navigation as Administrator, Project Manager, and Team Member.

## Changes completed

- Signup now sends `password_confirmation`, checks matching passwords, shows API validation errors, and includes Google sign-in.
- Login now includes Google sign-in, Remember me, and the Figma-requested Forgot password link. Remember me is passed to the existing auth route.
- Added the documented three-step password recovery screen: request reset code, verify OTP, set new password. No reset email was sent during review.
- Fixed auth parsing for valid users whose `avatar_url` is `null`; this was the cause of the Team Member test account being rejected as an unexpected user payload.
- Dashboard now uses skeletons for KPI values, trend chart, projects, tasks, files, teams, and meetings while data is loading.
- Existing 30-second React Query cache remains in place to avoid repeated API calls during short navigation sessions.

## Verified

- Admin and Project Manager Postman logins work against the documented API. The Team Member login example in Postman does not authenticate; the already-created test Team Member can sign in after the nullable avatar parser fix.
- Admin dashboard loaded live API data; Project Manager dashboard and project list loaded. The test Team Member dashboard, tasks, and files loaded and correctly showed empty states for that account.
- Google redirect endpoint returns an authorization URL, but its callback currently points to `127.0.0.1:8000`. The UI now reports this environment misconfiguration and keeps the user on email sign-in instead of starting a broken redirect.
- Responsive CSS has breakpoints at 1100px, 760px, and 420px. A narrow 670px browser view was inspected; the header wraps and the file view remains readable. The stylesheet also stacks dashboard, settings, chat, and file layouts for small screens.
- `npm run lint`, `npm run typecheck`, `npm test -- --run` (7 tests), and `npm run build` all pass.

## Remaining demo risks

- Google OAuth is not demo-ready until the backend redirect URI is configured for the deployed app and the provider callback has been verified end-to-end.
- The Figma export shows a Forgot password action; the screen is now implemented, but delivery/verification of real reset email and OTP still depends on the backend mail setup.
- The Postman Team Member credentials are stale or invalid, and the separate working test member has no assigned projects, tasks, files, or meetings. The member use case therefore demonstrates a correct personal empty state rather than active assigned work.
- The API GET sweep from the previous QA pass had 19 successful responses, 4 permission responses, and 10 not-found responses when sample ID `1` was missing. This makes data-backed demos account/fixture dependent.
- The repository's `npm run smoke` script points to a missing `scripts/api-smoke.mjs`; there is no E2E test suite configured. The PDF is a visual export, and the live Figma page did not load during this review, so a literal pixel-diff pass across every screen has not been completed.

## Three role-based demo stories

1. **Administrator — workspace health:** sign in, use the KPI cards, open Reports, then inspect projects, teams, and upcoming meetings. The administrator account contains the broadest dataset.
2. **Project Manager — delivery oversight:** sign in, open Projects, review project descriptions/status/deadlines, then use the manager dashboard and Meetings to scan what is coming up. Keep the flow read-only.
3. **Team Member — personal workspace:** sign in, open Tasks and Files, and show the personal empty state. Explain that the current test member has no assigned records; do not present this as a populated task workflow.

## Skills reviewed and used

- `.agents/skills/product-management/SKILL.md`: used to prioritize high-value, demo-critical work for the short runway and frame the three user stories.
- `.agents/skills/software-architecture-analysis/SKILL.md`: used to inspect API/auth boundaries, role/session parsing, and the upstream OAuth callback configuration.

