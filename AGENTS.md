# Repository Guidelines

## Project Structure & Modules
- Backend (Django + Celery): `backend/src/language_reader/...`, tests in `backend/tests`, configs in `backend/etc`, static in `backend/src/language_reader/site/static`.
- Frontend (React + Vite + TS): app code in `frontend/src`, unit tests alongside (e.g., `*.test.tsx`), E2E tests in `frontend/tests`.
- Integration: OpenAPI JSON lives at `frontend/openapi.json`; GraphQL documents in `frontend/src/graphql`.

## Build, Test, and Dev Commands
- Root dev tmux stack: `make run` (spins up backend docker, Django, frontend dev, worker). Stop with `make stop`.
- Backend env: `cd backend && make env && make install`.
- Backend lint/tests: `cd backend && make lint && make test`.
- Backend schema export: `cd backend && make rest-schema` (updates `frontend/openapi.json`).
- Frontend dev: `cd frontend && npm run dev`.
- Frontend build/start: `npm run build` then `npm run start`.
- Frontend lint/format/types: `npm run lint`, `npm run prettier:check`, `npm run typecheck`.
- Frontend tests: unit `npm test`; E2E `npm run test:e2e`.

## Coding Style & Naming
- Python: Black (line length 100), isort (black profile), Flake8, mypy. Use 4‑space indent, snake_case for functions/modules, PascalCase for classes.
- TypeScript/React: ESLint + Prettier. Components PascalCase (`DocumentDetail.tsx`), hooks camelCase, CSS per component (`Component.css`). Prefer explicit types and `async/await`.

## Testing Guidelines
- Backend: pytest with `cd backend && make test`. Place tests under `backend/tests` mirroring module paths.
- Frontend: Vitest unit tests colocated (`*.test.tsx`). Use Testing Library + JSDOM.
- E2E: Playwright specs in `frontend/tests/*.spec.ts`. Keep tests idempotent and fast; add screenshots for UI regressions when helpful.

## Commit & PR Guidelines
- Commits: short imperative subject (“Add rest api schema”), details in body if needed. Group logical changes; reference issues (`#123`).
- PRs: clear description, linked issue, test coverage for changes, and screenshots/GIFs for UI tweaks. Note any schema changes and run `make rest-schema` + regenerate types (`npm run rest:generate-types` / `npm run graphql:generate-types`).

## Security & Configuration
- Secrets: never commit `.env`; examples live in `frontend/.env.example`. Backend uses `direnv` (`backend/.envrc`).
- Services: Docker Compose used for local services; Celery worker via `backend/etc/run_worker.sh`.
