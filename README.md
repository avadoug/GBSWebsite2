# GBS Community

GBS is an adults-only educational and cultural community: a public learning archive, realtime topic chat, collaborative art wall, moderation desk, and strong Discord funnel. It is explicitly not a marketplace, dispensary, seed bank, medical provider, or legal authority.

The original **Electric Herbarium** system combines exhibition typography, botanical color, print texture, and disciplined high-contrast controls. Core copy, URLs, rooms, rules, themes, and feature flags live in `src/config/site.ts`.

## Quick start

Requirements: Node 20.9+ and pnpm 11.

```bash
pnpm install
cp .env.example .env.local
pnpm dev
```

`.env.example` enables explicit demo mode. Demo data is labeled and session-local; it is never silently used when production configuration is missing.

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm exec playwright install chromium
pnpm test:e2e
pnpm build
```

## Architecture

```mermaid
flowchart LR
  Browser["Next.js client islands"] --> App["App Router / Server Components"]
  App --> Auth["Supabase Auth / Discord OAuth"]
  App --> DB["PostgreSQL + RLS"]
  Browser --> RT["Realtime channels"]
  RT --> P["Presence: members / typing"]
  RT --> B["Broadcast: cursors / previews"]
  RT --> C["Postgres changes: messages / strokes"]
  App --> Discord["Discord widget + optional moderation webhook"]
```

- Next.js 16 App Router, strict TypeScript, React 19, Tailwind 4/PostCSS, semantic CSS variables.
- Server Components for public content; client components only for gate, theme, chat, settings, and Canvas.
- Native HTML Canvas was selected instead of Konva to minimize bundle size and avoid React renders on pointer movement. Finalized, simplified strokes are the durable unit.
- Supabase SSR cookie auth. PostgreSQL owns authorization, atomic rate limits, bans, mute state, and role enforcement through RLS/functions.
- Presence carries slow-changing participant state. Broadcast should carry throttled ephemeral cursors/previews. Postgres change feeds reconcile durable finalized messages and strokes.
- Demo adapters are isolated under `src/lib/demo-data.ts`; they are enabled only by `NEXT_PUBLIC_DEMO_MODE=true`.

## Environment

| Variable | Scope | Requirement |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | public | Required; canonical deployment URL |
| `NEXT_PUBLIC_SITE_NAME` | public | Optional; defaults to GBS |
| `NEXT_PUBLIC_MIN_AGE` | public | Optional; defaults to 21 |
| `NEXT_PUBLIC_DISCORD_INVITE_URL` | public | Required before launch |
| `NEXT_PUBLIC_DISCORD_SERVER_ID` | public | Optional widget support |
| `NEXT_PUBLIC_SUPABASE_URL` | public | Required outside demo |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | public | Required outside demo |
| `SUPABASE_SERVICE_ROLE_KEY` | server only | Optional; admin-only server jobs; never expose |
| `NEXT_PUBLIC_DEMO_MODE` | public | Development/review only; set false in production |
| `NEXT_PUBLIC_ENABLE_EMAIL_AUTH` | public | Optional feature flag |
| `NEXT_PUBLIC_ENABLE_ANALYTICS` | public | Optional; no provider is loaded by default |
| `DISCORD_MODERATION_WEBHOOK_URL` | server only | Optional private moderator notifications |

When demo mode is false and Supabase is absent, interactive routes show a configuration state rather than insecure local persistence.

## Supabase setup

1. Create a Supabase project and install the CLI (`pnpm` already includes it locally).
2. Link and apply schema: `pnpm supabase link --project-ref YOUR_REF`, then `pnpm supabase db push`.
3. The migration adds `messages`, `message_reactions`, and `art_strokes` to the Realtime publication. Confirm replication in the dashboard.
4. Generate types: `pnpm db:types` for local Supabase, or `pnpm supabase gen types typescript --project-id YOUR_REF > src/types/database.generated.ts`.
5. Add URLs and keys to Vercel. Never use the service-role key in a `NEXT_PUBLIC_` variable.

Promote the first administrator only after that person signs in and has a profile:

```sql
update public.profiles set role = 'administrator' where username = 'OWNER_USERNAME';
```

Run this in the Supabase SQL editor as the project owner. Promotion is impossible through client profile updates.

### Discord OAuth

In the Discord Developer Portal, create an OAuth application and copy client ID/secret into Supabase Authentication → Providers → Discord. Add Supabase's provider callback shown in that dashboard to Discord. In Supabase URL Configuration add:

- Local: `http://localhost:3000/auth/callback`
- Preview: exact trusted Vercel preview callback(s)
- Production: `https://your-domain.example/auth/callback`

Set `NEXT_PUBLIC_SITE_URL` to the matching origin. Test sign-in, sign-out, rejected callback, and banned-account behavior. The website requires no Discord bot. Enable the official server widget separately if using a server ID.

## Data and moderation model

Migration `supabase/migrations/202607110001_initial_schema.sql` creates profiles, rooms, messages, reactions, blocks, reports, boards, strokes, snapshots, moderation actions, and durable rate-limit state, plus indexes and RLS. Public users can read active public content. Authenticated members can only create as `auth.uid()`. Moderator checks are database-owned. Audit records are append-only to clients.

Messages are 1–1,000 characters, one reply level at the application boundary, soft-deleted, and rate-limited atomically to five per 30 seconds. Stroke JSON is bounded to 4,000 points and board dimensions; clients simplify points before sending. Ordinary members can soft-delete only their own marks. Moderators act with reasons and audit entries.

The contextual rules screen in `src/lib/validation.ts` flags probable offers, link spam, or possible personal data for human review. It intentionally does not reject ordinary cannabis terminology.

## Art-wall realtime protocol

1. Load board metadata, newest snapshot, then paginated strokes after its cursor.
2. Join board Presence once with member/tool state; do not update Presence on pointer movement.
3. Broadcast cursor and in-progress preview at a throttled rate with sequence IDs.
4. On pointer-up, simplify, validate, and insert one finalized stroke with a unique client nonce.
5. Reconcile Postgres events by stroke ID/client nonce; ignore duplicates and stale board versions.
6. Render retained strokes to a backing layer and active previews to the viewport. Snapshot/compaction is a privileged maintenance operation.

## Vercel release sequence

1. Create Supabase project.
2. Apply migrations and verify Realtime tables.
3. Configure Discord OAuth provider and local/preview/production redirects.
4. Set Vercel environment variables, with demo mode **false**.
5. Deploy a preview (no migration runs during build).
6. Test age gate, authentication, chat persistence, wall sync/export, moderation/RLS, legal links, and Discord links on desktop/mobile.
7. Promote the initial administrator with the SQL above.
8. Have counsel review legal templates and moderation/retention policy.
9. Deploy production and monitor logs/rate limits.

## Troubleshooting

- Configuration screen: set both public Supabase variables or explicitly enable demo mode for local review.
- OAuth loop: verify exact origins, Supabase redirect allow-list, and Discord callback.
- Realtime missing: confirm the migration ran and tables are in `supabase_realtime` publication.
- CSP connection failure: provide a valid Supabase URL at build time so its HTTPS/WSS origins enter the header.
- Canvas feels slow: keep pointer previews ephemeral; persist only simplified finalized strokes and compact old boards with snapshots.

## Legal status

Legal pages are clearly labeled operational templates requiring qualified counsel review before a large public launch. No open-source license is included because the owner has not authorized one.
