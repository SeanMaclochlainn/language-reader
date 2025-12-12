# ADR 001: Serve Frontend Through Django

## Status

Accepted

## Context

The frontend (React/Vite) needs to be served to users. Options considered:

1. **Nginx/static server** - Nginx serves the built frontend files directly
2. **CDN** - CloudFront or similar serves static files from S3
3. **Django with WhiteNoise** - Django serves the frontend via a catch-all view

We use session-based authentication with CSRF protection. The CSRF token must be set as a cookie before the frontend can make authenticated requests.

## Decision

Serve the frontend through Django using WhiteNoise for static assets.

Django's `spa_view` serves `index.html` with the `@ensure_csrf_cookie` decorator, guaranteeing the CSRF cookie is set on initial page load.

## Consequences

### Positive

- **CSRF cookie guaranteed on first request** - No need for preflight requests or lazy cookie fetching
- **Simpler deployment** - Single application, no separate static hosting configuration

### Negative

- **Slightly higher latency** - Django/WhiteNoise is slower than nginx or CDN for static files
- **Django handles all traffic** - Static file requests go through Python (though WhiteNoise is efficient)
- **No edge caching** - Without a CDN in front, no geographic distribution

### Alternatives Rejected

**Nginx serving frontend**: Would require the frontend to make a request to Django before any authenticated API call to obtain the CSRF cookie. Adds complexity and an extra round-trip.

**CDN with Django API**: Same CSRF bootstrapping problem, plus more infrastructure to manage.
