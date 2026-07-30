#!/bin/bash
set -euo pipefail

cat > requirements.txt <<'EOF'
-r backend/requirements/main.txt
./backend
EOF
