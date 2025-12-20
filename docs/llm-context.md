I am building a document-based language reading web app (initially Japanese-focused). Users upload a document, it is split into sentences, and users can request an “explanation” for each individual sentences using an LLM. Explanations are persisted - users can return to the same document and the same explanations will exist

## Stack
- Backend: Django + Postgres
- Frontend: React SPA
- Background jobs (explanation generation): Celery
- Auth: Google OIDC via django-allauth (cookie/session auth; CSRF for writes)
