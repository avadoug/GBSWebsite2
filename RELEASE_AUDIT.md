# GBS Release Audit

Audit date: 2026-07-11  
Auditor posture: independent code and release review; prior README and completion claims were not treated as evidence.

## 1. Executive verdict

**NO-GO for public production traffic.**

The public informational experience and the explicitly local demo are visually strong and now pass the repository's lint, type, unit/component, production-build, responsive overflow, runtime-console, and automated accessibility checks. However, the product's principal production capabilities are not implemented: chat, collaborative wall, and moderation UI are demo-only components with no production data adapters, realtime subscriptions, reconciliation, or server actions. The audit changed non-local production behavior to fail closed rather than present demo data as connected functionality.

Do not deploy this repository as the described community application until the remaining critical items are implemented and exercised against a disposable Supabase project, followed by a staging soak with multiple authenticated clients.

## 2. Critical findings

### C-01 — Production chat and art wall do not exist — OPEN / RELEASE BLOCKER

`/chat` always imported the local `demoMessages` adapter and `/wall` maintained strokes only in React state. No Supabase selects, inserts, Postgres-change subscriptions, Presence, Broadcast, pagination, deduplication, reconnect handling, or persistence calls exist in either component. The previous UI claimed “Connected” whenever keys were present, which was false.

Remediation performed: non-local production now fails closed with a configuration/not-implemented state. Demo mode is allowed only in non-production or when the configured site host is `localhost`/`127.0.0.1`. This prevents false connected-state and demo-data leakage, but it does not implement the missing product.

Required before release: implement authenticated server mutations, production readers, Realtime channels, deduplication by ID/client nonce, cursor pagination, Presence/Broadcast separation, reconnect reconciliation, and multi-client tests.

### C-02 — Production moderation controls are not implemented — OPEN / RELEASE BLOCKER

The original `/admin` route was a public static demo with inert buttons. There were no production report queries or moderation server actions.

Remediation performed: outside local demo, `/admin` now verifies the authenticated user with `auth.getUser()`, reads the database role, hides the route from non-moderators, and refuses to render fake controls. An audited `moderate_member` database RPC was added. The actual report queue and content/room/board actions remain unimplemented.

### C-03 — OAuth callback open redirect — FIXED

The callback passed attacker-controlled `next` directly to `new URL(next, origin)`, allowing absolute external destinations after sign-in.

Remediation performed: callback destinations must now be same-origin relative paths; protocol-relative, absolute, backslash, and non-path inputs fall back to `/chat`. Fourteen unit tests now include redirect-abuse cases.

### C-04 — Database mutation and rate-limit bypasses — FIXED IN MIGRATION, NOT EXECUTED

The initial RLS design allowed members to update protected profile fields, mutate message room/parent/pin/status fields, rewrite stroke payloads, and invoke the generic rate-limit function with attacker-controlled window parameters. A user could reset the effective window before each insert. Stroke JSON checked only array length, not point shape or numeric bounds.

Remediation performed in `202607110002_release_audit_hardening.sql`: narrowed profile column grants; update guards for profiles, messages, and strokes; fixed-parameter chat/art limiter wrappers; point, metadata, and bounding-box validation; same-room/one-level reply enforcement; duplicate-message rejection; slow-mode enforcement; audited moderation RPC; and automatic profile provisioning after auth signup.

The migration could not be applied or exercised because no local or remote PostgreSQL/Supabase instance was available. It remains a release blocker until tested.

## 3. High-priority findings

### H-01 — RLS and migration behavior are unverified against PostgreSQL — OPEN

Static SQL review found and repaired serious policy defects, but `pnpm supabase db lint --local` failed because no local database was running. Trigger behavior, grants, policy interaction, Realtime publication, signup provisioning, and RPC audit writes require integration tests using member, moderator, administrator, anonymous, and service-role sessions.

### H-02 — No realtime or concurrency protocol implementation — OPEN

The README describes a protocol that the application does not implement. There is no event reconciliation code, sequence handling, optimistic rollback, duplicate-event suppression, presence cleanup, cursor throttling, stale-board-version response, snapshot loading, or cross-client undo invalidation. This is distinct from C-01 because the missing concurrency layer must be designed and load-tested, not merely connected.

### H-03 — Canvas renderer does not scale to a public wall — OPEN

Every pointer movement clears the viewport and redraws every retained stroke. Spray marks are randomized again on every render, so previously drawn spray changes visually. There is no backing-layer cache, spatial index, viewport culling, snapshot compaction, or actual 4096×4096 pan model. Large boards will consume increasing CPU and memory and can become unusable.

### H-04 — Live authentication and authorization flows are untested — OPEN

No Supabase/Discord credentials were available. OAuth exchange, cookie refresh, profile trigger, username collision handling, sign-out, bans, mutes, account deletion, and preview/production redirect configuration were not tested. A visible `/login` route was added, but release requires a real staging provider test.

