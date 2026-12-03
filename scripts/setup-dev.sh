#!/usr/bin/env bash
# YHMS consolidated, environment-aware developer setup.
# Usage:  bash scripts/setup-dev.sh [path/to/YHMS.APP.bundle]
# - Detects OS / package manager first; installs ONLY what is missing.
# - Never writes secrets into Git. .env.local is created locally and is git-ignored.
# - Does not touch Android SDK/Java unless you pass --android (checked, never auto-installed).
set -euo pipefail

BUNDLE="${1:-}"
TARGET="$HOME/YHMS.APP"
REMOTE="https://github.com/Arabi0003/YHMS.APP.git"
SUPABASE_URL_PUBLIC="https://xbyalyffaebgxrsotdru.supabase.co"
SUPABASE_PUBLISHABLE="sb_publishable_IW8Z8btKRdLB23HDYjHNgQ_G86fyPrv"   # public client key, not a secret

say() { printf '\n== %s\n' "$*"; }
have() { command -v "$1" >/dev/null 2>&1; }

say "1. Detect environment"
OS="$(uname -s)"; ARCH="$(uname -m)"; PM=""
if [ -n "${TERMUX_VERSION:-}" ] || [ -d /data/data/com.termux ]; then PM="pkg"; ENVNAME="termux"
elif [ "$OS" = "Darwin" ]; then ENVNAME="macos"; have brew && PM="brew"
elif [ "$OS" = "Linux" ]; then ENVNAME="linux"
  for p in apt-get dnf pacman zypper apk; do have $p && PM="$p" && break; done
else echo "Unsupported OS: $OS (on Windows use WSL2 Ubuntu and rerun)"; exit 1; fi
echo "env=$ENVNAME os=$OS arch=$ARCH package-manager=${PM:-none}"
[ -z "$PM" ] && echo "No supported package manager found; install git, node (LTS), python3, gh manually."

SUDO=""; [ "$(id -u)" -ne 0 ] && have sudo && [ "$ENVNAME" = "linux" ] && SUDO="sudo"

install_pkg() { # $1=command to check, $2=package name (per-manager override via $3..)
  have "$1" && { echo "ok   $1 ($(command -v "$1"))"; return; }
  echo "missing $1 -> installing $2"
  case "$PM" in
    apt-get) $SUDO apt-get update -y >/dev/null && $SUDO apt-get install -y "$2" ;;
    dnf) $SUDO dnf install -y "$2" ;; pacman) $SUDO pacman -S --noconfirm "$2" ;;
    zypper) $SUDO zypper install -y "$2" ;; apk) $SUDO apk add "$2" ;;
    brew) brew install "$2" ;; pkg) pkg install -y "$2" ;;
    *) echo "cannot install $1 automatically"; return 1 ;;
  esac
}

say "2. Core tools (git, python3, node LTS, gh)"
install_pkg git git
install_pkg python3 python3
case "$PM" in pkg) install_pkg node nodejs-lts ;; brew) install_pkg node node@22 ;; *) install_pkg node nodejs ;; esac
if have node; then
  NV="$(node -p 'process.versions.node.split(".")[0]')"
  [ "$NV" -lt 20 ] && echo "WARNING: Node $NV is too old. Need >= 20 (22 LTS recommended). Install via https://nodejs.org or nvm."
fi
install_pkg npm npm || true
case "$PM" in apt-get) install_pkg gh gh || echo "gh not in apt repos: https://github.com/cli/cli/blob/trunk/docs/install_linux.md" ;; *) install_pkg gh gh || true ;; esac

say "3. Android tooling check (not auto-installed)"
if have java; then java -version 2>&1 | head -1; else echo "Java (JDK 17) not found - needed later for Android builds."; fi
[ -n "${ANDROID_HOME:-}${ANDROID_SDK_ROOT:-}" ] && echo "Android SDK: ${ANDROID_HOME:-$ANDROID_SDK_ROOT}" || echo "Android SDK not configured - install Android Studio or cmdline-tools when we reach the mobile phase."
[ "$ENVNAME" = "termux" ] && echo "NOTE: Termux cannot run the full Android SDK/Gradle build reliably. Use a desktop/CI for APK/AAB builds."

say "4. Locate and verify the Git bundle"
if [ -z "$BUNDLE" ]; then
  for d in "$PWD" "$HOME" "$HOME/Downloads" "$HOME/storage/downloads" "$HOME/Desktop"; do
    [ -f "$d/YHMS.APP.bundle" ] && BUNDLE="$d/YHMS.APP.bundle" && break
  done
fi
if [ -z "$BUNDLE" ] || [ ! -f "$BUNDLE" ]; then
  echo "YHMS.APP.bundle not found. Re-run with its path: bash scripts/setup-dev.sh /path/to/YHMS.APP.bundle"; exit 1
fi
echo "bundle: $BUNDLE"; git bundle verify "$BUNDLE"; git bundle list-heads "$BUNDLE"

say "5. Restore into $TARGET (never overwrites an existing directory)"
if [ -e "$TARGET" ]; then echo "$TARGET already exists - leaving it untouched. Move it or choose another path."; exit 1; fi
git clone "$BUNDLE" "$TARGET"
cd "$TARGET"
git log --oneline | head -5
git tag --list
git rev-parse --verify baseline-snapshot >/dev/null && echo "baseline-snapshot tag present"

say "6. Local environment file (git-ignored)"
if [ ! -f .env.local ]; then
  cat > .env.local <<EOF
NEXT_PUBLIC_SUPABASE_URL=$SUPABASE_URL_PUBLIC
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=$SUPABASE_PUBLISHABLE
# Paste your Supabase SECRET key here (Dashboard > Project Settings > API). Never commit or share it.
SUPABASE_SECRET_KEY=
EOF
  chmod 600 .env.local
fi
git check-ignore -q .env.local && echo ".env.local is git-ignored (good)" || { echo "ERROR: .env.local is NOT ignored"; exit 1; }

say "7. Install project dependencies and run checks"
npm install
npm run test:guards
npx tsc --noEmit || echo "tsc reported issues - send me the output."
npm run lint || echo "lint reported issues - send me the output."
npm run build || echo "build failed - send me the output."

say "8. GitHub remote and push"
git remote remove origin 2>/dev/null || true
git remote add origin "$REMOTE"
if have gh && gh auth status >/dev/null 2>&1; then
  echo "gh authenticated."
else
  echo "gh is NOT authenticated. Run this yourself (interactive):  gh auth login   (choose GitHub.com, HTTPS, browser)"
  echo "Then:  gh auth setup-git && git push -u origin main --tags"
  exit 0
fi
gh auth setup-git
echo "Remote heads (must be empty before first push):"; git ls-remote origin || true
if [ -z "$(git ls-remote origin 2>/dev/null)" ]; then git push -u origin main --tags && git ls-remote origin
else echo "Remote is NOT empty. Not pushing. Inspect it first."; fi
