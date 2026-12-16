/* Hsina lab page (ours, never shipped): every painted sheet on the real fight simulation (js/core.js and js/roster.js,
 * only read). One button per move: the button plays that move with the game's own inputs, again and again, and
 * sheets.js picks the painted frame from the move's own ticks. Moves with no game state yet (guard, grab, grabbed,
 * taunt) and the victory play their frames on a clock. Buttons: quarter speed, pause, one tick, every frame, and
 * "Play a match" (the real game with the painted Hsina, play.html?frames).
 */
(function () {
  'use strict';
  const RB = window.RB, RIG = window.RIG, ASSETS = window.ASSETS, SH = window.SHEETS, MAP = window.FRAMES_MAP;
  const cv = document.getElementById('cv'), ctx = cv.getContext('2d');
  const W = 1280, H = 720, Z = 2.0, GY = 600, TAU = Math.PI * 2;
  const L = { quarter: false, paused: false, sc: null, g: null, t: 0, sec: [], log: [], cam: { x: 0, y: 0 }, clock: 0, rec: null };
  const FOE = 'kalimiro';

  // ------------------------------------------------------------------ the moves: game inputs, tick by tick
  // keys held on a tick: l r u d light heavy a1 a2 dodge (a press = held now, not on the tick before)
  const on = (from, to, keys) => t => (t >= from && t <= to ? keys : null);
  const tap = (at, keys) => on(at, at + 1, keys);
  const mix = (...fs) => t => Object.assign({}, ...fs.map(f => f(t) || {}));
  const jumpThen = (at, keys, len) => mix(on(4, 9, { u: 1 }), on(at, at + (len || 1), keys));
  const A = (group, name, o) => Object.assign({ group, name, len: 90 }, o);
  const SC = [
    A('Move', 'Stand (breathing, a warm-up every 4-8 s)', { len: 720 }),
    A('Move', 'Walk', { len: 130, p1: on(0, 200, { r: 1 }), walk: 2.8 }),
    A('Move', 'Run start, run, skid', { len: 120, p1: on(10, 70, { r: 1 }), x: -420 }),
    A('Move', 'Dash (double tap, hold, let go)', { len: 100, p1: mix(tap(4, { r: 1 }), on(10, 32, { r: 1 })), x: -420 }),
    A('Move', 'Turn', { len: 110, p1: mix(tap(10, { l: 1 }), tap(60, { r: 1 })) }),
    A('Move', 'Walk back (lab only)', { frames: 'walkback' }),
    A('Air', 'Jump', { len: 100, p1: on(4, 13, { u: 1 }) }),
    A('Air', 'Double jump', { len: 110, p1: mix(on(4, 8, { u: 1 }), on(26, 30, { u: 1 })) }),
    A('Air', 'Fast fall', { len: 90, p1: mix(on(4, 13, { u: 1 }), on(34, 80, { d: 1 })) }),
    A('Air', 'Wall: cling, slide, kick off', { len: 120, wall: true, p1: mix(on(0, 70, { r: 1 }), tap(72, { u: 1 })) }),
    A('Air', 'Dodge (roll)', { len: 60, p1: tap(8, { dodge: 1, r: 1 }) }),
    A('Air', 'Air dodge', { len: 90, p1: jumpThen(18, { dodge: 1, r: 1 }) }),
    A('Light (F)', 'Ping Jab', { len: 40, p1: tap(8, { light: 1 }), foe: 95 }),
    A('Light (F)', 'Jab, Lag Hook, Rage Uppercut', { len: 100, p1: mix(tap(8, { light: 1 }), tap(18, { light: 1 }), tap(32, { light: 1 })), foe: 95 }),
    A('Light (F)', 'Slipper Kick, Pajama Roundhouse', { len: 80, p1: mix(tap(8, { r: 1, light: 1 }), tap(20, { light: 1 })), foe: 95 }),
    A('Light (F)', 'Couch Sweep', { len: 50, p1: tap(8, { d: 1, light: 1 }), foe: 95 }),
    A('Light (F)', 'Air Spam', { len: 80, p1: jumpThen(16, { light: 1 }) }),
    A('Light (F)', 'Flying Slipper', { len: 80, p1: jumpThen(16, { r: 1, light: 1 }) }),
    A('Light (F)', 'Spike (down, in the air)', { len: 80, p1: jumpThen(16, { d: 1, light: 1 }) }),
    A('Heavy (G)', 'Uninstall Launcher', { len: 60, p1: tap(8, { heavy: 1 }), foe: 95 }),
    A('Heavy (G)', 'Rage Shove (tap)', { len: 70, p1: tap(8, { r: 1, heavy: 1 }), foe: 140 }),
    A('Heavy (G)', 'Rage Shove (held: charged)', { len: 110, p1: mix(tap(8, { r: 1, heavy: 1 }), on(9, 50, { heavy: 1 })), foe: 140 }),
    A('Heavy (G)', 'Trip Sweep', { len: 60, p1: tap(8, { d: 1, heavy: 1 }), foe: 110 }),
    A('Heavy (G)', 'Ground Pound', { len: 80, p1: jumpThen(18, { d: 1, heavy: 1 }) }),
    A('Special (H)', 'Controller Toss', { len: 60, p1: tap(8, { a1: 1 }), foe: 380 }),
    A('Special (H)', 'Rage Dash', { len: 70, p1: tap(8, { r: 1, a1: 1 }), foe: 300, x: -420 }),
    A('Special (H)', 'Pillow Pop', { len: 80, p1: tap(8, { u: 1, a1: 1 }) }),
    A('Power (N)', 'KEYBOARD SMASH', { len: 150, p1: tap(8, { a2: 1 }), foe: 120, meter: 200 }),
    A('Power (N)', 'MAX: RAGE QUIT SCREAM', { len: 170, p1: tap(8, { d: 1, a2: 1 }), foe: 300, meter: 200 }),
    A('Hit', 'Light hit (a jab)', { len: 50, foe: 75, p2: tap(10, { light: 1 }) }),
    A('Hit', 'Hard hit', { len: 70, foe: 75, damage: 60, p2: tap(10, { d: 1, light: 1 }) }),
    A('Hit', 'Knockout: launched, tumble, crash, getup', { len: 140, foe: 90, damage: 40, x: -100, p2: tap(10, { l: 1, heavy: 1 }) }),
    A('Lab only', 'Victory', { frames: 'victory' }),
    A('Lab only', 'Guard (no game move yet)', { frames: 'guard' }),
    A('Lab only', 'Grab (no game move yet)', { frames: 'grab' }),
    A('Lab only', 'Grabbed (no game move yet)', { frames: 'grabbed' }),
    A('Lab only', 'Taunt (no game move yet)', { frames: 'taunt' }),
  ];

  // ------------------------------------------------------------------ the simulation
  function start(sc) {
    L.sc = sc; L.t = 0; L.log = []; L.clock = 0;
    if (sc.frames) { L.g = null; return; }
    const g = RB.newGame({ chars: ['hsina', FOE], mode: 'duel', big: false });
    const [P1, P2] = g.fighters, place = (f, x, facing) => Object.assign(f, { x, y: 0, vx: 0, vy: 0, facing, grounded: true, state: 'idle', stateT: 0 });
    place(P1, sc.x != null ? sc.x : -200, 1);
    place(P2, sc.foe != null ? P1.x + sc.foe : 470, -1);
    if (sc.foe == null) P2.x = 470;
    if (sc.damage) P1.damage = sc.damage;
    if (sc.meter) P1.meter = sc.meter;
    if (sc.wall) Object.assign(P1, { x: RB.STAGE.floor.x1 - 24, y: 140, grounded: false, state: 'air', facing: 1 });
    const push = g.hitQueue.push; g.hitQueue.push = function (h) { L.log.push({ f: h.f, box: Object.assign({}, h.box) }); return push.call(this, h); };
    L.g = g; L.sec = [RIG.makeSecondary(), RIG.makeSecondary()];
    L.cam = { x: P1.x + 60, y: 0 };
  }
  function step() {
    const sc = L.sc;
    if (L.t >= sc.len) start(sc);
    L.t++; L.clock++;
    if (!L.g) return;
    const g = L.g, [P1, P2] = g.fighters, t = L.t;
    const i1 = Object.assign({}, sc.p1 ? sc.p1(t) || {} : {}), i2 = Object.assign({}, sc.p2 ? sc.p2(t) || {} : {});
    for (const k in i1) if (!i1[k]) delete i1[k];
    for (const k in i2) if (!i2[k]) delete i2[k];
    if (sc.walk && i1.r && P1.grounded) P1.vx = Math.max(0, sc.walk - P1.stats.groundAccel); // the game's walk: speed under 4.6
    if (sc.foe == null) { P2.x = 470; P2.vx = 0; }
    L.log.length = 0;
    RB.step(g, [i1, i2]);
    g.events.length = 0;
    RIG.updateSecondary(L.sec[0], P1); RIG.updateSecondary(L.sec[1], P2);
  }

  // ------------------------------------------------------------------ drawing
  function drawHsina(x, f, g, sec) { // the same path as the match plug (frames-plug.js): painted frame, or the game's own code
    RIG.setRim(null, 1);
    if (SH.draw(x, f, g, { drawWith: A_ => RIG.drawFighter(x, f, g, sec, A_, { calm: false }) }, sec)) return;
    RIG.drawFighter(x, f, g, sec, ASSETS, { calm: false });
  }
  function render() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const grd = ctx.createLinearGradient(0, 0, 0, H); grd.addColorStop(0, '#2b3442'); grd.addColorStop(1, '#4b4f5c');
    ctx.fillStyle = grd; ctx.fillRect(0, 0, W, H);
    const sc = L.sc, g = L.g;
    let note = '';
    ctx.save();
    if (g) {
      const [P1, P2] = g.fighters;
      const tx = P1.x + 60, ty = Math.min(0, P1.y) * 0.7;
      L.cam.x += (tx - L.cam.x) * 0.15; L.cam.y += (ty - L.cam.y) * 0.15;
      ctx.translate(W / 2, GY); ctx.scale(Z, Z); ctx.translate(-L.cam.x, -L.cam.y);
      floor(g);
      if (!P2.dead && sc.foe != null) { ctx.save(); ctx.globalAlpha = 0.5; RIG.setRim(null, 1); RIG.drawFighter(ctx, P2, g, L.sec[1], ASSETS, { calm: false }); ctx.restore(); }
      for (const e of g.entities) drawEntity(e);
      if (!P1.dead) { ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(P1.x, 2, 40, 7, 0, 0, TAU); ctx.fill(); drawHsina(ctx, P1, g, L.sec[0]); }
      if (L.boxes) for (const h of L.log) if (h.f === P1) { ctx.strokeStyle = '#ff3b3b'; ctx.lineWidth = 1; ctx.strokeRect(h.box.x, h.box.y, h.box.w, h.box.h); }
      const p = SH.last, a = P1.atk, mv = a && a.move, mp = p && MAP[p.kind];
      const hits = mv && ((mp && mp.hits) || mv.a);
      note = P1.state + (a ? ' · ' + mv.name + ' tick ' + a.t + ' of ' + mv.total + (hits ? ' (hits ' + hits[0] + '-' + hits[1] + ')' : '') : '') +
        (P1.state === 'hitstun' ? ' · knockback ' + (P1.launchSpeed || 0).toFixed(1) : '') +
        ' · ' + (p ? (p.game ? 'standing drawing + rig.js breathing' : p.kind + ' frame ' + (p.i + 1) + '/' + SH.sets[p.kind].frames.length) : "TODAY'S drawing (no painted frame for this)");
    } else if (sc && sc.frames) { // a set on a clock (no game move yet)
      const set = SH.sets[sc.frames];
      ctx.translate(W / 2, GY); ctx.scale(Z, Z); ctx.translate(-60, 0);
      floorAt(-60);
      if (set) {
        const every = set.map.every || 8, i = Math.floor(L.clock / every) % set.frames.length, fr = set.frames[i];
        ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(0, 2, 40, 7, 0, 0, TAU); ctx.fill();
        ctx.drawImage(fr.img, -fr.ax * fr.sc, -fr.ay * fr.sc, fr.img.width * fr.sc, fr.img.height * fr.sc);
        note = sc.frames + ' frame ' + (i + 1) + '/' + set.frames.length + ' · ' + every + ' ticks a frame · ' + set.map.state;
      } else note = sc.frames + ': not loaded';
    }
    ctx.restore();
    ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(0, 0, W, 44);
    ctx.fillStyle = '#ffd36b'; ctx.font = 'bold 22px system-ui,sans-serif'; ctx.fillText((sc ? sc.name : '') + (L.quarter ? '   ·   quarter speed' : ''), 16, 30);
    ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(0, H - 40, W, 40);
    ctx.fillStyle = '#fff'; ctx.font = '17px system-ui,sans-serif'; ctx.fillText(note, 16, H - 14);
    if (L.paused) { ctx.fillStyle = '#ffd36b'; ctx.fillText('PAUSED', W - 90, 30); }
    if (L.rec) { ctx.fillStyle = '#f33'; ctx.beginPath(); ctx.arc(W - 22, 22, 8, 0, TAU); ctx.fill(); }
  }
  function floorAt(cx) {
    ctx.fillStyle = '#23252d'; ctx.fillRect(cx - 700, 0, 1400, 300);
    ctx.fillStyle = '#5d6170'; for (let m = Math.floor((cx - 700) / 80) * 80; m < cx + 700; m += 80) ctx.fillRect(m, 0, 3, 8);
  }
  function floor() {
    const F = RB.STAGE.floor;
    ctx.fillStyle = '#23252d'; ctx.fillRect(F.x1, 0, F.x2 - F.x1, 400);
    ctx.fillStyle = '#5d6170'; for (let m = Math.ceil(F.x1 / 80) * 80; m < F.x2; m += 80) ctx.fillRect(m, 0, 3, 8);
  }
  function drawEntity(e) { // the controller, keycaps and the scream: plain shapes (the game draws them with its own art)
    ctx.save(); ctx.translate(e.x, e.y);
    if (e.kind === 'scream') { ctx.fillStyle = 'rgba(182,255,90,.25)'; const x0 = e.dir > 0 ? 0 : -e.len; ctx.fillRect(x0, -e.hgt / 2, e.len, e.hgt); }
    else { ctx.rotate(e.rot || 0); ctx.fillStyle = e.kind === 'controller' ? '#2b2d33' : '#b6ff5a'; ctx.fillRect(-(e.w || 20) / 2, -(e.h || 20) / 2, e.w || 20, e.h || 20); }
    ctx.restore();
  }

  // ------------------------------------------------------------------ every frame, sheet by sheet
  function gallery() {
    const gc = document.getElementById('gal'), gx = gc.getContext('2d'), sets = Object.entries(SH.sets);
    const rowH = 92, k = 0.36, w0 = 170;
    gc.width = 1280; gc.height = sets.length * rowH + 20; gc.hidden = false;
    gx.fillStyle = '#16181e'; gx.fillRect(0, 0, gc.width, gc.height);
    sets.forEach(([kind, set], r) => {
      const y = r * rowH + rowH - 12;
      gx.fillStyle = set.map.play === false ? '#ff9a7a' : '#ffd36b'; gx.font = 'bold 13px system-ui,sans-serif'; gx.fillText(kind, 10, y - 40);
      gx.fillStyle = '#8f96a8'; gx.font = '11px system-ui,sans-serif'; gx.fillText(String(set.map.state || '').slice(0, 30), 10, y - 24);
      gx.strokeStyle = '#3a3f4c'; gx.beginPath(); gx.moveTo(w0, y); gx.lineTo(1270, y); gx.stroke();
      const step = Math.min(90, (1270 - w0) / set.frames.length);
      set.frames.forEach((fr, i) => {
        const s = fr.sc * k, cx = w0 + step * (i + 0.5);
        gx.drawImage(fr.img, cx - fr.ax * s, y - fr.ay * s, fr.img.width * s, fr.img.height * s);
      });
    });
    gc.scrollIntoView({ behavior: 'smooth' });
  }

  // ------------------------------------------------------------------ strips (console: HLAB.strips(['Jump', 'Dash'], [3, 3], 9, 0.85))
  // one row per move: the fighter every N ticks, side by side on one floor line, with the frame on screen under each
  function strips(names, every, cols, k, starts) {
    const gc = document.getElementById('gal'), gx = gc.getContext('2d'), rowH = Math.round(260 * k);
    gc.width = 1280; gc.height = names.length * rowH; gc.hidden = false; gx.fillStyle = '#2f3542'; gx.fillRect(0, 0, gc.width, gc.height);
    names.forEach((nm, r) => {
      const sc = SC.find(s => s.name.startsWith(nm)); start(sc); const base = r * rowH + rowH - 22;
      for (let j = 0; j < (starts ? starts[r] : 0); j++) step();
      gx.fillStyle = '#ffd36b'; gx.font = 'bold 14px sans-serif'; gx.fillText(nm, 6, r * rowH + 16);
      gx.fillStyle = '#5d6170'; gx.fillRect(0, base, 1280, 2);
      for (let c = 0; c < cols; c++) {
        for (let j = 0; j < (typeof every === 'number' ? every : every[r]); j++) { step(); SH.pick(L.g.fighters[0], L.g, L.sec[0]); }
        const P1 = L.g.fighters[0];
        gx.save(); gx.translate(70 + c * (1220 / cols), base); gx.scale(k, k); gx.translate(-P1.x, 0);
        drawHsina(gx, P1, L.g, L.sec[0]);
        gx.restore();
        const p = SH.last; gx.fillStyle = '#ccc'; gx.font = '11px sans-serif';
        gx.fillText((p ? (p.game ? 'stand' : p.kind + (p.i + 1)) : 'today') + ' t' + L.t, 40 + c * (1220 / cols), base + 15);
      }
    });
    window.scrollTo(0, gc.offsetTop);
  }

  // ------------------------------------------------------------------ a clip of the lab (the match clip: play.html)
  async function record(name, list, ticks) {
    if (L.rec) return;
    const stream = cv.captureStream(60), chunks = [];
    const rec = new MediaRecorder(stream, { mimeType: MediaRecorder.isTypeSupported('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9' : 'video/webm', videoBitsPerSecond: 6e6 });
    rec.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
    L.rec = rec; rec.start(500);
    for (const sc of list) { start(sc); await new Promise(res => { const end = L.clock + (ticks || sc.len); const chk = () => (L.clock >= end ? res() : setTimeout(chk, 30)); chk(); }); }
    const done = new Promise(res => { rec.onstop = res; }); rec.stop(); await done; L.rec = null;
    const ok = (await fetch('/save/clips/' + name, { method: 'POST', body: new Blob(chunks, { type: 'video/webm' }) })).ok;
    return { ok, name };
  }

  // ------------------------------------------------------------------ main loop: one fight tick per 1/60 s (x4 slower at quarter speed)
  let acc = 0, last = 0;
  function frame(ts) {
    const dt = Math.min(100, ts - (last || ts)); last = ts;
    if (L.sc && !L.paused) {
      acc += dt; const ms = 1000 / 60 * (L.quarter ? 4 : 1); let n = 0;
      while (acc >= ms && n < 4) { acc -= ms; step(); n++; }
      if (n === 4) acc = 0;
    } else acc = 0;
    if (L.sc) render();
    requestAnimationFrame(frame);
  }
  const $ = id => document.getElementById(id);
  function ui() {
    const groups = {}, box = $('moves');
    SC.forEach((sc, i) => {
      if (!groups[sc.group]) { const d = document.createElement('div'); d.className = 'grp'; d.innerHTML = '<span>' + sc.group + '</span>'; box.appendChild(d); groups[sc.group] = d; }
      const b = document.createElement('button'); b.type = 'button'; b.textContent = sc.name.replace(/ \([^)]*\)$/, ''); b.title = sc.name;
      b.onclick = () => { document.querySelectorAll('#moves button').forEach(x => x.classList.remove('sel')); b.classList.add('sel'); start(sc); $('gal').hidden = true; };
      groups[sc.group].appendChild(b);
    });
    $('b-quarter').onclick = e => { L.quarter = !L.quarter; e.target.textContent = L.quarter ? 'Speed: quarter' : 'Speed: game'; };
    $('b-pause').onclick = e => { L.paused = !L.paused; e.target.textContent = L.paused ? 'Play' : 'Pause'; };
    $('b-tick').onclick = () => { L.paused = true; $('b-pause').textContent = 'Play'; step(); render(); };
    $('b-new').onclick = e => { SH.on = !SH.on; e.target.textContent = SH.on ? 'Painted frames: on' : 'Painted frames: off (today)'; };
    $('b-gallery').onclick = gallery;
    $('b-match').onclick = () => { location.href = 'puppetlab/play.html?frames'; };
  }
  window.HLAB = { L, SC, start, step, render, gallery, record, strips };
  $('status').textContent = 'loading Hsina…';
  ASSETS.load(() => ASSETS.need(['hsina', FOE], () => {
    ui();
    SH.load().then(t => { $('status').textContent = 'Painted frames: ' + t + (SH.issues.length ? ' · ' + SH.issues.join(' · ') : ''); start(SC[0]); document.querySelector('#moves button').classList.add('sel'); window.HLAB.ready = true; });
    requestAnimationFrame(frame);
  }));
})();
