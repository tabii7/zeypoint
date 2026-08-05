# AGENTS.md

## Project Context

Zeypoint Care Connect is a local React + Express + Prisma + PostgreSQL app.

Start with `README.md` for setup.

## Key Paths

- `src/` — frontend
- `src/api/apiClient.js` — local API client
- `server/` — Express API + Prisma
- `server/prisma/schema.prisma` — database schema
- `docker-compose.yml` — local Postgres

## Working Notes

- Prefer `npm run dev:all` for full local stack.
- Frontend-only: `npm run dev` (expects API on `:4001`).
- API-only: `npm run dev:server`.
- Run `npm run lint` / relevant checks before finishing code changes.
