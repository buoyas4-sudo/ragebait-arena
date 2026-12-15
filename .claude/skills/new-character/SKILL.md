---
name: new-character
description: Add a new playable fighter to Ragebait Arena — sprite sheets made with ChatGPT, roster moves, balance, hit FX, menus, tests and the itch.io zip. Use when the user asks to make, add or create a new character / fighter.
---

# Add a new fighter to Ragebait Arena

Project root: `E:\Ragebait Arena gpt`. Copy an existing sheet-based fighter (Bishop, Rouge, Masteri, …) as the model.
Ramo is special (puppet rig), so don't copy him.

Pick a lowercase id (e.g. `nadir`) and use it everywhere below. Run `node tools/check-character.js <id>` at any
time: it lists every file and code entry that is still missing.

## 0. Ask the user (only what you can't decide)
- Who is it: reference photo or description, name, title, accent color.
- Gimmick or theme for the moves. Propose 3 specials (heavy / light / up-ish), a POWER super and a MAX ultimate that fit
  the theme, then go with them unless the user objects.
- Size: `size: 1` is normal; short fighters ~0.85 (Kalimiro, Rouge).

## 1. Art: sprite sheets (ChatGPT in Claude-in-Chrome)
Every sheet is **one row of exactly 6 full-body frames, facing RIGHT, feet on one ground line, flat pure white
background, no text / shadows / motion lines / effects / frame borders, wide landscape (~2170x725)**.
The game slices it at runtime; no atlas or meta is needed.

Save to `assets/fighters/<id>/sheet_<name>.png`:

| sheet | frames (in order) |
|---|---|
| idle | 4 breathing stances, 1 turn-around, 1 taunt |
| walk | 6-step walk cycle |
| run | 6-step run cycle |
| air | 0 rising, 1 double-jump flip, 2 falling, 3 wall/cling, 4 tumble, 5 spin |
| punch | 3 pairs of wind-up → strike (the normals use them) |
| kick | 3 pairs of wind-up → strike |
| special | 6 poses for the specials / supers (holding the props the moves use) |
| hurt | flinch, tumble, dodge roll, landing, KO, victory |
| combo | jab wind-up, jab, hook wind-up, hook, uppercut wind-up, uppercut |
| jump | takeoff, rising, apex tuck, falling, fast fall (dive), landing squat |
| wall | grab, cling, cling 2, slide down, climb hop, kick-off (wall on the RIGHT, no wall drawn) |

Also needed: `assets/fighters/<id>/head.png` (square head icon, transparent) and `assets/victory/<id>.png`.

**Workflow that works** (Chrome tab with chatgpt.com):
1. Make `sheet_idle.png` first from the user's photo or description. Every later sheet uploads `sheet_idle.png` plus
   one related sheet as reference, so the face and outfit stay the same.
2. Per sheet: navigate to `https://chatgpt.com/?new=1`, wait ~10 s, then `find` "file-input Joindre des fichiers,
   textbox Demander". The refs change between loads, so always use the fresh ones.
3. Check you really are in a NEW chat before typing (`location.pathname === '/'`). ChatGPT sometimes reopens the old
   chat, and a sheet then lands in the wrong conversation.
4. Start the download catcher BEFORE downloading:
   `bash tools/grab_download.sh assets/fighters/<id>/sheet_<name>.png 1000000 240` (run in background).
5. `file_upload` both references, click the textbox, type the prompt, press Return, then wait ~40 s.
6. Download ONLY the image visible on screen. ChatGPT keeps old chats' images in the DOM, and grabbing the last
   `img` returned another fighter's sheet before:
   ```js
   let got=null; for(let k=0;k<18&&!got;k++){await new Promise(r=>setTimeout(r,2000));
   const vis=[...document.querySelectorAll('img')].filter(i=>{const r=i.getBoundingClientRect();
   return i.naturalWidth>1500&&r.width>200&&r.bottom>0&&r.top<innerHeight&&/^Image g/.test(i.alt)});
   if(vis.length){await new Promise(r=>setTimeout(r,2000));got=await (await fetch(vis[vis.length-1].src)).blob();}}
   if(got){const a=document.createElement('a');a.href=URL.createObjectURL(got);a.download='x.png';
   document.body.appendChild(a);a.click();a.remove();} got?got.size:'none'
   ```
   Keep each JS call under ~40 s (the browser call times out at 45 s); call it again if it returns `none`.
   If ChatGPT shows two images ("Quelle image préférez-vous ?"), the visible one is fine.
7. `Read` the saved PNG and look at it. Redo the sheet if it isn't 6 frames, faces left, or is the wrong person.
8. After all sheets: `md5sum assets/fighters/<id>/sheet_*.png` must show no duplicates.

