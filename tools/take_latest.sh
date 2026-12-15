#!/usr/bin/env bash
# Copy the newest browser download (.tmp/.crdownload/.png) in Downloads to <dest>, once its size is stable.
# usage: tools/take_latest.sh <dest.png> [expected_w] [expected_h]
DEST="$1"; DL="/c/Users/SETUP GAME/Downloads"
for i in $(seq 1 30); do
  F=$(ls -t "$DL" 2>/dev/null | grep -Ei '\.(tmp|crdownload|png)$' | head -1)
  if [ -n "$F" ]; then
    S1=$(stat -c %s "$DL/$F"); sleep 0.5; S2=$(stat -c %s "$DL/$F")
    if [ "$S1" = "$S2" ] && [ "$S2" -gt 50000 ]; then
      cp "$DL/$F" "$DEST"
      python -c "import struct;d=open(r'$DEST','rb').read(32);print('$DEST', struct.unpack('>II',d[16:24]) if d[:4]==b'\x89PNG' else 'NOT PNG')"
      exit 0
    fi
  fi
  sleep 0.5
done
echo "nothing to take"; exit 1