### H-05 — Public environment variables were dynamically indexed in a client module — FIXED

The central config used `process.env[key]`; Next.js cannot reliably inline that pattern for browser bundles. The header could retain the placeholder Discord URL despite configured Vercel values. Public variables are now referenced directly.

## 4. Medium and low findings

### Medium

- Production CSP still needs `'unsafe-inline'` for scripts/styles. Production `'unsafe-eval'` was removed. A nonce-based dynamic CSP should be evaluated before handling sensitive authenticated sessions.
- Profile settings and account deletion are UI placeholders; production writes now fail closed instead of pretending to save.
- Public profiles now read real production profile fields, but contribution counts are not implemented.
- Chat does not render Markdown or links at all. This avoids current XSS/unsafe-link exposure, but does not meet the advertised feature set.
- User blocks exist in SQL but are not applied to production queries because production queries do not yet exist.
- No database integration tests, load tests, Lighthouse runs, or dependency license review exist.
- Dependencies use `latest` ranges in `package.json`; the frozen lockfile controls CI today, but intentional version pinning would make upgrades clearer.

### Low

- The age acknowledgment is a preference gate, not a security boundary, and can be bypassed by clearing storage or disabling JavaScript. That matches the stated no-ID approach but should not be described as age verification.
- Legal text is correctly labeled as a counsel-review template; counsel review remains mandatory.
- The “Leave this site” destination is hardcoded to Google rather than configurable.
- E2E output reports harmless `NO_COLOR`/`FORCE_COLOR` warnings.

## 5. Security and RLS assessment

The initial schema had useful primary keys, ownership columns, indexes, soft-deletion fields, public-read filters, and moderator role checks, but its update surface was too broad. The hardening migration materially improves least privilege:

- self-profile updates are restricted to username, display name, avatar URL, bio, interests, and timestamp;
- protected roles, mute state, bans, IDs, and creation time are trigger-protected;
- owner message edits cannot move rooms, reparent, pin, impersonate, or change arbitrary status;
- ordinary stroke updates can only soft-delete the owner's immutable stroke;
- rate limits use fixed public wrappers around a revoked generic function;
- nested/cross-room replies, duplicate messages, and configured slow mode are enforced in PostgreSQL;
- art point and bounding-box JSON are shape/bounds checked;
- moderation state changes require a moderator check and append an audit action;
- new OAuth users receive a basic member profile automatically.

Remaining security uncertainty is high until these statements are proven with a real database. Required negative tests include self-promotion, self-unmute/unban, cross-user edit/delete, forged user IDs, room reassignment, pin escalation, nested replies, cross-room replies, malformed/oversized JSON, rate-window manipulation, moderator RPC by members, audit mutation, and service-key isolation.

No committed credential or recognizable secret was found by repository search. The service-role and moderation webhook variables remain server-only placeholders.

## 6. Realtime and concurrency assessment

There is no production realtime implementation to assess under load. Demo chat is single-tab local state; demo wall is single-tab local state. Database unique client nonces could support idempotency, and the documented Presence/Broadcast split is directionally correct, but documentation is not executable behavior.

Before release, test at minimum:

1. simultaneous send/insert from multiple clients;
2. optimistic event followed by identical Realtime echo;
3. reconnect after missed events;
4. duplicate Broadcast packets and out-of-order cursor sequences;
5. board lock/version change during an active stroke;
6. concurrent owner undo and moderator removal;
7. snapshot plus tail-stroke reconciliation;
8. slow mode and rate-limit races across concurrent serverless requests;
9. Presence departure after abrupt disconnect;
10. 10k+ messages and 50k+ strokes with bounded memory/render time.

## 7. Accessibility assessment

The first expanded audit found three actionable defects: low contrast on the chat divider, unnamed duplicate complementary landmarks, and mobile horizontal overflow. A second pass found low contrast in wall status text and remaining chat overflow. These were repaired.

Observed final result: Axe reported zero violations on `/`, `/chat`, and `/wall` in desktop, 768px tablet, and mobile Chromium projects. The route sweep found no horizontal overflow or browser console/page errors across home, community, learn, chat, wall, terms, privacy, admin, settings, and profile routes at all three sizes.

Remaining manual work: screen-reader testing in NVDA/VoiceOver, focus order through the mobile wall toolbar, focus containment for the age gate, 200%/400% zoom, Windows high-contrast mode, stylus/touch assistive technology interaction, and meaningful nonvisual alternatives for collaborative wall content.

## 8. Performance assessment

Public pages are mostly statically rendered and use local/generated visual assets. The art wall is dynamically loaded and does not put pointer coordinates into React state, which is positive. However, its Canvas algorithm is O(total strokes) on every pointer event and therefore is not production-ready. There was no Lighthouse or Web Vitals measurement, no network throttling run, and no large-history profiling. The performance target cannot be claimed.

