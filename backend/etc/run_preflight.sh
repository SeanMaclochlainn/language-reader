#!/bin/bash
set -euo pipefail

django-admin migrate --noinput
django-admin sync_site
django-admin sync_fixtures
