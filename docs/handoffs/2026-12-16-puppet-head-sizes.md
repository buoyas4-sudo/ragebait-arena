# Handoff 2026-12-16: Hsina's head sizes, three versions (lab only, no game file changed)

## What changed
- New, ours: puppetlab/headfix.js (changes the head on his own drawing: forehead squeezed, hair pulled in toward the
  skull, head scaled about the chin; the neck the smaller head leaves open is drawn in code) and
  puppetlab/proportions.html (the three versions side by side, with numbers and a ruler in head heights).
- The art for step 2 was NOT started: the owner asked to fix the proportions first and pick one version.

## The numbers (idle drawing 0; "head" = crown to chin, the crown estimated under the hair)
| Version | Head share | Heads tall | Head with hair | Forehead | Height |
|---|---|---|---|---|---|
| A as drawn | 23 % | 4.4 | 35 % | 10.4 px | 190 px |
| B a little smaller (head x0.9, forehead -30 %, hair keeps 75 %) | 21 % | 4.9 | 30 % | 6.7 px | 176 px |
| C clearly smaller (head x0.8, forehead -50 %, hair keeps 55 %) | 18 % | 5.4 | 25 % | 4.2 px | 164 px |
- For comparison: a real adult is about 7.5 heads tall (13 %); fighting-game heroes 6.5 to 7; chunky cartoon
  brawlers 5 to 6. My proposal: C. It keeps his caricature style, but the bobblehead look is gone.
- The body is unchanged, so a smaller head makes him shorter. The fight's boxes are not touched (lab only).

## How it was checked
- Looked at each version at 3x zoom: no seam at the forehead, no hole at the neck, curls stay crisp on the outline.
  A faint line remains low on the neck in B and C (shows only at close zoom); step 2 lifts the head cleanly anyway.
- Five game tests green (196, 15, 15, 49, 1032 frames); `node puppetlab/test.js` 47 429 checks. No console errors.
- Picture outside git: ~/IPTVORE/backups/ragebait-arena/puppet-hsina/strips/hsina-head-sizes.png

## Run it
- `python3 puppetlab/serve.py`, then http://localhost:8766/puppetlab/proportions.html

## How to roll back
- `git revert <this commit>` (two new lab files and docs).

## Exact next step
- The owner picks A, B or C. Then (Opus 5.5 High): set the puppet's head and hair sizes to the pick
  (puppet-hsina.js dims and the hair shapes; the hair springs stay, so it still swings), then step 2, the art,
  with the head lifted through headfix.js at the picked version.

## Owner's last words
"Show me three versions side by side in the lab (as drawn, a little smaller, clearly smaller) with the numbers,
and I pick one."
