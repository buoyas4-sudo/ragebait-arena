#!/usr/bin/env bash
# Copy the next browser download that appears AFTER this script starts (.tmp / .crdownload / .png) into the project.
# usage: tools/grab_download.sh <dest.png> [min_bytes] [tries]
DEST="$1"; MIN="${2:-20000}"; DL="/c/Users/SETUP GAME/Downloads"
START=$(date +%s)
for i in $(seq 1 ${3:-40}); do
  F=$(ls -t "$DL" 2>/dev/null | grep -Ei '\.(tmp|crdownload|png)$' | head -1)
  if [ -n "$F" ]; then
    M=$(stat -c %Y "$DL/$F" 2>/dev/null || echo 0)
    if [ "$M" -ge "$START" ]; then
      S1=$(stat -c %s "$DL/$F" 2>/dev/null || echo 0); sleep 0.6; S2=$(stat -c %s "$DL/$F" 2>/dev/null || echo 0)
      if [ "$S1" = "$S2" ] && [ "$S2" -ge "$MIN" ]; then
        cp "$DL/$F" "$DEST" && head -c 4 "$DEST" | od -An -c | tr -d ' ' && echo " $S2 bytes -> $DEST" && exit 0
      fi
    fi
  fi
  sleep 0.5
done
echo "no new download found"; exit 1
