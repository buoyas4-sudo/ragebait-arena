/* Puppet lab (ours): grey Hsina as the POSE GUIDE (owner, 16 Dec 2026: "the final frames are painted drawings, played
 * as sprites like today, only many more of them"). This file makes the guide sheets an image tool repaints in his style,
 * in the friend's sheet format: one row of 6 full-body figures, facing right, feet on one ground line, white background,
 * 2170 x 725, even spacing, one scale and one foot spot in every cell, his drawings' big head (head A, not head B).
 *  - idle: 12 frames of one smooth loop (72 ticks, one frame every 6 ticks) = 2 sheets. The motion is grey Hsina's
 *    idle (breath, a light rushdown bounce, rolling fists, a small sway), with its periods made to close the loop:
 *    one breath and the sway per loop, two bounces.
 *  - jab (Ping Jab, hs_p1: 15 ticks, hits on 5-7): 6 frames sampled from grey Hsina's own jab clip: wind-up, two
 *    in-betweens (the second, the fastest, with a smear behind the fist), strike, two recovery.
 * TIMING says which fight tick shows which frame; sheets.js plays the painted frames with it.
 * Owner, 16 Dec: no hair physics; hair is part of the drawing (the grey hair springs are switched off here).
 */
(function (root) {
  'use strict';
  const PUPPET = root.PUPPET, R = PUPPET && PUPPET.RIGS.hsina;
  if (!R) return;
  const I = PUPPET.I, DEG = PUPPET.DEG, TAU = Math.PI * 2;
  const smooth = u => u * u * (3 - 2 * u);
  R.look.hair.forEach(h => { h.lim = 0; }); // hair is part of the drawing

  const SHEET = { w: 2170, h: 725, ground: 705, cells: 6, scale: 691 / 190 }; // his idle sheet: 691 px from hair to sole
  const LOOP = 72, PER = 6;
  const TIMING = {
    idle: { loopTicks: LOOP, ticksPerFrame: PER, frames: 12, sheets: ['idle-1', 'idle-2'] },
    // atk.t 0..14 -> frame: wind-up 0-2, in-between 3, smear 4, strike 5-8 (hits 5-7), recovery 9-11, settle 12-14
    jab: { move: 'hs_p1', frameOfTick: [0, 0, 0, 1, 2, 3, 3, 3, 3, 4, 4, 4, 5, 5, 5], frames: 6, sheets: ['jab'] },
  };
  // the jab: the clip time each frame is sampled at (the clip's own ticks; the snap is between 4 and 5)
  const JAB_AT = [2, 3.7, 4.5, 6, 10, 12.5], JAB_NAMES = ['wind-up', 'in-between', 'in-between with smear', 'strike', 'recovery', 'settle'];

  function idlePose(t) { // grey Hsina's idle (puppet.js sampleClip 'idle'), periods closed on a 72-tick loop
    const B = R.idle, P = Float64Array.from(R.get(B.pose)), u = (t % LOOP) / LOOP;
    const b = u < 0.4 ? smooth(u / 0.4) : 1 - smooth((u - 0.4) / 0.6), v = 2 * b - 1;
    P[I.br] += B.rise * v; P[I.chest] -= B.open * DEG * v; P[I.hip] += B.sway * DEG * Math.sin(TAU * t / LOOP);
    const w = TAU * t / (LOOP / 2), dip = 0.5 - 0.5 * Math.cos(w);
    P[I.py] += B.bounce * dip; P[I.head] -= 1.5 * DEG * dip;
    P[I.uaL] += B.roll * DEG * Math.sin(w); P[I.faL] -= B.roll * DEG * Math.cos(w); P[I.uaR] -= B.roll * DEG * Math.sin(w + 1);
    return P;
  }
  function jabPose(t) {
    const move = root.RB.MOVES.hsina.normals.p1, P = new Float64Array(PUPPET.NAMES.length);
    return PUPPET.sampleKeys(R.clips.hs_p1.keys, t, PUPPET.moveTimes(move), P, {});
  }
  const joints = P => PUPPET.solvePose('hsina', PUPPET.toTable(P), null);
  function frames(kind) { // [{ J, name, ticks, smear }]
    if (kind === 'idle') return Array.from({ length: 12 }, (_, i) => ({ J: joints(idlePose(i * PER)), name: 'breath ' + (i + 1) + ' of 12', ticks: [i * PER, i * PER + PER - 1] }));
    return JAB_AT.map((t, i) => {
      const ft = TIMING.jab.frameOfTick, a = ft.indexOf(i), b = ft.lastIndexOf(i);
      return { J: joints(jabPose(t)), name: JAB_NAMES[i], ticks: [a, b], smear: i === 2 ? joints(jabPose(2)) : null };
    });
  }
  // grey Hsina with his drawings' head (head A: the owner's head B was for the puppet's own art)
  function paint(x, J) {
    const D = R.dims, keep = { headR: D.headR, headC: D.headC, hairK: D.hairK };
    Object.assign(D, { headR: keep.headR / 0.9, headC: keep.headC / 0.9, hairK: 1 });
    const J2 = PUPPET.solvePose('hsina', PUPPET.toTable(J.P), null); // joints again with the bigger head
    try { PUPPET.paint(x, R, J2, { style: PUPPET.GREY }); } finally { Object.assign(D, keep); }
  }
  function smear(x, from, to) { // the fist's path between the last frame and this one, as one stretched grey shape
    x.save(); x.globalAlpha = 0.82; x.fillStyle = '#7c7b85'; x.strokeStyle = '#3e3d45'; x.lineWidth = 1; x.lineJoin = 'round';
    x.beginPath(); x.moveTo(from.elbL.x, from.elbL.y - 6); x.lineTo(from.hndL.x, from.hndL.y - 8); x.lineTo(to.hndL.x, to.hndL.y - 9);
    x.quadraticCurveTo(to.hndL.x + 9, to.hndL.y, to.hndL.x, to.hndL.y + 9); x.lineTo(to.elbL.x, to.elbL.y + 8); x.lineTo(from.elbL.x, from.elbL.y + 8); x.closePath();
    x.fill(); x.stroke();
    x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 1.2; // a few streaks along the swing
    for (const k of [-4, 0, 4]) { x.beginPath(); x.moveTo(from.hndL.x, from.hndL.y + k); x.lineTo(to.hndL.x - 6, to.hndL.y + k); x.stroke(); }
    x.restore();
  }
  function bounds(list) { // world box of all the frames (painted on a scratch canvas and measured)
    const c = document.createElement('canvas'); c.width = 1200; c.height = 1200;
    const x = c.getContext('2d', { willReadFrequently: true }), k = 4, ox = 600, oy = 1000;
    let x0 = 1e9, x1 = -1e9, y0 = 1e9;
    for (const fr of list) {
      x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, 1200, 1200); x.setTransform(k, 0, 0, k, ox, oy);
      paint(x, fr.J);
      if (fr.smear) smear(x, fr.smear, fr.J);
      const d = x.getImageData(0, 0, 1200, 1200).data;
      let top = 1e9, lo = 1e9, hi = -1;
      for (let py = 0; py < 1200; py += 2) for (let px = 0; px < 1200; px += 2) if (d[(py * 1200 + px) * 4 + 3] > 40) { if (py < top) top = py; if (px < lo) lo = px; if (px > hi) hi = px; }
      fr.worldH = +((oy - top) / k).toFixed(1); // hair top to the floor, world px (the player scales the painted frame to it)
      x0 = Math.min(x0, (lo - ox) / k); x1 = Math.max(x1, (hi - ox) / k); y0 = Math.min(y0, (top - oy) / k);
    }
    return { x0, x1, y0 };
  }
  // One sheet per 6 frames. Every cell: the same scale and the same foot spot, the figures centred as a group.
  function sheets(kind) {
    const list = frames(kind), bb = bounds(list), slot = SHEET.w / SHEET.cells, gap = 64; // room between figures: the slicer must see 6
    const scale = +Math.min(SHEET.scale, (slot - gap) / (bb.x1 - bb.x0), (SHEET.ground - 10) / -bb.y0).toFixed(4);
    const out = [];
    for (let s = 0; s < list.length / 6; s++) {
      const c = document.createElement('canvas'); c.width = SHEET.w; c.height = SHEET.h;
      const x = c.getContext('2d');
      x.fillStyle = '#fff'; x.fillRect(0, 0, SHEET.w, SHEET.h);
      for (let i = 0; i < 6; i++) {
        const fr = list[s * 6 + i];
        x.save(); x.translate(slot * i + slot / 2 - (bb.x0 + bb.x1) / 2 * scale, SHEET.ground); x.scale(scale, scale);
        paint(x, fr.J);
        if (fr.smear) smear(x, fr.smear, fr.J); // on top: the arm itself stretched along its swing
        x.restore();
      }
      out.push({ name: TIMING[kind].sheets[s], canvas: c });
    }
    return { kind, scale, frames: list.map((f, i) => ({ cell: i % 6, sheet: TIMING[kind].sheets[Math.floor(i / 6)], name: f.name, ticks: f.ticks, worldH: f.worldH })), sheets: out };
  }
  // Save the guide sheets and the timing (guide-hsina.json) into ~/IPTVORE/backups/ragebait-arena/frames-hsina/
  async function exportAll() {
    const post = async (name, body) => {
      let r = await fetch('/save/frames/' + name, { method: 'POST', body });
      if (r.status === 403) r = await fetch('/save/strips/' + name, { method: 'POST', body }); // an older serve.py: strips/
      return r.ok ? (r.url.includes('/frames/') ? 'frames-hsina/' : 'puppet-hsina/strips/') + name : 'FAILED ' + name;
    };
    const meta = { made: new Date().toISOString().slice(0, 10), sheet: SHEET, timing: TIMING, sets: {} }, saved = [];
    for (const kind of ['idle', 'jab']) {
      const r = sheets(kind);
      meta.sets[kind] = { scale: r.scale, frames: r.frames };
      for (const s of r.sheets) saved.push(await post('guide-' + s.name + '.png', await new Promise(res => s.canvas.toBlob(res, 'image/png'))));
    }
    saved.push(await post('guide-hsina.json', new Blob([JSON.stringify(meta, null, 1)], { type: 'application/json' })));
    root.GUIDE.meta = meta;
    return saved;
  }
  function meta() { // the timing and frame heights, worked out without saving anything
    const m = { sheet: SHEET, timing: TIMING, sets: {} };
    for (const kind of ['idle', 'jab']) { const list = frames(kind); bounds(list); m.sets[kind] = { frames: list.map((f, i) => ({ cell: i % 6, sheet: TIMING[kind].sheets[Math.floor(i / 6)], name: f.name, ticks: f.ticks, worldH: f.worldH })) }; }
    return m;
  }
  root.GUIDE = { SHEET, TIMING, idlePose, jabPose, frames, sheets, exportAll, meta, paint };
})(window);
