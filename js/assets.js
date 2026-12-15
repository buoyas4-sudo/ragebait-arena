/* Ragebait Arena — drop-in asset loader.
 * Tries to load every known filename. Anything missing silently falls back to the procedural art.
 */
(function (root) {
  'use strict';
  const POSES = ['idle', 'run', 'turn', 'jump', 'doublejump', 'fall', 'land', 'dodge', 'light', 'heavy', 'recovery', 'hit', 'ko', 'victory'];
  // Clean atlases (assets/fighters/<ch>/clean_<sheet>.png) hold every frame already cut out on its own, so nothing
  // from a neighbouring pose can ever show. They are used whenever frames-meta.js lists them; ?reslice forces the
  // raw sheets to be cut again (after dropping in new art), then ASSETS.exportClean() saves fresh atlases.
  const META0 = root.RAGEBAIT_FRAMES || {};
  const RESLICE = /reslice/.test(root.location ? root.location.search : '');
  const useClean = (c, n) => !RESLICE && !!(META0[c] && META0[c][n] && META0[c][n].clean);
  // Both direct-open and served builds use the same separated cells.
  const packed = (c, n) => !RESLICE && !!root.RAGEBAIT_RAW_FRAMES?.[c]?.[n];
  function sheetFile(c, n) {
    const alt = c.endsWith('_ssj');
    const prefix = useClean(c, n) ? 'clean_' : (packed(c, n) ? 'packed_' : '') + (alt ? 'ssj_' : 'sheet_');
    return 'fighters/' + (alt ? c.slice(0, -4) : c) + '/' + prefix + n;
  }
  const FILES = [
    'stage/panorama', 'stage/floor', 'stage/awning_left', 'stage/awning_right', 'stage/cafe_table', 
    'fx/tiger', 'fx/bottle', 'fx/car', 'fx/keg', 'fx/smoke', 'fx/vapeball', 'fx/vapewave', 'fx/kiball_blue', 'fx/kiball_gold', 'fx/hotpan', 'fx/whisky', 'fx/discoball', 'fx/groundwave', 'fx/pump', 'fx/firespirit', 'fx/ragetrail', 'fx/domain', 'fx/shrine', 'fx/ball', 'fx/brick', 'fx/wall', 'fx/plane', 'fx/hay', 'fx/lol', 'fx/speech', 'fx/lulu_0', 'fx/lulu_1', 'fx/lulu_2', 'fx/lulu_3', 'fx/lulu_4', 'fx/lulu_5', 'fx/controller', 'fx/dumbbell', 'fx/plate', 'fx/ghostorb', 'fx/spirit', 'fx/ufo', 'fx/pot', 'fx/dish', 'fx/combo', ...['tooth', 'claw', 'star', 'drop', 'bubble', 'steam', 'bricky', 'bball'].map(n => 'fx/chunk_' + n), 'ui/logo', 'ui/vs', 'ui/hud', 'ui/btn_gold', 'ui/btn_dark', 'ui/frame', 'ui/title_bg.jpg', 'ui/panel', 'ui/ribbon', 'ui/tallframe',
    'victory/ramo',
    'fighters/ramo/head', 'fighters/ramo/parts',
    ...['idle', 'walk', 'run', 'air', 'punch', 'kick', 'special', 'hurt', 'combo', 'jump', 'wall'].map(n => sheetFile('ramo', n)),
    // extra roster fighters: head, 7 sprite sheets, portrait and victory card each
    ...['abdo', 'zoubir', 'rikky', 'kalimiro', 'rouge', 'masteri', 'bishop', 'razzor', 'jokafi', 'hsina', 'buoya', 'mayyoue', 'eshiro'].flatMap(c => ['fighters/' + c + '/head', 'victory/' + c,
      ...['idle', 'walk', 'run', 'air', 'punch', 'kick', 'special', 'hurt', 'combo', 'jump', 'wall'].map(n => sheetFile(c, n))]),
    // Eshiro's Super Saiyan form: the same sheets with golden spiky hair
    ...['idle', 'walk', 'run', 'air', 'punch', 'kick', 'special', 'hurt', 'combo', 'jump', 'wall'].map(n => sheetFile('eshiro_ssj', n)),
    sheetFile('masteri', 'dance'), sheetFile('masteri', 'whisky'), sheetFile('bishop', 'sledge'), sheetFile('jokafi', 'inferno'), sheetFile('buoya', 'probe'), sheetFile('hsina', 'ragedash'), sheetFile('mayyoue', 'domain'),
  ];
  // (old single-pose Ramo files and portraits/*.png no longer exist: not requested any more)

  const imgs = {};
  // cache key = the ?v= tag of this script, so browsers keep the art between visits and refetch only after a new build
  const BUST = (() => { try { const sc = document.currentScript || [...document.scripts].find(x => /assets\.js/.test(x.src)); return (/[?&]v=([^&]+)/.exec(sc.src) || [])[1] || 'dev'; } catch (e) { return 'dev'; } })();
  const cfg = root.RAGEBAIT_ASSETS || {};
  const partsCache = {}, trimmed = {};
  // ------------------------------------------------ frame-by-frame sprite sheets
  // assets/fighters/<ch>/sheet_<name>.png : 6 full-body frames in one row, facing right, transparent background
  const SHEETS = ['idle', 'walk', 'run', 'air', 'punch', 'kick', 'special', 'hurt', 'combo', 'jump', 'wall', 'dance', 'whisky', 'sledge', 'inferno', 'probe', 'ragedash', 'domain']; // move-specific sheets: Masteri dance/whisky, Bishop sledge // hurt: flinch, tumble, dodge roll, land, KO, victory (AI-drawn extra frames)
  const frameCache = {};
  const META = root.RAGEBAIT_FRAMES || {};
  function keyBackground(x, W, H) {
    const id = x.getImageData(0, 0, W, H), d = id.data, at = (px, py) => (py * W + px) * 4;
    const corners = [at(2, 2), at(W - 3, 2), at(2, H - 3), at(W - 3, H - 3)];
    // white/pale backdrops are NOT colour-keyed everywhere (that punched holes in white clothes, shoes and plaid);
    // they are removed only by the edge flood-fill below
    const paleBg = corners.every(k => Math.min(d[k], d[k + 1], d[k + 2]) > 200);
    if (!paleBg && corners.every(k => d[k + 3] > 200)) {
      const bg = [0, 1, 2].map(c => corners.reduce((s, k) => s + d[k + c], 0) / 4);
      for (let k = 0; k < d.length; k += 4) {
        const dist = Math.abs(d[k] - bg[0]) + Math.abs(d[k + 1] - bg[1]) + Math.abs(d[k + 2] - bg[2]);
        if (dist < 60) d[k + 3] = 0; else if (dist < 90) d[k + 3] = Math.min(d[k + 3], (dist - 60) / 30 * 255);
      }
      x.putImageData(id, 0, 0);
    }
    // light backdrops (opaque or a faint white haze) often carry a soft grey glow/shadow around each figure:
    // flood-fill every pale, unsaturated pixel reachable from the edges (outlined figures stop the fill, so white sneakers survive)
    if (corners.every(k => d[k + 3] > 25 && Math.min(d[k], d[k + 1], d[k + 2]) > 200)) {
      const pale = k => { const mn = Math.min(d[k], d[k + 1], d[k + 2]); return mn > 150 && Math.max(d[k], d[k + 1], d[k + 2]) - mn < 40; };
      const seen = new Uint8Array(W * H), q = [];
      for (let px = 0; px < W; px++) q.push(px, (H - 1) * W + px);
      for (let py = 0; py < H; py++) q.push(py * W, py * W + W - 1);
      while (q.length) { const p = q.pop(); if (seen[p]) continue; seen[p] = 1; const k = p * 4;
        if (d[k + 3] === 0 || pale(k)) { d[k + 3] = 0; const px = p % W;
          if (px > 0) q.push(p - 1); if (px < W - 1) q.push(p + 1); if (p >= W) q.push(p - W); if (p < W * (H - 1)) q.push(p + W); } }
      x.putImageData(id, 0, 0);
    }
    return x.getImageData(0, 0, W, H).data;
  }
  function sliceSheet(img, want) {
    const W = img.width, H = img.height;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0);
    let d; try { d = keyBackground(x, W, H); } catch (e) { console.warn('[Ragebait] sprite sheets need http:// (run the local server)'); return null; }
    const S = Math.max(2, Math.floor(W / 600)), gw = Math.ceil(W / S), gh = Math.ceil(H / S);
    const mask = new Uint8Array(gw * gh), lab = new Int32Array(gw * gh);
    for (let gy = 0; gy < gh; gy++) for (let gx = 0; gx < gw; gx++) {
      const px = Math.min(W - 1, gx * S + (S >> 1)), py = Math.min(H - 1, gy * S + (S >> 1));
      mask[gy * gw + gx] = d[(py * W + px) * 4 + 3] > 50 ? 1 : 0;
    }
    const comps = [], stack = [];
    for (let i = 0; i < mask.length; i++) {
      if (!mask[i] || lab[i]) continue;
      const cp = { n: 0, x0: 1e9, y0: 1e9, x1: -1, y1: -1, id: comps.length + 1 }; cp.ids = [cp.id]; lab[i] = cp.id; stack.push(i);
      while (stack.length) {
        const j = stack.pop(), jx = j % gw, jy = (j / gw) | 0;
        cp.n++; if (jx < cp.x0) cp.x0 = jx; if (jx > cp.x1) cp.x1 = jx; if (jy < cp.y0) cp.y0 = jy; if (jy > cp.y1) cp.y1 = jy;
        for (const [nx, ny] of [[jx + 1, jy], [jx - 1, jy], [jx, jy + 1], [jx, jy - 1]]) {
          if (nx < 0 || ny < 0 || nx >= gw || ny >= gh) continue;
          const q = ny * gw + nx; if (mask[q] && !lab[q]) { lab[q] = lab[i]; stack.push(q); }
        }
      }
      comps.push(cp);
    }
    comps.sort((a, b) => b.n - a.n);
    const big = comps.length ? comps[0].n : 0;
    const main = comps.filter(cp => cp.n > big * 0.18).slice(0, want);
    main.sort((a, b) => (a.x0 + a.x1) - (b.x0 + b.x1));
    // Two drawings touching (speed lines, smoke, flames) come out as one wide piece. Split the widest
    // piece at its emptiest column until we have the expected number of frames.
    let guard = 0;
    while (main.length < want && main.length && guard++ < want) {
      const widths = main.map(m => m.x1 - m.x0).sort((a, b) => a - b), med = widths[(widths.length / 2) | 0];
      const wide = main.reduce((a, b) => (b.x1 - b.x0 > a.x1 - a.x0 ? b : a));
      if (wide.x1 - wide.x0 < med * 1.45) break;
      let best = -1, bestN = 1e9;
      const lo = wide.x0 + Math.round((wide.x1 - wide.x0) * 0.3), hi = wide.x0 + Math.round((wide.x1 - wide.x0) * 0.7);
      for (let gx = lo; gx <= hi; gx++) {
        let n = 0; for (let gy = wide.y0; gy <= wide.y1; gy++) if (wide.ids.includes(lab[gy * gw + gx])) n++;
        if (n < bestN) { bestN = n; best = gx; }
      }
      const half = (x0, x1) => { // tighten the vertical extent of one half
        let y0 = 1e9, y1 = -1;
        for (let gy = wide.y0; gy <= wide.y1; gy++) for (let gx = x0; gx <= x1; gx++) if (wide.ids.includes(lab[gy * gw + gx])) { if (gy < y0) y0 = gy; if (gy > y1) y1 = gy; break; }
        return { n: 1, x0, x1, y0, y1, id: wide.id, ids: wide.ids.slice() };
      };
      const a = half(wide.x0, best - 1), b = half(best + 1, wide.x1);
      main.splice(main.indexOf(wide), 1, a, b);
      main.sort((p, q) => (p.x0 + p.x1) - (q.x0 + q.x1));
    }
    // detached bits (thrown pots, cards, coins, droplets, speed lines): a bit touching a figure belongs to it;
    // otherwise it belongs to the drawing in whose sheet SLOT it sits (sheets are `want` evenly spaced columns), so
    // a pot flying off a hand stays with its thrower. Small bits right on a slot boundary are ambiguous and dropped,
    // so nothing from a neighbouring drawing leaks into a frame.
    const slotW = W / want, slotOf = px => Math.max(0, Math.min(want - 1, Math.floor(px / slotW)));
    const bySlot = main.length === want ? main : null;
    comps.forEach(cp => {
      if (main.some(m => m.ids.includes(cp.id)) || cp.n < 3) return;
      // touching = one of its cells lies within 2 grid cells of a figure's own cell
      let best = null;
      for (let gy = cp.y0; gy <= cp.y1 && !best; gy++) for (let gx = cp.x0; gx <= cp.x1 && !best; gx++) {
        if (lab[gy * gw + gx] !== cp.id) continue;
        for (let oy = -2; oy <= 2 && !best; oy++) for (let ox = -2; ox <= 2 && !best; ox++) {
          const ny = gy + oy, nx = gx + ox; if (ny < 0 || nx < 0 || ny >= gh || nx >= gw) continue;
          const L = lab[ny * gw + nx]; if (L && L !== cp.id) { const m = main.find(mm => mm.id === L); if (m) best = m; }
        }
      }
      if (!best && bySlot) {
        const px = (cp.x0 + cp.x1) / 2 * S, s = slotOf(px), m = bySlot[s];
        const edge = Math.min(px - s * slotW, (s + 1) * slotW - px);
        const sane = slotOf((m.x0 + m.x1) / 2 * S) === s;
        if (sane && cp.n > big * 0.005 && (edge > slotW * 0.16 || cp.n > big * 0.06)) best = m; // lone specks are dropped
      }
      if (best) { best.ids.push(cp.id); best.x0 = Math.min(best.x0, cp.x0); best.x1 = Math.max(best.x1, cp.x1); best.y0 = Math.min(best.y0, cp.y0); best.y1 = Math.max(best.y1, cp.y1); }
    });
    return main.map(m => {
      const sx = Math.max(0, m.x0 * S - S), sy = Math.max(0, m.y0 * S - S);
      const sw = Math.min(W - sx, (m.x1 - m.x0 + 3) * S), sh = Math.min(H - sy, (m.y1 - m.y0 + 3) * S);
      const fc = document.createElement('canvas'); fc.width = sw; fc.height = sh;
      const fx = fc.getContext('2d', { willReadFrequently: true }); fx.drawImage(c, sx, sy, sw, sh, 0, 0, sw, sh);
      // keep only this frame's own pixels: anything belonging to a neighbouring frame is erased
      { const md = fx.getImageData(0, 0, sw, sh), dd = md.data, own = new Set(m.ids);
        for (let yy = 0; yy < sh; yy++) { const gy = Math.min(gh - 1, ((sy + yy) / S) | 0);
          for (let xx = 0; xx < sw; xx++) { // keep a pixel only if it sits on (or right next to) one of this frame's own cells
            const gx = Math.min(gw - 1, ((sx + xx) / S) | 0); let keep = false;
            for (let oy = -1; oy <= 1 && !keep; oy++) for (let ox = -1; ox <= 1 && !keep; ox++) {
              const ny = gy + oy, nx = gx + ox; if (ny < 0 || nx < 0 || ny >= gh || nx >= gw) continue;
              if (own.has(lab[ny * gw + nx])) keep = true; }
            if (!keep) dd[(yy * sw + xx) * 4 + 3] = 0; } }
        fx.putImageData(md, 0, 0); }
      // anchors: feet = lowest opaque row, body x = mass centroid, head = top of the central band
      const fd = fx.getImageData(0, 0, sw, sh).data;
      let sumX = 0, cnt = 0, bottom = 0, top = sh;
      for (let yy = 0; yy < sh; yy += 2) for (let xx = 0; xx < sw; xx += 2) if (fd[(yy * sw + xx) * 4 + 3] > 60) { sumX += xx; cnt++; if (yy > bottom) bottom = yy; }
      const ax = cnt ? sumX / cnt : sw / 2;
      let hx = ax;
      for (let yy = 0; yy < sh && top === sh; yy += 2) for (let xx = Math.max(0, ax - sw * 0.22); xx < Math.min(sw, ax + sw * 0.22); xx += 2) if (fd[(yy * sw + (xx | 0)) * 4 + 3] > 60) { top = yy; hx = xx; break; }
      // head width: widest opaque span in the top band (hat brim / hair) — the most pose-independent size cue
      const band = Math.max(8, (bottom - top) * 0.16); let headW = 0;
      for (let yy = top; yy < top + band && yy < sh; yy += 2) {
        let l = -1, r = -1;
        for (let xx = 0; xx < sw; xx += 2) if (fd[(yy * sw + xx) * 4 + 3] > 60) { if (l < 0) l = xx; r = xx; }
        if (l >= 0 && r - l > headW) headW = r - l;
      }
      return { img: fc, ax, ay: bottom, h: bottom - top, hx, hy: top, headW, src: { x: sx, y: sy, w: sw, h: sh } };
    });
  }
  const FEET_FIX = { 'rouge.special': [3], 'bishop.special': [3], 'rikky.special': [3] };
  // Each reference is [fraction of standing height, ...representative frame indices].
  // A single scale per action preserves bends and foreshortening. Never measure a
  // crouch, an overhead prop or a particle plume as if it were a standing body.
  const REFERENCES = {
    idle: [1, 0, 1, 2, 3], walk: [1, 0, 1, 2, 3, 4, 5], run: [0.92, 0, 1, 2, 3, 4, 5],
    air: [1, 0], punch: [0.98, 0, 1, 2], kick: [1, 0, 1, 2],
    hurt: [1, 5], combo: [0.98, 0, 1, 2, 3], jump: [1, 1, 3], wall: [1, 0, 1, 2],
    dance: [1, 1, 2, 3, 5], whisky: [0.98, 0, 1, 5], sledge: [1, 5],
    probe: [1, 2, 5], inferno: [1, 5], ragedash: [1, 5], domain: [1, 0, 1, 2, 5],
  };
  const SPECIAL_REFERENCE = {
    ramo: [1, 5], abdo: [1, 5], zoubir: [1, 0, 1, 4], rikky: [0.97, 2, 4],
    kalimiro: [1, 1, 5], rouge: [1, 0, 5], masteri: [1, 0, 1, 2, 5],
    bishop: [1, 0, 1, 2, 5], razzor: [1, 0, 1, 5], jokafi: [0.94, 0, 1, 5],
    hsina: [1, 0], buoya: [1, 0, 1, 2, 5], mayyoue: [0.92, 5], eshiro: [1, 4],
  };
  function sizeFrames(ch, name, set) {
    // On these sheets only the rising pose is extended. The descent is a deep tuck.
    const modelRef = (ch === 'mayyoue' || ch === 'hsina')
      ? { jump: [1, 1], air: [1, 1], wall: [0.98, 4] }[name] : null;
    const [ratio, ...indices] = modelRef || (name === 'special' ? SPECIAL_REFERENCE[ch] : REFERENCES[name]) || [1, 0];
    const heights = indices.map(i => set[i]?.h).filter(h => h > 0).sort((a, b) => a - b);
    const mid = heights.length >> 1;
    const ref = heights.length ? (heights[mid] + heights[(heights.length - 1) >> 1]) / 2 : set[0].h;
    const height = cfg.sheets?.height || 190;
    set.scale = height * ratio / Math.max(1, ref);
    set.forEach((f, i) => {
      // Level the standing loops and turns. Keep the sixth (often crouched) pose intact.
      if (name === 'walk' || (name === 'idle' && i < 5) || (ch === 'rikky' && name === 'special' && i === 5))
        f.scale = height / Math.max(1, f.h);
    });
  }
  function savedFrames(ch, name, img) {
    const saved = META[ch]?.[name];
    if (saved) return saved.frames.map(m => ({ ...m, img, sub: true }));
    // tools/pack-frames.ps1 keeps original size and anchor, with eight clear pixels between cells.
    let left = 0;
    return root.RAGEBAIT_RAW_FRAMES[ch][name].map(([, , w, h, ax, ay, body]) => {
      const src = { x: left, y: 0, w, h };
      left += w + 8;
      return { img, sub: true, src, ax, ay, h: body, hy: ay - body };
    });
  }
  function loadSheet(ch, name) {
    const img = imgs[sheetFile(ch, name)];
    if (!img) return null;
    return useClean(ch, name) || packed(ch, name) ? savedFrames(ch, name, img) : sliceSheet(img, 6);
  }
  function buildFrames(ch) {
    const out = {};
    SHEETS.forEach(name => {
      const fr = loadSheet(ch, name);
      if (!fr || !fr.length) return;
      // frames where an effect/prop hangs BELOW the feet (foam jet, pitchfork, sneeze cloud): the lowest opaque row
      // isn't the feet, so the body floats. Put the feet one typical body height under the head instead.
      const fix = !fr[0].sub && FEET_FIX[ch + '.' + name];
      if (fix) {
        const v = fr.filter((f, i) => fix.indexOf(i) < 0).map(f => f.h).sort((a, b) => a - b), typ = v[(v.length * 0.6) | 0];
        fix.forEach(i => {
          const f = fr[i]; if (!f || !typ || !f.img || !f.img.getContext) return;
          // a detached cloud under the feet leaves an empty gap: the feet are the last row before that gap
          const w = f.img.width, hh = f.img.height, d = f.img.getContext('2d').getImageData(0, 0, w, hh).data;
          let last = f.hy, empty = 0, feet = -1;
          for (let yy = f.hy; yy <= f.ay; yy += 2) {
            let on = false; for (let xx = 0; xx < w && !on; xx += 2) on = d[(yy * w + xx) * 4 + 3] > 60;
            if (on) { if (empty >= 4 && yy - f.hy > typ * 0.4) { feet = last; break; } last = yy; empty = 0; } else empty++;
          }
          if (feet < 0) feet = Math.min(f.ay, f.hy + typ);
          if (feet < f.ay - typ * 0.08) { f.ay = Math.round(feet); f.h = f.ay - f.hy; }
        });
      }
      out[name] = fr;
    });
    for (const name in out) sizeFrames(ch, name, out[name]);
    if (Object.keys(out).length) frameCache[ch] = out;
    // transformed look (Eshiro's Super Saiyan): same poses with other hair, drawn at the same scale as the normal sheets
    if (out.idle && imgs[sheetFile(ch + '_ssj', 'idle')]) {
      const alt = {};
      Object.keys(out).forEach(name => {
        const fr = loadSheet(ch + '_ssj', name);
        if (fr && fr.length === out[name].length) { sizeFrames(ch, name, fr); alt[name] = fr; } else alt[name] = out[name];
      });
      frameCache[ch + '_ssj'] = alt;
    }
  }

  // crop away fully transparent margins so an image's drawn size equals its visible size
  function trimAlpha(img) {
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
    const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0);
    let d; try { d = x.getImageData(0, 0, c.width, c.height).data; } catch (e) { return null; }
    let x0 = c.width, y0 = c.height, x1 = 0, y1 = 0;
    for (let y = 0; y < c.height; y += 2) for (let xx = 0; xx < c.width; xx += 2) {
      if (d[(y * c.width + xx) * 4 + 3] > 40) { if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    }
    if (x1 <= x0) return null;
    const o = document.createElement('canvas'); o.width = x1 - x0 + 2; o.height = y1 - y0 + 2;
    o.getContext('2d').drawImage(c, x0, y0, o.width, o.height, 0, 0, o.width, o.height);
    return o;
  }
  const PART_ORDER = {
    ramo: ['head', 'torso', 'upperArm', 'forearm', 'thigh', 'shin'],
  };

  // Find the separate pieces on a parts sheet: key out a solid background if there is one,
  // label connected islands on a coarse grid, keep the N biggest, merge stray crumbs, order left→right.
  function sliceParts(img, names) {
    const W = img.width, H = img.height;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0);
    let id; try { id = x.getImageData(0, 0, W, H); } catch (e) { console.warn('[Ragebait] parts need http:// (run the local server)'); return null; }
    const d = id.data;
    const at = (px, py) => (py * W + px) * 4;
    const corners = [at(2, 2), at(W - 3, 2), at(2, H - 3), at(W - 3, H - 3)];
    if (corners.every(k => d[k + 3] > 200)) { // opaque background → chroma key the corner colour
      const bg = [0, 1, 2].map(ch => corners.reduce((s, k) => s + d[k + ch], 0) / 4);
      for (let k = 0; k < d.length; k += 4) {
        const dist = Math.abs(d[k] - bg[0]) + Math.abs(d[k + 1] - bg[1]) + Math.abs(d[k + 2] - bg[2]);
        if (dist < 60) d[k + 3] = 0; else if (dist < 90) d[k + 3] = Math.min(d[k + 3], (dist - 60) / 30 * 255);
      }
      x.putImageData(id, 0, 0);
    }
    const S = Math.max(2, Math.floor(W / 500)), gw = Math.ceil(W / S), gh = Math.ceil(H / S);
    const mask = new Uint8Array(gw * gh), lab = new Int32Array(gw * gh);
    for (let gy = 0; gy < gh; gy++) for (let gx = 0; gx < gw; gx++) {
      const px = Math.min(W - 1, gx * S + (S >> 1)), py = Math.min(H - 1, gy * S + (S >> 1));
      mask[gy * gw + gx] = d[at(px, py) + 3] > 60 ? 1 : 0;
    }
    const comps = []; const stack = [];
    for (let i = 0; i < mask.length; i++) {
      if (!mask[i] || lab[i]) continue;
      const cid = comps.length + 1; const cp = { n: 0, x0: 1e9, y0: 1e9, x1: -1, y1: -1 };
      lab[i] = cid; stack.push(i);
      while (stack.length) {
        const j = stack.pop(), jx = j % gw, jy = (j / gw) | 0;
        cp.n++; if (jx < cp.x0) cp.x0 = jx; if (jx > cp.x1) cp.x1 = jx; if (jy < cp.y0) cp.y0 = jy; if (jy > cp.y1) cp.y1 = jy;
        for (const [nx, ny] of [[jx + 1, jy], [jx - 1, jy], [jx, jy + 1], [jx, jy - 1]]) {
          if (nx < 0 || ny < 0 || nx >= gw || ny >= gh) continue;
          const q = ny * gw + nx; if (mask[q] && !lab[q]) { lab[q] = cid; stack.push(q); }
        }
      }
      comps.push(cp);
    }
    comps.sort((a, b) => b.n - a.n);
    const main = comps.slice(0, names.length);
    if (main.length < names.length) { console.warn('[Ragebait] parts sheet: found', main.length, 'pieces, expected', names.length); return null; }
    // merge crumbs (detached curls, fingers…) into the nearest main piece they overlap
    comps.slice(names.length).forEach(cp => {
      if (cp.n < 4) return;
      const cx = (cp.x0 + cp.x1) / 2, cy = (cp.y0 + cp.y1) / 2;
      let best = null, bd = 1e9;
      main.forEach(m => { const dx = Math.max(m.x0 - cx, 0, cx - m.x1), dy = Math.max(m.y0 - cy, 0, cy - m.y1), dd = dx + dy; if (dd < bd) { bd = dd; best = m; } });
      if (best && bd < 12) { best.x0 = Math.min(best.x0, cp.x0); best.x1 = Math.max(best.x1, cp.x1); best.y0 = Math.min(best.y0, cp.y0); best.y1 = Math.max(best.y1, cp.y1); }
    });
    main.sort((a, b) => (a.x0 + a.x1) - (b.x0 + b.x1));
    const out = {};
    main.forEach((m, i) => {
      const sx = Math.max(0, m.x0 * S - S), sy = Math.max(0, m.y0 * S - S);
      const sw = Math.min(W - sx, (m.x1 - m.x0 + 3) * S), sh = Math.min(H - sy, (m.y1 - m.y0 + 3) * S);
      const pc = document.createElement('canvas'); pc.width = sw; pc.height = sh;
      pc.getContext('2d').drawImage(c, sx, sy, sw, sh, 0, 0, sw, sh);
      out[names[i]] = pc;
    });
    return out;
  }
  const failed = {}, asked = {};
  let busy = 0;
  function fetchOne(name, done) {
    asked[name] = true;
    const im = new Image();
    im.onload = () => {
      imgs[name] = im; A.loaded.push(name);
      const m = /^fighters\/(ramo)\/parts$/.exec(name);
      if (m) { const order = (cfg.partsOrder && cfg.partsOrder[m[1]]) || PART_ORDER[m[1]]; const pp = sliceParts(im, order); if (pp) partsCache[m[1]] = pp; }
      done();
    };
    im.onerror = () => { failed[name] = true; done(); };
    const h = (root.RAGEBAIT_ART_HASH || {})[name];
    // cache key: the file's content hash when the build made one (art only re-downloads when it really changed)
    im.src = 'assets/' + name + (/\.(jpg|png)$/.test(name) ? '' : '.png') + '?v=' + (h || BUST);
  }
  function fetchAll(list, cb, counted) {
    let pending = list.length; if (!pending) { cb(); return; }
    list.forEach(n => fetchOne(n, () => { if (counted) A.count++; if (--pending === 0) cb(); }));
  }
  // background queue: one fighter at a time so the one needed next is never stuck behind the others
  function pump() {
    if (busy || !A._order) return;
    const c = A._order.find(x => !A._charDone[x]);
    if (!c) return;
    busy = 1;
    fetchAll(A._groups[c].filter(n => !imgs[n]), () => {
      try { buildFrames(c); } catch (e) { console.warn('[Ragebait] frames', c, e); }
      A._charDone[c] = true; busy = 0;
      A._waiters = A._waiters.filter(w => { if (w.ok()) { if (w.cb) w.cb(); return false; } return true; });
      pump();
    });
  }
  const A = {
    loaded: [], total: 0, count: 0, ready: false,
    // Staged loading: menus/stage/FX/heads first (the title shows after that), then each fighter's sheets in the
    // background. need(chars) moves fighters about to fight to the front of the queue.
    load(cb) {
      const CH = ['ramo', 'abdo', 'zoubir', 'rikky', 'kalimiro', 'rouge', 'masteri', 'bishop', 'razzor', 'jokafi', 'hsina', 'buoya', 'mayyoue', 'eshiro'];
      const charOf = n => { const m = /^fighters\/([a-z]+)\/(?!head$)/.exec(n); return m ? m[1] : null; };
      const core = FILES.filter(n => !charOf(n) && !/^victory\//.test(n));
      A.total = core.length; A.count = 0;
      A._groups = {}; CH.forEach(c => { A._groups[c] = FILES.filter(n => charOf(n) === c); });
      A._order = CH.slice(); A._charDone = {}; A._waiters = [];
      fetchAll(core, () => { A.ready = true; if (cb) cb(A.loaded); pump(); }, true);
    },
    charReady(ch) { return !A._groups || !A._groups[ch] || !!A._charDone[ch]; },
    // load these fighters next; cb once all of them are ready
    need(chars, cb) {
      const want = [...new Set(chars)].filter(c => A._groups && A._groups[c]);
      A._order = want.concat((A._order || []).filter(c => want.indexOf(c) < 0));
      const ok = () => want.every(c => A.charReady(c));
      if (ok()) { if (cb) cb(); return; }
      A._waiters.push({ ok, cb }); pump();
    },
    // 0..1 progress of the given fighters (for the "loading fighters" overlay)
    progress(chars) {
      let tot = 0, got = 0; [...new Set(chars)].forEach(c => { const g = (A._groups || {})[c] || []; tot += g.length; got += A._charDone[c] ? g.length : g.filter(n => imgs[n] || failed[n]).length; });
      return tot ? got / tot : 1;
    },
    lazy(n) { // extra map art is fetched only when that map is picked or shown
      if (!imgs[n] && !failed[n] && !asked[n]) fetchAll([n], () => {});
      return imgs[n] || null;
    },
    victory(ch) { // victory art is only fetched when someone wins
      const n = 'victory/' + ch; if (!imgs[n] && !failed[n] && !asked[n]) fetchAll([n], () => {});
      return imgs[n] || null;
    },
    img(name) { return imgs[name] || null; },
    failed(name) { return !!failed[name]; },   // the picture could not load (a fight does not wait for it)
    // Cut-out puppet: assets/fighters/<ch>/parts.png is sliced at load into separate pieces (left→right order)
    parts(ch) { return partsCache[ch] || null; },
    frames(ch) { return frameCache[ch] || null; },
    exportFrames() {
      const o = {};
      for (const ch in frameCache) { o[ch] = {}; for (const n in frameCache[ch]) { const set = frameCache[ch][n];
        o[ch][n] = { scale: +set.scale.toFixed(4), frames: set.map(f => ({ src: f.src, ax: Math.round(f.ax), ay: f.ay, h: f.h, hx: f.hx, hy: f.hy, headW: f.headW })) }; } }
      return o;
    },
    // pack every cut-out frame side by side into one clean image per sheet + matching frame data
    exportClean() {
      const meta = {}, atlases = {};
      for (const ch in frameCache) { meta[ch] = {}; atlases[ch] = {};
        for (const n in frameCache[ch]) { const set = frameCache[ch][n]; if (set.some(f => f.sub)) return null; // must come from a fresh cut
          const W = set.reduce((a, f) => a + f.img.width + 4, 0), H = Math.max(...set.map(f => f.img.height));
          const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); let ox = 0;
          meta[ch][n] = { scale: +set.scale.toFixed(4), clean: 1, frames: set.map(f => { x.drawImage(f.img, ox, 0); const r = { src: { x: ox, y: 0, w: f.img.width, h: f.img.height }, ax: Math.round(f.ax), ay: f.ay, h: f.h, hx: f.hx, hy: f.hy, headW: f.headW }; ox += f.img.width + 4; return r; }) };
          atlases[ch][n] = c; } }
      return { meta, atlases };
    },
    pose(ch, key) { return imgs['fighters/' + ch + '/' + key] || null; },
    head(ch) {
      const im = imgs['fighters/' + ch + '/head']; if (!im) return null;
      if (!trimmed[ch]) trimmed[ch] = trimAlpha(im) || im;
      return trimmed[ch];
    },
    cfg(ch) { return (cfg.fighters && cfg.fighters[ch]) || { scale: 0.42, footX: 256, footY: 480 }; },
    cfgStage(k) { return (cfg.stage && cfg.stage[k]) || { topFrac: 0.1, padX: 0 }; },
    ledgeLines() { return cfg.drawLedgeLines !== false; },
    FILES, POSES,
  };
  root.ASSETS = A;
})(window);
