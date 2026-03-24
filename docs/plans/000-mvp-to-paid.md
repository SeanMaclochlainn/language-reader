# Execution plan: from working prototype to paid product

This file tracks the remaining work from the current state as of `2026-03-10`.
Historical detail and completed step-by-step notes are archived in [000-mvp-to-paid-archived.md](/home/sean/code/language-reader/docs/plans/000-mvp-to-paid-archived.md).

## Milestone 1: Make it production-ready

Goal: strangers can visit and sign up.

### 1.1 Production data and async processing

Current state:

- `1.1.1` broker compatibility experiment is complete. ElastiCache Serverless Valkey is out of scope on the current Celery/Kombu stack because the experiment on `2026-03-07` hit `CROSSSLOT`.
- `1.1.2` production Postgres in RDS via CloudFormation is complete.
- The initial node-based Valkey broker stack exists, but the remaining rollout should switch to the simplified secret model before app cutover.

#### 1.1.3 Finish node-based Valkey rollout with cluster mode disabled

Implementation method:

- Keep the AWS broker resources in a CloudFormation template checked into the repo.
- Deploy and update that stack with `aws cloudformation deploy`.
- Keep the broker auth token in AWS Secrets Manager only.
- Feed `AWS::ElastiCache::ReplicationGroup.AuthToken` from a CloudFormation dynamic reference.
- Do not store a second derived `rediss://` broker connection secret.
- Build `CELERY_BROKER_URL` in the app from `CELERY_BROKER_HOST` and `CELERY_BROKER_PORT`, defaulting to local Redis when they are unset, and switch to `rediss://` when `CELERY_BROKER_AUTH_TOKEN` is present.
- Reuse the repo-managed Elastic Beanstalk configuration pattern established in `1.1.2`.
- Treat wrapper scripts as optional convenience only; the template remains the source of truth.

Remaining execution sequence:

~~1. Update the broker CloudFormation template.~~
   - ~~Remove the `AuthToken` stack parameter.~~
   - ~~Add a stack-managed `AWS::SecretsManager::Secret` resource that generates the broker auth token.~~
   - ~~Point `AWS::ElastiCache::ReplicationGroup.AuthToken` at that secret via a CloudFormation dynamic reference.~~
   - ~~Remove the derived broker connection-secret resource.~~
   - ~~Output the broker auth secret ARN, primary endpoint, and port.~~
   - Completed on `2026-03-10` in [valkey-broker.yaml](/home/sean/code/language-reader/ops/cloudformation/valkey-broker.yaml).
~~2. Redeploy the broker stack.~~
   - ~~Use `aws cloudformation deploy` without passing an auth token parameter.~~
   - ~~Prefer an in-place update of stack `language-reader-prod-broker`.~~
   - ~~If the secret-model change is awkward to migrate cleanly, recreate the broker stack before app cutover rather than keep the dual-secret design.~~
   - ~~Wait until the stack is healthy and the replication group is `available`.~~
   - ~~Record the live primary endpoint, port, and broker auth secret ARN.~~
   - Completed on `2026-03-10` as an in-place update of stack `language-reader-prod-broker`.
   - CloudFormation finished `UPDATE_COMPLETE`; ElastiCache replication group returned to `available`.
   - Outputs: primary endpoint `master.language-reader-prod-broker.ul6gzu.euw1.cache.amazonaws.com`, port `6379`, broker auth secret `arn:aws:secretsmanager:eu-west-1:475822812687:secret:language-reader/prod/broker/auth-QncAub`, security group `sg-0f1879253f25b0367`, subnet group `prod-valkey-subnets`.
   - The old derived broker connection secret was retained and left in place for later cleanup.
~~3. Update the Elastic Beanstalk instance-profile stack.~~
   - ~~Grant `secretsmanager:GetSecretValue` to the broker auth secret ARN and keep the existing DB secret access.~~
   - ~~Remove the app's dependency on the old derived broker URL secret.~~
   - Completed on `2026-03-10` in [eb-instance-profile.yaml](/home/sean/code/language-reader/ops/cloudformation/eb-instance-profile.yaml) by switching the template input from `BrokerSecretArn` to `BrokerAuthSecretArn`.
