/* Puppet lab (ours): the sheet player. Reads Hsina's new painted sheets from
 * ~/IPTVORE/backups/ragebait-arena/frames-hsina/ (served by puppetlab/serve.py as /backups/frames-hsina/), each one
 * row of 6 figures, white or see-through background: hsina-idle-1/-2 (idle 1-12), hsina-walk, hsina-run, hsina-dash,
 * hsina-turn, hsina-jab, hsina-warmup (loaded, not played yet); or the old guide sheets (guide-*.png) as a stand-in.
 * It cuts each sheet into its 6 figures and draws Hsina with them on the fight's own ticks (one tick = 1/60 s):
 *   idle   state idle: frame = (ticks in idle mod 72) / 6 (one frame every 6 ticks, a 1.2 s loop)
 *   walk   state run, speed under 4.6: frame = the game's own stride counter (js/rig.js, 1 frame per 28 px walked)
 *   run    state run, faster: the same stride counter (as the game picks its run drawings today)
 *   dash   double-tap (9 ticks): frames 1-3 (3 ticks each); held on: the run; let go: frames 4-6 (slide stop, 4 ticks each)
 *   turn   turnT 7..1 (7 ticks): frames 1-6 in order, drawn facing the old way (the sheet turns from right to left)
 *   jab    hs_p1 atk.t: 0-2 f1, 3 f2, 4 f3, 5-8 f4 (hits 5-7), 9-11 f5, 12-14 f6
 * Painted sheets are all sized by one scale: the idle as tall as today's idle drawing (the sheets come from one
 * picture, so walk, run, dash and turn keep their size against the idle). Each figure stands on its own lowest
 * point, except the run (the sheet's ground line, for the feet in the air).
 * Other states: draw() returns false and the caller draws today's drawing. Used by lab.js and frames-plug.js.
 */
