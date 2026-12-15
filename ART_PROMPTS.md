# Ragebait Arena — ChatGPT Image Generation batch

I (Claude) can't call ChatGPT Image Generation from here, so the game ships with a fully illustrated
**procedural fallback** (inked, cel-shaded rig drawn in code). Everything below is one batch of
ready-to-paste prompts. Save each result with the exact filename into the listed folder and reload
the page — no code edits. Any file you skip keeps the built-in art.

**Attach these reference photos** (copies are in `assets/reference/`):

| Ref | File | Who |
|---|---|---|
| REF-B | `Screenshot_2.png` (`assets/reference/Screenshot_2_buoya.webp`) | Buoya — black wide-brim hat, round wire glasses, full beard, long curls |
| REF-R | `Screenshot_4.png` (`assets/reference/Screenshot_4_ramo.webp`) | Ramo — round glasses, black-and-white tropical leaf shirt, styled curly hair, moustache + goatee |
| REF-L | `Screenshot_5.png` (`assets/reference/Screenshot_5_lulu.webp`) | Lulu — fluffy white cat, green eyes, pink nose |

**Order matters:** generate the model sheet (#1) first, then attach it (as MODEL) to every later prompt.

**Paste this style block at the start of every prompt:**

> STYLE: hand-inked arcade caricature for a 2D fighting game. Oversized expressive head (about 1/3 of body height), strong readable silhouette, thick dark-plum outer contour (#1d1220), sharp interior ink lines, flat cel shading with 2 tones, warm orange sunset rim light from the LEFT. Buoya's accent color is coin gold (#f4b52e); Ramo's accent is crocodile green (#3fbf5a). No text, no letters, no watermark, no UI.

---

## 1 — Character model sheet (do this first)
- **File:** `assets/reference/model_sheet.png` (reference only; not loaded by the game)
- **Attach:** REF-B, REF-R, REF-L
- **Prompt:**
  > [STYLE] Character model sheet on a flat light-grey background. Two men and one cat, side by side, same scale, same camera height, each shown in front view, 3/4 view facing right, and side view facing right, feet on one shared ground line. LEFT: "Buoya" from the first photo — keep his likeness: black wide-brim hat, round thin silver wire glasses, full dark beard, long dark spiral side curls hanging past the jaw, long black coat to the knees over a white shirt with thin blue vertical stripes; deadpan heavy-lidded expression. RIGHT: "Ramo" from the second photo — keep his likeness: dark styled curly hair taller on top, round dark-framed glasses, moustache and goatee, black short-sleeve shirt with a white palm-leaf print over a grey tee, dark trousers, white sneakers, silver wristwatch; ONE comically oversized cartoon front tooth. BETWEEN THEM: "Lulu", Buoya's fluffy white cat from the third photo, green eyes, pink nose, pink inner ears, sitting. Also a small row of expression heads for each man: deadpan, one eyebrow barely raised, shocked, smug.

## 2 — Heads for the animated rig (best value: likeness on the existing animation)
Transparent PNG, 512×512, head only (with hat/hair), 3/4 view **facing right**, centered, neck cut off flat at the bottom, nothing else in frame.
- `assets/fighters/buoya/head.png` — **Attach:** REF-B, MODEL. Prompt: *[STYLE] Transparent background. Buoya's head only from the model sheet, 3/4 view facing right: black wide-brim hat, round silver wire glasses, full beard, long spiral side curls, deadpan heavy-lidded eyes. Centered, neck cut flat at the bottom.*
- `assets/fighters/ramo/head.png` — **Attach:** REF-R, MODEL. Prompt: *[STYLE] Transparent background. Ramo's head only from the model sheet, 3/4 view facing right: styled curly hair, round dark glasses, moustache and goatee, smug grin showing ONE huge cartoon front tooth. Centered, neck cut flat at the bottom.*

## 3 — Full key poses (optional; replaces the rig per state)
Transparent PNG, **512×512**, full body, **facing right**, same scale in every image, **feet touching the ground at pixel (256, 480)**, side-on 3/4 camera at hip height, no ground shadow. **Attach:** the fighter's photo + MODEL. Paste: *[STYLE] Transparent background, 512×512, full body facing right, feet planted at the bottom-center 32px above the bottom edge, same proportions as the model sheet. POSE: …*

Folder `assets/fighters/buoya/`:
| File | POSE |
|---|---|
| idle.png | relaxed deadpan stance, rolling a gold coin across his knuckles at chest height; Lulu loafing on top of his hat |
| run.png | brisk upright walk-run, coat flaring behind, curls swinging; Lulu clinging to the hat |
| turn.png | mid-turn, leaning back, coat swinging |
| jump.png | rising, perfectly straight back like levitating, hands neat, coat flaring down |
| doublejump.png | tucked mid-air spin, coat swirling, hat held on |
| fall.png | falling with dignity, one hand holding the hat, coat billowing up |
| land.png | knees bent absorbing a landing, unbothered face |
| dodge.png | sidestep blur pose, leaning away, coat trailing |
| light.png | "Coin Flick": arm snapped forward, fingers just released a gold coin |
| heavy.png | "Lulu Launch": presenting a gold coin at arm's length; Lulu crouched on the hat, pupils huge, back end wiggling |
| recovery.png | "Hat Trick": being pulled upward, both arms up, Lulu springing out of the lifted hat gripping his collar, coat and curls dragging below |
| hit.png | knocked back, hat askew, ONE eyebrow barely raised |
| ko.png | tumbling, limbs splayed, still deadpan |
| victory.png | one final flourish with the coin held high, staring straight at the camera |

Folder `assets/fighters/ramo/`:
| File | POSE |
|---|---|
| idle.png | bouncy confident stance, fists loose, smug grin with the giant tooth |
| run.png | aggressive forward-leaning sprint, tropical shirt flapping |
| turn.png | skidding turn, shirt swinging |
| jump.png | knee tucked, arm raised, shirt fluttering up |
| doublejump.png | wide flail kick mid-air, mouth open |
| fall.png | arms windmilling, shirt billowing, panicked |
| land.png | crouched landing, one hand touching the ground |
| dodge.png | leaning back dodge, shirt trailing |
| light.png | "Tooth Tap": lunging forward head-first, chin out, giant tooth leading, tiny sparkle on the tooth |
| heavy.png | "Croc Chomp": arms spread wide, leaning back, mouth wide open (the spectral jaws are a separate effect) |
| recovery.png | "Death Roll": corkscrewing diagonally upward, body horizontal-ish, arms tucked |
| hit.png | recoiling, glasses knocked crooked, hand flying to check his tooth |
| ko.png | tumbling, glasses flying off, shocked |
| victory.png | polishing his giant tooth with a thumb while holding a phone out for a selfie |

## 4 — Lulu poses
Transparent PNG, 512×512, **facing right**, feet/bottom at (256, 470). **Attach:** REF-L, MODEL. Folder `assets/fighters/lulu/`:
`loaf.png` (loafing, calm), `crouch.png` (pupils huge, back end raised wiggling), `leap.png` (paws-first flying leap, body stretched long), `skid.png` (skidding stop, ears back), `walk.png` (walking with total dignity, tail high), `hold.png` (standing on hind legs, front paws gripping something above).

## 5 — Stage: Last Table Rooftop
All in landscape, painterly cel style matching the STYLE block, sunset palette (violet sky → coral → gold horizon). No characters. No text.
| File | Size | Prompt |
|---|---|---|
| `assets/stage/sky.png` | 1920×1080 | sunset sky, big low sun on the left third, long painterly cloud streaks, nothing else |
| `assets/stage/city_far.png` | 3000×700, **transparent** | distant silhouette skyline strip in dusky violet, a few domes and antennas, tiny warm windows, bottom edge flat |
| `assets/stage/city_mid.png` | 3200×760, **transparent** | mid-distance apartment rooftops: satellite dishes, water tanks, antennas, laundry lines with hanging clothes, a few windows lit; bottom edge flat |
| `assets/stage/floor.png` | 2400×800, **transparent** | a rooftop café terrace seen from the side: warm terracotta tile top surface with a bright cream ledge, and the building's front wall below with café windows. **The top walkable edge of the tiles must be a perfectly straight horizontal line at 10% of the image height (y=80)**; sides cut straight |
| `assets/stage/awning_left.png` | 1024×384, **transparent** | a striped coral-and-cream café awning seen from the side, scalloped valance; **the flat top edge sits at 27% height (y=104)** and spans the full width |
| `assets/stage/awning_right.png` | 1024×384, **transparent** | same, teal-and-cream stripes |
| `assets/stage/foreground.png` | 3000×900, **transparent** | dark silhouetted potted palms and railing posts at the far left and far right only, middle completely empty |

## 6 — Effects
| File | Size | Prompt |
|---|---|---|
| `assets/fx/coin.png` | 128×128, transparent | a single shiny gold coin, slight tilt, ink outline, small sparkle |
| `assets/fx/impact.png` | 256×256, transparent | comic impact starburst, white core, gold rim, ink outline |
| `assets/fx/croc_jaw_upper.png` | 512×256, transparent | translucent glowing spectral-green crocodile upper jaw, side view pointing right, white teeth |
| `assets/fx/croc_jaw_lower.png` | 512×256, transparent | matching lower jaw |

## 7 — Portraits and victory illustrations
| File | Size | Attach | Prompt |
|---|---|---|---|
| `assets/portraits/buoya.png` | 768×768, transparent | REF-B, MODEL | bust portrait, 3/4 facing right, deadpan, gold rim light, Lulu loafing on the hat |
| `assets/portraits/ramo.png` | 768×768, transparent | REF-R, MODEL | bust portrait, 3/4 facing left, smug, giant tooth gleaming, green rim light |
| `assets/victory/buoya.png` | 900×1200 | REF-B, REF-L, MODEL | victory card: Buoya attempted a coin flourish, but Lulu has stolen the coin and sits on it smugly; Buoya stares straight at the viewer, deadpan; rooftop café at sunset behind |
| `assets/victory/ramo.png` | 900×1200 | REF-R, MODEL | victory card: Ramo takes a selfie, polishing his giant tooth in the phone's reflection; the tooth sparkles exactly as the shutter fires; rooftop café at sunset |

---

### Alignment knobs (only if needed)
`assets/config.js` holds optional numbers: per-fighter `scale/footX/footY` for pose images and `topFrac/padX`
for the floor and awnings. The engine always draws its bright ledge line exactly on the collision surface
(`drawLedgeLines: true`), so landings stay readable even if art is a few pixels off.


---

## 8 — Frame-by-frame sprite sheets (what the game uses now)
Save as `assets/fighters/<buoya|ramo>/sheet_<idle|walk|run|air|punch|kick|special>.png`. Generate them in the same ChatGPT conversation as the model sheet. **Attach the fighter's `head.png` and reference photo** to stop the likeness drifting: Ramo drifted into an afro until both were attached.

Rules block (paste first):
> SPRITE SHEET, exact same style and likeness as the model sheet (and the attached images); PNG with a fully TRANSPARENT background (no white, no grey, no glow); wide landscape image; exactly 6 frames in ONE horizontal row, left to right; each frame a complete separate full-body figure with plenty of empty space between, nothing touching; no shadows, no ground, no text; side view FACING RIGHT in every frame; identical character size; feet on the same baseline. (Buoya: do NOT draw the cat.)

Then the frame list for that sheet. The table in README.md gives the order the game expects.
