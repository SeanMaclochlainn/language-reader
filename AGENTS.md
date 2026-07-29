# Project Structure & Module Organization
- Backend Django code lives in `backend/src/language_reader`; Celery tasks and configs reside in `backend/etc` and tests mirror apps under `backend/tests`.
- Frontend React + Vite sources sit in `frontend/src`, with colocated unit tests (`*.test.tsx`) and E2E specs in `frontend/tests`.
- Shared assets: Django static files in `backend/src/language_reader/site/static`, templates under `.../site/templates`, and generated REST/GraphQL types in `frontend/src/generated`.

# Project Knowledge
- Consult `docs/knowledge/README.md` when working on prompts, linguistic behavior, or product-modelling decisions.
- Update the relevant knowledge page when work establishes durable behavior that is not evident from code or tests.

# Build, Test, and Development Commands
- `cd backend && make env && make install`: bootstrap the Python virtualenv and dependencies.
- `cd backend && docker compose up`: launch Postgres and Redis for local development.
- `make run`: start the tmux-driven full stack (Docker services, Django, frontend, Celery).
- `cd backend && make lint && make test`: run backend linters and pytest suite.
- `cd frontend && npm run check`: execute ESLint, Prettier check, type-checks, and unit tests.

# Coding Style & Naming Conventions
- Python: Black formatting (line length 100), isort (black profile), Flake8, mypy; use 4-space indentation and snake_case modules/functions.
- TypeScript/React: ESLint + Prettier, explicit types, PascalCase components, camelCase hooks/utilities; one CSS module per component.
- Prefer absolute imports in both stacks.

# Testing Guidelines
- Backend tests mirror the app structure under `backend/tests`—run `cd backend && direnv allow && make test` so Django settings and the virtualenv load correctly.
- Frontend unit tests use Testing Library; rely on role-based queries and store fixtures beside components.
- End-to-end suite uses Playwright: `cd frontend && npm run test:e2e` (Docker-based on Linux).
- Add a when/then docstring to each backend test. Use a comma instead of "then" when it reads
  better
- Aim to update or add tests alongside new features or bug fixes; avoid regressing existing coverage.

# Environment & Tooling Tips
- Activate `direnv` inside `backend/` (`direnv allow`) before running Django or Celery commands.
- Copy `frontend/.env.example` to `.env` for Vite before starting the dev server.
- Use `frontend/openapi.json` and `frontend/schema.graphql` as sources for generated API types; regenerate after backend schema updates.

# Deployment
- Prefer deploying to Elastic Beanstalk via [deploy.yml](.github/workflows/deploy.yml). Do not use local `eb deploy` unless the user explicitly asks for a local deployment

# Accessibility
- Do not add accessibility work.

# Docker services
- When running tests or the application, if the required Docker Compose services are not already running, stop and ask me to start them. Do not run `docker compose up` yourself.