~~4. Redeploy and verify the instance-profile stack.~~
   - ~~Confirm the live role can read both the DB secret and the broker auth-token secret.~~
   - Completed on `2026-03-10` as an in-place update of stack `language-reader-prod-eb-instance-profile`.
   - Outputs remain role `language-reader-prod-eb-ec2-role`, instance profile `language-reader-prod-eb-instance-profile`, role ARN `arn:aws:iam::475822812687:role/language-reader-prod-eb-ec2-role`.
   - Verified the live inline policy `language-reader-prod-app-secret-read` on role `language-reader-prod-eb-ec2-role` grants `secretsmanager:GetSecretValue` to both `arn:aws:secretsmanager:eu-west-1:475822812687:secret:language-reader/prod/db/master-21zNZG` and `arn:aws:secretsmanager:eu-west-1:475822812687:secret:language-reader/prod/broker/auth-QncAub`.
~~5. Finish the remaining app-side runtime changes.~~
   - ~~Update [settings.py](/home/sean/code/language-reader/backend/src/language_reader/site/settings.py) so production can assemble `CELERY_BROKER_URL` from host/port/token.~~
   - ~~Keep the existing explicit SSL handling for `rediss://`.~~
   - ~~Leave result-backend cleanup to `1.1.7`.~~
   - Completed on `2026-03-10` in [settings.py](/home/sean/code/language-reader/backend/src/language_reader/site/settings.py) by adding broker URL assembly from host/port with localhost defaults and optional auth-token-based `rediss://`.
~~6. Decide whether to keep a helper deploy wrapper.~~
   - ~~Do not keep a wrapper script solely to inject broker secrets into CloudFormation.~~
   - ~~Keep or add a script only if it still adds broader operational value such as drift-check or stack-output inspection.~~
   - Completed on `2026-03-10`: removed `ops/scripts/deploy-valkey-broker.sh` because the broker stack no longer needs deploy-time secret injection.
~~7. Add the production broker wiring to repo-managed EB config.~~
   - ~~Set `CELERY_BROKER_HOST` and `CELERY_BROKER_PORT` in `aws:elasticbeanstalk:application:environment`.~~
   - ~~Bind `CELERY_BROKER_AUTH_TOKEN` in `aws:elasticbeanstalk:application:environmentsecrets`.~~
   - ~~Keep secret values in AWS and out of git; only the auth-secret ARN may appear in committed config.~~
   - ~~Keep the committed `Procfile`, worker entrypoint, and SSL behavior aligned with the existing app/runtime changes already made.~~
   - Completed on `2026-03-12` in [11_celery_broker.config](/home/sean/code/language-reader/.ebextensions/11_celery_broker.config) with the live broker endpoint, port, and broker auth-token secret binding.
~~8. Deploy the application changes.~~
   - ~~Use `eb deploy` from this repo so the updated `.ebextensions` config, process model, and Celery settings land together on the instances.~~
   - Completed on `2026-03-12` with `eb deploy`; Elastic Beanstalk reported `Environment update completed successfully` for `language-reader-backend-prod`.
~~9. Verify the deployment end to end.~~
   - ~~Confirm the web process still starts cleanly.~~
   - ~~Confirm the worker process is running on the EB instance.~~
   - ~~Enqueue a real explanation through the normal app path and confirm it transitions from `GENERATING` to `COMPLETED`.~~
   - ~~Check worker logs for clean broker startup and verify there are no Redis transport errors such as `MOVED`, `ASK`, or `CROSSSLOT`.~~
   - Completed on `2026-03-14` after deploying version `language-reader-3c1caeeb1661580ab518b5932295a139bb7df17d.zip`.
   - Verified web health remained `Ready / Green / Ok`, the worker started with `transport: rediss://...` and `results: disabled://`, and a real production explanation for document `d65fdc32-13ea-4190-86b0-dcf52088344e` transitioned from `GENERATING` to `COMPLETED`.
   - Verified current worker logs contain no `MOVED`, `ASK`, or `CROSSSLOT` transport errors.
