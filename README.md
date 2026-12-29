# Chalk

An installable phone web app that tracks orders and delivery dates for people who make things to order.

- What it does and why: [chalk/BRIEF.md](chalk/BRIEF.md)
- How it looks: [chalk/DESIGN.md](chalk/DESIGN.md) and `chalk/preview/index.html`

## Stack

Vite, React, strict TypeScript, Tailwind CSS v4, shadcn/ui, TanStack Router and React Query, Supabase, vite-plugin-pwa, Vitest.

## Run it

```powershell
pnpm install
Copy-Item .env.example .env.local   # then fill in the two Supabase values
pnpm dev
```

| Script | What it does |
|---|---|
| `pnpm dev` | Start the app at http://localhost:5173 |
| `pnpm typecheck` | Check types |
| `pnpm test` | Run the tests |
| `pnpm build` | Type check and build into `dist/` |
| `pnpm preview` | Serve the built app (the service worker only runs here, not in `pnpm dev`) |

## Folders

| Folder | Holds |
|---|---|
| `src/routes/` | One file per screen. `_tabs/` holds the screens that show the bottom bar. `routeTree.gen.ts` is generated: never edit it. |
| `src/paths.ts` | Every route string |
| `src/components/` | Shared parts; `ui/` holds shadcn/ui parts |
| `src/lib/` | Supabase client, React Query setup, trades, small helpers |
| `src/models/` | Types for database rows |
| `supabase/migrations/` | Database changes, run in order in Supabase |
| `chalk/` | The brief, design rules, preview and logo. Reference only. |

## Supabase

1. Run each file in `supabase/migrations/` in the SQL editor, in number order.
2. Turn on **Anonymous sign-ins** under Authentication > Sign In / Providers.
3. Put the project URL and publishable key in `.env.local`.

## Deploying

Pages use normal URLs like `/orders`, so the host must send every path to `index.html`.
