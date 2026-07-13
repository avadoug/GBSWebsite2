# GBS contributor conventions

- Use pnpm, strict TypeScript, App Router, and Server Components by default.
- Keep brand and editable operational values in `src/config/site.ts`; never duplicate Discord URLs.
- Keep production access behind Supabase interfaces and RLS. Never trust client role/user IDs.
- Demo behavior must require `NEXT_PUBLIC_DEMO_MODE=true`, remain labeled, and never become production fallback.
- Use semantic CSS variables from `globals.css`; preserve WCAG 2.2 AA focus, keyboard, contrast, reduced-motion, and mobile behavior.
- The art wall uses native Canvas. Do not put pointer coordinates into React state per move. Broadcast previews; persist validated finalized strokes.
- Never add raw HTML to chat. Keep safe Markdown and URL protocols constrained.
- Do not add arbitrary image uploads, regulated-product commerce, medical claims, or changing jurisdiction claims.
- Every migration needs constraints, indexes where relevant, RLS, and a rollback/operations note in its PR.
- Before handoff run: `pnpm lint && pnpm typecheck && pnpm test && pnpm build`; run Playwright when browsers are installed.
- Never commit secrets, real member data, or an open-source license without owner approval.