~~10. Clean up obsolete broker state.~~
   - ~~Manually delete the retained old derived broker connection secret in Secrets Manager once the app is confirmed to be using the auth-token model.~~
   - ~~The `2026-03-10` broker stack update retained that secret instead of deleting it, so this cleanup happens outside CloudFormation after app cutover verification.~~
   - Completed on `2026-03-14`: scheduled deletion of secret `language-reader/prod/broker/primary` with a 7-day recovery window; current deletion date is `2026-03-21`.

#### 1.1.4 Keep broker state off the app host

- ~~Do not rely on local in-instance Redis for production queueing.~~
- ~~Keep Redis off the application host so queued work survives host replacement and deploy churn.~~
- Completed on `2026-03-14`: production Celery now uses the external ElastiCache Valkey broker over `rediss://`, the old local Redis result-backend dependency has been removed, and the obsolete derived broker connection secret has been scheduled for deletion.

#### 1.1.5 Run the first production worker on the web host

- ~~Run the Celery worker on the same production host as the web app initially.~~
- ~~Use conservative concurrency and restart-on-deploy behavior.~~
- Completed on `2026-03-14`: production now runs the worker on the same Elastic Beanstalk host as the web process via [Procfile](/home/sean/code/language-reader/Procfile), with conservative worker settings and normal EB restart-on-deploy behavior.

#### 1.1.7 Simplify result handling

- ~~Remove the Celery result backend if it is not needed.~~
- ~~Continue using the application database as the source of truth for explanation status/content.~~
- Completed on `2026-03-14` in [settings.py](/home/sean/code/language-reader/backend/src/language_reader/site/settings.py) by removing `CELERY_RESULT_BACKEND`, leaving the worker on `results: disabled://`.

### 1.2 Domain + HTTPS

~~1. Choose a canonical production host for `languagebreakdown.com` and `www.languagebreakdown.com`.~~
   - Completed on `2026-03-15`: `www.languagebreakdown.com` is the canonical production host for the initial rollout. Apex-domain support can follow as a redirect step after HTTPS is working on the canonical host.
~~2. Request an ACM certificate in `eu-west-1` that covers both `languagebreakdown.com` and `www.languagebreakdown.com`, and complete DNS validation before switching traffic.~~
   - Completed on `2026-03-15` using [acm-certificate.yaml](/home/sean/code/language-reader/ops/cloudformation/acm-certificate.yaml) as the repo-managed source of truth.
   - Deployed stack `language-reader-prod-certificate` in `eu-west-1`.
   - Issued certificate ARN: `arn:aws:acm:eu-west-1:475822812687:certificate/d107a124-1361-4058-86e3-b5c282358561`.
   - DNS validation was completed manually in Namecheap because there is no matching Route 53 hosted zone for `languagebreakdown.com` in AWS account `475822812687`.
~~3. Configure the Elastic Beanstalk load balancer for HTTPS with that certificate.~~
   - Completed on `2026-03-15`.
   - Added repo-managed listener config in [13_https_listener.config](/home/sean/code/language-reader/.ebextensions/13_https_listener.config).
   - Applied the matching Elastic Beanstalk environment update to `language-reader-backend-prod`, which created the ALB `443/HTTPS` listener using certificate `arn:aws:acm:eu-west-1:475822812687:certificate/d107a124-1361-4058-86e3-b5c282358561`.
~~4. Redirect HTTP to HTTPS at the load balancer rather than in Django.~~
   - Completed on `2026-03-15`.
   - Added repo-managed redirect config in [14_http_to_https_redirect.config](/home/sean/code/language-reader/.ebextensions/14_http_to_https_redirect.config).
   - Deployed application version `language-reader-http-to-https-redirect-20260315184545` to `language-reader-backend-prod`, which changed the ALB port `80` listener from `forward` to `redirect`.
   - Verified `http://www.languagebreakdown.com` returns `301 Moved Permanently` to `https://www.languagebreakdown.com:443/`.
