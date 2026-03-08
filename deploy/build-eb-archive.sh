#!/usr/bin/env bash
set -euo pipefail

archive_path=${1:?usage: build-eb-archive.sh <archive-path>}
script_dir=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)

cd "$script_dir/.."
rm -f "$archive_path"

(git ls-files -co --exclude-standard; find frontend/dist backend/staticfiles -type f) | sort -u | zip -q "$archive_path" -@
