#!/usr/bin/env bash
set -euo pipefail
[[ "$ROOT_DIR" =~ ^/[a-zA-Z0-9_./-]+$ ]]
eval "$(ssh-agent -s)" >/dev/null
trap 'ssh-agent -k >/dev/null' EXIT
ssh-add - <<< "$DEPLOY_KEY" 2>/dev/null
unset DEPLOY_KEY
server=(ssh -o BatchMode=yes -o StrictHostKeyChecking=accept-new -o ConnectTimeout=20 -p "${PORT:-22}" "$ACCOUNT@$HOST")
release="$GITHUB_SHA-$GITHUB_RUN_ATTEMPT"
code=$(tar -cf - -C scripts/yunjing install.sh http.conf https.conf missing.html -C "$RUNNER_TEMP" view |
  "${server[@]}" "set -eu; stage=\$(mktemp -d); cd \"\$stage\"; tar -xf -; bash install.sh '$ROOT_DIR' '$release'; unlink install.sh; unlink http.conf; unlink https.conf; unlink missing.html; find ./view -depth -delete; cd /; rmdir \"\$stage\"")
[[ "$code" =~ ^[0-9a-f]{32}$ ]]
echo "::add-mask::$code"
origin=https://prototypeview.filingservice.cn
curl --retry 3 -fsS --max-time 20 "$origin/p/$code/" | cmp - "$RUNNER_TEMP/view/index.html"
for path in / /p/ /dashboard /p/yunjing-banner/ /p/00000000000000000000000000000000/; do
  test "$(curl --max-time 12 -sS -o /dev/null -w '%{http_code}' "$origin$path")" = 404
done
echo "VITE_YUNJING_CODE=$code" >> "$GITHUB_ENV"
echo "YJ: HTTPS and public paths verified"
