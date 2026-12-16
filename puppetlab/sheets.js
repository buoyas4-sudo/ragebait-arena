/* Puppet lab (ours): the sheet player. Plays Hsina's new painted frames from ~/IPTVORE/backups/ragebait-arena/frames-hsina/
 * (served by puppetlab/serve.py as /backups/frames-hsina/) on the fight's own ticks (one tick = 1/60 s). Where each set
 * comes from (a sheet of 6, or rows of a 7 x 6 grid picture) and what it feeds: puppetlab/frames-map.js.
 *   idle   ONE standing drawing (stand), drawn by the game's own code (js/rig.js): its breathing in bands, its settle.
 *          The game is handed the new drawing as Hsina's idle drawing; his other idle drawings are not used.
 *          Fidget (lab switch, off by default): the warm-up set, 8 ticks a frame, one every 4-8 s (240-480 ticks).
 *   walk   state run, speed under 4.6; run: 4.6 and up. Six-frame cycles follow the game's own stride counter (one
 *          frame per 28 px, as today); longer cycles (12 frames over two grid rows) count their own steps (map: step).
 *   dash   double-tap (9 ticks): frames 1-3 (3 ticks each); held on: the run; let go: frames 4-6 (slide stop, 4 ticks each)
 *   turn   turnT 7..1 (7 ticks): frames 1-6 in order, drawn facing the old way (the sheet turns from right to left)
 *   jab    hs_p1 atk.t: 0-2 f1, 3 f2, 4 f3, 5-8 f4 (hits 5-7), 9-11 f5, 12-14 f6
 * Size: every fighter's idle drawing is 190 world px tall in the game; the standing drawing is too, and the owner's
 * sheets of 6 share its scale (they come from one picture). A grid picture is sized by its own figures (their middle
 * height = a standing body). Each figure stands on its own lowest point, except sets marked air (the sheet's or row's
 * ground line, so a runner with both feet up stays up). Other states: draw() returns false (the caller draws today).
 * Used by lab.js and frames-plug.js. Drawing only: it reads the fighter, never changes the fight.
 */
