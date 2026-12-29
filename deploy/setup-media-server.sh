#!/usr/bin/env bash
# Install MediaMTX and Nginx on a Debian/Ubuntu VPS for live.irlgamers.se.
# Run as root after DNS for live.irlgamers.se points at this server.
set -euo pipefail

DOMAIN="${LIVE_DOMAIN:-live.irlgamers.se}"
SITE_AUTH_URL="${SITE_AUTH_URL:-https://www.irlgamers.se/api/mediamtx/auth}"
MEDIA_AUTH_SECRET="${MEDIA_AUTH_SECRET:?Set MEDIA_AUTH_SECRET}"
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

tmpdir="$(mktemp -d)"
curl -fsSL -o "$tmpdir/mediamtx.tar.gz" \
  "https://github.com/bluenviron/mediamtx/releases/download/${MEDIAMTX_VERSION}/mediamtx_${MEDIAMTX_VERSION}_linux_${mtx_arch}.tar.gz"
tar -xzf "$tmpdir/mediamtx.tar.gz" -C "$tmpdir"
install -m 755 "$tmpdir/mediamtx" /usr/local/bin/mediamtx
mkdir -p /etc/mediamtx

sed \
  -e "s#https://www.irlgamers.se/api/mediamtx/auth?token=REPLACE_MEDIA_AUTH_SECRET#${SITE_AUTH_URL}?token=${MEDIA_AUTH_SECRET}#" \
  -e "s/live.irlgamers.se/${DOMAIN}/g" \
  "$(dirname "$0")/mediamtx.yml" > /etc/mediamtx/mediamtx.yml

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

sed \
  -e "s/live.irlgamers.se/${DOMAIN}/g" \
  -e "s/REPLACE_MEDIAMTX_API_SECRET/${MEDIAMTX_API_SECRET}/g" \
  "$(dirname "$0")/nginx-live.conf" > /etc/nginx/sites-available/live.irlgamers.se

ln -sfn /etc/nginx/sites-available/live.irlgamers.se /etc/nginx/sites-enabled/live.irlgamers.se
nginx -t
systemctl daemon-reload
systemctl enable --now mediamtx
systemctl reload nginx

certbot --nginx -d "$DOMAIN" --non-interactive --agree-tos -m "${CERTBOT_EMAIL:-oskarjonsson@irlgamers.se}" || true

echo "Open TCP 1935 (RTMP), TCP 443 (HTTPS) and UDP 8189 (WebRTC)."
echo "Set these on Vercel:"
echo "LIVE_PUBLIC_URL=https://${DOMAIN}"
echo "LIVE_WHIP_URL=https://${DOMAIN}"
echo "LIVE_RTMP_URL=rtmp://${DOMAIN}:1935"
echo "MEDIAMTX_API_URL=https://${DOMAIN}"
echo "MEDIAMTX_API_SECRET=<same secret as MEDIAMTX_API_SECRET>"
echo "MEDIA_AUTH_SECRET=<same secret as MEDIA_AUTH_SECRET>"