## 9. Vercel deployment assessment

The application builds with Next.js 16 and has no long-running custom server or filesystem persistence dependency. Security headers include HSTS in production, frame denial, content-type protection, restrictive permissions, and Supabase-specific connect origins when configured. Production `unsafe-eval` was removed.

The non-local production-origin test intentionally set `NEXT_PUBLIC_DEMO_MODE=true` with no Supabase keys. Build passed; HTTP inspection showed configuration-required pages and no demo chat, admin, or profile markers. This confirms fail-closed demo isolation for that configuration.

Vercel deployment is still a NO-GO because core production adapters are absent. Also verify CSP against actual Supabase HTTPS/WSS origins, preview OAuth callbacks, cache behavior for authenticated routes, and `NEXT_PUBLIC_SITE_URL` per environment.

## 10. Exact remediation performed

- Added `202607110002_release_audit_hardening.sql` with grants, triggers, validation, fixed rate-limit wrappers, signup provisioning, duplicate/slow-mode enforcement, and moderated audit RPC.
- Replaced unsafe OAuth `next` handling with same-origin relative-path validation and tests.
- Added authenticated role guard to production `/admin`; fake production moderation controls no longer render.
- Added authenticated guard to production `/settings`; fake production saves no longer render.
- Added real public-profile read path and removed production demo profile leakage.
- Added `/login` and a visible Sign in navigation entry.
- Disabled demo mode on non-local production origins and changed chat/wall to fail closed when production adapters are absent.
- Removed production CSP `'unsafe-eval'`.
- Replaced dynamic public-environment lookups with direct Next.js-compatible references.
- Added PostCSS override to 8.5.16 after audit found the vulnerable Next transitive version; subsequent production audit found no known vulnerabilities.
- Added tablet Playwright project and release-audit E2E coverage for overflow, console/page errors, screenshots, and Axe.
- Fixed chat divider contrast, wall status contrast, landmark naming, long-heading wrapping, and mobile chat overflow.

## 11. Commands run and actual results

- `git status --short --branch`, `git diff --cached --stat`, `rg --files`: inventory completed; repository has no commit and changes were staged from prior work.
- repository secret-pattern `rg`: no committed real secret found.
- `pnpm lint`: passed after hardening.
- `pnpm typecheck`: passed after hardening.
- `pnpm test`: passed, 4 files / 14 tests.
- `pnpm build` with local demo variables: passed; final build generated 24 routes including `/login`.
- initial expanded `pnpm test:e2e`: 13 passed / 5 failed, exposing contrast, landmark, overflow, and audit-timeout issues.
- intermediate release-audit runs: failures reduced from chat contrast/landmarks/mobile learn overflow to wall contrast/mobile chat overflow.
- post-login full E2E run with six workers: 17/18 passed; one mobile navigation request timed out under local concurrency. The affected test passed when isolated. The runner was then capped at four workers and given a 60-second per-test timeout for CI stability.
- final full `pnpm test:e2e`: **18/18 passed** across desktop, tablet, and mobile; route/console/overflow and Axe coverage passed.
- `pnpm supabase db lint --local`: failed to connect because no local PostgreSQL/Supabase instance was running. No database result is claimed.
- first `pnpm audit --prod`: found one moderate PostCSS advisory through Next's PostCSS 8.4.31.
- after override/install, `pnpm audit --prod`: **No known vulnerabilities found**.
- production-origin build with demo requested and Supabase absent: passed. HTTP checks: chat configuration required, no demo chat markers; admin configuration required, no demo dashboard; no demo profile; CSP and HSTS present.

Final post-remediation status: lint passed; typecheck passed; 14/14 unit/component tests passed; production build passed with 24 routes; 18/18 E2E tests passed; production dependency audit reported no known vulnerabilities.

## 12. Remaining manual verification

1. Apply both migrations to a disposable Supabase project and run role/RLS negative tests.
2. Configure Discord OAuth and test signup, repeat login, refresh, sign-out, callback rejection, avatar metadata, and redirect allow-lists.
3. Implement and test production chat, wall, and moderation adapters.
4. Run multi-client Realtime/concurrency tests and serverless rate-limit races.
5. Validate moderation webhook delivery without exposing the URL.
6. Test account deletion/anonymization and retention policy.
7. Perform NVDA, VoiceOver, keyboard-only, high-contrast, reduced-motion, 200%/400% zoom, touch, and stylus testing.
8. Run Lighthouse/Web Vitals on a Vercel preview and profile Canvas with realistic histories.
9. Review CSP nonce feasibility and test actual Supabase WSS/CORS behavior.
10. Obtain legal/privacy/copyright template review from qualified counsel.
11. Replace placeholder Discord invite, contact address, canonical domain, and security-reporting contact.
12. Perform staging backup/restore, incident-response, moderation audit, and rollback drills.
