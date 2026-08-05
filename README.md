# Zeypoint Care Connect

Local healthcare staffing marketplace: React + Vite frontend, Express API, Prisma, PostgreSQL.

## Stack

- **Frontend:** React 18, Vite, Tailwind, shadcn/ui
- **API:** Express on port `4001`
- **Database:** PostgreSQL via Prisma
- **Auth:** JWT + bcrypt (local)

## Prerequisites

- Node.js 20+
- Docker (for Postgres)

## Setup

```bash
# Start Postgres
docker compose up -d postgres

# Install deps, push schema, seed admin
npm run setup
```

Seeded admin: `admin@zeypoint.local` / `admin123`

## Run

```bash
# API + frontend together
npm run dev:all

# Or separately:
npm run dev:server   # http://localhost:4001
npm run dev          # http://localhost:5173 (proxies /api → API)
```

## Environment

`server/.env`:

```bash
DATABASE_URL="postgresql://zeypoint:zeypoint@localhost:55433/zeypoint?schema=public"
JWT_SECRET="zeypoint-local-dev-secret-change-me"
PORT=4001
```

## Notes

- Entity data (shifts, profiles, etc.) is stored as JSON documents in Postgres (`entity_records`).
- Users live in a typed `users` table.
- File uploads go to `server/uploads` and are served at `/uploads/...`.
- OTP codes and password-reset tokens are printed in the API server logs (local mode). Use OTP `000000` as a shortcut.
- Google OAuth / LLM agents are stubbed locally.
