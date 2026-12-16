/* Puppet lab (ours): the sheet player for the pose-guide pilot. Reads finished sheets from
 * ~/IPTVORE/backups/ragebait-arena/frames-hsina/ (served by puppetlab/serve.py as /backups/frames-hsina/):
 *   hsina-idle-1.png, hsina-idle-2.png  (idle frames 1-6 and 7-12)      hsina-jab.png  (jab frames 1-6)
 * (or the guide sheets guide-*.png as a stand-in), cuts each sheet into its 6 figures (white background removed from
 * the edges inwards, like the game's own slicer), and draws Hsina with them on the fight's own ticks:
 *   idle: frame = floor((ticks in idle mod 72) / 6), one frame every 6 ticks, a 72-tick (1.2 s) loop
 *   jab (hs_p1): atk.t 0-2 frame 1, 3 frame 2, 4 frame 3, 5-8 frame 4 (hits on 5-7), 9-11 frame 5, 12-14 frame 6
 * Each set is sized so its figures are as tall as the guide's (guide-hsina.json), feet on the floor, x at the feet.
 * Other states: draw() returns false and the caller draws today's drawing. Used by lab.js and frames-plug.js.
 */
(function (root) {
  'use strict';
  const DIR = '/backups/frames-hsina/';
  const SETS = {
    idle: { files: ['idle-1', 'idle-2'], n: 12 },
    jab: { files: ['jab'], n: 6 },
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
        let sum = 0, cnt = 0; // x anchor: the middle of the feet (the lowest fifth of the figure), so the body does not slide
        for (let yy = Math.round(bottom - (bottom - top) * 0.2); yy <= bottom; yy++) for (let xx = 0; xx < sw; xx++) if (dd[(yy * sw + xx) * 4 + 3] > 60) { sum += xx; cnt++; }
        return { img: fc, ax: cnt ? sum / cnt : sw / 2, ay: bottom, h: bottom - top };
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
        frames.push(...r.frames);
      }
      if (bad) { notes.push(kind + ': ' + bad); continue; }
      // size: each painted figure as tall as the guide's figure in the same cell (the median of the set)
      const want = meta && meta.sets[kind] ? meta.sets[kind].frames.map(fr => fr.worldH) : frames.map(() => 194);
      const k = frames.map((fr, i) => want[i] / Math.max(1, fr.h)).sort((a, b) => a - b);
      sets[kind] = { frames, scale: k[k.length >> 1] };
      notes.push(kind + ': ' + frames.length + ' frames');
    }
    S.sets = sets; S.source = source;
    S.status = (source === 'guide' ? 'GUIDE sheets as stand-in · ' : 'painted sheets · ') + notes.join(' · ');
    return S.status;
  }

  // ------------------------------------------------------------------ which frame now
  const JAB = [0, 0, 0, 1, 2, 3, 3, 3, 3, 4, 4, 4, 5, 5, 5];
  function pick(f, g) {
    if (f.char !== 'hsina' || !g) return null;
    if ((g.phase === 'victory' && f.idx === g.winner) || (g.phase === 'finalKO' && f.idx === g.loser)) return null;
    if (f.state === 'idle' && !(f.turnT > 0) && S.sets.idle) { const i = Math.floor(((f.stateT || 0) % 72) / 6); return { kind: 'idle', i }; }
    if (f.state === 'attack' && f.atk && f.atk.move.id === 'hs_p1' && S.sets.jab) return { kind: 'jab', i: JAB[Math.min(JAB.length - 1, f.atk.t)] };
    return null;
  }
  function draw(ctx, f, g, opt) {
    if (!S.on) return false;
    const p = pick(f, g);
    if (!p) return false;
    const set = S.sets[p.kind], fr = set.frames[p.i], sc = set.scale;
    ctx.save(); ctx.translate(f.x, f.y); ctx.scale(f.facing || 1, 1);
    const old = ctx.filter; if (opt && opt.filter) ctx.filter = opt.filter;
    ctx.drawImage(fr.img, -fr.ax * sc, -fr.ay * sc, fr.img.width * sc, fr.img.height * sc);
    if (opt && opt.filter) ctx.filter = old;
    ctx.restore();
    S.last = p;
    return true;
  }
  root.SHEETS = Object.assign(S, { DIR, SETS, JAB, load, list, slice, pick, draw });
})(window);
