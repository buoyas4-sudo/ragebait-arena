# Zips only the files the game needs (list from tools/shiplist.js), so leftover art in the folder never ships.
# Run from dist/:  python ../tools/makezip.py
import zipfile, os, subprocess
root = 'ragebait-arena'
need = subprocess.run(['node', 'tools/shiplist.js'], cwd='..', capture_output=True, text=True, check=True).stdout.split()
missing = [n for n in need if not os.path.exists(os.path.join(root, n))]
if missing: print('MISSING in build:', missing)
with zipfile.ZipFile('ragebait-arena-web.zip', 'w', zipfile.ZIP_DEFLATED) as z:
    for n in need:
        p = os.path.join(root, n)
        if os.path.exists(p): z.write(p, n)
with zipfile.ZipFile('ragebait-arena-web.zip') as z:
    names = z.namelist()
    print(len(names), 'files; backslashes:', sum(chr(92) in n for n in names), '; index.html at root:', 'index.html' in names)
