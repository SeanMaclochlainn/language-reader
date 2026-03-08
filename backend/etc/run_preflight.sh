#!/bin/bash
set -euo pipefail

django-admin migrate --noinput
django-admin sync_fixtures
