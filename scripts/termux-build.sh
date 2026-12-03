#!/data/data/com.termux/files/usr/bin/bash
set -Eeuo pipefail

fail() {
  printf '\n[NeuroDesk] ERROR: %s\n' "$1" >&2
  exit 1
}

command -v node >/dev/null 2>&1 || fail "Node.js is missing. Install it with: pkg install nodejs-lts"
command -v npm >/dev/null 2>&1 || fail "npm is missing. Reinstall Node.js with: pkg install nodejs-lts"

node -e 'const [major, minor] = process.versions.node.split(".").map(Number); if (major < 20 || (major === 20 && minor < 9)) process.exit(1)' \
  || fail "Node.js 20.9 or newer is required. Your version is $(node -v)."

npm_major="$(npm -v | cut -d. -f1)"
[[ "$npm_major" =~ ^[0-9]+$ ]] || fail "Could not read npm version."
(( npm_major >= 10 )) || fail "npm 10 or newer is required. Your version is $(npm -v)."

printf '\n[NeuroDesk] Node %s · npm %s\n' "$(node -v)" "$(npm -v)"
printf '[NeuroDesk] Installing dependencies. Internet access is required for the first run.\n\n'
npm install --no-audit --no-fund

printf '\n[NeuroDesk] Running typecheck, unit tests and static PWA production build.\n\n'
npm run verify

printf '\n[NeuroDesk] SUCCESS: validated static PWA export is in ./out\n'
printf '[NeuroDesk] This is not yet an APK. Deploy ./out to HTTPS, then package it with PWABuilder.\n'
