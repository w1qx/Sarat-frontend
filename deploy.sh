#!/usr/bin/env bash
# ---------------------------------------------------------------------------
# Deploy the frontend on the droplet (Next.js standalone + pm2).
#
# Run this ON THE SERVER after code is pushed to GitHub:
#     cd /var/www/Sarat-frontend   # wherever the app lives
#     ./deploy.sh
#
# Why a script: `next build` with output:"standalone" produces
# .next/standalone/server.js but does NOT copy `public/` or `.next/static/`
# next to it — so new assets (images, the login video, JS/CSS) silently stay
# old unless you copy them in every deploy. That single missing step is the
# usual reason "my change is on GitHub but not on the site".
#
# Override any of these if your setup differs:
#     BRANCH=main  PM2_NAME=sarat-frontend  ./deploy.sh
# ---------------------------------------------------------------------------
set -euo pipefail

BRANCH="${BRANCH:-main}"
PM2_NAME="${PM2_NAME:-sarat-frontend}"

echo "▶ Pulling latest ($BRANCH)…"
git fetch origin "$BRANCH"
git checkout "$BRANCH"
git reset --hard "origin/$BRANCH"   # match the server exactly to the pushed commit

echo "▶ Installing dependencies…"
npm ci

echo "▶ Building (standalone)…"
npm run build

echo "▶ Copying public/ and .next/static into the standalone bundle…"
# These are NOT included in .next/standalone by Next — must be placed beside server.js.
rm -rf .next/standalone/public .next/standalone/.next/static
cp -r public .next/standalone/public
mkdir -p .next/standalone/.next
cp -r .next/static .next/standalone/.next/static

echo "▶ Restarting pm2 process '$PM2_NAME'…"
# Start it if it isn't running yet, otherwise restart in place.
if pm2 describe "$PM2_NAME" >/dev/null 2>&1; then
  pm2 restart "$PM2_NAME" --update-env
else
  # First run: launch the standalone server. Adjust PORT if needed.
  PORT="${PORT:-3000}" pm2 start .next/standalone/server.js --name "$PM2_NAME" --update-env
fi
pm2 save

echo "✅ Deployed $(git rev-parse --short HEAD) to '$PM2_NAME'."
