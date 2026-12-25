#!/usr/bin/env bash
# Runs in a fresh staging directory, never in the personal site's webroot.
set -euo pipefail
umask 022
export PATH="/usr/sbin:/usr/local/sbin:$PATH"
host=prototypeview.filingservice.cn
root=/var/www/$host
meta=/var/lib/$host
plain=/etc/nginx/conf.d/$host.conf
tls=/etc/nginx/conf.d/$host.tls.conf
cert=/etc/letsencrypt/live/$host/fullchain.pem
test -f "$1/release-revision.txt"
test "$root" != "${1%/}"
[[ $2 =~ ^[0-9a-f]{40}-[0-9]+$ ]]
test -s view/index.html && test -s view/demo.html && test -s view/requirements.md
test -z "$(find view -type l -print -quit)"
for entry in "$root" "$meta" "$plain" "$tls"; do
  test ! -L "$entry"
done
if [[ ! -f "$meta/managed" ]]; then
  for entry in "$root" "$meta" "$plain" "$tls"; do
    if [[ -e "$entry" ]]; then echo 'YJ: conflicting hosting configuration' >&2; exit 1; fi
  done
  nginx -t
  if nginx -T 2>/dev/null | grep -E 'server_name\s+[^;]*prototypeview\.filingservice\.cn([[:space:]]|;)' >/dev/null; then
    echo 'YJ: existing domain, refusing to replace it' >&2; exit 1
  fi
  mkdir -m 755 "$meta"
  mkdir -m 700 "$meta/private" "$meta/backup"
  mkdir -m 755 "$meta/releases" "$root" "$root/p"
  openssl rand -hex 16 > "$meta/private/yunjing-banner"
  install -m 600 "$meta/private/yunjing-banner" "$meta/backup/yunjing-banner"
  touch "$meta/managed"
fi
cmp "$meta/private/yunjing-banner" "$meta/backup/yunjing-banner"
code=$(head -n1 "$meta/private/yunjing-banner")
[[ $code =~ ^[0-9a-f]{32}$ ]]
install -m 644 missing.html "$root/missing.html"
# Never rewrite unrelated server blocks or reload an invalid configuration.
enable() {
  local backup=''
  if [[ -e "$2" ]]; then
    if cmp -s "$1" "$2"; then return; fi
    # Only migrate the exact pre-optimization config shipped by this repo.
    if [[ "$3" != https || "$(sha256sum "$2" | cut -d' ' -f1)" != 47423501555f8a8a8ea0793ab8d76ac3d5ba8fcb78a82f0debbf12d0ca8c151b ]]; then
      echo 'YJ: unexpected vhost change' >&2
      exit 1
    fi
    backup=$(mktemp "$meta/backup/https-before-assets.XXXXXXXX")
    cp -p "$2" "$backup"
  fi
  install -m 644 "$1" "$2"
  if ! nginx -t || ! nginx -s reload; then
    mv "$2" "$meta/backup/failed-$3-$(date +%s)"
    if [[ -n "$backup" ]]; then
      cp -p "$backup" "$2"
      nginx -t && nginx -s reload
    fi
    exit 1
  fi
}
enable http.conf "$plain" http
if [[ ! -s "$cert" ]]; then
  test -d /etc/letsencrypt/accounts/acme-v02.api.letsencrypt.org
  echo 'YJ: request dedicated certificate' >&2
  certbot certonly --non-interactive --webroot --webroot-path "$root" \
    --cert-name "$host" -d "$host" --keep-until-expiring \
    --deploy-hook 'nginx -t && nginx -s reload' >&2
fi
test -s "$cert"
enable https.conf "$tls" https
destination="$meta/releases/$2"
test ! -e "$destination"
mkdir -m 755 "$destination"
cp -R view/. "$destination/"
chmod -R u=rwX,go=rX "$destination"
link="$root/p/$code"
if [[ -e "$link" && ! -L "$link" ]]; then exit 1; fi
old=$(readlink "$link" || true)
activate() {
  ln -s "$1" "$root/.next-$2"
  mv -Tf "$root/.next-$2" "$link"
}
activate "$destination" "$2"
check() {
  local url="https://$host$1" status
  status=$(curl --noproxy '*' --resolve "$host:443:127.0.0.1" -s --max-time 8 -o /dev/null -w '%{http_code}' "$url") || return 1
  [[ "$status" == "$2" ]]
}
verify() {
  local asset
  for asset in view/assets/*.js view/assets/*.css view/assets/*-thumb-*.webp view/assets/challenge-*.webp; do
    test -s "$asset" && check "/p/$code/${asset#view/}" 200 || return 1
  done
  check "/p/$code/" 200 && check "/p/$code/demo.html" 200 && check "/p/$code/requirements.md" 200 &&
    check / 404 && check /p/ 404 && check /dashboard 404 && check /p/yunjing-banner/ 404 &&
    check "/p/$code/assets/unknown.js" 404
}
for retry in 1 2 3 4; do
  if verify; then
    echo 'YJ: domain and static boundaries verified' >&2
    printf '%s\n' "$code"
    exit 0
  fi
  sleep 1
done
if [[ -n "$old" ]]; then activate "$old" "$2"; else mv "$link" "$meta/backup/failed-$2"; fi
echo 'YJ: verification failed; activation cancelled' >&2
exit 1
