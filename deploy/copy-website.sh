#!/bin/bash
# Copies the website content from the test site to the live site. The office of the live site stays as it is.
#   bash deploy/copy-website.sh
set -euo pipefail
HERE=$(cd "$(dirname "$0")" && pwd)
READY=/root/griffity-launch/ready
KEEP=/root/live-before-copy-$(date +%Y%m%d-%H%M%S).tar.gz
SINCE=0; [ -f "$READY" ] && SINCE=$(stat -c %Y "$READY")
for v in griffity-test_site-data griffity-new_site-data; do docker volume inspect "$v" >/dev/null || { echo "STOPPED: $v is not there"; exit 1; }; done
trap 'docker start griffity-test-web-1 griffity-new-web-1 >/dev/null' EXIT
echo "Both sites stand still for a moment."
docker stop griffity-test-web-1 griffity-new-web-1 >/dev/null
docker run --rm --user 0 --entrypoint tar -v griffity-new_site-data:/from:ro -v /root:/keep griffity-web-new:latest czf "/keep/$(basename "$KEEP")" -C /from .
echo "Backup: $KEEP"
docker run --rm -e SINCE="$SINCE" -v griffity-test_site-data:/from:ro -v griffity-new_site-data:/to -v "$HERE/copy-website.mjs":/tmp/copy-website.mjs:ro --entrypoint node griffity-web-new:latest /tmp/copy-website.mjs
echo; echo "COPIED"
