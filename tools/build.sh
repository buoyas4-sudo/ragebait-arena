#!/bin/bash
# Builds dist/ragebait-arena-web.zip for itch.io. Run from the project root: bash tools/build.sh
set -e
D=dist/ragebait-arena
mkdir -p $D/js $D/assets
cp index.html $D/
cp js/*.js $D/js/
cp assets/config.js assets/frames-meta.js $D/assets/
node tools/voicelist.js
for d in fighters fx stage ui victory voices; do cp -r assets/$d $D/assets/; done
# head icons are drawn at most ~300 px tall: ship them at 512 px
for f in $D/assets/fighters/*/head.png; do powershell -ExecutionPolicy Bypass -File tools/shrink.ps1 "$f" 512 > /dev/null; done
node tools/arthash.js $D/assets
node tools/arthash.js assets > /dev/null
cd dist && python ../tools/makezip.py | head -1
