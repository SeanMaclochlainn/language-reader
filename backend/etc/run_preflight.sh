#!/bin/bash
set -euo pipefail

django-admin migrate --noinput
django-admin collectstatic --noinput --clear
django-admin sync_fixtures