(function (root) {
  'use strict';
  const DIR = '/backups/frames-hsina/', TODAY_H = 190;
  const S = { on: true, fidget: false, sets: {}, status: 'not loaded', files: [], issues: [] };

  // ------------------------------------------------------------------ cutting a picture into its figures
  // A grid of cols x rows figures (a sheet is 6 x 1). The background (see-through, or white/pale reached from the
  // edges: outlines stop it, so the white tee and socks survive) is removed; the biggest piece in each cell is the
  // figure, smaller bits join the cell they sit in. Returns frames in reading order, or { error }.
  function slice(img, cols, rows) {
    const W = img.width, H = img.height, c = document.createElement('canvas'); c.width = W; c.height = H;
    const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0);
    const id = x.getImageData(0, 0, W, H), d = id.data;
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
    if (rows > 1) { // a grid from a white picture: pixels touching the removed white lose half their strength (no pale rim)
      const a = new Uint8Array(W * H); for (let p = 0; p < W * H; p++) a[p] = d[p * 4 + 3];
      for (let p = W; p < W * (H - 1); p++) if (a[p] && (!a[p - 1] || !a[p + 1] || !a[p - W] || !a[p + W])) d[p * 4 + 3] = a[p] >> 1;
    }
    x.putImageData(id, 0, 0);
    const G = Math.max(2, Math.round(Math.min(W / cols, H / rows) / 90)), gw = Math.ceil(W / G), gh = Math.ceil(H / G);
    const lab = new Int32Array(gw * gh), on = new Uint8Array(gw * gh);
    for (let gy = 0; gy < gh; gy++) for (let gx = 0; gx < gw; gx++) on[gy * gw + gx] = d[(Math.min(H - 1, gy * G + (G >> 1)) * W + Math.min(W - 1, gx * G + (G >> 1))) * 4 + 3] > 50;
    const parts = [];
    for (let i = 0; i < on.length; i++) {
      if (!on[i] || lab[i]) continue;
      const pc = { id: parts.length + 1, n: 0, x0: 1e9, x1: -1, y0: 1e9, y1: -1 }, st = [i]; lab[i] = pc.id;
      while (st.length) {
        const j = st.pop(), jx = j % gw, jy = (j / gw) | 0; pc.n++;
        pc.x0 = Math.min(pc.x0, jx); pc.x1 = Math.max(pc.x1, jx); pc.y0 = Math.min(pc.y0, jy); pc.y1 = Math.max(pc.y1, jy);
        for (const k of [j - 1, j + 1, j - gw, j + gw]) if (k >= 0 && k < on.length && on[k] && !lab[k] && Math.abs((k % gw) - jx) <= 1) { lab[k] = pc.id; st.push(k); }
      }
      pc.cell = Math.min(rows - 1, Math.floor((pc.y0 + pc.y1) / 2 / (gh / rows))) * cols + Math.min(cols - 1, Math.floor((pc.x0 + pc.x1) / 2 / (gw / cols)));
      parts.push(pc);
    }
    const main = [];
    for (let cell = 0; cell < cols * rows; cell++) {
      const mine = parts.filter(p => p.cell === cell).sort((a, b) => b.n - a.n);
      if (!mine.length) return { error: 'no figure in row ' + (Math.floor(cell / cols) + 1) + ', column ' + (cell % cols + 1) };
      const m = mine[0]; m.ids = new Set([m.id]);
      for (const p of mine.slice(1)) if (p.n >= 3) { m.ids.add(p.id); m.x0 = Math.min(m.x0, p.x0); m.x1 = Math.max(m.x1, p.x1); m.y0 = Math.min(m.y0, p.y0); m.y1 = Math.max(m.y1, p.y1); }
      main.push(m);
    }
    const big = Math.max(...main.map(m => m.n)), small = main.findIndex(m => m.n < big * 0.15);
    if (small >= 0) return { error: 'row ' + (Math.floor(small / cols) + 1) + ', column ' + (small % cols + 1) + ' holds only a small bit (a figure missing, or two touching?)' };
    return {
      frames: main.map((m, cell) => {
        const sx = Math.max(0, (m.x0 - 1) * G), sy = Math.max(0, (m.y0 - 1) * G), sw = Math.min(W - sx, (m.x1 - m.x0 + 3) * G), sh = Math.min(H - sy, (m.y1 - m.y0 + 3) * G);
        const fc = document.createElement('canvas'); fc.width = sw; fc.height = sh;
        const fx = fc.getContext('2d', { willReadFrequently: true }); fx.drawImage(c, sx, sy, sw, sh, 0, 0, sw, sh);
        const fd = fx.getImageData(0, 0, sw, sh), dd = fd.data;
        let top = sh, bottom = 0;
        for (let yy = 0; yy < sh; yy++) for (let xx = 0; xx < sw; xx++) { // only this figure's own pixels
          const o = (yy * sw + xx) * 4; if (!dd[o + 3]) continue;
          const gx = Math.min(gw - 1, ((sx + xx) / G) | 0), gy = Math.min(gh - 1, ((sy + yy) / G) | 0);
          let own = false;
          for (let oy = -1; oy <= 1 && !own; oy++) for (let ox = -1; ox <= 1 && !own; ox++) { const k = (gy + oy) * gw + gx + ox; if (k >= 0 && k < lab.length && m.ids.has(lab[k])) own = true; }
          if (!own) { dd[o + 3] = 0; continue; }
          if (dd[o + 3] > 60) { if (yy < top) top = yy; if (yy > bottom) bottom = yy; }
        }
        fx.putImageData(fd, 0, 0);
        let fsum = 0, fn = 0, bsum = 0, bn = 0; // x: the middle of the feet (lowest fifth), and the mass centre
        for (let yy = top; yy <= bottom; yy += 2) for (let xx = 0; xx < sw; xx += 2) if (dd[(yy * sw + xx) * 4 + 3] > 60) {
          bsum += xx; bn++; if (yy >= bottom - (bottom - top) * 0.2) { fsum += xx; fn++; }
        }
        return { img: fc, row: Math.floor(cell / cols), feetX: fn ? fsum / fn : sw / 2, bodyX: bn ? bsum / bn : sw / 2, h: bottom - top, sy, bottom, foot: sy + bottom };
      }),
    };
  }

  // ------------------------------------------------------------------ loading the folder
  const loadImg = src => new Promise(res => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = src; });
  async function list() { // the folder's files (the server's own directory page)
    try { const t = await (await fetch(DIR, { cache: 'no-store' })).text(); return [...t.matchAll(/href="([^"?#/]+\.(?:png|jpe?g|json|txt|md))"/g)].map(m => decodeURIComponent(m[1])); } catch (e) { return []; }
  }
  async function load() {
    S.files = await list();
    const MAP = root.FRAMES_MAP || {}, pics = {}, notes = [], sets = {};
    S.issues = [];
    const picture = async name => { // a sheet (6 x 1) or a grid (6 x 7), cut once
      if (pics[name] !== undefined) return pics[name];
      const grid = /(^|-)grid-/.test(name), base = /^hsina-/.test(name) ? name : 'hsina-' + name, file = S.files.find(f => f === base + '.png' || f === base + '.jpg' || f === base + '.jpeg');
      if (!file) return (pics[name] = { error: 'missing ' + base + (grid ? '.jpg/.png' : '.png') });
      const img = await loadImg(DIR + file + '?' + Date.now());
      const r = img ? slice(img, 6, grid ? 7 : 1) : { error: 'cannot open ' + file };
      if (!r.error) {
        r.grid = grid;
        if (grid) { const hs = r.frames.map(f => f.h).sort((a, b) => a - b); r.k = TODAY_H / hs[hs.length >> 1]; } // its middle height = a standing body
      }
      return (pics[name] = r);
    };
    for (const kind in MAP) {
      const m = MAP[kind], frames = [];
      let bad = null;
      for (const src of m.src) {
        const [name, row] = src.split(':'), pic = await picture(name);
        if (pic.error) { bad = pic.error; break; }
        const fr = row ? pic.frames.filter(f => f.row === +row - 1) : pic.frames;
        if (fr.length !== 6) { bad = src + ': ' + fr.length + ' figures'; break; }
        const ground = Math.max(...fr.map(f => f.foot)); // this sheet's (or row's) ground line
        for (const f of fr) frames.push(Object.assign({}, f, { pic, ay: m.air ? ground - f.sy : f.bottom, ax: m.anchor === 'body' ? f.bodyX : f.feetX }));
      }
      if (bad) { notes.push(kind + ': ' + bad); S.issues.push(kind + ': ' + bad); continue; }
      sets[kind] = { frames: m.only != null ? [frames[m.only]] : frames, map: m };
      notes.push(kind + ': ' + sets[kind].frames.length);
    }
    // sizes: the owner's sheets of 6 share the standing drawing's scale (190 world px tall); a grid has its own
    const stand = sets.stand && sets.stand.frames[0], k6 = stand ? TODAY_H / stand.h : null;
    for (const kind in sets) for (const f of sets[kind].frames) f.sc = (f.pic.grid ? f.pic.k : (k6 || TODAY_H / 690)) * (sets[kind].map.size || 1); // size: a hand correction
    S.sets = sets; S.scale = k6; S.game = null;
    S.status = 'painted frames · ' + notes.join(' · ');
    return S.status;
  }

  // ------------------------------------------------------------------ the standing drawing, handed to the game's own code
  // The game draws Hsina's idle from ASSETS.frames('hsina').idle[...] (drawing 0, with fidgets from the others). It gets
  // a copy of his frame table where every idle entry is the new standing drawing, sized as the game sizes an idle
  // drawing (190 world px tall): its breathing, settle and fades then run on the new drawing unchanged.
  function gameAssets() {
    const A = root.ASSETS, st = S.sets.stand && S.sets.stand.frames[0];
    if (!A || !st) return null;
    if (S.game) return S.game;
    const FR = A.frames('hsina');
    if (!FR || !FR.idle) return null;
    const fr = { img: st.img, sub: false, src: { x: 0, y: 0, w: st.img.width, h: st.img.height }, ax: st.ax, ay: st.ay, h: st.h, hx: st.ax, hy: st.ay - st.h, headW: 0, scale: TODAY_H / st.h };
    const idle = FR.idle.map(() => fr); idle.scale = fr.scale;
    const mine = Object.assign({}, FR, { idle });
    S.game = Object.assign(Object.create(A), { frames: ch => (ch === 'hsina' ? mine : A.frames(ch)) });
    return S.game;
  }

  // ------------------------------------------------------------------ which frame now
  const JAB = [0, 0, 0, 1, 2, 3, 3, 3, 3, 4, 4, 4, 5, 5, 5];
  const MEM = new WeakMap(); // per fighter, drawing only: the dash let go (slide stop), own step counter
  const rand = (n, s) => { const r = Math.sin(n * 12.9898 + s * 78.233) * 43758.5453; return r - Math.floor(r); };
  function fidgetAt(f, t) { // a warm-up every 4-8 s: the start tick of the one running now, or -1
    const len = S.sets.warmup.frames.length * (S.sets.warmup.map.every || 8), seed = (f.idx || 0) + 1;
    let s = 12 + 240 + Math.floor(240 * rand(0, seed)), n = 0;
    while (t >= s + len) { n++; s += len + 240 + Math.floor(240 * rand(n, seed)); }
    return t >= s ? s : -1;
  }
  function pick(f, g, s) {
    if (f.char !== 'hsina' || !g) return null;
    if ((g.phase === 'victory' && f.idx === g.winner) || (g.phase === 'finalKO' && f.idx === g.loser)) return null;
    const has = k => S.sets[k] && S.sets[k].map.play !== false, clock = (g.matchT || 0) + (g.phaseT || 0);
    let m = MEM.get(f); if (!m) MEM.set(f, (m = { dash: 0, dir: 0, stopAt: null, phase: 0, at: clock }));
    if ((m.dash > 0 || m.dir) && !f.dash && !f.dashDir && f.grounded) m.stopAt = clock; // the dash (or its run) let go
    m.dash = f.dash || 0; m.dir = f.dashDir || 0;
    const dt = Math.max(0, Math.min(4, clock - m.at)); m.at = clock;
    const ground = f.state === 'idle' || f.state === 'run';
    if (f.turnT > 0 && ground && has('turn')) return { kind: 'turn', i: Math.min(5, Math.floor((7 - f.turnT) * 6 / 7)), back: true };
    if (f.dash > 0 && f.grounded && has('dash')) return { kind: 'dash', i: Math.min(2, Math.floor((9 - f.dash) / 3)) };
    if (m.stopAt != null && ground && clock - m.stopAt < 12 && has('dash')) return { kind: 'dash', i: 3 + Math.floor((clock - m.stopAt) / 4) };
    if (!ground || clock - (m.stopAt || -99) >= 12) m.stopAt = null;
    if (f.state === 'idle') {
      if (S.fidget && has('warmup')) { const t = f.stateT || 0, at = fidgetAt(f, t); if (at >= 0) return { kind: 'warmup', i: Math.floor((t - at) / (S.sets.warmup.map.every || 8)) }; }
      if (has('stand')) return { kind: 'stand', i: 0, game: true };
      return null;
    }
    if (f.state === 'run') {
      const k = Math.abs(f.vx) < 4.6 ? 'walk' : 'run';
      if (!has(k)) { m.phase = 0; return null; }
      const set = S.sets[k], n = set.frames.length;
      if (n === 6 && (set.map.step || 28) === 28 && s) return { kind: k, i: Math.floor(s.stride || 0) % 6 }; // the game's own counter
      m.phase = (m.phase + Math.abs(f.vx) * dt / (set.map.step || 28)) % n;
      return { kind: k, i: Math.floor(m.phase) };
    }
    m.phase = 0;
    if (f.state === 'attack' && f.atk && f.atk.move.id === 'hs_p1' && has('jab')) return { kind: 'jab', i: JAB[Math.min(JAB.length - 1, f.atk.t)] };
    return null;
  }
  // opt.drawWith(assets): draws this fighter with the game's own code and the given assets (for the standing drawing)
  function draw(ctx, f, g, opt, s) {
    if (!S.on) return false;
    const p = pick(f, g, s);
    if (!p) return false;
    S.last = p;
    if (p.game) { const A = gameAssets(); if (!A || !opt || !opt.drawWith) return false; opt.drawWith(A); return true; }
    const fr = S.sets[p.kind].frames[p.i], sc = fr.sc;
    ctx.save(); ctx.translate(f.x, f.y); ctx.scale((f.facing || 1) * (p.back ? -1 : 1), 1);
    const old = ctx.filter; if (opt && opt.filter) ctx.filter = opt.filter;
    ctx.drawImage(fr.img, -fr.ax * sc, -fr.ay * sc, fr.img.width * sc, fr.img.height * sc);
    if (opt && opt.filter) ctx.filter = old;
    ctx.restore();
    return true;
  }
  root.SHEETS = Object.assign(S, { DIR, JAB, load, list, slice, pick, draw, gameAssets });
})(window);
