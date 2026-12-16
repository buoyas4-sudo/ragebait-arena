/* Puppet lab page (ours): drawn Hsina (the game's own drawing code) next to grey Hsina, both on the real fight
 * simulation. The game's files are only read.
 * Three columns: the drawings today · the cut-out puppet · the bent drawing (bend.js: his drawings bent by the skeleton).
 * Keys: Space pause · . one tick (paused) · Q quarter speed · G both as grey shapes (motion against motion) · A art / grey puppet · B bones
 *       M the bent drawing's mesh · W bent drawing in WebGL / Canvas 2D
 *       1-9, 0 jump to a part of the demo · S save the jab and kick strips · R record the clip · Esc back to the demo.
 * Bent-drawing test: LAB.bendClips(), LAB.bendStills(), LAB.speed().
 * Console: LAB.trace({ sheet, i, pose, table }), LAB.fit(points), LAB.strip('jab' | 'kick'), LAB.speed(), LAB.record().
 */
(function () {
  'use strict';
  const RB = window.RB, RIG = window.RIG, ASSETS = window.ASSETS, PUPPET = window.PUPPET, DEMO = window.PUPPET_DEMO;
  const cv = document.getElementById('cv'), ctx = cv.getContext('2d'), info = document.getElementById('info');
  const W = 1280, H = 720, Z = 1.75, GY = 590, TAU = Math.PI * 2, NC = 3, CW = Math.round(W / NC);
  const L = { mode: 'loading', paused: false, quarter: false, grey: false, art: true, bones: false, banner: null, msPose: [], msBend: [], trace: null, strip: null };
  let D = null, sec1 = null, sec2 = null, J1 = null;
  const greyCv = document.createElement('canvas'); greyCv.width = W; greyCv.height = 720;
  const greyX = greyCv.getContext('2d');

  // ------------------------------------------------------------------ the demo simulation
  function newDemo() {
    D = DEMO.make(RB); sec1 = RIG.makeSecondary(); sec2 = RIG.makeSecondary(); J1 = null;
  }
  function simStep() {
    D.step();
    RIG.updateSecondary(sec1, D.P1); RIG.updateSecondary(sec2, D.P2);
  }
  function seek(tick) { newDemo(); while (D.tick < tick) simStep(); }

  // ------------------------------------------------------------------ drawing the two panels
  function floor(x, camX, gy) {
    x.fillStyle = '#23252d'; x.fillRect(camX - 420, gy, 840, 260);
    x.fillStyle = '#5d6170';
    for (let m = Math.floor((camX - 420) / 80) * 80; m < camX + 420; m += 80) x.fillRect(m, gy, 3, 8);
  }
  function camOf() {
    const P1 = D.P1, gy = 0;
    return { x: P1.x, y: gy + Math.min(0, P1.y - gy) * 0.55 };
  }
  function drawn(x, f, sec) { RIG.setRim(null, 1); RIG.drawFighter(x, f, D.g, sec, ASSETS, { calm: false }); }
  function panel(ix, label, body) {
    const x0 = ix * CW, cam = camOf();
    ctx.save(); ctx.beginPath(); ctx.rect(x0, 0, CW, H); ctx.clip();
    const grd = ctx.createLinearGradient(0, 0, 0, H); grd.addColorStop(0, '#2b3442'); grd.addColorStop(1, '#4b4f5c');
    ctx.fillStyle = grd; ctx.fillRect(x0, 0, CW, H);
    ctx.save(); ctx.translate(x0 + CW / 2, GY); ctx.scale(Z, Z); ctx.translate(-cam.x, -cam.y);
    floor(ctx, cam.x, 0);
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(D.P1.x, 2, 40, 7, 0, 0, TAU); ctx.fill();
    if (D.seg().seg.foe) { ctx.save(); ctx.globalAlpha = 0.45; drawn(ctx, D.P2, sec2); ctx.restore(); }
    const note = body(ctx);
    if (L.bones) boxes(ctx, ix);
    ctx.restore();
    ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(x0, 0, CW, 34);
    ctx.fillStyle = ['#9fe0ff', '#ffd36b', '#9dff9a'][ix]; ctx.font = 'bold 16px sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(note || label, x0 + 14, 23);
    ctx.restore();
  }
  function greyShape(x, draw) { // the drawing as one flat grey shape: only its motion shows
    const m = x.getTransform(); // the left panel starts at x 0, so its transform fits the 640 px wide grey canvas
    greyX.setTransform(1, 0, 0, 1, 0, 0); greyX.clearRect(0, 0, 640, H);
    greyX.setTransform(m);
    draw(greyX);
    greyX.setTransform(1, 0, 0, 1, 0, 0);
    greyX.globalCompositeOperation = 'source-in'; greyX.fillStyle = '#a3a2ab'; greyX.fillRect(0, 0, 640, H);
    greyX.globalCompositeOperation = 'source-over';
    x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(greyCv, 0, 0); x.restore();
  }
  function boxes(x, ix) {
    const P1 = D.P1, hb = RB.hurtbox(P1);
    x.lineWidth = 2 / Z;
    x.strokeStyle = '#3cff7a'; x.fillStyle = 'rgba(60,255,122,.10)'; x.fillRect(hb.x, hb.y, hb.w, hb.h); x.strokeRect(hb.x, hb.y, hb.w, hb.h);
    for (const h of D.log) if (h.f === P1) { x.strokeStyle = '#ff3b3b'; x.fillStyle = 'rgba(255,59,59,.18)'; x.fillRect(h.box.x, h.box.y, h.box.w, h.box.h); x.strokeRect(h.box.x, h.box.y, h.box.w, h.box.h); }
    if (ix === 1 && J1) {
      x.save(); x.translate(P1.x, P1.y); x.scale(P1.facing, 1);
      for (const [a, b, r] of PUPPET.bones(J1)) {
        x.globalAlpha = 0.25; x.strokeStyle = '#35d6ff'; x.lineCap = 'round'; x.lineWidth = r * 2;
        x.beginPath(); x.moveTo(a.x, a.y); x.lineTo(b.x + 0.01, b.y); x.stroke();
      }
      x.restore(); x.globalAlpha = 1;
    }
  }
  function render() {
    const P1 = D.P1, g = D.g;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    panel(0, L.grey ? 'DRAWN, as a grey shape (motion only)' : 'DRAWN: the game today', x => {
      if (L.grey) greyShape(x, y => drawn(y, P1, sec1)); else drawn(x, P1, sec1);
    });
    panel(1, L.art && PUPPET.ART_STYLE && PUPPET.ART_STYLE.ready ? 'CUT-OUT puppet (art-hsina.js)' : 'GREY puppet', x => {
      const t0 = performance.now();
      const ok = PUPPET.draw(x, P1, g, sec1, { calm: false, who: 'lab', style: L.art ? undefined : PUPPET.GREY });
      L.msPose.push(performance.now() - t0); if (L.msPose.length > 120) L.msPose.shift();
      J1 = ok ? PUPPET.pose(P1, g, sec1, {}) : null;
      if (!ok) { drawn(x, P1, sec1); return 'DRAWING (this move is not in the puppet yet)'; }
      return null;
    });
    let bi = null;
    panel(2, 'BENT: his drawing on the skeleton', x => {
      const t0 = performance.now();
      const ok = window.BEND && BEND.draw(x, P1, g, sec1, { calm: false, who: 'lab' });
      L.msBend.push(performance.now() - t0); if (L.msBend.length > 120) L.msBend.shift();
      if (!ok) { drawn(x, P1, sec1); return 'DRAWING (this move is not in the puppet yet)'; }
      bi = BEND.info('lab');
      return 'BENT: ' + bi.drawing + (bi.bent ? '' : ' (key pose, not bent)') + (bi.from ? '  <- ' + bi.from + ' ' + Math.round(bi.u * 100) + '%' : '');
    });
    ctx.fillStyle = '#000'; for (let i = 1; i < NC; i++) ctx.fillRect(i * CW - 2, 0, 4, H);
    const { seg, t } = D.seg();
    ctx.fillStyle = 'rgba(0,0,0,.62)'; ctx.fillRect(0, H - 40, W, 40);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 20px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(seg.name + (L.quarter ? '   ·   quarter speed' : ''), W / 2, H - 13);
    ctx.textAlign = 'left';
    if (L.banner) banner(L.banner);
    if (L.rec) { ctx.fillStyle = '#f33'; ctx.beginPath(); ctx.arc(W - 22, 18, 7, 0, TAU); ctx.fill(); }
    const ms = L.msPose.length ? L.msPose.reduce((a, b) => a + b, 0) / L.msPose.length : 0;
    const ji = J1 && J1.info, mb = L.msBend.length ? L.msBend.reduce((a, b) => a + b, 0) / L.msBend.length : 0;
    info.textContent = 'tick ' + D.tick + ' · ' + seg.name + ' t' + t + ' · state ' + P1.state + (P1.atk ? ' atk.t ' + P1.atk.t : '') +
      ' · clip ' + (ji ? ji.clip + (ji.key ? ':' + ji.key : '') + ' t' + ji.t + (ji.blend ? ' blend ' + ji.blend.toFixed(2) : '') : 'drawing') +
      ' · puppet ' + ms.toFixed(3) + ' ms · bent (' + (window.BEND ? BEND.OPT.mode : '-') + ') ' + mb.toFixed(3) + ' ms' + (L.paused ? ' · PAUSED' : '');
  }
  function banner(text) {
    ctx.fillStyle = 'rgba(10,12,20,.82)'; ctx.fillRect(0, H / 2 - 60, W, 120);
    ctx.fillStyle = '#ffd36b'; ctx.font = 'bold 30px sans-serif'; ctx.textAlign = 'center';
    const [a, b] = text.split('\n'); ctx.fillText(a, W / 2, H / 2 - (b ? 8 : -10));
    if (b) { ctx.fillStyle = '#fff'; ctx.font = '22px sans-serif'; ctx.fillText(b, W / 2, H / 2 + 30); }
    ctx.textAlign = 'left';
  }

  // ------------------------------------------------------------------ main loop (one fight tick per 1/60 s of real time)
  let acc = 0, last = 0;
  function frame(ts) {
    const dt = Math.min(100, ts - (last || ts)); last = ts;
    if (L.mode === 'demo') {
      if (!L.paused && !L.banner) {
        acc += dt;
        const tickMs = 1000 / 60 * (L.quarter ? 4 : 1);
        let n = 0;
        while (acc >= tickMs && n < 4) { acc -= tickMs; simStep(); n++; }
        if (n === 4) acc = 0;
      } else acc = 0;
      render();
    }
    requestAnimationFrame(frame);
  }
  addEventListener('keydown', e => {
    if (L.rec) return;
    const k = e.key;
    if (k === 'Escape') { L.mode = 'demo'; return; }
    if (L.mode !== 'demo') return;
    if (k === ' ') { L.paused = !L.paused; e.preventDefault(); }
    else if (k === '.' && L.paused) simStep();
    else if (k === 'q' || k === 'Q') L.quarter = !L.quarter;
    else if (k === 'g' || k === 'G') L.grey = !L.grey;
    else if (k === 'a' || k === 'A') L.art = !L.art;
    else if (k === 'b' || k === 'B') L.bones = !L.bones;
    else if ((k === 'm' || k === 'M') && window.BEND) BEND.OPT.wire = !BEND.OPT.wire;
    else if ((k === 'w' || k === 'W') && window.BEND) { BEND.OPT.mode = BEND.OPT.mode === 'gl' ? '2d' : 'gl'; L.msBend.length = 0; }
    else if (k === 's' || k === 'S') saveStrips();
    else if (k === 'r' || k === 'R') record();
    else if (/^[0-9]$/.test(k)) { const i = (+k + 9) % 10; if (i < DEMO.SEGMENTS.length) seek(DEMO.startOf(i)); }
  });

  // ------------------------------------------------------------------ trace view: the skeleton over a drawing
  // LAB.trace({ sheet: 'idle', i: 0, pose: 'guard' }) or { table: {...numbers}, pose: 'base pose' }. Left: the drawing
  // on a grid (world px, origin at the feet); right: the drawing faded with the puppet and its bones on top.
  // Options: paint (0..1, the grey puppet over the drawing), bones (true), cx, cy (the world point in the middle),
  // zoom (screen px per world px), grid (px between lines).
  function trace(o) {
    o = o || {};
    L.mode = 'trace';
    L.trace = Object.assign({ sheet: 'idle', i: 0, zoom: 3.1, cx: 10, cy: -100, paint: 0.45, bones: true, grid: 10 }, o.sheet ? {} : L.trace || {}, o);
    const T = L.trace, FR = ASSETS.frames('hsina'), set = FR && FR[T.sheet], fr = set && set[T.i];
    if (!fr) throw Error('no frame ' + T.sheet + ' ' + T.i);
    const sc = fr.scale || set.scale, J = PUPPET.solvePose('hsina', T.table || {}, T.pose);
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#e4e4e8'; ctx.fillRect(0, 0, W, H);
    ctx.save();
    ctx.translate(W / 2, H / 2); ctx.scale(T.zoom, T.zoom); ctx.translate(-T.cx, -T.cy);
    ctx.drawImage(fr.img, fr.src.x, fr.src.y, fr.src.w, fr.src.h, -fr.ax * sc, -fr.ay * sc, fr.src.w * sc, fr.src.h * sc);
    const x0 = T.cx - W / 2 / T.zoom, x1 = T.cx + W / 2 / T.zoom, y0 = T.cy - H / 2 / T.zoom, y1 = T.cy + H / 2 / T.zoom, gs = T.grid;
    ctx.lineWidth = 1 / T.zoom; ctx.font = 'bold ' + (11 / T.zoom) + 'px sans-serif';
    for (let gx = Math.ceil(x0 / gs) * gs; gx <= x1; gx += gs) {
      ctx.strokeStyle = gx % 50 ? 'rgba(0,70,220,.22)' : 'rgba(0,70,220,.65)'; ctx.beginPath(); ctx.moveTo(gx, y0); ctx.lineTo(gx, y1); ctx.stroke();
      ctx.fillStyle = '#0040d0'; ctx.fillText(gx, gx + 1 / T.zoom, y1 - 4 / T.zoom);
    }
    for (let gy = Math.ceil(y0 / gs) * gs; gy <= y1; gy += gs) {
      ctx.strokeStyle = gy % 50 ? 'rgba(0,70,220,.22)' : 'rgba(0,70,220,.65)'; ctx.beginPath(); ctx.moveTo(x0, gy); ctx.lineTo(x1, gy); ctx.stroke();
      ctx.fillStyle = '#0040d0'; ctx.fillText(gy, x0 + 3 / T.zoom, gy - 2 / T.zoom);
    }
    if (T.paint) { ctx.globalAlpha = T.paint; PUPPET.paint(ctx, PUPPET.RIGS.hsina, J, {}); ctx.globalAlpha = 1; }
    if (T.bones) {
      ctx.strokeStyle = '#ff1f6a'; ctx.lineWidth = 2.2 / T.zoom; ctx.fillStyle = '#ff1f6a';
      const seg = (a, b) => { ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); };
      [['pel', 'waist'], ['waist', 'neckB'], ['neckB', 'headC'], ['shoL', 'elbL'], ['elbL', 'hndL'], ['shoR', 'elbR'], ['elbR', 'hndR'],
        ['hipL', 'kneL'], ['kneL', 'ankL'], ['ankL', 'toeL'], ['hipR', 'kneR'], ['kneR', 'ankR'], ['ankR', 'toeR'], ['shoL', 'shoR'], ['hipL', 'hipR']]
        .forEach(([a, b]) => seg(J[a], J[b]));
      for (const k of PUPPET.JOINTS) { ctx.beginPath(); ctx.arc(J[k].x, J[k].y, 3 / T.zoom, 0, TAU); ctx.fill(); }
    }
    ctx.restore();
    ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.fillRect(0, 0, W, 30);
    ctx.fillStyle = '#111'; ctx.font = 'bold 16px sans-serif';
    ctx.fillText('TRACE  ' + T.sheet + ' ' + T.i + (T.pose ? '  ·  pose ' + T.pose : '') + '   (Esc: back to the demo)', 14, 21);
    info.textContent = JSON.stringify(T.table || {});
    return T.table || {};
  }
  function fit(pts, extra) {
    const t = Object.assign(PUPPET.fit('hsina', pts), extra || {});
    trace({ table: t });
    return t;
  }

  // ------------------------------------------------------------------ still: idle drawing 0 next to the puppet's guard
  // LAB.still({ zoom, flip }) - same scale, same floor; flip: both on one spot, swapping every half second
  function still(o) {
    o = Object.assign({ zoom: 3.2, flip: false, grey: false, y: 670, gap: 230 }, o || {});
    L.mode = 'still';
    const FR = ASSETS.frames('hsina'), set = FR.idle, fr = set[0], sc = fr.scale || set.scale;
    const J = PUPPET.solvePose('hsina', {}, 'guard'), R = PUPPET.RIGS.hsina;
    const draw = () => {
      if (L.mode !== 'still') return;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      const grd = ctx.createLinearGradient(0, 0, 0, H); grd.addColorStop(0, '#3a4252'); grd.addColorStop(1, '#5a5f6c');
      ctx.fillStyle = grd; ctx.fillRect(0, 0, W, H);
      const swap = o.flip && Math.floor(performance.now() / 500) % 2;
      const one = (cx, which) => {
        ctx.save(); ctx.translate(cx, o.y); ctx.scale(o.zoom, o.zoom);
        ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(0, 1, 42, 6, 0, 0, TAU); ctx.fill();
        if (which === 'drawn') ctx.drawImage(fr.img, fr.src.x, fr.src.y, fr.src.w, fr.src.h, -fr.ax * sc, -fr.ay * sc, fr.src.w * sc, fr.src.h * sc);
        else PUPPET.paint(ctx, R, J, { style: o.grey ? PUPPET.GREY : undefined });
        ctx.restore();
      };
      if (o.flip) one(W / 2, swap ? 'puppet' : 'drawn');
      else { one(W / 2 - o.gap, 'drawn'); one(W / 2 + o.gap, 'puppet'); }
      ctx.fillStyle = '#fff'; ctx.font = 'bold 22px sans-serif'; ctx.textAlign = 'center';
      if (o.flip) ctx.fillText(swap ? 'puppet Hsina (head B)' : 'drawn Hsina (as in the game)', W / 2, 36);
      else { ctx.fillText('drawn Hsina (as in the game)', W / 2 - o.gap, 36); ctx.fillText('puppet Hsina in art (head B)', W / 2 + o.gap, 36); }
      ctx.textAlign = 'left';
      if (o.flip) requestAnimationFrame(draw);
    };
    draw();
  }

  // ------------------------------------------------------------------ frame strips: every tick of a move
  function stripOf(name) {
    const press = name === 'jab' ? { lp: 1 } : { lk: 1 };
    const g = RB.newGame({ chars: ['hsina', 'hsina'], mode: 'duel', big: false });
    const f = g.fighters[0], foe = g.fighters[1], sec = RIG.makeSecondary(), ground = f.y, log = [];
    const push = g.hitQueue.push;
    g.hitQueue.push = function (h) { log.push({ f: h.f, box: Object.assign({}, h.box) }); return push.call(this, h); };
    Object.assign(f, { x: 0, facing: 1 }); Object.assign(foe, { x: 520, y: ground, facing: -1 });
    const one = inp => { log.length = 0; RB.step(g, [inp, {}]); g.events.length = 0; RIG.updateSecondary(sec, f); foe.x = 520; };
    for (let i = 0; i < 40; i++) { one({}); PUPPET.pose(f, g, sec, {}); }
    const rows = [];
    let move = null;
    one(press);
    for (let i = 0; i < 40; i++) {
      const J = PUPPET.pose(f, g, sec, {});
      if (f.atk) move = f.atk.move;
      const box = log.filter(h => h.f === f).map(h => ({ x: (h.box.x - f.x) * f.facing - (f.facing < 0 ? h.box.w : 0), y: h.box.y - f.y, w: h.box.w, h: h.box.h }))[0] || null;
      rows.push({ J, t: f.atk ? f.atk.t : null, state: f.state, box });
      if (f.state !== 'attack' && rows.length > 2 && rows.filter(r => r.state !== 'attack').length > 3) break;
      one({});
    }
    const cols = 8, cw = 160, ch = 270, sc = 0.95, rowsN = Math.ceil(rows.length / cols);
    const c = document.createElement('canvas'); c.width = cols * cw; c.height = rowsN * ch + 40;
    const x = c.getContext('2d');
    x.fillStyle = '#eceef2'; x.fillRect(0, 0, c.width, c.height);
    x.fillStyle = '#111'; x.font = 'bold 18px sans-serif';
    x.fillText('Hsina ' + (move ? move.name + ' (' + move.id + '): hits on ticks ' + move.a[0] + '-' + move.a[1] + ' of ' + move.total : name) +
      ' · one cell per fight tick · faint: the tick before · red box: the game\'s attack box', 12, 26);
    rows.forEach((r, i) => {
      const cx = (i % cols) * cw, cy = 40 + Math.floor(i / cols) * ch;
      x.save(); x.beginPath(); x.rect(cx, cy, cw, ch); x.clip();
      x.fillStyle = i % 2 ? '#e2e5ea' : '#eceef2'; x.fillRect(cx, cy, cw, ch);
      x.translate(cx + 58, cy + ch - 34); x.scale(sc, sc);
      x.fillStyle = '#b9bcc6'; x.fillRect(-55, 0, cw / sc, 3);
      if (i) { x.globalAlpha = 0.22; PUPPET.paint(x, PUPPET.RIGS.hsina, rows[i - 1].J, { style: GHOST }); x.globalAlpha = 1; }
      PUPPET.paint(x, PUPPET.RIGS.hsina, r.J, {});
      if (r.box) { x.strokeStyle = '#e8202a'; x.lineWidth = 1.5; x.strokeRect(r.box.x, r.box.y, r.box.w, r.box.h); }
      x.restore();
      const phase = r.t == null ? 'rest' : r.t < move.a[0] ? 'startup' : r.t <= move.a[1] ? 'active' : 'recovery';
      x.fillStyle = { startup: '#3b7bd9', active: '#e8202a', recovery: '#8b8f99', rest: '#c9ccd3' }[phase]; x.fillRect(cx + 4, cy + ch - 22, cw - 8, 8);
      x.fillStyle = '#111'; x.font = 'bold 14px sans-serif';
      x.fillText((r.t == null ? r.state : 't ' + r.t) + (r.J && r.J.info && r.J.info.key ? ' · ' + r.J.info.key : ''), cx + 6, cy + 18);
    });
    return c;
  }
  const GHOST = Object.assign({}, PUPPET.GREY, { jacket: '#5b7bd6', jacketFar: '#5b7bd6', pants: '#5b7bd6', pantsFar: '#5b7bd6', skin: '#5b7bd6', skinFar: '#5b7bd6', shoe: '#5b7bd6', shoeFar: '#5b7bd6', shirt: '#5b7bd6', hair: '#5b7bd6', hairTop: '#5b7bd6' });
  function post(path, blob) { return fetch('/save/' + path, { method: 'POST', body: blob }).then(r => r.ok); }
  async function saveStrips() {
    const out = [];
    for (const n of ['jab', 'kick']) {
      const c = stripOf(n);
      const blob = await new Promise(res => c.toBlob(res, 'image/png'));
      out.push([n, await post('strips/hsina-' + n + '.png', blob), c.width + 'x' + c.height]);
      L.strip = c;
    }
    showStrip(L.strip);
    return out;
  }
  function showStrip(c) {
    L.mode = 'strip';
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#333'; ctx.fillRect(0, 0, W, H);
    const k = Math.min(W / c.width, H / c.height); ctx.drawImage(c, 0, 0, c.width * k, c.height * k);
  }

  // ------------------------------------------------------------------ real frame rate: K fighters drawn every frame on the
  // visible lab canvas (the pane must be on screen). LAB.fps('bent' | 'puppet' | 'drawn', K). The honest test for WebGL,
  // whose cost is mostly the copy into the 2D canvas, which the processor timings below do not see.
  function fps(which, K, frames) {
    K = K || 8; frames = frames || 120;
    const g = RB.newGame({ chars: Array(8).fill('hsina'), mode: 'br', big: true }), secs = g.fighters.map(() => RIG.makeSecondary());
    const keep = L.mode; L.mode = 'bench';
    return new Promise(res => {
      let n = 0, last = 0; const dts = [];
      const fr = ts => {
        if (last) dts.push(ts - last); last = ts;
        RB.step(g, g.fighters.map((f, k) => (k % 2 && (n % 120) < 60 ? { r: 1 } : {}))); g.events.length = 0;
        g.fighters.forEach((f, k) => RIG.updateSecondary(secs[k], f));
        ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#333'; ctx.fillRect(0, 0, W, H);
        for (let j = 0; j < K; j++) {
          const f = g.fighters[j % 8];
          ctx.setTransform(1.25, 0, 0, 1.25, 80 + (j % 10) * 120 - f.x * 1.25, 260 + Math.floor(j / 10) * 90);
          if (which === 'drawn') { RIG.setRim(null, 1); RIG.drawFighter(ctx, f, g, secs[f.idx], ASSETS, {}); }
          else if (which === 'puppet') PUPPET.draw(ctx, f, g, secs[f.idx], { who: 'fps' + (j % 8) });
          else BEND.draw(ctx, f, g, secs[f.idx], { who: 'fps' + j });
        }
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        if (++n < frames) return requestAnimationFrame(fr);
        L.mode = keep;
        const m = dts.reduce((a, b) => a + b, 0) / dts.length; dts.sort((a, b) => a - b);
        res({ which, K, fps: +(1000 / m).toFixed(1), p95ms: +dts[Math.floor(dts.length * 0.95)].toFixed(1) });
      };
      requestAnimationFrame(fr);
    });
  }

  // ------------------------------------------------------------------ speed probe: ms per puppet, 8 Hsinas (Royale)
  function speed(frames) {
    frames = frames || 240;
    const g = RB.newGame({ chars: Array(8).fill('hsina'), mode: 'br', big: true });
    const secs = g.fighters.map(() => RIG.makeSecondary());
    const c = document.createElement('canvas'); c.width = 1920; c.height = 1080;
    const x = c.getContext('2d');
    let tPuppet = 0, tPaint = 0, tDrawn = 0, tGl = 0, t2d = 0, n = 0;
    const mode = window.BEND && BEND.OPT.mode;
    for (let i = 0; i < frames; i++) {
      RB.step(g, g.fighters.map((f, k) => (k % 2 && (i % 120) < 60 ? { r: 1 } : k % 3 === 0 && i % 90 === 10 ? { u: 1 } : {})));
      g.events.length = 0;
      g.fighters.forEach((f, k) => RIG.updateSecondary(secs[k], f));
      x.setTransform(1.25, 0, 0, 1.25, 960, 760); x.clearRect(-2000, -2000, 4000, 4000);
      for (const f of g.fighters) {
        let t0 = performance.now(); PUPPET.draw(x, f, g, secs[f.idx], { who: 'speed' + f.idx }); tPuppet += performance.now() - t0;
        t0 = performance.now(); PUPPET.draw(x, f, g, secs[f.idx], { who: 'speed' + f.idx }); tPaint += performance.now() - t0; // same tick again (fast screens)
        t0 = performance.now(); RIG.setRim(null, 1); RIG.drawFighter(x, f, g, secs[f.idx], ASSETS, {}); tDrawn += performance.now() - t0;
        if (window.BEND && BEND.ready) {
          BEND.OPT.mode = 'gl'; t0 = performance.now(); BEND.draw(x, f, g, secs[f.idx], { who: 'speedgl' + f.idx }); tGl += performance.now() - t0;
          if (i % 8 === 0) { BEND.OPT.mode = '2d'; t0 = performance.now(); BEND.draw(x, f, g, secs[f.idx], { who: 'speed2d' + f.idx }); t2d += (performance.now() - t0) * 8; }
        }
        n++;
      }
    }
    x.getImageData(0, 0, 1, 1); // wait for the drawing to finish
    if (window.BEND) BEND.OPT.mode = mode;
    return { puppetMsNewTick: +(tPuppet / n).toFixed(3), puppetMsSameTick: +(tPaint / n).toFixed(3), drawnMs: +(tDrawn / n).toFixed(3),
      bentGlMs: +(tGl / n).toFixed(3), bent2dMs: +(t2d / n).toFixed(3), fighters: 8, frames };
  }

  // ------------------------------------------------------------------ the clip: three passes, saved outside the repo
  const until = cond => new Promise(res => { const chk = () => (cond() ? res() : requestAnimationFrame(chk)); chk(); });
  const sleep = ms => new Promise(res => setTimeout(res, ms));
  async function record(name, opt) {
    if (L.rec) return 'busy';
    name = name || 'puppet-step1-hsina-grey.webm';
    const N = DEMO.SEGMENTS.length;
    const passes = (opt && opt.passes) || [
      { title: '1 · Full speed\nleft: BEFORE, the drawings today · right: NEW, puppet Hsina', from: 0, to: N, quarter: false, grey: false },
      { title: '2 · Quarter speed\njab, kick, jump, getting hit', from: 4, to: 9, quarter: true, grey: false },
    ];
    L.mode = 'demo'; L.paused = false;
    const stream = cv.captureStream(60);
    const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9' : 'video/webm';
    const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 6e6 }), chunks = [];
    rec.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
    L.rec = rec; rec.start(500);
    if (opt && opt.still) { // the still pose first: side by side, then on one spot, swapping every half second
      L.banner = '0 · Still pose\nleft: drawn Hsina (idle drawing 0) · right: puppet Hsina, same size'; L.mode = 'demo'; await sleep(1800); L.banner = null;
      still({ zoom: 3.1 }); await sleep(3500);
      still({ zoom: 3.1, flip: true }); await sleep(4000);
      L.mode = 'demo';
    }
    for (const p of passes) {
      seek(DEMO.startOf(p.from)); L.quarter = p.quarter; L.grey = p.grey;
      L.banner = p.title; await sleep(1800); L.banner = null; acc = 0;
      const end = DEMO.startOf(p.to);
      await until(() => D.tick >= end);
    }
    L.banner = (opt && opt.end) || 'End of the clip\nyes or no: does the motion feel right?'; await sleep(1500);
    const done = new Promise(res => { rec.onstop = res; });
    rec.stop(); await done; L.rec = null; L.banner = null; L.quarter = false; L.grey = false;
    const blob = new Blob(chunks, { type: 'video/webm' });
    const ok = await post('clips/' + name, blob);
    window.__clip = { ok, bytes: blob.size, name };
    return window.__clip;
  }

  // ------------------------------------------------------------------ the bent-drawing test: a still and a clip of each move
  // Three columns each (drawn today · cut-out puppet · bent drawing). Saved outside the repo (strips/, clips/).
  const BEND_MOVES = {
    idle: { seg: 0, at: 120, title: 'IDLE (breathing)' },
    jab: { seg: 4, at: 13, title: 'JAB (Ping Jab), on its hit tick' },       // press on t6, hits on atk.t 5-7
    launch: { seg: 8, at: 44, title: 'LAUNCHED by a heavy hit, in flight' },
  };
  async function bendStills() {
    const out = [];
    for (const k in BEND_MOVES) {
      const m = BEND_MOVES[k];
      L.mode = 'demo'; L.paused = true; seek(DEMO.startOf(m.seg) + m.at - 30);
      for (let i = 0; i < 30; i++) { render(); simStep(); } // drawn ticks before, so the bent drawing's memory is real
      render();
      const blob = await new Promise(res => cv.toBlob(res, 'image/png'));
      out.push([k, await post('strips/hsina-bend-' + k + '.png', blob)]);
    }
    L.paused = false;
    return out;
  }
  async function bendClips() {
    const out = [];
    for (const k in BEND_MOVES) {
      const m = BEND_MOVES[k], s = m.seg, t = m.title;
      const passes = k === 'idle'
        ? [{ title: 'IDLE · full speed\ndrawn today · cut-out puppet · bent drawing', from: s, to: s + 1, quarter: false, grey: false }]
        : [{ title: t.split(',')[0] + ' · full speed\ndrawn today · cut-out puppet · bent drawing', from: s, to: s + 1, quarter: false, grey: false },
          { title: t.split(',')[0] + ' · again, full speed', from: s, to: s + 1, quarter: false, grey: false },
          { title: t.split(',')[0] + ' · quarter speed', from: s, to: s + 1, quarter: true, grey: false }];
      out.push(await record('bend-' + k + '.webm', { passes, end: 'End: ' + t.split(',')[0] }));
    }
    return out;
  }

  // ------------------------------------------------------------------ start
  window.LAB = { trace, fit, still, strip: stripOf, saveStrips, showStrip, speed, fps, record, seek, bendStills, bendClips, step: simStep, render,
    get D() { return D; }, get J() { return J1; }, L, demo: () => { L.mode = 'demo'; } };
  info.textContent = 'loading Hsina…';
  ASSETS.load(() => ASSETS.need(['hsina'], () => {
    if (window.BEND) BEND.loaded.then(() => BEND.start());
    newDemo(); L.mode = 'demo'; window.LAB.ready = true;
    if (/trace/.test(location.hash)) trace({});
    requestAnimationFrame(frame);
  }));
})();