~~5. Update [django.config](/home/sean/code/language-reader/.ebextensions/django.config) so `ALLOWED_HOSTS` reflects the production domain(s) instead of the EB CNAME, and set `FRONTEND_ORIGIN` to the canonical `https://www.languagebreakdown.com` host.~~
   - Completed on `2026-03-15`.
   - Updated [django.config](/home/sean/code/language-reader/.ebextensions/django.config) to set `ALLOWED_HOSTS` to `www.languagebreakdown.com,languagebreakdown.com` and `FRONTEND_ORIGIN` to `https://www.languagebreakdown.com`.
   - Deployed application version `language-reader-domain-config-20260315190414` to `language-reader-backend-prod`.
   - Removed the previous live drift where `ALLOWED_HOSTS` was `*`; the effective environment values now match the repo-managed domain config.
6. Update [settings.py](/home/sean/code/language-reader/backend/src/language_reader/site/settings.py) for production HTTPS behind the load balancer.
   1. ~~Keep the canonical origin on `https://www.languagebreakdown.com` so generated auth URLs continue to use the public `www` host.~~
      - Completed on `2026-03-15`: [django.config](/home/sean/code/language-reader/.ebextensions/django.config) already sets `FRONTEND_ORIGIN` to `https://www.languagebreakdown.com`, and [settings.py](/home/sean/code/language-reader/backend/src/language_reader/site/settings.py) already derives `HEADLESS_FRONTEND_URLS` from that value.
   2. ~~Enable secure cookies for production HTTPS.~~
      - Completed on `2026-03-15` in [settings.py](/home/sean/code/language-reader/backend/src/language_reader/site/settings.py) by deriving `SESSION_COOKIE_SECURE` and `CSRF_COOKIE_SECURE` from whether `FRONTEND_ORIGIN` is `https://`.
   3. ~~Add proxy-aware SSL handling so Django correctly treats ALB-forwarded requests as HTTPS.~~
      - Completed on `2026-03-15` in [settings.py](/home/sean/code/language-reader/backend/src/language_reader/site/settings.py) by setting `SECURE_PROXY_SSL_HEADER` to trust `X-Forwarded-Proto: https` when the configured frontend origin is HTTPS.
~~7. Add canonical-host redirect behavior so the app consistently serves `https://www.languagebreakdown.com` even after both DNS names resolve.~~
   - Completed on `2026-03-16` by deploying the repo-managed redirect changes in [canonical_host.conf](/home/sean/code/language-reader/.platform/nginx/conf.d/elasticbeanstalk/canonical_host.conf) and [14_http_to_https_redirect.config](/home/sean/code/language-reader/.ebextensions/14_http_to_https_redirect.config) via GitHub Actions run `23162357124`.
   1. ~~Add a repo-managed nginx config file, for example `.platform/nginx/conf.d/elasticbeanstalk/canonical_host.conf`, that returns `301` from `languagebreakdown.com` to `https://www.languagebreakdown.com$request_uri` before the request reaches Django.~~
      - Completed on `2026-03-16` in [canonical_host.conf](/home/sean/code/language-reader/.platform/nginx/conf.d/elasticbeanstalk/canonical_host.conf).
   2. ~~Update [14_http_to_https_redirect.config](/home/sean/code/language-reader/.ebextensions/14_http_to_https_redirect.config) so the port `80` listener redirects directly to `https://www.languagebreakdown.com` instead of preserving `#{host}`, avoiding a two-hop redirect after apex cutover.~~
      - Completed on `2026-03-16` in [14_http_to_https_redirect.config](/home/sean/code/language-reader/.ebextensions/14_http_to_https_redirect.config) by setting the redirect host to `www.languagebreakdown.com`.
   3. ~~Deploy these redirect changes before or alongside the apex DNS cutover.~~
      - Completed on `2026-03-16` via GitHub Actions run `23162357124`, which deployed commit `b0c2c0c58acb0f32a83d45881c42160e5b612f5a` from branch `host_redirect_behaviour`.
