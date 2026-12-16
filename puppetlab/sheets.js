/* Puppet lab (ours): the sheet player. Plays Hsina's painted sheets from ~/IPTVORE/backups/ragebait-arena/frames-hsina/
 * (served by puppetlab/serve.py as /backups/frames-hsina/) on the fight's own ticks (one tick = 1/60 s). Which sheet feeds
 * which game state or move, and its timing: puppetlab/frames-map.js (in words: docs/FRAMES_MAP.md).
 *   idle    ONE standing drawing, drawn by the game's own code (js/rig.js: breathing, settle); a warm-up fidget every 4-8 s
 *   moves   by move id, from the move's own ticks: wind-up before the first hit tick, hit frames on the hit ticks, recovery
 *   hurt    light / hard hit over the hitstun; launched (knockback 9+): launched, tumble, crash on the floor, getup
 *   other   walk, run, run start, skid, dash, turn, jump and fall by vertical speed, double jump, wall, dodges, landing
 * Size: every sheet shares the standing drawing's scale (190 world px tall, as the game sizes an idle drawing).
 * Feet on the sheet's ground line (13 px above the bottom) for poses on the floor; poses in the air on their own lowest
 * point (the fight already lifts him). Not covered: draw() returns false and the caller draws today's drawing.
 * Used by hsina-lab.js and frames-plug.js. Drawing only: it reads the fighter, never changes the fight.
 */
