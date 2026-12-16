/* Puppet lab page (ours, never shipped): Hsina's new painted frames on the real fight simulation (the game's files are
 * only read). Columns: DRAWN, Hsina as the game draws him today · NEW FRAMES, the painted frames from
 * ~/IPTVORE/backups/ragebait-arena/frames-hsina/ played on the fight's ticks (sheets.js, frames-map.js), today's drawing
 * where there are no new frames yet · the same, close up x2. The idle is ONE standing drawing breathed by js/rig.js.
 * Everything is on the page's buttons (index.html). Console tools: LAB.gallery(), LAB.trace / LAB.fit (joints on a
 * drawing), LAB.strip('jab' | 'kick'), LAB.speed(), LAB.fps('frames' | 'puppet' | 'drawn', K), LAB.record().
 */
(function () {
  'use strict';
  const RB = window.RB, RIG = window.RIG, ASSETS = window.ASSETS, PUPPET = window.PUPPET, DEMO = window.PUPPET_DEMO, SHEETS = window.SHEETS;
  const cv = document.getElementById('cv'), ctx = cv.getContext('2d'), info = document.getElementById('info');
  const W = 1280, H = 720, Z = 1.75, GY = 590, TAU = Math.PI * 2, NC = 3, CW = Math.round(W / NC);
  const L = { mode: 'loading', paused: false, quarter: false, grey: false, bones: false, banner: null, msPose: [], trace: null, strip: null };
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
  function panel(ix, label, body, zoom, lift) { // zoom: px per world px (Z); lift: world px the camera looks above the feet
    const x0 = ix * CW, cam = camOf(), Zp = zoom || Z, GYp = GY + (lift || 0) * Zp;
    ctx.save(); ctx.beginPath(); ctx.rect(x0, 0, CW, H); ctx.clip();
    const grd = ctx.createLinearGradient(0, 0, 0, H); grd.addColorStop(0, '#2b3442'); grd.addColorStop(1, '#4b4f5c');
    ctx.fillStyle = grd; ctx.fillRect(x0, 0, CW, H);
    ctx.save(); ctx.translate(x0 + CW / 2, GYp); ctx.scale(Zp, Zp); ctx.translate(-cam.x, -cam.y);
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
    panel(0, L.grey ? 'DRAWN today, as a grey shape' : 'DRAWN: the game today', x => {
      if (L.grey) greyShape(x, y => drawn(y, P1, sec1)); else drawn(x, P1, sec1);
    });
    let nf = null;
    const note = what => (Object.keys(SHEETS.sets).length ? what + ': no new frame for this (today shown)' : what + ': no sheet loaded (today shown)');
    const game = x => ({ drawWith: A => { RIG.setRim(null, 1); RIG.drawFighter(x, P1, g, sec1, A, { calm: false }); } });
    panel(1, 'NEW FRAMES', x => {
      if (SHEETS.draw(x, P1, g, game(x), sec1)) { nf = SHEETS.last; return 'NEW: ' + (nf.game ? 'standing drawing + rig.js breathing' : nf.kind + ' ' + (nf.i + 1)); }
      drawn(x, P1, sec1); return note('NEW');
    });
    panel(2, 'NEW FRAMES, close-up (x2)', x => {
      if (SHEETS.draw(x, P1, g, game(x), sec1)) return 'NEW, close-up x2: ' + (SHEETS.last.game ? 'standing + breathing' : SHEETS.last.kind + ' ' + (SHEETS.last.i + 1));
      drawn(x, P1, sec1); return note('CLOSE-UP');
    }, Z * 2, 95);
    ctx.fillStyle = '#000'; for (let i = 1; i < NC; i++) ctx.fillRect(i * CW - 2, 0, 4, H);
    const { seg, t } = D.seg();
    ctx.fillStyle = 'rgba(0,0,0,.62)'; ctx.fillRect(0, H - 40, W, 40);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 20px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(seg.name + (L.quarter ? '   ·   quarter speed' : ''), W / 2, H - 13);
    ctx.textAlign = 'left';
    if (L.banner) banner(L.banner);
    if (L.rec) { ctx.fillStyle = '#f33'; ctx.beginPath(); ctx.arc(W - 22, 18, 7, 0, TAU); ctx.fill(); }
    info.textContent = seg.name + ' · tick ' + t + ' · ' + P1.state + (P1.atk ? ' (move tick ' + P1.atk.t + ' of ' + P1.atk.move.total + ')' : P1.state === 'idle' ? ' (idle tick ' + (P1.stateT || 0) + ')' : '') +
      (nf ? ' · new frame ' + nf.kind + ' ' + (nf.i + 1) : '') + (L.paused ? ' · PAUSED' : '');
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
  // ------------------------------------------------------------------ the page's buttons (index.html), no hidden keys
  const $ = id => document.getElementById(id);
  function ui() {
    const say = t => { $('status').textContent = t; };
    const set = (id, fn) => { const b = $(id); if (b) b.onclick = () => { if (!L.rec) fn(b); }; };
    set('b-pause', b => { L.mode = 'demo'; L.paused = !L.paused; b.textContent = L.paused ? 'Play' : 'Pause'; });
    set('b-tick', () => { L.mode = 'demo'; L.paused = true; $('b-pause').textContent = 'Play'; simStep(); });
    set('b-speed', b => { L.quarter = !L.quarter; b.textContent = L.quarter ? 'Speed: quarter' : 'Speed: game'; });
    set('b-boxes', b => { L.bones = !L.bones; b.textContent = L.bones ? 'Boxes: on' : 'Boxes: off'; });
    set('b-greyshape', b => { L.grey = !L.grey; b.textContent = L.grey ? 'Today as grey shape: on' : 'Today as grey shape: off'; });
    document.querySelectorAll('[data-seg]').forEach(b => { b.onclick = () => { if (L.rec) return; L.mode = 'demo'; seek(DEMO.startOf(+b.dataset.seg)); }; });
    set('b-load', async () => { say('loading the painted frames…'); say(await SHEETS.load()); });
    set('b-fidget', b => { SHEETS.fidget = !SHEETS.fidget; b.textContent = SHEETS.fidget ? 'Warm-up fidget: on' : 'Warm-up fidget: off'; });
    set('b-gallery', () => gallery());
    set('b-record', async () => { say('recording (about 40 s)…'); const r = await record('frames-hsina-new.webm', { passes: PILOT_PASSES, end: 'End of the clip' }); say('clip saved: ' + (r.ok ? 'clips/' + r.name : 'FAILED')); });
    set('b-match', () => { location.href = 'play.html?frames'; });
  }
  const PILOT_PASSES = [ // the clip: every new sheet at game speed, then idle and run at quarter speed
    { title: 'IDLE · game speed\ndrawn today · new frames · new frames close-up', from: 0, to: 1, quarter: false, grey: false },
    { title: 'WALK, RUN, STOP · game speed', from: 1, to: 4, quarter: false, grey: false },
    { title: 'DASH · game speed', from: 10, to: 11, quarter: false, grey: false },
    { title: 'TURN · game speed', from: 11, to: 12, quarter: false, grey: false },
    { title: 'STAND · 10 s · breathing by js/rig.js (+ the warm-up fidget if switched on)', from: 12, to: 13, quarter: false, grey: false },
        { title: 'RUN · quarter speed', from: 2, to: 3, quarter: true, grey: false },
  ];

  // ------------------------------------------------------------------ every loaded frame, set by set, with what it feeds
  function gallery() {
    L.mode = 'gallery';
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#1b1d24'; ctx.fillRect(0, 0, W, H);
    const sets = Object.entries(SHEETS.sets), rowH = Math.min(96, Math.floor((H - 30) / Math.max(1, sets.length)));
    ctx.fillStyle = '#ffd36b'; ctx.font = 'bold 15px sans-serif';
    ctx.fillText('Every loaded frame (puppetlab/frames-map.js) · press any Show button to go back', 12, 20);
    sets.forEach(([kind, set], r) => {
      const y = 30 + r * rowH, th = rowH - 22;
      ctx.fillStyle = '#fff'; ctx.font = 'bold 13px sans-serif'; ctx.fillText(kind + ' (' + set.frames.length + ')', 12, y + 14);
      ctx.fillStyle = '#9aa1b2'; ctx.font = '12px sans-serif'; ctx.fillText(set.map.state + ' · from ' + set.map.src.join(', '), 150, y + 14);
      set.frames.forEach((fr, i) => {
        const k = th / Math.max(fr.img.height, 1), cx = 12 + i * (W - 24) / 12;
        ctx.drawImage(fr.img, cx, y + 18, fr.img.width * k, th);
        ctx.fillStyle = '#ffd36b'; ctx.font = 'bold 11px sans-serif'; ctx.fillText(i + 1, cx, y + 30);
      });
    });
    SHEETS.issues.forEach((msg, i) => { ctx.fillStyle = '#ff8a7a'; ctx.font = '12px sans-serif'; ctx.fillText(msg, 12, H - 10 - i * 16); });
  }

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
    ctx.fillText('TRACE  ' + T.sheet + ' ' + T.i + (T.pose ? '  ·  pose ' + T.pose : '') + '   (any lab button: back)', 14, 21);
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
  // visible lab canvas (the page must be on screen). LAB.fps('frames' | 'puppet' | 'drawn', K).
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
          else if (!SHEETS.draw(ctx, f, g, { drawWith: A => { RIG.setRim(null, 1); RIG.drawFighter(ctx, f, g, secs[f.idx], A, {}); } }, secs[f.idx])) { RIG.setRim(null, 1); RIG.drawFighter(ctx, f, g, secs[f.idx], ASSETS, {}); }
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
    let tPuppet = 0, tPaint = 0, tDrawn = 0, n = 0;
    for (let i = 0; i < frames; i++) {
      RB.step(g, g.fighters.map((f, k) => (k % 2 && (i % 120) < 60 ? { r: 1 } : k % 3 === 0 && i % 90 === 10 ? { u: 1 } : {})));
      g.events.length = 0;
      g.fighters.forEach((f, k) => RIG.updateSecondary(secs[k], f));
      x.setTransform(1.25, 0, 0, 1.25, 960, 760); x.clearRect(-2000, -2000, 4000, 4000);
      for (const f of g.fighters) {
        let t0 = performance.now(); PUPPET.draw(x, f, g, secs[f.idx], { who: 'speed' + f.idx }); tPuppet += performance.now() - t0;
        t0 = performance.now(); PUPPET.draw(x, f, g, secs[f.idx], { who: 'speed' + f.idx }); tPaint += performance.now() - t0; // same tick again (fast screens)
        t0 = performance.now(); RIG.setRim(null, 1); RIG.drawFighter(x, f, g, secs[f.idx], ASSETS, {}); tDrawn += performance.now() - t0;
        n++;
      }
    }
    x.getImageData(0, 0, 1, 1); // wait for the drawing to finish
    return { puppetMsNewTick: +(tPuppet / n).toFixed(3), puppetMsSameTick: +(tPaint / n).toFixed(3), drawnMs: +(tDrawn / n).toFixed(3), fighters: 8, frames };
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

  // ------------------------------------------------------------------ start
  window.LAB = { trace, fit, still, gallery, strip: stripOf, saveStrips, showStrip, speed, fps, record, seek, step: simStep, render,
    get D() { return D; }, get J() { return J1; }, L, demo: () => { L.mode = 'demo'; } };
  info.textContent = 'loading Hsina…';
  ASSETS.load(() => ASSETS.need(['hsina'], () => {
    ui();
    SHEETS.load().then(t => { $('status').textContent = t; });
    newDemo(); L.mode = 'demo'; window.LAB.ready = true;
    if (/trace/.test(location.hash)) trace({});
    requestAnimationFrame(frame);
  }));
})();
