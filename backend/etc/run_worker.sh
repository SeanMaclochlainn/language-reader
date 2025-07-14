#!/usr/bin/env sh

set -e

echo "Running celery worker..."
celery -A language_reader.site worker -l info