# Handoff 2026-12-16: pose-guide pilot (grey Hsina guides painted sprite frames), lab only

## Owner's verdict before this step
No to the puppet as the look (cut-out and bent drawing: "a 2011 browser game"); no hair physics. Keep the lab and the
grey motion: grey Hsina is the POSE GUIDE; the final frames are painted drawings played as sprites, many more of them.

## What changed (puppetlab/ and docs/ only; no file of his changed)
- guide.js: exports grey Hsina in the friend's sheet format (6 figures, right, one ground line, white, 2170x725, even
  spacing, one scale and foot spot per sheet, his head size A). idle: 12 frames of one 72-tick loop (grey idle, periods
  closed) = 2 sheets; jab: 6 frames from grey Hsina's jab clip (wind-up, in-between, smear, strike, 2 recovery).
  Hair springs off. guide-hsina.json: timing and figure heights.
- sheets.js: the sheet player. Cuts a sheet into 6 figures (white removed from the edges in), sizes them to the guide,
  feet anchored. Idle: frame = (idle ticks mod 72) / 6. Jab: ticks 0-2 f1, 3 f2, 4 f3, 5-8 f4 (hits 5-7), 9-11 f5, 12-14 f6.
- index.html + lab.js: one page with buttons (no keys): Play, Show (each move), New frames (load painted / try guide /
  open a real match), Make (save guide sheets, record a clip), View. Columns: drawn today · grey guide · new frames.
- play.html?frames (&guide) + frames-plug.js: a real match with Hsina's idle and jab drawn from the sheets.
- serve.py: may save into frames-hsina/. The server running now is the old copy: restart it once (Ctrl+C, then
  `python3 puppetlab/serve.py`); until then "Save the guide sheets" lands in puppet-hsina/strips/.
- Not loaded any more (kept in git): art-hsina.js, headfix.js, bind-hsina.js, bend.js.

## Saved in ~/IPTVORE/backups/ragebait-arena/frames-hsina/ (outside git)
guide-idle-1.png, guide-idle-2.png, guide-jab.png, guide-hsina.json, hsina-prompts.md (3 prompts, friend's shape),
sheet_idle.png (copy, the style reference). Clip: clips/frames-pilot.webm (guide sheets standing in).

## How it was checked
- Five game tests green (196, 15, 15, 49, 1032 frames); puppet test 47 498 checks.
- Lab: guide sheets as stand-in, 18 figures cut, tick map checked tick by tick; real match: Hsina idle drawn from the
  sheet with the sun light (screenshot). No console errors.

## Budget (Hsina at this quality) and risks: see the chat message of 16 Dec; in short ~300 frames (~50 sheets, today 12),
+~14 MB in the zip, +~75 MB in git; flicker of face, curls and plaid between frames is the main risk.

## Roll back: `git revert <this commit>`.

## Exact next step
The owner (or the friend) makes the 3 sheets with hsina-prompts.md, drops them in frames-hsina/, presses Load painted
sheets, then plays a real match. Verdict decides the next moves. Model: Opus 5.5 High.

## Owner's last words
"Save the guide sheets and the prompt in ~/IPTVORE/backups/ragebait-arena/frames-hsina/ and stop there."
