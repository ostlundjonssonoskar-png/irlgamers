#!/usr/bin/env bash
# Update Nginx and MediaMTX on the existing IRLGamers VPS.
# stream.irlgamers.se serves playback. ingest.irlgamers.se is the RTMPS host.
# SITE_AUTH_URL defaults to the Vercel hostname so MediaMTX is not stopped by
# the Cloudflare browser challenge on www.irlgamers.se.
# Run as root after both names point at this server.
set -euo pipefail

STREAM_DOMAIN="${STREAM_DOMAIN:-stream.irlgamers.se}"
INGEST_DOMAIN="${INGEST_DOMAIN:-ingest.irlgamers.se}"
SITE_AUTH_URL="${SITE_AUTH_URL:-https://irlgamers.vercel.app/api/streams/auth}"
MEDIAMTX_API_SECRET="${MEDIAMTX_API_SECRET:?Set MEDIAMTX_API_SECRET}"
MEDIAMTX_VERSION="${MEDIAMTX_VERSION:-v1.11.3}"

apt-get update
apt-get install -y nginx certbot python3-certbot-nginx curl tar

arch="$(uname -m)"
case "$arch" in
  x86_64) mtx_arch="amd64" ;;
  aarch64) mtx_arch="arm64" ;;
  *) echo "Unsupported architecture: $arch" >&2; exit 1 ;;
esac

if [[ ! -x /usr/local/bin/mediamtx ]]; then
  tmpdir="$(mktemp -d)"
  curl -fsSL -o "$tmpdir/mediamtx.tar.gz" \
    "https://github.com/bluenviron/mediamtx/releases/download/${MEDIAMTX_VERSION}/mediamtx_${MEDIAMTX_VERSION}_linux_${mtx_arch}.tar.gz"
  tar -xzf "$tmpdir/mediamtx.tar.gz" -C "$tmpdir"
  install -m 755 "$tmpdir/mediamtx" /usr/local/bin/mediamtx
fi

mkdir -p /etc/mediamtx
sed \
  -e "s#authHTTPAddress: .*#authHTTPAddress: ${SITE_AUTH_URL}#" \
  -e "s/stream.irlgamers.se/${STREAM_DOMAIN}/g" \
  "$(dirname "$0")/mediamtx.yml" > /etc/mediamtx/mediamtx.yml

if [[ ! -f /etc/systemd/system/mediamtx.service ]]; then
  cat > /etc/systemd/system/mediamtx.service <<'EOF'
[Unit]
Description=MediaMTX
After=network.target

[Service]
ExecStart=/usr/local/bin/mediamtx /etc/mediamtx/mediamtx.yml
Restart=always
User=root

[Install]
WantedBy=multi-user.target
EOF
fi

sed \
  -e "s/stream.irlgamers.se/${STREAM_DOMAIN}/g" \
  -e "s/ingest.irlgamers.se/${INGEST_DOMAIN}/g" \
  -e "s/REPLACE_MEDIAMTX_API_SECRET/${MEDIAMTX_API_SECRET}/g" \
  "$(dirname "$0")/nginx-live.conf" > /etc/nginx/sites-available/stream.irlgamers.se

ln -sfn /etc/nginx/sites-available/stream.irlgamers.se /etc/nginx/sites-enabled/stream.irlgamers.se
nginx -t
systemctl daemon-reload
systemctl enable --now mediamtx
systemctl reload nginx

certbot --nginx -d "$STREAM_DOMAIN" -d "$INGEST_DOMAIN" --non-interactive --agree-tos -m "${CERTBOT_EMAIL:-oskarjonsson@irlgamers.se}" || true

echo "Open TCP 1936 (RTMPS), TCP 443 (HTTPS) and UDP 8189 (WebRTC)."
echo "Set these on Vercel:"
echo "LIVE_PUBLIC_URL=https://${STREAM_DOMAIN}"
echo "LIVE_WHIP_URL=https://${STREAM_DOMAIN}/webrtc"
echo "LIVE_RTMP_URL=rtmps://${INGEST_DOMAIN}:1936/live"
echo "MEDIAMTX_API_URL=https://${STREAM_DOMAIN}"
echo "MEDIAMTX_API_SECRET=<same secret as MEDIAMTX_API_SECRET>"
echo "STREAM_AUTH_SECRET=<the HMAC secret used for stream keys>"