(function (root) {
  'use strict';
  const DIR = '/backups/frames-hsina/', TODAY_H = 190;
  const S = { on: true, fidget: true, sets: {}, byMove: {}, status: 'not loaded', files: [], issues: [], seen: {}, today: {} };

  // ------------------------------------------------------------------ cutting a picture into its figures
  // A grid of cols x rows figures (a sheet is 6 x 1). The background (see-through, or white/pale reached from the
  // edges: outlines stop it, so the white tee and socks survive) is removed; the biggest piece in each cell is the
  // figure, smaller bits join the cell they sit in. Returns frames in reading order, or { error }.
  function slice(img, cols, rows, solo) {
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
      if (!(solo && solo.includes(cell))) for (const p of mine.slice(1)) if (p.n >= 3) { m.ids.add(p.id); m.x0 = Math.min(m.x0, p.x0); m.x1 = Math.max(m.x1, p.x1); m.y0 = Math.min(m.y0, p.y0); m.y1 = Math.max(m.y1, p.y1); }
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
        return { img: fc, row: Math.floor(cell / cols), feetX: fn ? fsum / fn : sw / 2, bodyX: bn ? bsum / bn : sw / 2, cellX: ((cell % cols) + 0.5) * W / cols - sx, h: bottom - top, sy, bottom, foot: sy + bottom, H };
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
    const picture = async (name, solo) => { // a sheet (6 x 1) or a grid (6 x 7), cut once
      if (pics[name] !== undefined) return pics[name];
      const grid = /(^|-)grid-/.test(name), base = /^hsina-/.test(name) ? name : 'hsina-' + name, file = S.files.find(f => f === base + '.png' || f === base + '.jpg' || f === base + '.jpeg');
      if (!file) return (pics[name] = { error: 'missing ' + base + (grid ? '.jpg/.png' : '.png') });
      const img = await loadImg(DIR + file + '?' + Date.now());
      const r = img ? slice(img, 6, grid ? 7 : 1, solo) : { error: 'cannot open ' + file };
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
        const [name, row] = src.split(':'), pic = await picture(name, m.solo);
        if (pic.error) { bad = pic.error; break; }
        const fr = row ? pic.frames.filter(f => f.row === +row - 1) : pic.frames;
        if (fr.length !== 6) { bad = src + ': ' + fr.length + ' figures'; break; }
        // ground: 'line' = the sheet's ground line (13 px above the bottom: a painted hop stays a hop); 'own' = the figure's
        // own lowest point (poses in the air: the fight already lifts him). A grid row: its lowest foot.
        const line = pic.grid ? Math.max(...fr.map(f => f.foot)) : fr[0].H - 13;
        for (const f of fr) {
          const ax = m.anchor === 'body' ? f.bodyX : m.anchor === 'feet' ? f.feetX : pic.grid ? f.feetX : f.cellX;
          frames.push(Object.assign({}, f, { pic, ay: (m.ground || 'line') === 'line' ? line - f.sy : f.bottom, ax }));
        }
        if (!pic.grid && (m.ground || 'line') === 'line') { // feet should sit on the line: report a sheet that floats or sinks
          const lowest = Math.max(...fr.map(f => f.foot));
          if (Math.abs(lowest - line) > 10) S.issues.push(kind + ': ' + name + ' lowest foot ' + Math.round(line - lowest) + ' px off its ground line');
        }
      }
      if (bad) { notes.push(kind + ': ' + bad); S.issues.push(kind + ': ' + bad); continue; }
      sets[kind] = { frames: m.only != null ? [frames[m.only]] : frames, map: m };
      notes.push(kind + ' ' + sets[kind].frames.length);
    }
    // sizes: the owner's sheets of 6 share the standing drawing's scale (190 world px tall); a grid has its own
    const stand = sets.stand && sets.stand.frames[0], k6 = stand ? TODAY_H / stand.h : null;
    for (const kind in sets) for (const f of sets[kind].frames) f.sc = (f.pic.grid ? f.pic.k : (k6 || TODAY_H / 690)) * (sets[kind].map.size || 1); // size: a hand correction
    // which set draws which move (roster.js ids)
    const BY = {};
    for (const kind in sets) if (sets[kind].map.play !== false) for (const id of sets[kind].map.moves || []) (BY[id] = BY[id] || []).push(kind);
    S.sets = sets; S.scale = k6; S.game = null; S.byMove = BY;
    S.status = Object.keys(sets).length + ' sets, ' + Object.values(sets).reduce((n, s) => n + s.frames.length, 0) + ' frames' + (S.issues.length ? ' · ' + S.issues.length + ' issue(s)' : '');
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
  // Every game state of js/core.js (read only) picks one painted frame here. One tick = 1/60 s. Returns
  // { kind, i, face?, back?, game? } or null (the game draws today's drawing). Drawing only: it never changes the fight.
  // per fighter, drawing only (hits, crash, dash let go, skid, step counter, the move in hand). Kept by game and player
  // number: the game draws a fresh copy of each fighter every frame (js/main.js renderPosition), never the same object.
  const MEM = new WeakMap();
  function memOf(f, g, clock) {
    let byIdx = MEM.get(g); if (!byIdx) MEM.set(g, (byIdx = []));
    let m = byIdx[f.idx || 0];
    if (!m || clock < m.at - 2) byIdx[f.idx || 0] = m = { dash: 0, dir: 0, stopAt: null, phase: 0, at: clock, hurtT: 0, prev: f.state }; // new, or a rematch
    return m;
  }
  const rand = (n, s) => { const r = Math.sin(n * 12.9898 + s * 78.233) * 43758.5453; return r - Math.floor(r); };
  const FIDGETS = ['shoulderroll', 'neckcrack', 'shadowbox'];
  function fidgetAt(f, t) { // a warm-up every 4-8 s: { at: start tick, n: which one } or null
    const len = 6 * 8, seed = (f.idx || 0) + 1;
    let s = 12 + 240 + Math.floor(240 * rand(0, seed)), n = 0;
    while (t >= s + len) { n++; s += len + 240 + Math.floor(240 * rand(n, seed)); }
    return t >= s ? { at: s, n } : null;
  }
  // a move's frame: wind-up frames over the ticks before the first hit tick, hit frames on the hit ticks, recovery after
  function beat(t, s, e, T, [w, h, r]) {
    if (t < s) return Math.min(w - 1, Math.floor(t * w / s));
    if (t <= e) return w + Math.min(h - 1, Math.floor((t - s) * h / (e - s + 1)));
    return w + h + Math.min(r - 1, Math.floor((t - e - 1) * r / Math.max(1, T - e - 1)));
  }
  function attack(f, a, m, has, clock) {
    const mv = a.move, kinds = (S.byMove[mv.id] || []).filter(has);
    if (!kinds.length) return mv.id === 'hs_pound' ? pound(a, m, has) : null;
    if (m.atk !== a) { m.atk = a; m.charged = false; }
    let kind = kinds[0];
    if (mv.id === 'hs_ssig') { // Rage Shove: tapped = the shoulder; held (charged) = the charged punch
      const held = f.held && f.held.heavy;
      if (a.t < mv.startup && !held) m.charged = false; // let go in the wind-up: a tap
      else if ((held && a.t >= 4) || a.charge > 0) m.charged = true; // still held after 4 ticks: charging
      kind = m.charged && has('charge') ? 'charge' : 'shoulder';
      if (kind === 'charge' && a.charge > 0 && a.t <= mv.startup) return { kind, i: 4 + (Math.floor(clock / 6) % 2) }; // held: coiled
    }
    const set = S.sets[kind], mp = set.map, hits = mp.hits || mv.a || [mv.startup || 1, mv.startup || 1];
    return { kind, i: Math.min(set.frames.length - 1, beat(a.t, hits[0], hits[1], mv.total, mp.beats || [2, 2, 2])) };
  }
  function pound(a, m, has) { // Ground Pound Tilt: the top of the jump, then the dive; the landing is drawn by 'land'
    m.hard = true;
    if (a.t < a.move.a[0]) return has('jump') ? { kind: 'jump', i: 5 } : null;
    return has('dive') ? { kind: 'dive', i: a.t - a.move.a[0] < 4 ? 0 : 1 } : null;
  }
  function pick(f, g, s) {
    if (f.char !== 'hsina' || !g) return null;
    const has = k => S.sets[k] && S.sets[k].map.play !== false, clock = (g.matchT || 0) + (g.phaseT || 0);
    const m = memOf(f, g, clock);
    const prev = m.prev; m.prev = f.state;
    const dt = Math.max(0, Math.min(4, clock - m.at)); m.at = clock;
    // the end of the match
    if (g.phase === 'victory' && f.idx === g.winner) return has('victory') ? { kind: 'victory', i: Math.min(5, Math.floor(g.phaseT / S.sets.victory.map.every)) } : null;
    if (g.phase === 'finalKO' && f.idx === g.loser) return has('tumble') ? { kind: 'tumble', i: Math.floor(g.phaseT / 4) % 6 } : null;
    // getting hit: a fresh hit sets hurtT to 16 (js/core.js)
    if (f.state === 'hitstun' || f.state === 'held') {
      if ((f.hurtT || 0) > m.hurtT || m.hitAt == null) {
        Object.assign(m, { hitAt: clock, hitLen: Math.max(1, f.hitstun || 12), kb: f.launchSpeed || 0, hitDir: f.lastHitDir || -f.facing, air: false, crashAt: null });
        m.launched = f.state === 'hitstun' && m.kb >= 9;
      }
      m.hurtT = f.hurtT || 0;
      const since = clock - m.hitAt;
      if (m.launched) { // knockout: launched, tumble, crash, (getup after)
        if (!f.grounded) m.air = true;
        if (m.crashAt == null && f.grounded && m.air && has('crash')) m.crashAt = clock;
        if (m.crashAt != null) return { kind: 'crash', i: Math.min(5, Math.floor((clock - m.crashAt) / 4)) };
        if (since < 12 && has('launched')) {
          const back = m.hitDir === -(f.facing || 1); // flung backward (the usual) or forward (hit from behind)
          return { kind: 'launched', i: back ? Math.min(2, Math.floor(since / 4)) : 3 + Math.min(1, Math.floor(since / 6)) };
        }
        if (has('tumble')) return { kind: 'tumble', i: Math.floor((since - 12) / 4) % 6 };
        return null;
      }
      const k = m.kb < 6.5 ? 'hitface' : 'hitbody';
      if (!has(k)) return null;
      return { kind: k, i: Math.min(5, Math.floor(6 * since / m.hitLen)), face: -m.hitDir }; // drawn facing the hitter
    }
    m.hurtT = f.hurtT || 0; m.hitAt = null;
    if (m.crashAt != null && f.state === 'idle') m.upAt = clock - Math.min(f.stateT || 0, 4); // the crash ends on the ground: get up
    m.crashAt = null; m.launched = false;
    if (m.upAt != null) {
      if (f.state === 'idle' && clock - m.upAt < 24 && has('getup')) return { kind: 'getup', i: Math.floor((clock - m.upAt) / 4) };
      m.upAt = null;
    }
    // moves
    if (f.state === 'attack' && f.atk) return attack(f, f.atk, m, has, clock);
    m.atk = null;
    if (f.state === 'dodge' && f.dodge) {
      const d = f.dodge, k = d.kind === 'air' ? 'airdodge' : 'dodge';
      return has(k) ? { kind: k, i: Math.min(5, Math.floor(6 * d.t / d.total)) } : null;
    }
    // landing: the squat, or the hard landing after a dive or a fast fall
    if (f.state === 'land') {
      if (m.hard && has('dive')) return { kind: 'dive', i: 2 + Math.min(3, Math.floor(f.stateT / 2)) };
      return has('jump') ? { kind: 'jump', i: f.stateT < 2 ? 10 : 11 } : null;
    }
    if (f.state === 'air' || f.state === 'respawn') {
      m.hard = f.vy >= 15; // a fast fall (down held: up to 22); a plain fall stops at 13.5
      if (f.wall && has('wall')) { const wt = s ? s.wallT || 0 : 99; return { kind: 'wall', i: wt < 7 ? 0 : wt < 30 && f.vy <= 3 ? 1 : 2, face: f.wall }; } // grab, cling, then the slide
      if (s && s.wjT > 0 && has('wall')) return { kind: 'wall', i: s.wjClimb ? 3 : s.wjT > 6 ? 4 : 5, face: s.wallSide || f.facing };
      if (f.djumpT > 0 && has('flip')) return { kind: 'flip', i: Math.min(5, Math.floor((22 - f.djumpT) * 6 / 22)) };
      if (!has('jump')) return null;
      const vy = f.vy, t = f.stateT;
      if (f.state === 'respawn') return { kind: 'jump', i: 5 };
      if (t < 4 && vy < 0) return { kind: 'jump', i: 1 };
      return { kind: 'jump', i: vy < -10 ? 2 : vy < -5 ? 3 : vy < -1.5 ? 4 : vy < 2.5 ? 5 : vy < 6 ? 6 : vy < 10 ? 7 : vy < 14 ? 8 : 9 };
    }
    m.hard = false;
    // turn, dash, run, walk, skid (as the game picks its own drawings)
    if ((m.dash > 0 || m.dir) && !f.dash && !f.dashDir && f.grounded) m.stopAt = clock; // the dash (or its run) let go
    m.dash = f.dash || 0; m.dir = f.dashDir || 0;
    const ground = f.state === 'idle' || f.state === 'run';
    if (f.turnT > 0 && ground && has('turn')) return { kind: 'turn', i: Math.min(5, Math.floor((7 - f.turnT) * 6 / 7)), back: true };
    if (f.dash > 0 && f.grounded && has('dash')) { return { kind: 'dash', i: Math.min(2, Math.floor((9 - f.dash) / 3)) }; }
    if (m.stopAt != null && ground && clock - m.stopAt < 12 && has('dash')) return { kind: 'dash', i: 3 + Math.floor((clock - m.stopAt) / 4) };
    if (!ground || clock - (m.stopAt || -99) >= 12) m.stopAt = null;
    const held = f.held && (f.held.l || f.held.r);
    if (f.state === 'run') m.runAt = clock - (f.stateT || 0);
    if (f.state === 'run' && !held && Math.abs(f.vx) > 3 && m.skidAt == null && Math.abs(m.vx || 0) >= 4.6 && clock - m.runAt >= 15) m.skidAt = clock; // let go after a real run
    if (held || (f.state !== 'run' && f.state !== 'idle')) m.skidAt = null;
    m.vx = f.vx;
    if (m.skidAt != null && has('skid')) {
      const i = Math.floor((clock - m.skidAt) / S.sets.skid.map.every);
      if (i < 6) return { kind: 'skid', i };
      m.skidAt = null;
    }
    if (f.state === 'run') {
      // the first 12 ticks of a run, direction held (from standing, or from a landing): crouch, push off, burst
      if (f.stateT < 12 && held && !f.dashDir && Math.abs(f.vx) >= 3.5 && has('runstart') && Math.sign(f.vx) === f.facing) return { kind: 'runstart', i: Math.floor(f.stateT / 2) };
      const k = Math.sign(f.vx) === -(f.facing || 1) ? 'walkback' : Math.abs(f.vx) < 4.6 ? 'walk' : 'run';
      if (!has(k)) { m.phase = 0; return null; }
      const set = S.sets[k], n = set.frames.length;
      if (n === 6 && (set.map.step || 28) === 28 && s) return { kind: k, i: Math.floor(s.stride || 0) % 6 }; // the game's own counter
      m.phase = (m.phase + Math.abs(f.vx) * dt / (set.map.step || 28)) % n;
      return { kind: k, i: Math.floor(m.phase) };
    }
    m.phase = 0;
    if (f.state === 'idle') {
      if (S.fidget) {
        const t = f.stateT || 0, fd = fidgetAt(f, t), k = fd && FIDGETS.filter(has)[fd.n % FIDGETS.filter(has).length];
        if (k) return { kind: k, i: Math.min(5, Math.floor((t - fd.at) / S.sets[k].map.every)) };
      }
      if (has('stand')) return { kind: 'stand', i: 0, game: true };
    }
    return null;
  }
  // opt.drawWith(assets): draws this fighter with the game's own code and the given assets (for the standing drawing)
  function draw(ctx, f, g, opt, s) {
    if (!S.on) return false;
    const p = pick(f, g, s);
    S.last = p;
    if (!p) { // counted for the honest report: which states still show today's drawing
      const k = f.state + (f.atk ? ' ' + f.atk.move.id : '');
      if (f.char === 'hsina' && g) S.today[k] = (S.today[k] || 0) + 1;
      return false;
    }
    S.seen[p.kind] = (S.seen[p.kind] || 0) + 1;
    if (p.game) { const A = gameAssets(); if (!A || !opt || !opt.drawWith) return false; opt.drawWith(A); return true; }
    const fr = S.sets[p.kind].frames[p.i], sc = fr.sc;
    ctx.save(); ctx.translate(f.x, f.y); ctx.scale((p.face || f.facing || 1) * (p.back ? -1 : 1), 1);
    const old = ctx.filter; if (opt && opt.filter) ctx.filter = opt.filter;
    ctx.drawImage(fr.img, -fr.ax * sc, -fr.ay * sc, fr.img.width * sc, fr.img.height * sc);
    if (opt && opt.filter) ctx.filter = old;
    ctx.restore();
    return true;
  }
  root.SHEETS = Object.assign(S, { DIR, load, list, slice, pick, draw, gameAssets, beat });
})(window);
