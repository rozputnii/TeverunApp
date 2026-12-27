#!/bin/bash
# Installs dependencies when a cloud session starts. Does nothing on a local machine.
[ "$CLAUDE_CODE_REMOTE" = "true" ] || exit 0
cd "$CLAUDE_PROJECT_DIR" || exit 1

hashes=node_modules/.install_pkgs.sha256
if sha256sum --check --status "$hashes" 2>/dev/null; then
  exit 0
fi

rm -f "$hashes"
if npm ci --silent --no-audit --no-fund; then
  sha256sum scripts/install_pkgs.sh package.json package-lock.json > "$hashes"
else
  echo "npm ci failed; run it by hand before testing"
fi
exit 0