Prompt template (swap the appearance phrase and the frame list):
> Create a NEW sprite sheet image of this exact same character (same face, hair, outfit, colors, body shape, cartoon
> art style and line weight as the reference sheets). One single row of exactly 6 full-body frames, evenly spaced, all
> facing RIGHT, feet on the same ground line, same size and scale as the reference, flat pure white background, no
> shadows, no text, no motion lines, no effects, no frame borders. It is a <ANIMATION>, frames in order: 1) … 6) ….
> Wide landscape image.

## 2. Code
**`js/roster.js`**
- Add `const <id> = { … }` next to the others, modelled on `bishop`:
  - `stats`: name, title, accent, runSpeed, groundAccel, airSpeed, airAccel, jump, djump, size, knockback.
    Keep them close to the other fighters.
  - `normals: buildNormals('<prefix>_', { p1, p2, p3, k1, k2, up, sweep, ap, ak, stomp, dair, pound, nsig, ssig, dsig }, { spd, dmg, reach })`.
    Pick a new 1–2 letter prefix.
  - `heavy`, `light`, `super` (POWER), `max` (MAX): `{ id, name, total, startup, tick(g, f, a) { … } }`, using
    `shoot(...)` for projectiles and `props: { dmg, base, growth, angle, hitstop, key }` for hits.
  - `frames`: map each special's id to a `(a) => [sheet, index]` pose (usually 'special' frames).
  - `victoryCaption: t => …`.
- Add the id to `const DEFS = { … }` and to `RB.ROSTER = [ … ]`.
- Add a draw hook in the effects table: `<id>() {},`, or code that draws props and effects the sheets don't show.
- New projectile art: put a PNG in `assets/fx/`, add `'fx/<name>'` to the FILES list in `js/assets.js`, and draw it in
  the entity draw table.

**`js/assets.js`**: add the id to BOTH hard-coded fighter arrays: the FILES list (~line 21) and the `CH` list in
`load()` (staged loader: each fighter streams in after the title).

**`js/core.js`**: add `<id>: { power: 1, tough: 1 }` to `BALANCE`. Add `ability: x` only to scale the specials.

**`js/main.js`**
- `HITTHEME`: `<id>: { shape: 'star'|'tooth'|'claw'|'drop'|'bubble'|'steam'|'brick'|'ball'|'laugh', col: '#hex', words: ['…!', '…!', '…!!'] }`.
- `MOVELIST`: `<id>: ['Special1 · Special2 · Special3', 'POWER: …', 'MAX: …']`.
- Optional: a victory cheer sound in the `once('cheer', …)` chain.

**`tests/sim-test.js`**: add the id to the expected roster list, the per-fighter loop and the matchup map
(each fighter maps to the next one).

## 3. Balance
1. Dump BALANCE: `node -e "const RB=require('./js/core.js');globalThis.RB=RB;require('./js/roster.js');require('fs').writeFileSync('tools/bal.json',JSON.stringify(RB.BALANCE))"`
2. Run the CPU round-robin: `node tools/balance.js 40 tools/bal.json`. The new fighter should land at 45–55% win rate.
3. Nudge `power` / `tough` by small steps (±0.02–0.04) and run it again. The sim is chaotic, so big jumps overshoot.

## 4. Check
1. `node tools/check-character.js <id>` → "All required items present".
2. Tests: `node tests/sim-test.js`, `node tests/net-test.js`, `node tests/modes-test.js`. All must pass.
3. Preview (`preview_start` name `ragebait`, port 8765). Reload, then:
   - `ASSETS.frames('<id>')` must list every sheet with 6 frames.
   - Draw all sheets at their real scale on one ground line: the fighter must be the same size in every animation.
     New sheets without saved meta are sized by `buildFrames` in `js/assets.js`.
   - Play a match as the fighter. Try every special, POWER and MAX, plus a wall cling and a jump, and take a screenshot.

## 5. Build for itch.io
1. Bump the `?v=` on all 9 `js/*.js` script tags in `index.html` with a plain text replace of the old tag value.
   **Never** use `sed …/e`: it once wiped every script tag and shipped a blank game.
   Afterwards `grep -c 'js/.*v=' index.html` must print 9.
2. Run `bash tools/build.sh` from the project root. It copies the game into `dist/ragebait-arena/`, shrinks the
   head icons, writes `assets/art-hash.js` (per-image cache keys) and zips ONLY the files `tools/shiplist.js`
   lists from the FILES table in `js/assets.js`. Expect "index.html at root: True", 0 backslashes and no MISSING line.
4. Tell the user: upload `dist/ragebait-arena-web.zip` to itch.io, then press Ctrl+F5.