~~8. Deploy and verify that `http://www.languagebreakdown.com` redirects to `https://www.languagebreakdown.com` and cookies are marked `Secure`.~~
   - Completed on `2026-03-16`: `http://www.languagebreakdown.com` returns `301` to `https://www.languagebreakdown.com:443/`, `https://www.languagebreakdown.com` returns `200`, and the CSRF cookie is served with the `Secure` attribute.
~~9. Point `languagebreakdown.com` at production, using alias/flattening support as needed for the apex record, and redirect it to `https://www.languagebreakdown.com`. If the apex host will reach Django during cutover, expand `CSRF_TRUSTED_ORIGINS` at that point to include `https://languagebreakdown.com`.~~
   - Completed on `2026-03-16` after replacing the Namecheap apex URL forwarding setup with an apex record that now resolves `languagebreakdown.com` to the production ALB IPs.
~~10. Verify that the apex host redirects cleanly to the canonical host after DNS cutover.~~
   - Completed on `2026-03-16`: `http://languagebreakdown.com` now returns `301` from `awselb/2.0` to `https://www.languagebreakdown.com:443/`, and `https://languagebreakdown.com` returns `301` from `nginx` to `https://www.languagebreakdown.com/`.

### 1.3 Google OIDC

#### 1.3.1 Configure django-allauth for Google OIDC

~~1. Configure `django.contrib.sites` / `SITE_ID`.~~
   - Completed on `2026-03-17` by hardcoding `SITE_ID` and `SITE_NAME` in [settings.py](/home/sean/code/language-reader/backend/src/language_reader/site/settings.py) and syncing the `django_site` row from settings during preflight.
2. Add the Google provider backend configuration:
   ~~1. Include `allauth.socialaccount.providers.google` in `INSTALLED_APPS`.~~
   ~~2. Update the backend dependency to include the allauth `socialaccount` extras, then reinstall dependencies.~~
   ~~3. Add env-driven Google client credentials to the allauth provider settings (`GOOGLE_OIDC_CLIENT_ID`, `GOOGLE_OIDC_CLIENT_SECRET`).~~
   ~~4. Request the `openid`, `email`, and `profile` scopes.~~
   ~~5. Verify the backend config works before frontend work:~~
      - app boots cleanly with and without the Google env vars present
      - the allauth browser config endpoint exposes Google when credentials are configured
   - Completed on `2026-03-17` in [settings.py](/home/sean/code/language-reader/backend/src/language_reader/site/settings.py) by adding the Google provider app to `INSTALLED_APPS`.
   - Completed on `2026-03-18` in [main.in](/home/sean/code/language-reader/backend/requirements/main.in) and [main.txt](/home/sean/code/language-reader/backend/requirements/main.txt) by switching `django-allauth` to include the `socialaccount` extras and reinstalling the backend venv.
   - Completed on `2026-03-18` in [settings.py](/home/sean/code/language-reader/backend/src/language_reader/site/settings.py) by reading `GOOGLE_OIDC_CLIENT_ID` / `GOOGLE_OIDC_CLIENT_SECRET` from the environment and wiring them into `SOCIALACCOUNT_PROVIDERS["google"]["APPS"]`.
   - Completed on `2026-03-18` in [settings.py](/home/sean/code/language-reader/backend/src/language_reader/site/settings.py) by explicitly requesting the `openid`, `email`, and `profile` scopes in `SOCIALACCOUNT_PROVIDERS["google"]["SCOPE"]`.
   - Completed on `2026-03-18` via Django boot checks with and without Google env vars.
~~3. Configure production redirect URIs.~~
   - Completed on `2026-03-18` by configuring the Google OAuth client redirect URIs in Google Cloud Console.

#### 1.3.2 Roll out and verify Google OIDC in production

1. Add frontend Google sign-in entry points on the public auth screens:
   ~~1. Add a reusable `Continue with Google` button component for the public auth UI.~~
   ~~2. Render it on the public auth page.~~
   - Completed on `2026-03-18` by adding [GoogleSignInButton.tsx](/home/sean/code/language-reader/frontend/src/components/auth/GoogleSignInButton.tsx) as a reusable public-auth UI component.
   - Completed on `2026-03-23` with [LoginForm.tsx](/home/sean/code/language-reader/frontend/src/components/auth/LoginForm.tsx) as the only public auth page after removing the dedicated register screen.
