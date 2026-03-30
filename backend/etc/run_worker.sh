#!/usr/bin/env sh

set -e

echo "Running celery worker..."
# Run one task at a time on the shared EB host so the worker does not
# compete with Gunicorn for CPU and memory during the initial rollout.
exec celery -A language_reader.site worker -l info --concurrency=1
