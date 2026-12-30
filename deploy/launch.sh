#!/bin/bash
# The launch on 1 January 2027. Run as root on the server:
#   bash deploy/launch.sh timer     sets the switch for midnight in Nepal. It does nothing until "content" was run.
#   bash deploy/launch.sh content   copies everything from the test site to the new site, and allows the switch
#   bash deploy/launch.sh status    shows how things stand, changes nothing
#   bash deploy/launch.sh switch    shows visitors the new site now (the timer does this at midnight)
#   bash deploy/launch.sh back      shows visitors the old site again
set -euo pipefail

HOMES=${HOMES:-/home/deploy}
STATE=${STATE:-/root/griffity-launch}
SITE=${SITE:-/etc/nginx/sites-enabled/griffitystudios.com}
UNITS=${UNITS:-/etc/systemd/system}
OLD_PORT=3100 NEW_PORT=3102
WHEN="2026-12-31 18:15:00 UTC" # 1 January 2027, 00:00 in Nepal
CONF=$(readlink -f "$SITE")
say() { echo "• $*"; }
stop() { echo "STOPPED: $*" >&2; exit 1; }
[ "$(id -u)" = 0 ] || stop "run this as root"
mkdir -p "$STATE"

shown() { grep -oE "proxy_pass http://127\.0\.0\.1:[0-9]+" "$CONF" | grep -oE "[0-9]+$" | sort -u | tr '\n' ' ' | sed 's/ $//'; }
# Only the new website has this line, so nothing else can be mistaken for it
is_new() { curl -fsS -m 20 "$@" 2>/dev/null | grep -q "Disallow: /office"; }
new_works() { is_new "http://127.0.0.1:$NEW_PORT/robots.txt" && curl -fsS -m 30 -o /dev/null "http://127.0.0.1:$NEW_PORT/"; }
wait_for() { for _ in $(seq 60); do curl -fsS -m 5 -o /dev/null "http://127.0.0.1:$1/robots.txt" 2>/dev/null && return 0; sleep 2; done; return 1; }

# The countdown only shows "Enter the new site" when that is really possible
button() {
  local env="$HOMES/griffity/.env"
  if [ "$1" = on ]; then grep -q '^NEW_SITE_READY=1$' "$env" && return 0; printf '\nNEW_SITE_READY=1\n' >> "$env"
  else grep -q '^NEW_SITE_READY=' "$env" || return 0; sed -i '/^NEW_SITE_READY=/d' "$env"; fi
  (cd "$HOMES/griffity" && docker compose up -d --no-build)
  wait_for $OLD_PORT || stop "the old site did not start again. Look at: cd $HOMES/griffity && docker compose logs --tail 50"
}

show() { # show PORT SIZE
  local before; before="$STATE/nginx-$(date +%Y%m%d-%H%M%S).conf"
  cp "$CONF" "$before"
  sed -i -E "s#(proxy_pass http://127\.0\.0\.1:)[0-9]+;#\1$1;#; s#client_max_body_size [0-9]+m;#client_max_body_size $2;#" "$CONF"
  if ! nginx -t 2>/dev/null; then cat "$before" > "$CONF"; stop "nginx did not accept the change, so nothing changed"; fi
  systemctl reload nginx
}

case "${1:-}" in
timer)
  cp "$(readlink -f "$0")" "$STATE/launch.sh"
  printf '[Unit]\nDescription=Show the new Griffity website\nAfter=network-online.target docker.service nginx.service\n\n[Service]\nType=oneshot\nExecStart=/bin/bash %s/launch.sh switch\n' "$STATE" > "$UNITS/griffity-launch.service"
  printf '[Unit]\nDescription=Midnight in Nepal, 1 January 2027\n\n[Timer]\nOnCalendar=%s\nAccuracySec=1s\nPersistent=true\n\n[Install]\nWantedBy=timers.target\n' "$WHEN" > "$UNITS/griffity-launch.timer"
  systemctl daemon-reload
  systemctl enable --now griffity-launch.timer
  say "The switch is set for $WHEN, which is midnight in Nepal."
  [ -f "$STATE/ready" ] || say "It will do nothing until you run: bash deploy/launch.sh content"
  ;;
content)
  [ "$(shown)" = $OLD_PORT ] || stop "visitors already see the new site. Copying now would delete what was changed there."
  for v in griffity-test_site-data griffity-new_site-data; do docker volume inspect "$v" >/dev/null 2>&1 || stop "the storage $v is not there"; done
  rm -f "$STATE/ready"
  trap 'docker start griffity-test-web-1 griffity-new-web-1 >/dev/null 2>&1 || true' EXIT
  say "Stopping the test site and the new site for a moment. Visitors do not notice."
  docker stop griffity-test-web-1 griffity-new-web-1 >/dev/null
  backup="test-site-$(date +%Y%m%d-%H%M%S).tar.gz"
  docker run --rm --user 0 --entrypoint sh -v griffity-test_site-data:/from:ro -v griffity-new_site-data:/to -v "$STATE":/keep griffity-web-new:latest -c "
    set -e; test -s /from/griffity.db; tar czf /keep/$backup -C /from .
    find /to -mindepth 1 -delete; cp -a /from/. /to/; rm -rf /to/covers"
  docker start griffity-test-web-1 griffity-new-web-1 >/dev/null
  wait_for $NEW_PORT && new_works || stop "the new site does not answer. The switch will not happen. Send me: cd $HOMES/griffity-new && docker compose logs --tail 50"
  button on
  date > "$STATE/ready"
  say "Everything is copied. Backup: $STATE/$backup"
  say "From now on, change nothing on the test site, or run this again before midnight."
  ;;
switch)
  if [ "$(shown)" = $NEW_PORT ]; then say "Visitors already see the new site."; exit 0; fi
  [ -f "$STATE/ready" ] || stop "the content was not copied yet, so visitors keep seeing the old site"
  if ! { wait_for $NEW_PORT && new_works; }; then button off; stop "the new site does not work, so visitors keep seeing the old site"; fi
  show $NEW_PORT 55m
  sleep 2
  if ! is_new --resolve www.griffitystudios.com:443:127.0.0.1 https://www.griffitystudios.com/robots.txt; then show $OLD_PORT 6m; button off; stop "the new site did not come up, so the old one is back"; fi
  say "Visitors now see the NEW site."
  ;;
back)
  show $OLD_PORT 6m
  button off
  say "Visitors see the OLD site again. What was changed on the new site is kept."
  ;;
status)
  case "$(shown)" in $OLD_PORT) say "Visitors see: the OLD site with the countdown";; $NEW_PORT) say "Visitors see: the NEW site";; *) say "Visitors see: something unexpected ($(shown))";; esac
  new_works && say "New site: works" || say "New site: DOES NOT ANSWER"
  [ -f "$STATE/ready" ] && say "Content copied: $(cat "$STATE/ready")" || say "Content copied: not yet"
  systemctl is-active --quiet griffity-launch.timer && say "Switch: set for $WHEN (midnight in Nepal)" || say "Switch: not set"
  say "Time on this server: $(date -u '+%Y-%m-%d %H:%M') UTC, in Nepal: $(date -u -d '+345 minutes' '+%Y-%m-%d %H:%M')"
  ;;
*) sed -n '2,8p' "$0"; exit 1 ;;
esac
