#!/usr/bin/env bash
# Point the running MediaMTX at the Vercel auth URL and reload it.
# Run as root on the media server. This does not change stream keys.
set -euo pipefail

CONFIG="${MEDIAMTX_CONFIG:-/etc/mediamtx/mediamtx.yml}"
SITE_AUTH_URL="${SITE_AUTH_URL:-https://irlgamers.vercel.app/api/streams/auth}"

if [[ ! -f "$CONFIG" ]]; then
  echo "Hittar inte $CONFIG" >&2
  exit 1
fi

tmp="$(mktemp)"
sed -e "s#authHTTPAddress: .*#authHTTPAddress: ${SITE_AUTH_URL}#" "$CONFIG" > "$tmp"
install -m 644 "$tmp" "$CONFIG"
rm -f "$tmp"

systemctl reload mediamtx || systemctl restart mediamtx
echo "MediaMTX använder nu ${SITE_AUTH_URL}"