(function (root) {
  'use strict';
  const DIR = '/backups/frames-hsina/';
  const SETS = { // anchor: where a frame's x sits on the fighter (feet: the middle of the feet; body: the mass centre)
    idle: { files: ['idle-1', 'idle-2'], n: 12, anchor: 'feet' },
    walk: { files: ['walk'], n: 6, anchor: 'body' },
    run: { files: ['run'], n: 6, anchor: 'body', air: true }, // air: feet may all leave the floor (the sheet's ground line)
    dash: { files: ['dash'], n: 6, anchor: 'body' },
    turn: { files: ['turn'], n: 6, anchor: 'body' },
    jab: { files: ['jab'], n: 6, anchor: 'feet' },
    warmup: { files: ['warmup'], n: 6, anchor: 'feet' },
  };
  const S = { on: true, source: null, sets: {}, status: 'not loaded', files: [] };

  // ------------------------------------------------------------------ cutting a sheet into its figures
  function slice(img, want) {
    const W = img.width, H = img.height, c = document.createElement('canvas'); c.width = W; c.height = H;
    const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0);
    const id = x.getImageData(0, 0, W, H), d = id.data;
    // the background: see-through pixels and pale grey/white ones reached from the sheet's edges (outlines stop it,
    // so the white tee and the white socks survive)
    const pale = k => { const mn = Math.min(d[k], d[k + 1], d[k + 2]); return d[k + 3] < 20 || (mn > 150 && Math.max(d[k], d[k + 1], d[k + 2]) - mn < 40); };
    const seen = new Uint8Array(W * H), q = [];
    for (let px = 0; px < W; px++) q.push(px, (H - 1) * W + px);
    for (let py = 0; py < H; py++) q.push(py * W, py * W + W - 1);
    while (q.length) {
      const p = q.pop(); if (seen[p]) continue; seen[p] = 1;
      if (!pale(p * 4)) continue;
      d[p * 4 + 3] = 0; const px = p % W;
      if (px > 0) q.push(p - 1); if (px < W - 1) q.push(p + 1); if (p >= W) q.push(p - W); if (p < W * (H - 1)) q.push(p + W);
    }
    x.putImageData(id, 0, 0);
    // pieces on a coarse grid; the `want` biggest are the figures, small bits join the figure whose slot they sit in
    const G = 4, gw = Math.ceil(W / G), gh = Math.ceil(H / G), lab = new Int32Array(gw * gh), on = new Uint8Array(gw * gh);
    for (let gy = 0; gy < gh; gy++) for (let gx = 0; gx < gw; gx++) on[gy * gw + gx] = d[(Math.min(H - 1, gy * G + 2) * W + Math.min(W - 1, gx * G + 2)) * 4 + 3] > 50;
    const parts = [];
    for (let i = 0; i < on.length; i++) {
      if (!on[i] || lab[i]) continue;
      const pc = { id: parts.length + 1, n: 0, x0: 1e9, x1: -1, y0: 1e9, y1: -1 }, st = [i]; lab[i] = pc.id;
      while (st.length) {
        const j = st.pop(), jx = j % gw, jy = (j / gw) | 0; pc.n++;
        pc.x0 = Math.min(pc.x0, jx); pc.x1 = Math.max(pc.x1, jx); pc.y0 = Math.min(pc.y0, jy); pc.y1 = Math.max(pc.y1, jy);
        for (const k of [j - 1, j + 1, j - gw, j + gw]) if (k >= 0 && k < on.length && on[k] && !lab[k] && Math.abs((k % gw) - jx) <= 1) { lab[k] = pc.id; st.push(k); }
      }
      parts.push(pc);
    }
    parts.sort((a, b) => b.n - a.n);
    const main = parts.slice(0, want).filter(p => p.n > (parts[0] ? parts[0].n : 0) * 0.15).sort((a, b) => a.x0 - b.x0);
    if (main.length !== want) return { error: 'found ' + main.length + ' figures, not ' + want + ' (figures touching, or a missing one?)' };
    main.forEach(m => { m.ids = new Set([m.id]); });
    const slotW = gw / want;
    for (const p of parts) {
      if (main.includes(p) || p.n < 3) continue;
      const m = main[Math.max(0, Math.min(want - 1, Math.floor((p.x0 + p.x1) / 2 / slotW)))];
      m.ids.add(p.id); m.x0 = Math.min(m.x0, p.x0); m.x1 = Math.max(m.x1, p.x1); m.y0 = Math.min(m.y0, p.y0); m.y1 = Math.max(m.y1, p.y1);
    }
    return {
      frames: main.map(m => {
        const sx = Math.max(0, (m.x0 - 1) * G), sy = Math.max(0, (m.y0 - 1) * G), sw = Math.min(W - sx, (m.x1 - m.x0 + 3) * G), sh = Math.min(H - sy, (m.y1 - m.y0 + 3) * G);
        const fc = document.createElement('canvas'); fc.width = sw; fc.height = sh;
        const fx = fc.getContext('2d', { willReadFrequently: true }); fx.drawImage(c, sx, sy, sw, sh, 0, 0, sw, sh);
        const fd = fx.getImageData(0, 0, sw, sh), dd = fd.data;
        let top = sh, bottom = 0;
        for (let yy = 0; yy < sh; yy++) for (let xx = 0; xx < sw; xx++) { // only this figure's own pixels
          const o = (yy * sw + xx) * 4; if (!dd[o + 3]) continue;
          const gx = Math.min(gw - 1, ((sx + xx) / G) | 0), gy = Math.min(gh - 1, ((sy + yy) / G) | 0);
          let mine = false;
          for (let oy = -1; oy <= 1 && !mine; oy++) for (let ox = -1; ox <= 1 && !mine; ox++) { const k = (gy + oy) * gw + gx + ox; if (k >= 0 && k < lab.length && m.ids.has(lab[k])) mine = true; }
          if (!mine) { dd[o + 3] = 0; continue; }
          if (dd[o + 3] > 60) { if (yy < top) top = yy; if (yy > bottom) bottom = yy; }
        }
        fx.putImageData(fd, 0, 0);
        let sum = 0, cnt = 0, mx = 0, mn = 0; // x anchors: the middle of the feet (lowest fifth), and the mass centre
        for (let yy = top; yy <= bottom; yy += 2) for (let xx = 0; xx < sw; xx += 2) if (dd[(yy * sw + xx) * 4 + 3] > 60) {
          mx += xx; mn++; if (yy >= bottom - (bottom - top) * 0.2) { sum += xx; cnt++; }
        }
        return { img: fc, feetX: cnt ? sum / cnt : sw / 2, bodyX: mn ? mx / mn : sw / 2, ax: cnt ? sum / cnt : sw / 2, ay: bottom, h: bottom - top, sy, foot: sy + bottom };
      }),
    };
  }

  // ------------------------------------------------------------------ loading the folder
  const loadImg = src => new Promise(res => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = src; });
  async function list() { // the folder's files (the server's own directory page)
    try { const t = await (await fetch(DIR, { cache: 'no-store' })).text(); return [...t.matchAll(/href="([^"?#/]+\.(?:png|json|txt|md))"/g)].map(m => decodeURIComponent(m[1])); } catch (e) { return []; }
  }
  // source: 'painted' (hsina-*.png) or 'guide' (guide-*.png, to try the timing before any painted sheet exists)
  async function load(source) {
    S.files = await list();
    let meta = null;
    if (S.files.includes('guide-hsina.json')) try { meta = await (await fetch(DIR + 'guide-hsina.json', { cache: 'no-store' })).json(); } catch (e) { meta = null; }
    if (!meta && root.GUIDE) meta = root.GUIDE.meta();
    const pre = source === 'guide' ? 'guide-' : 'hsina-', notes = [], sets = {};
    for (const kind in SETS) {
      const frames = [];
      let bad = null;
      for (const f of SETS[kind].files) {
        const img = S.files.includes(pre + f + '.png') ? await loadImg(DIR + pre + f + '.png?' + Date.now()) : null;
        if (!img) { bad = 'missing ' + pre + f + '.png'; break; }
        const r = slice(img, 6);
        if (r.error) { bad = pre + f + '.png: ' + r.error; break; }
        // feet: each figure stands on its own lowest point (a foot is always down in idle, walk, dash and turn); the run
        // uses the sheet's ground line instead, so a figure with both feet in the air stays in the air
        const ground = Math.max(...r.frames.map(fr => fr.foot));
        r.frames.forEach(fr => { fr.ay = SETS[kind].air ? ground - fr.sy : fr.foot - fr.sy; fr.ax = SETS[kind].anchor === 'body' ? fr.bodyX : fr.feetX; });
        frames.push(...r.frames);
      }
      if (bad) { notes.push(kind + ': ' + bad); continue; }
      // guide sheets: each figure as tall as the guide's figure in the same cell (the median of the set)
      const want = meta && meta.sets[kind] ? meta.sets[kind].frames.map(fr => fr.worldH) : frames.map(() => 194);
      const k = frames.map((fr, i) => want[i] / Math.max(1, fr.h)).sort((a, b) => a - b);
      sets[kind] = { frames, scale: k[k.length >> 1] };
      notes.push(kind + ': ' + frames.length);
    }
    if (source !== 'guide' && sets.idle) { // painted: one scale for every set, the idle as tall as today's idle drawing
      const FR = root.ASSETS && root.ASSETS.frames('hsina'), d = FR && FR.idle[0], today = d ? d.h * (d.scale || FR.idle.scale) : 190;
      const hs = sets.idle.frames.map(fr => fr.h).sort((a, b) => a - b), one = today / hs[hs.length >> 1];
      for (const kind in sets) sets[kind].scale = one;
      S.today = today; S.scale = one;
    }
    S.sets = sets; S.source = source;
    S.status = (source === 'guide' ? 'GUIDE sheets as stand-in · ' : 'painted sheets · ') + notes.join(' · ');
    return S.status;
  }

  // ------------------------------------------------------------------ which frame now
  const JAB = [0, 0, 0, 1, 2, 3, 3, 3, 3, 4, 4, 4, 5, 5, 5];
  const MEM = new WeakMap(); // per fighter, drawing only: when a dash was let go (for the slide stop)
  function pick(f, g, s) {
    if (f.char !== 'hsina' || !g) return null;
    if ((g.phase === 'victory' && f.idx === g.winner) || (g.phase === 'finalKO' && f.idx === g.loser)) return null;
    const has = k => S.sets[k], clock = (g.matchT || 0) + (g.phaseT || 0);
    let m = MEM.get(f); if (!m) MEM.set(f, (m = { dash: 0, dir: 0, stopAt: null }));
    if ((m.dash > 0 || m.dir) && !f.dash && !f.dashDir && f.grounded) m.stopAt = clock; // the dash (or the run it became) was let go: slide to a stop
    m.dash = f.dash || 0; m.dir = f.dashDir || 0;
    const ground = f.state === 'idle' || f.state === 'run';
    if (f.turnT > 0 && ground && has('turn')) return { kind: 'turn', i: Math.min(5, Math.floor((7 - f.turnT) * 6 / 7)), back: true };
    if (f.dash > 0 && f.grounded && has('dash')) return { kind: 'dash', i: Math.min(2, Math.floor((9 - f.dash) / 3)) };
    if (m.stopAt != null && ground && clock - m.stopAt < 12 && has('dash')) return { kind: 'dash', i: 3 + Math.floor((clock - m.stopAt) / 4) };
    if (!ground || clock - (m.stopAt || -99) >= 12) m.stopAt = null;
    if (f.state === 'idle' && has('idle')) return { kind: 'idle', i: Math.floor(((f.stateT || 0) % 72) / 6) };
    if (f.state === 'run' && s) {
      const k = Math.abs(f.vx) < 4.6 ? 'walk' : 'run';
      if (has(k)) return { kind: k, i: Math.floor(s.stride || 0) % 6 };
    }
    if (f.state === 'attack' && f.atk && f.atk.move.id === 'hs_p1' && has('jab')) return { kind: 'jab', i: JAB[Math.min(JAB.length - 1, f.atk.t)] };
    return null;
  }
  function draw(ctx, f, g, opt, s) {
    if (!S.on) return false;
    const p = pick(f, g, s);
    if (!p) return false;
    const set = S.sets[p.kind], fr = set.frames[p.i], sc = set.scale;
    ctx.save(); ctx.translate(f.x, f.y); ctx.scale((f.facing || 1) * (p.back ? -1 : 1), 1);
    const old = ctx.filter; if (opt && opt.filter) ctx.filter = opt.filter;
    ctx.drawImage(fr.img, -fr.ax * sc, -fr.ay * sc, fr.img.width * sc, fr.img.height * sc);
    if (opt && opt.filter) ctx.filter = old;
    ctx.restore();
    S.last = p;
    return true;
  }
  root.SHEETS = Object.assign(S, { DIR, SETS, JAB, load, list, slice, pick, draw });
})(window);
