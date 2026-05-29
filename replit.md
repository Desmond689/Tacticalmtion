# Cloud Recon — Vape Ecommerce Store

Full-stack vape ecommerce site with shop, cart, BTC + gift card checkout, real-time chat, and admin panel. Footer brand: TACTICALMOTION.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080, proxied at /api)
- `pnpm --filter @workspace/cloud-recon run dev` — run the frontend (proxied at /)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string
- Required env: `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` — image uploads
- Required env: `SESSION_SECRET` — JWT signing key (used as JWT_SECRET in auth routes)

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite, Tailwind CSS v4, shadcn/ui, TanStack Query, Wouter
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Auth: JWT (Bearer token), stored in localStorage
- Validation: Zod (`zod/v4`), `drizzle-zod`
- Images: Cloudinary (base64 upload via /api/upload)
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `artifacts/cloud-recon/` — React/Vite frontend (all pages, components, hooks)
- `artifacts/api-server/` — Express 5 API server
- `lib/db/` — Drizzle ORM schema + DB client
- `lib/api-spec/` — OpenAPI spec (`openapi.yaml`) — source of truth for all API contracts
- `lib/api-client-react/` — Generated React Query hooks + Zod schemas + custom-fetch
- `artifacts/cloud-recon/src/hooks/use-auth.tsx` — JWT auth context
- `artifacts/cloud-recon/src/index.css` — dark vape theme variables

## Architecture decisions

- Contract-first API: OpenAPI spec lives in `lib/api-spec/openapi.yaml`; never edit generated files in `lib/api-client-react/src/generated/`.
- JWT stored in localStorage; custom-fetch picks it up via `setAuthTokenGetter`.
- All image uploads go through the server (Cloudinary) — never upload directly from the client.
- Order payment flow: user submits order → uploads payment proof → admin reviews → status updated.
- Analytics tracked per page view via POST /api/analytics/view (unauthenticated).

## Product

- **Shop**: product grid with category/search filters, featured products on homepage
- **Cart**: add/remove/update quantities (requires login)
- **Checkout**: BTC address shown with copy button, gift card code input, payment proof upload
- **Orders**: user-facing order history and status tracking
- **Chat**: real-time polling chat between customers and admin
- **Admin Panel**: dashboard stats, product CRUD (with Cloudinary image upload), order management (status updates, payment proof review), user management, chat, site settings (BTC address, logo, footer)

## User preferences

- Admin email: adminhenry2400@gmail.com / Desmond12345$$
- Default BTC address: bc1q8veehz4qk49dn9uc04dta9cecggh47vqfh478e
- Footer brand: TACTICALMOTION
- Logo: attached_assets/download_1780078404366.jpg

## Gotchas

- Run `pnpm run typecheck:libs` before `pnpm --filter @workspace/api-server run typecheck` when DB schema changes.
- The `@workspace/api-client-react` package exports `./custom-fetch` and `./api.schemas` as subpath exports.
- Do NOT run `pnpm dev` at the workspace root — use workflows or per-package filter commands.
- `SESSION_SECRET` env var is used as `JWT_SECRET` in the auth routes.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
