## 1.5 Error monitoring + logs

- Add Sentry (backend + frontend) or equivalent.
- Ensure server logs and worker logs are accessible.
- Add alerts for 5xx spikes and Celery worker failures.
- Add queue/worker monitoring and alerts for stuck queue depth, worker down, task failures, and stale `GENERATING` jobs.
- Add a repeatable end-to-end explanation smoke test; the manual production verification in step `9` confirmed the path works once, but this should become an ongoing operational check rather than a rollout blocker.
- Revisit production instance sizing after initial async usage data; confirm the chosen instance type still has enough headroom for combined web + worker load, and resize if needed.