~~2. Add a frontend provider callback route and handler for `/auth/provider/callback`.~~
   - Completed on `2026-03-21` by adding [ProviderCallback.tsx](/home/sean/code/language-reader/frontend/src/components/auth/ProviderCallback.tsx) and routing `/auth/provider/callback` to it in [App.tsx](/home/sean/code/language-reader/frontend/src/App.tsx). The handler now checks for a callback `error` query param, fetches the current allauth session, and redirects home when the provider flow completes successfully.
~~3. Wire the SPA to initiate the allauth provider redirect flow for Google.~~
   - Completed on `2026-03-23` by adding [startProviderRedirect.ts](/home/sean/code/language-reader/frontend/src/components/auth/startProviderRedirect.ts) and wiring the Google button on [LoginForm.tsx](/home/sean/code/language-reader/frontend/src/components/auth/LoginForm.tsx) to submit the synchronous allauth provider redirect form POST.
~~4. Keep email/password visible for now, but position Google as the primary sign-in path until `1.3.3` disables public email/password in live environments.~~
   - Completed on `2026-03-23` by removing the dedicated `/register` page, keeping `/login` as the only public auth page, repointing the frontend signup URL to `/login`, and leaving email/password login visible there for the E2E fixture user while `Continue with Google` remains the primary public auth path.
5. Fix the production Google OIDC environment wiring in repo-managed infrastructure config.
   ~~1. Confirm the current live production Google OIDC config gap.~~
      - Completed on `2026-03-23` by checking `eb printenv language-reader-backend-prod` and `https://www.languagebreakdown.com/api/_allauth/browser/v1/config`; the live Elastic Beanstalk environment is missing `GOOGLE_OIDC_CLIENT_ID` / `GOOGLE_OIDC_CLIENT_SECRET`, the live allauth browser config returns `socialaccount.providers: []`, and `Continue with Google` immediately falls back to the callback error path instead of redirecting to Google.
   ~~2. Add the production Google client secret to AWS declaratively, preferably by extending the existing app-secrets CloudFormation stack in [app-secrets.yaml](/home/sean/code/language-reader/ops/cloudformation/app-secrets.yaml).~~
      - Completed on `2026-03-23` by extending [app-secrets.yaml](/home/sean/code/language-reader/ops/cloudformation/app-secrets.yaml) with `GoogleOidcClientSecretValue` / `GoogleOidcClientSecret` and deploying stack `language-reader-prod-app-secrets`, which now exports `GoogleOidcClientSecretArn` and `GoogleOidcClientSecretName`.
   ~~3. Bind `GOOGLE_OIDC_CLIENT_SECRET` into the Elastic Beanstalk environment via repo-managed `.ebextensions` `aws:elasticbeanstalk:application:environmentsecrets`, matching the existing OpenAI and broker-secret pattern.~~
      - Completed on `2026-03-23` in [12_app_secrets.config](/home/sean/code/language-reader/.ebextensions/12_app_secrets.config) by binding `GOOGLE_OIDC_CLIENT_SECRET` to the CloudFormation-managed secret ARN exported by `language-reader-prod-app-secrets`.
   ~~4. Bind `GOOGLE_OIDC_CLIENT_ID` into the Elastic Beanstalk environment via repo-managed `.ebextensions`, either as a plain `environment` value or as an `environmentsecrets` binding if we want one uniform secret-management pattern.~~
      - Completed on `2026-03-23` in [12_app_secrets.config](/home/sean/code/language-reader/.ebextensions/12_app_secrets.config) by binding `GOOGLE_OIDC_CLIENT_ID` as a plain Elastic Beanstalk application environment value sourced from the production backend direnv config.
   ~~5. Update the Elastic Beanstalk instance-profile stack so the EC2 role can read the new Google OIDC client secret from Secrets Manager at runtime.~~
      - Completed on `2026-03-23` in [eb-instance-profile.yaml](/home/sean/code/language-reader/ops/cloudformation/eb-instance-profile.yaml) by adding `GoogleOidcClientSecretArn` to the template and deploying stack `language-reader-prod-eb-instance-profile`, which is now `UPDATE_COMPLETE` with the Google secret ARN in its live parameter set.
   6. Do not treat an imperative-only `eb setenv` change as the final fix; the deployed runtime config should remain represented in the repo.
