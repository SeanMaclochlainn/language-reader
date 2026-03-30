# Roadmap

A lightweight roadmap. Keep it updated weekly.

- Use **Now** for the small set of items you’re actively pushing to completion.
- Use **Next** for the next batch once “Now” is done.
- Keep **Later** intentionally vague to avoid premature scope lock-in.

---

## Now

- **Domain + HTTPS**
  - Domain, TLS, HTTP→HTTPS redirect
- **Email deliverability**
  - Transactional email + SPF/DKIM/DMARC
- **Google OIDC login**
  - django-allauth social login
- **Monitoring**
  - EB log streaming to CloudWatch + backend/worker alarms first; frontend exception capture later if needed
- **Minimal analytics**
  - signup → doc → explain → return events

---

## Next

- **Landing page + onboarding**
  - one-sentence promise + screenshots/GIF + waitlist/signup
- **Cohort #1**
  - invite 20–50 learners, gather feedback, fix top friction
- **Free tier limits**
  - daily/monthly quotas with clear messaging
- **Stripe subscriptions**
  - checkout + webhooks + billing portal
- **Save/Star + Anki export**
  - starred list + CSV export (retention without building SRS)

---

## Later

- **Snippet explanations**
  - highlight phrase → explain in sentence context
- **Follow-up threads**
  - persisted Q&A per sentence
- **Structured explanation schema (JSON)**
  - do this when it unlocks features (better export, vocab extraction, consistent UI)
- **Context knob**
  - optional prev/next sentence for disambiguation

---
