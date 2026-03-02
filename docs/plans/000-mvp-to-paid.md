# Execution plan: from working prototype to paid product

This is a high-level, practical plan to take the current prototype to a revenue-generating product.

## Milestone 1: Make it production-ready

Goal: strangers can visit and sign up.

### 1.1 Domain + HTTPS

- Point DNS for `languagebreakdown.com` and `www.languagebreakdown.com` to production.
- Set up TLS, choose a canonical host, and redirect HTTP → HTTPS.
- Set secure cookies and security headers in production.

### 1.2 Email deliverability

- Configure a transactional email provider (AWS SES, Postmark, Mailgun, etc.).
- Set SPF/DKIM/DMARC.
- Ensure password reset and “verify email” work reliably.

### 1.3 Error monitoring + logs

- Add Sentry (backend + frontend) or equivalent.
- Ensure server logs and worker logs are accessible.
- Add alerts for 5xx spikes and Celery worker failures.

### 1.4 Minimal analytics
  
- Emit structured *product event* logs (JSON) using structlog for:
  - `signup_completed`
  - `document_created`
  - `sentence_explain_requested`
- Export logs on a daily cadence and run a small script to generate a basic report (counts + retention), aligned with `metrics.md`.

---

## Milestone 2: Authentication that reduces friction (OIDC)

Goal: users can start fast with a familiar login button.

### 2.1 Implement Google OIDC via django-allauth

- Configure `django.contrib.sites` / `SITE_ID`.
- Add provider settings and scopes (`openid`, `email`, `profile`).
- Configure production redirect URIs.
- Comprehensively test Google authentication end-to-end in production (login, session persistence, API auth, CSRF-protected writes, logout).

---

## Milestone 3: First users (before deep feature work)

Goal: get real usage and feedback with minimal scope.

### 3.1 Landing page + onboarding

**Include**
- One-sentence promise
- Screenshots/GIFs
- What makes it better than copy/pasting into ChatGPT
- Waitlist or direct signup

### 3.2 Run small cohorts (repeatable)

**Plan**
- Invite 20–50 users at a time.
- Watch activation and retention.
- Fix the top 5 friction points.
- Repeat.

---

## Milestone 4: Monetization scaffolding (pull-based)

Goal: charge once users are hitting limits and asking for more, not before.

### 4.1 Define free tier limits

Pick limits that are:
- Easy to understand
- Tied to your costs
- Encourage upgrading after value is proven

Typical options:
- X explanations per day
- X “AI credits” per month
- “Regenerate” costs additional credits

### 4.2 Add Stripe subscriptions

- Stripe checkout + webhooks
- Persist subscription status on the user
- Billing portal (“manage subscription”)
- Gate usage limits by tier

---
