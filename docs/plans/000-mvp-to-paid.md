# Execution plan: from working prototype to paid product

This is a high-level, practical plan to take the current prototype (deployed on AWS Elastic Beanstalk, no domain, no users) to a revenue-generating product.

## Milestone 1: Make it production-trustworthy

Goal: strangers can visit, sign up, and trust the site enough to return.

### 1.1 Domain + HTTPS

**Tasks**
- Buy a domain.
- Set up TLS and redirect HTTP → HTTPS.
- Set secure cookies and security headers in production.

**Definition of done**
- `https://<your-domain>` works.
- No mixed-content warnings.
- Auth flows work over HTTPS end-to-end.

### 1.2 Email deliverability

**Tasks**
- Configure a transactional email provider (AWS SES, Postmark, Mailgun, etc.).
- Set SPF/DKIM/DMARC.
- Ensure password reset and “verify email” work reliably.

**Definition of done**
- Auth emails arrive promptly to Gmail and don’t land in spam in basic tests.

### 1.3 Error monitoring + logs

**Tasks**
- Add Sentry (backend + frontend) or equivalent.
- Ensure server logs and worker logs are accessible.
- Add alerts for 5xx spikes and Celery worker failures.

**Definition of done**
- You learn about task failures quickly.
- Errors include enough context to debug (request id / user id / doc id).

### 1.4 Minimal analytics
  
**Tasks**
- Emit structured *product event* logs (JSON) using structlog for:
  - `signup_completed`
  - `document_created`
  - `sentence_explain_requested`
- Export logs on a daily cadence and run a small script to generate a basic report (counts + retention), aligned with `metrics.md`.

**Definition of done**
- From the generated report, you can answer (weekly + daily):
  - Signups per day / week
  - Users who uploaded ≥1 doc (and uploads count)
  - Users who generated ≥1 explanation (and explanations count)
  - D1 and D7 retention (define “active” as `doc_uploaded` or `explanation_generated`)

---

## Milestone 2: Authentication that reduces friction (OIDC)

Goal: users can start fast with a familiar login button.

### 2.1 Implement Google OIDC via django-allauth

**Tasks**
- Configure `django.contrib.sites` / `SITE_ID`.
- Add provider settings and scopes (`openid`, `email`, `profile`).
- Configure production redirect URIs.
- Comprehensively test Google authentication end-to-end in production (login, session persistence, API auth, CSRF-protected writes, logout).

**Definition of done**
- A new user can “Sign in with Google” and immediately use the app.
- Existing account merging/duplicate handling is intentional (either supported or clearly prevented).

---

## Milestone 3: First users (before deep feature work)

Goal: get real usage and feedback with minimal scope.

### 3.1 Landing page + onboarding

**Include**
- One-sentence promise
- Screenshots/GIFs
- What makes it better than copy/pasting into ChatGPT
- Waitlist or direct signup

**Definition of done**
- People understand the product in ~15 seconds.

### 3.2 Run small cohorts (repeatable)

**Plan**
- Invite 20–50 users at a time.
- Watch activation and retention.
- Fix the top 5 friction points.
- Repeat.

**Definition of done**
- You have weekly active users you don’t personally know.
- You know the top reasons users churn.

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

**Definition of done**
- Free users can try the product meaningfully.
- Heavy usage triggers a clear, fair paywall.

### 4.2 Add Stripe subscriptions

**Tasks**
- Stripe checkout + webhooks
- Persist subscription status on the user
- Billing portal (“manage subscription”)
- Gate usage limits by tier

**Definition of done**
- A stranger can subscribe and immediately get the paid limits/features.
- Failed payments downgrade gracefully without data loss.

---
