# Metrics and instrumentation

---

## Core funnel (activation)

Track whether a new user gets value in the first session.

**Events**
- `signup_completed`
- `document_created`
- `document_opened`
- `sentence_explain_requested` (include `request_id`)
- `sentence_explain_completed` (include `request_id`, `duration_ms`)
- `sentence_explain_failed` (include `request_id`, `duration_ms`)

**Key activation metrics**
- **Activation rate**: % of new signups who generate ≥ N explanations in first session (start with N=5 or N=10).
- **Time to first value**: time from `signup_completed` → first `sentence_explain_completed`.
- **Explain success rate**: completed / requested.

---

## Retention

**Definitions**
- **D1 retention**: % of users who return the next day (24–48h window).
- **W1 retention**: % of users who return within 7 days.
- **WAU/MAU**: weekly active users / monthly active users.

**Events**
We treat a user as “returned” if they trigger at least one of these events in the relevant window:
- `session_started`
- `document_opened`
- `sentence_explain_completed`

---

## Monetization (once limits exist)

**Events**
- `paywall_shown`
- `checkout_started`
- `checkout_completed`
- `subscription_active`
- `subscription_canceled`
- `payment_failed`

**Key metrics**
- **Limit hit rate**: % of active free users who hit quotas.
- **Free→paid conversion**: % who subscribe after hitting limits.
- **Paid churn**: % of paid users who cancel each month.
- **MRR**: monthly recurring revenue.

---

## Cost & performance (LLM)

You need to know cost per user and how it changes over time.

**Store per generation**
- model
- prompt_id / prompt_version
- input tokens
- output tokens
- latency
- user_id
- document_id / sentence_id

**Key metrics**
- **Cost per active user** (daily/weekly)
- **Cost per paying user**
- **Latency percentiles** (p50/p90) for generation completion

---

## Suggested metrics reports

1) **Activation**
- signups
- documents created
- explain requested / completed / failed
- activation rate (≥ 5 explanations in first session)

2) **Retention**
- D1, W1 retention
- WAU trend

3) **Revenue** (later)
- active subscriptions
- MRR
- churn

4) **Cost**
- total LLM cost
- cost per active user
