# Crypto.com Dashboard

A React dashboard for viewing cryptocurrency markets, portfolio activity, transactions, community content, and recovery tools.

## Run & Operate

- Start or restart the managed `artifacts/crypto-dashboard: web` and `artifacts/crypto-dashboard: API Server` workflows to run the app.
- The root (`/`) is a public welcome page. `/sign-in` and `/sign-up` use Clerk; authenticated users enter `/portfolio`.
- `pnpm --filter @workspace/crypto-dashboard run typecheck` — typecheck the dashboard.
- `pnpm --filter @workspace/crypto-dashboard run test:flows` — run the existing UI flow tests.
- `pnpm install --filter @workspace/crypto-dashboard... --frozen-lockfile` — install the dashboard and its required workspace dependencies.
- `pnpm install --filter @workspace/api-server... --frozen-lockfile` — install the API server and its shared libraries.
- `pnpm install --filter @workspace/crypto-dashboard... --filter @workspace/api-server... --frozen-lockfile` — install both app services together without installing the unused mockup sandbox.
- `GET /api/healthz` — check API availability; a healthy service returns `{"status":"ok"}`.
- `PORT=20512 BASE_PATH=/ pnpm --filter @workspace/crypto-dashboard run build` — check the frontend production build from the shell; managed workflows supply these variables automatically.
- Workflows supply `PORT` and `BASE_PATH`. Replit-managed Clerk provisions its keys automatically; do not copy their values into source.
- The API service owns `/api`, including Clerk's production proxy at `/api/__clerk`. The mockup sandbox is not needed to run the app.
- Market data is fetched directly from CoinGecko's public API and may be subject to availability and rate limits. The existing portfolio/trading interface is not a real trading or custody service.

## Stack

- pnpm workspaces, TypeScript 5.9
- React 19 + Vite 7
- Tailwind CSS 4
- Wouter routing, TanStack Query, Recharts, and Radix UI

## Where things live

- `artifacts/crypto-dashboard/` — the dashboard web app.
- `artifacts/crypto-dashboard/src/pages/` — route-level screens.
- `artifacts/crypto-dashboard/src/components/` — shared UI.
- `artifacts/crypto-dashboard/src/context/` — Clerk session adapter and local transaction state.
- `artifacts/crypto-dashboard/src/services/` — external market-data access.

## Architecture decisions

- Preserve the existing Recover.com UI brand even though the imported artifact is titled Crypto.com Dashboard.
- Browser-stored activity is isolated by Clerk user ID. Legacy unscoped records are left untouched and unassigned; never attach them to the first newly created account without confirming ownership.
- Authenticated sessions redirect the welcome route to `/portfolio`; sign-out returns to the public welcome page.

## Product

_Describe the high-level user-facing capabilities of this app once they exist._

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- Install API workspace dependencies with the trailing `...` filter so shared libraries are installed too. Build shared declarations with `pnpm run typecheck:libs` before checking the API server.
- Keep the Clerk host-key/proxy wiring and optional wildcard sign-in/sign-up routes intact; callbacks require the full browser path.
- Development Clerk warnings are expected. Do not change test keys or force the production proxy in development.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