~~6. Configure Google Cloud Console for the real local and production redirect URIs/origins.~~
   1. Production runtime is now effectively verified by the working live Google flow.
      - The live provider redirect currently sends Google `redirect_uri=https://www.languagebreakdown.com/api/accounts/google/login/callback/`.
      - The live Elastic Beanstalk environment now exposes `FRONTEND_ORIGIN=https://www.languagebreakdown.com` and `GOOGLE_OIDC_CLIENT_ID=906362919457-lbg7kr3lf07ciiobrvc44s67iri59aai.apps.googleusercontent.com`.
   2. Local development values are now pinned down from the repo/runtime config.
      - Local frontend origin is `http://localhost:3000`.
      - Local allauth Google callback path is `/api/accounts/google/login/callback/`, so the local Google redirect URI is `http://localhost:8000/api/accounts/google/login/callback/`.
   3. Completed on `2026-03-23` based on manual Google Cloud Console verification from memory; keep the documented runtime values above as the source for any future re-check.
~~7. Comprehensively test Google authentication end-to-end in production (login, session persistence, API auth, CSRF-protected writes, logout).~~
   - Completed on `2026-03-23` based on your manual production verification; assumed covered scope includes Google login, session persistence, authenticated API/write behavior, and logout.
8. ~~Investigate~~ whether adding an explicit TypeScript function return-type rule, likely scoped to exported functions first, would make generated/frontend auth wrappers easier to understand (for example `postAllauthBrowserV1AuthLogin`) without causing disproportionate annotation churn.

#### 1.3.3 Disable public email/password auth in live environments

- After Google OIDC is working in live environments, disable public email/password auth there.

### 1.4 Error monitoring + logs

- Add Sentry (backend + frontend) or equivalent.
- Ensure server logs and worker logs are accessible.
- Add alerts for 5xx spikes and Celery worker failures.
- Add queue/worker monitoring and alerts for stuck queue depth, worker down, task failures, and stale `GENERATING` jobs.
- Add a repeatable end-to-end explanation smoke test; the manual production verification in step `9` confirmed the path works once, but this should become an ongoing operational check rather than a rollout blocker.
- Revisit production instance sizing after initial async usage data; confirm the chosen instance type still has enough headroom for combined web + worker load, and resize if needed.

### 1.5 Minimal analytics

- Emit structured *product event* logs (JSON) using structlog for:
  - `signup_completed`
  - `document_created`
  - `sentence_explain_requested`
- Export logs on a daily cadence and run a small script to generate a basic report (counts + retention), aligned with `metrics.md`.

---

## Milestone 2: First users (before deep feature work)

Goal: get real usage and feedback with minimal scope.

### 2.1 Landing page + onboarding

**Include**
- One-sentence promise
- Screenshots/GIFs
- What makes it better than copy/pasting into ChatGPT
- Waitlist or direct signup

### 2.2 Run small cohorts (repeatable)

**Plan**
- Invite 20–50 users at a time.
- Watch activation and retention.
- Fix the top 5 friction points.
- Repeat.

---

## Milestone 3: Monetization scaffolding (pull-based)

Goal: charge once users are hitting limits and asking for more, not before.

### 3.1 Define free tier limits

Pick limits that are:
- Easy to understand
- Tied to your costs
- Encourage upgrading after value is proven

Typical options:
- X explanations per day
- X “AI credits” per month
- “Regenerate” costs additional credits

### 3.2 Add Stripe subscriptions

- Stripe checkout + webhooks
- Persist subscription status on the user
- Billing portal (“manage subscription”)
- Gate usage limits by tier

---
