# PulseCRM — Multi-Tenant SaaS CRM Platform

A production-ready B2B Multi-Tenant SaaS CRM built with **React, TypeScript, Node.js, Express, PostgreSQL (Prisma), Redis, and Stripe (with a 100% free local billing simulator fallback)**.



## Key Engineering Highlights
- **Strict Multi-Tenant Isolation:** `tenantGuard` extracts `organizationId` exclusively from verified JWTs, strips spoofed body fields, and enforces tenant scoping across every Prisma query, search, and foreign key.
- **Auth & Session Security:** `bcrypt` (10 rounds), 15-minute in-memory JWT Access Tokens, 7-day HTTP-only Refresh Token Cookies with OWASP reuse detection, and Axios concurrent 401 refresh mutex.
- **Role-Based Access Control (RBAC):** Distinct permissions for `SUPER_ADMIN`, `MANAGER`, and `SALES_REP` enforced on both backend routes and frontend `<RoleRoute>` guards.
- **Performance & Caching:** Composite PostgreSQL indexes on `(organizationId, status)` and `(organizationId, stage)`, SQL-level `groupBy` analytics cached in Redis for 60s, and atomic Redis Lua rate limiting.
- **UX & Productivity:** `Ctrl+K` / `Cmd+K` global Command Palette, toast notifications, responsive mobile drawer, offline/network-drop banner, and skeleton loading states.
- **100% Free-Tier Ready:** Runs locally with Docker Compose (PostgreSQL + Redis) and includes a zero-key local Billing Simulator if Stripe Test keys are omitted.

## Quick Start (VS Code)
1. Start PostgreSQL & Redis:
   ```bash
   docker compose up -d
   ```
2. Copy environment files:
   ```bash
   cp .env.example server/.env
   echo 'VITE_API_URL="http://localhost:5000/api"' > client/.env
   ```
3. Backend setup, migrations, seed & tests:
   ```bash
   cd server
   npm install
   npx prisma migrate dev --name init_multi_tenant_crm
   npm run prisma:seed
   npm test
   npm run dev
   ```
4. Frontend setup (in a second terminal):
   ```bash
   cd client
   npm install
   npm run dev
   ```

## Demo Login Credentials (Password: `Password123!`)
| Organization | Plan | Email | Role |
|---|---|---|---|
| **Acme Corp** | PRO | `admin@acme.com` | `SUPER_ADMIN` |
| **Acme Corp** | PRO | `manager@acme.com` | `MANAGER` |
| **Acme Corp** | PRO | `rep@acme.com` | `SALES_REP` |
| **Apex Ltd** | FREE | `admin@apex.com` | `SUPER_ADMIN` |
| **Apex Ltd** | FREE | `rep@apex.com` | `SALES_REP` |
