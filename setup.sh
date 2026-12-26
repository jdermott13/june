#!/bin/bash
# Gets a Linux machine (such as a Claude Code cloud session) ready to run June's tools and tests.
# The tools were written for a work copy at /home/user/enh and for this repository at /mnt/project-files.
# This makes both. It changes nothing in the repository. An existing work copy is kept; ./setup.sh --fresh replaces it.
set -e
ROOT="$(cd "$(dirname "$0")" && pwd)"
[ -e /mnt/project-files ] || { mkdir -p /mnt; ln -s "$ROOT" /mnt/project-files; }
python3 -m pip install -q numpy scipy Pillow playwright 2>/dev/null || python3 -m pip install -q --break-system-packages numpy scipy Pillow playwright
mkdir -p /home/user/enh/out /home/user/p5/ref /home/user/p5/out
for d in game tools phase3; do
  [ "$1" = "--fresh" ] && rm -rf "/home/user/enh/$d"
  [ -e "/home/user/enh/$d" ] || cp -r "$ROOT/june-enhanced/$d" "/home/user/enh/$d"
done
( cd "$ROOT/june-art/src" && PYTHONDONTWRITEBYTECODE=1 PYTHONPATH=. python3 "$ROOT/june-enhanced/tools/mkref.py" )
echo "Ready. Work copy: /home/user/enh/game. Copy finished files back to $ROOT/june-enhanced/game."
node -e "require('playwright')" 2>/dev/null || echo "Browser tests also need Playwright for Node: npm install -g playwright, then: export NODE_PATH=\$(npm root -g)"
