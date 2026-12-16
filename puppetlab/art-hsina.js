/* Puppet lab (ours), step 2: Hsina's puppet in art.
 *  - Lifted from his own drawings (read only, cut by outline polygons when the lab loads; no picture is saved):
 *    the head with the hair at the size the owner picked (head B, through headfix.js), the fists (from the side and
 *    from the front) and the slide with its sock from idle drawing 0, the pointing hand from idle drawing 5, the open
 *    hand from hurt drawing 1 (its warmer skin matched to the idle sheet).
 *  - Drawn here in code, with his colours, outline weight and shading sampled from idle drawing 0: the puffer jacket
 *    (chest from 3 sides, ribbed collar and hem, puffed sleeves with ribbed cuffs), the white tee, and the black,
 *    grey and white plaid pyjama trousers (thighs, shins with bunched cuffs, hips).
 *  - The hair still swings: the lifted head is drawn in thin rows above the brows, each row pushed by the hair springs
 *    (more toward the top), so the curls whip after the head while the face stays still.
 * Sheet px -> world px: idle drawing 0 is 691 sheet px from the hair top to the sole and 190 world px tall.
 */
(function (root) {
  'use strict';
  const PUPPET = root.PUPPET, HF = root.HEADFIX;
  if (!PUPPET || !HF || !PUPPET.RIGS.hsina) return;
  const PI = Math.PI, DEG = PI / 180, I = PUPPET.I;
  const S = 190 / 691, OX = 163, OY = 705; // world = (sheet - origin) * S; the origin is between his feet on the floor
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

  // ------------------------------------------------------------------ his colours (sampled on idle drawing 0)
  const C = {
    ink: '#0a080c', line: 1.2, fine: 0.42,
    navy: ['#16141d', '#211e2a', '#2c2938', '#3a3749', '#4f4c5f', '#6b687a'], // seam .. highlight
    tee: ['#faf4f2', '#e2dadb', '#b7afb5'],
    plaid: { ground: '#120e0f', band: '#6d6264', bandDark: '#3e3637', thin: '#4d4446', white: '#e9e1df' },
    far: 'rgba(14,10,26,0.20)',  // the far arm and leg are darker, as the game does for Ramo
  };

  // ------------------------------------------------------------------ the plaid, as a tile (6 px per world px)
  const TILE_K = 6, PERIOD = 8.4; // world px between the plaid's crossings (26 sheet px)
  function plaidTile() {
    const n = Math.round(PERIOD * TILE_K), c = document.createElement('canvas'); c.width = c.height = n;
    const x = c.getContext('2d'), Pl = C.plaid, u = TILE_K;
    x.fillStyle = Pl.ground; x.fillRect(0, 0, n, n);
    const band = (o, w, col, vert, a) => { x.globalAlpha = a; x.fillStyle = col; if (vert) x.fillRect(o, 0, w, n); else x.fillRect(0, o, n, w); x.globalAlpha = 1; };
    // a thin dark-grey line half way, then the main double band: two grey stripes with a black thread between
    for (const vert of [true, false]) {
      band(n * 0.5, 0.35 * u, Pl.thin, vert, 0.9);
      band(0, 1.25 * u, Pl.band, vert, 0.92);
      band(1.6 * u, 1.25 * u, Pl.band, vert, 0.92);
    }
    // where two grey stripes cross, the white checks
    x.fillStyle = Pl.white;
    for (const a of [0, 1.6 * u]) for (const b of [0, 1.6 * u]) x.fillRect(a, b, 1.25 * u, 1.25 * u);
    return c;
  }

  // ------------------------------------------------------------------ parts lifted from his drawings
  // poly: the part's outline on the sheet; c: the point that sits on the joint; rest: the bone's angle (degrees, puppet
  // convention: 0 up, 90 forward) the part has in the drawing; k: extra scale.
  const LIFT = {
    fistFront: { sheet: 'sheet_idle', c: [280, 352], rest: -19.4,
      poly: [[248.5, 335.8], [262.3, 327.5], [292.5, 323.4], [304.9, 338.5], [307.6, 355], [303.5, 371.5], [296.6, 381.1], [276, 383.9], [265, 378.4], [258.1, 359.1], [249.9, 350.9]] },
    fistSide: { sheet: 'sheet_idle', c: [155, 357], rest: 77.1,
      poly: [[125.3, 327.5], [163.3, 323.4], [182.5, 341.3], [183.9, 359.1], [174.3, 368.8], [166, 382.5], [150.9, 389.4], [127.5, 385.3], [119.3, 366], [120.6, 341.3]] },
    point: { sheet: 'sheet_idle', c: [2062, 268], rest: 90,
      poly: [[2028, 252], [2044, 247], [2056, 237], [2074, 228], [2096, 224], [2132, 224], [2140, 232], [2135, 245], [2120, 248], [2102, 250], [2106, 257], [2110, 265], [2108, 273], [2102, 281], [2094, 286], [2083, 290], [2069, 293.5], [2054, 293.5], [2040, 288], [2029, 281], [2027, 265]] },
    open: { sheet: 'sheet_hurt', c: [680, 192], rest: 40, k: 0.85, tone: true,
      poly: [[629.7, 179.8], [633.3, 174.9], [646.8, 173.7], [651.7, 176.1], [660.2, 151.7], [663.9, 127.2], [670, 122.3], [679.8, 124.8], [681, 139.4], [678.6, 159], [698.1, 141.9], [706.7, 134.6], [714, 135.8], [715.2, 144.3], [700.6, 166.3], [722.6, 159], [729.9, 160.2], [732.4, 166.3], [722.6, 173.7], [707.9, 181], [725, 187.1], [732.4, 189.6], [731.1, 198.1], [717.7, 199.4], [705.5, 199.4], [695.7, 212.8], [685.9, 222.6], [671.2, 225], [651.7, 212.8], [646.8, 203], [634.6, 195.7], [628.4, 188.3]] },
    foot: { sheet: 'sheet_idle', c: [245.2, 657.7], rest: 90,
      poly: [[205.9, 646.5], [208.3, 668.5], [199.8, 669.7], [197.3, 678.2], [199.8, 689.2], [219.3, 694.1], [263.3, 696.6], [319.6, 696.6], [325.7, 683.1], [322, 673.3], [317.1, 661.1], [302.5, 652.6], [287.8, 641.6], [270.7, 641.6], [238.9, 645.2]] },
  };
  const ART = { ready: false, parts: {}, tile: null, head: null };

  function cut(img, L) {
    const xs = L.poly.map(p => p[0]), ys = L.poly.map(p => p[1]);
    const x0 = Math.floor(Math.min(...xs)) - 2, y0 = Math.floor(Math.min(...ys)) - 2;
    const w = Math.ceil(Math.max(...xs)) + 2 - x0, h = Math.ceil(Math.max(...ys)) + 2 - y0;
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const x = cv.getContext('2d');
    x.beginPath(); L.poly.forEach(([px, py], i) => (i ? x.lineTo(px - x0, py - y0) : x.moveTo(px - x0, py - y0))); x.closePath(); x.clip();
    x.drawImage(img, -x0, -y0);
    if (L.tone) { // the hurt sheet's skin is warmer and darker: bring it to the idle sheet's skin
      const d = x.getImageData(0, 0, w, h), a = d.data;
      for (let i = 0; i < a.length; i += 4) if (a[i + 3] && a[i] > 90 && a[i] > a[i + 2] + 40) {
        a[i] = Math.min(255, a[i] * 1.08); a[i + 1] = Math.min(255, a[i + 1] * 1.12 + 8); a[i + 2] = Math.min(255, a[i + 2] * 1.1 + 10);
      }
      x.putImageData(d, 0, 0);
    }
    return { cv, far: darken(cv), ox: L.c[0] - x0, oy: L.c[1] - y0, rest: L.rest * DEG, k: L.k || 1 };
  }
  function darken(cv) {
    const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height;
    const x = c.getContext('2d'); x.drawImage(cv, 0, 0);
    x.globalCompositeOperation = 'source-atop'; x.fillStyle = C.far; x.fillRect(0, 0, c.width, c.height);
    return c;
  }
  function place(x, part, j, a, far, k) { // a lifted part on joint j, turned to bone angle a
    x.save(); x.translate(j.x, j.y); x.rotate(a - part.rest);
    const s = S * part.k * (k || 1); x.scale(s, s);
    x.drawImage(far ? part.far : part.cv, -part.ox, -part.oy);
    x.restore();
  }

  // the head: lifted at the picked size; rows above the brows are pushed by the hair springs
  function buildHead(img) {
    const L = HF.LANDMARKS.idle0, V = HF.VERSIONS[HF.PICK], out = HF.fix(img, L, V), hc = out.head;
    const d = hc.getContext('2d').getImageData(0, 0, hc.width, hc.height).data;
    let x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1;
    for (let y = 0; y < hc.height; y++) for (let x = 0; x < hc.width; x++) if (d[(y * hc.width + x) * 4 + 3] > 8) {
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
    const cv = document.createElement('canvas'); cv.width = x1 - x0 + 3; cv.height = y1 - y0 + 3;
    cv.getContext('2d').drawImage(hc, -x0 + 1, -y0 + 1);
    const J = PUPPET.solvePose('hsina', {}, 'guard'); // the guard is traced on this drawing: its head pivot is here
    const ax = OX + J.headP.x / S - x0 + 1, ay = OY + J.headP.y / S - y0 + 1;
    const k = V.head, pv = L.pivot[1], brow = pv - (pv - L.browTop) * k - y0 + 1; // brows on the cut picture
    return { cv, far: darken(cv), ox: ax, oy: ay, rest: J.a.head, k: 1, brow, top: 1, n: out.n };
  }
  function paintHead(x, D, J) {
    const H = ART.head, a = J.a.head;
    const t0 = PUPPET.inHead(J.hair[0], a), t1 = PUPPET.inHead(J.hair[1], a);
    const sx = (t0.x * 0.6 + t1.x * 0.5) / S, sy = (t0.y * 0.5 + t1.y * 0.4) / S; // spring push, sheet px
    x.save(); x.translate(J.headP.x, J.headP.y); x.rotate(a - H.rest); x.scale(S, S); x.translate(-H.ox, -H.oy);
    const rows = 16, h = H.brow - H.top, w = H.cv.width;
    x.drawImage(H.cv, 0, H.brow, w, H.cv.height - H.brow, 0, H.brow, w, H.cv.height - H.brow); // the face: still
    for (let i = 0; i < rows; i++) {
      const ya = H.top + (h * i) / rows, yb = H.top + (h * (i + 1)) / rows, m = (H.brow - (ya + yb) / 2) / h; // 0 brows, 1 top
      const wgt = m * m * (3 - 2 * m);
      x.drawImage(H.cv, 0, ya, w, yb - ya + 0.6, sx * wgt, ya + sy * wgt, w, yb - ya + 0.6);
    }
    if (J.blink > 0.2) { // a blink, drawn: the lids close over both eyes
      x.fillStyle = '#e99a6c'; x.strokeStyle = C.ink; x.lineWidth = 2.4;
      for (const [ex, ey, rx] of ART.eyes) {
        x.beginPath(); x.ellipse(ex, ey, rx, 7.5 * J.blink, 0, PI, 2 * PI); x.lineTo(ex + rx, ey); x.fill();
        x.beginPath(); x.moveTo(ex - rx, ey - 7.5 * J.blink + 7.5 * J.blink); x.quadraticCurveTo(ex, ey + 2.5 * J.blink, ex + rx, ey); x.stroke();
      }
    }
    x.restore();
  }

  // ------------------------------------------------------------------ helpers for the parts drawn in code
  function inBone(x, a, b, fn) { // local frame: origin a, +x toward b; fn(len)
    const ang = Math.atan2(b.y - a.y, b.x - a.x), len = Math.hypot(b.x - a.x, b.y - a.y);
    x.save(); x.translate(a.x, a.y); x.rotate(ang);
    fn(len, ang);
    x.restore();
  }
  function lightSide(ang) { return Math.cos(ang) >= 0 ? -1 : 1; } // which local side (-y or +y) faces up, toward the light
  function cylShade(x, r, side, dark, lite) { // shading across a limb, in its local frame (y from -r to r)
    const g = x.createLinearGradient(0, -r * side, 0, r * side);
    g.addColorStop(0, `rgba(255,255,255,${lite})`); g.addColorStop(0.35, 'rgba(255,255,255,0)');
    g.addColorStop(0.62, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${dark})`);
    x.fillStyle = g; x.fill();
  }
  const rnd = (n, s) => { const r = Math.sin(n * 127.1 + s * 311.7) * 43758.5453; return r - Math.floor(r); };
  function creases(x, seed, n, x0, x1, y0, y1, len, tilt) {
    for (let i = 0; i < n; i++) {
      const px = x0 + (x1 - x0) * rnd(i, seed), py = y0 + (y1 - y0) * rnd(i, seed + 1), l = len * (0.6 + 0.8 * rnd(i, seed + 2));
      const a = (tilt || 0) + (rnd(i, seed + 3) - 0.5) * 1.1, bend = (rnd(i, seed + 4) - 0.5) * l * 0.7;
      const ca = Math.cos(a), sa = Math.sin(a), ex = px + ca * l, ey = py + sa * l, mx = (px + ex) / 2 - sa * bend, my = (py + ey) / 2 + ca * bend;
      x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(mx, my, ex, ey);
      x.lineWidth = 0.55; x.strokeStyle = 'rgba(6,4,10,0.6)'; x.stroke();
      x.beginPath(); x.moveTo(px - sa * 0.7, py + ca * 0.7); x.quadraticCurveTo(mx - sa * 0.7, my + ca * 0.7, ex - sa * 0.7, ey + ca * 0.7);
      x.lineWidth = 0.6; x.strokeStyle = 'rgba(140,136,168,0.22)'; x.stroke();
    }
  }
  function outline(x, w) { x.lineWidth = w || C.line; x.strokeStyle = C.ink; x.stroke(); }
  // a puffed sleeve segment: round ends, the sides swell between the quilting seams
  function sleevePath(x, len, r0, r1, puffs, amp, from, to) {
    from = from || 0; to = to == null ? len : to;
    const N = 18, rr = t => r0 + (r1 - r0) * t, bump = t => amp * Math.pow(Math.sin(PI * ((t * puffs) % 1)), 0.7);
    x.beginPath();
    for (let i = 0; i <= N; i++) { const t = i / N, X = from + (to - from) * t, r = rr(X / len) + bump(t); i ? x.lineTo(X, -r) : x.moveTo(X, -r); }
    x.arc(to, 0, rr(to / len), -PI / 2, PI / 2);
    for (let i = N; i >= 0; i--) { const t = i / N, X = from + (to - from) * t, r = rr(X / len) + bump(t); x.lineTo(X, r); }
    x.arc(from, 0, rr(from / len), PI / 2, PI * 1.5);
    x.closePath();
  }

  // ------------------------------------------------------------------ arms: puffer sleeves
  function paintUpperArm(x, D, J, s, far) {
    inBone(x, J['sho' + s], J['elb' + s], (len, ang) => {
      const side = lightSide(ang), r0 = D.upperR0 + 2, r1 = D.upperR1 + 1;
      sleevePath(x, len, r0, r1, 2, 1.1);
      x.fillStyle = C.navy[2]; x.fill();
      x.save(); x.clip();
      cylShade(x, r0 + 2, side, 0.55, 0.16);
      seamAcross(x, len * 0.5, r0, side);
      highlight(x, len * 0.25, r0, side); highlight(x, len * 0.74, r1, side);
      creases(x, s === 'L' ? 11 : 12, 6, 1, len - 1, -r0 * 0.8, r0 * 0.8, 3.2, 1.3);
      x.restore();
      if (far) { sleevePath(x, len, r0, r1, 2, 1.1); x.fillStyle = C.far; x.fill(); }
      sleevePath(x, len, r0, r1, 2, 1.1); outline(x);
    });
  }
  function seamAcross(x, X, r, side) { // a quilting seam across a sleeve, with its shadow
    x.beginPath(); x.moveTo(X - 0.6, -r - 2); x.quadraticCurveTo(X + 1.4, 0, X - 0.6, r + 2);
    x.lineWidth = C.fine * 1.6; x.strokeStyle = C.navy[0]; x.stroke();
    x.beginPath(); x.moveTo(X + 0.6, -r - 2); x.quadraticCurveTo(X + 2.6, 0, X + 0.6, r + 2);
    x.lineWidth = 1.6; x.strokeStyle = 'rgba(8,6,12,0.35)'; x.stroke();
  }
  function highlight(x, X, r, side) { // the shine on a puff, on the side toward the light
    x.beginPath(); x.ellipse(X, -side * r * 0.42, r * 0.8, r * 0.3, 0, 0, 2 * PI);
    x.fillStyle = 'rgba(120,116,146,0.16)'; x.fill();
    x.beginPath(); x.ellipse(X - 0.5, -side * r * 0.5, r * 0.45, r * 0.1, 0, 0, 2 * PI);
    x.fillStyle = 'rgba(160,156,190,0.14)'; x.fill();
  }
  function paintForearm(x, D, J, s, far) {
    inBone(x, J['elb' + s], J['hnd' + s], (len, ang) => {
      const side = lightSide(ang), r0 = D.foreR0 + 1.6, r1 = D.foreR1 + 0.6, cuff = Math.max(len - 7.5, len * 0.55);
      sleevePath(x, len, r0, r1 + 0.5, 1, 1.0, 0, cuff);
      x.fillStyle = C.navy[2]; x.fill();
      x.save(); x.clip(); cylShade(x, r0 + 2, side, 0.55, 0.16); highlight(x, cuff * 0.5, r0, side); creases(x, s === 'L' ? 21 : 22, 4, 0.5, cuff, -r0 * 0.8, r0 * 0.8, 2.8, 1.4); x.restore();
      // the ribbed cuff: a slightly narrower band, ribs along the arm
      const cr = r1 - 0.3;
      x.beginPath(); x.rect(cuff - 1.5, -cr, len - cuff + 1.5, cr * 2);
      x.fillStyle = C.navy[1]; x.fill();
      x.save(); x.clip();
      x.lineWidth = 0.35; x.strokeStyle = 'rgba(90,86,110,0.55)';
      for (let yy = -cr + 1; yy < cr; yy += 1.5) { x.beginPath(); x.moveTo(cuff - 1, yy); x.lineTo(len, yy); x.stroke(); }
      cylShade(x, cr, side, 0.5, 0.08);
      x.restore();
      if (far) { sleevePath(x, len, r0, r1 + 0.5, 1, 1.0, 0, cuff); x.fillStyle = C.far; x.fill(); x.beginPath(); x.rect(cuff - 1.5, -cr, len - cuff + 1.5, cr * 2); x.fill(); }
      x.beginPath(); x.rect(cuff - 1.5, -cr, len - cuff + 1.5, cr * 2); outline(x, C.line * 0.85);
      sleevePath(x, len, r0, r1 + 0.5, 1, 1.0, 0, cuff); outline(x);
    });
  }
  function paintHand(x, D, J, s, far) {
    const kind = Math.round(J.P[I['h' + s]]), h = J['hnd' + s], a = J.a['hd' + s];
    const part = kind === 1 ? ART.parts.fistFront : kind === 2 ? ART.parts.open : kind === 3 ? ART.parts.point : ART.parts.fistSide;
    place(x, part, h, a, far, kind === 1 ? 1.06 : 1);
  }

  // ------------------------------------------------------------------ legs: plaid pyjama trousers, slides
  function plaidFill(x, len) { // fill the current path with the plaid, its lines along the bone
    const pat = x.createPattern(ART.tile, 'repeat');
    pat.setTransform(new DOMMatrix().translate(len * 0.13, 1.3).scale(1 / TILE_K));
    x.fillStyle = pat; x.fill();
  }
  function legPath(x, len, r0, r1, end) { // baggy: round at the top, a bunched, slightly flared cuff at the bottom
    x.beginPath();
    x.moveTo(0, -r0);
    x.bezierCurveTo(len * 0.35, -r0 - 0.8, len * 0.7, -r1 - 0.2, end, -r1 - (end < len ? 1.6 : 0));
    if (end < len) { // the cuff: a wavy bottom edge
      x.quadraticCurveTo(end + 2.2, -r1 * 0.5, end + 0.8, 0); x.quadraticCurveTo(end + 2.4, r1 * 0.55, end, r1 + 1.6);
    } else x.arc(end, 0, r1, -PI / 2, PI / 2);
    x.bezierCurveTo(len * 0.7, r1 + 0.2, len * 0.35, r0 + 0.8, 0, r0);
    x.arc(0, 0, r0, PI / 2, PI * 1.5);
    x.closePath();
  }
  function folds(x, list) { // creases: a dark line with a light edge beside it
    for (const [ax, ay, cx, cy, bx, by] of list) {
      x.beginPath(); x.moveTo(ax, ay); x.quadraticCurveTo(cx, cy, bx, by);
      x.lineWidth = 0.9; x.strokeStyle = 'rgba(0,0,0,0.55)'; x.stroke();
      x.beginPath(); x.moveTo(ax + 0.7, ay + 0.6); x.quadraticCurveTo(cx + 0.7, cy + 0.6, bx + 0.7, by + 0.6);
      x.lineWidth = 0.45; x.strokeStyle = 'rgba(255,255,255,0.18)'; x.stroke();
    }
  }
  function paintHips(x, D, J) {
    const hs = Math.abs(D.hipW * Math.cos(PI / 4 + J.P[I.htw])) + 9;
    x.save(); x.translate(J.pel.x, J.pel.y); x.rotate(J.a.hip);
    PUPPET.blobPath(x, [[-hs, -D.hip - 1], [hs, -D.hip - 1], [hs + 1, 3], [hs - 1, 9], [-hs + 1, 9], [-hs - 1, 3]]);
    plaidFill(x, 20);
    x.save(); x.clip(); x.fillStyle = 'rgba(0,0,0,0.35)'; x.fillRect(-hs - 2, -D.hip - 2, hs * 2 + 4, 5); x.restore();
    outline(x);
    x.restore();
  }

  // ------------------------------------------------------------------ the jacket's body, from 3 sides
  function chestPts(D, J) {
    const L = D.chest + J.P[I.br], cv = PUPPET.chestView(J.P[I.tw]), Cc = PUPPET.CHEST[cv.i];
    const pt = ([u, v]) => [u * cv.wf, v === -1 ? D.jacket : -v * L];
    return { L, cv, Cc, pt };
  }
  function paintChest(x, D, J) {
    const { L, cv, Cc, pt } = chestPts(D, J), wf = cv.wf, out = Cc.out.map(pt);
    x.save(); x.translate(J.waist.x, J.waist.y); x.rotate(J.a.chest);
    // the back of the collar, behind the neck
    const nb = -L;
    x.beginPath(); x.moveTo(-15 * wf, nb + 3); x.quadraticCurveTo(-13 * wf, nb - 7, 2 * wf, nb - 7.5); x.quadraticCurveTo(14 * wf, nb - 6, 16 * wf, nb + 2); x.closePath();
    x.fillStyle = C.navy[1]; x.fill(); outline(x);
    // body
    PUPPET.blobPath(x, out); x.fillStyle = C.navy[2]; x.fill();
    x.save(); x.clip();
    const g = x.createLinearGradient(-25 * wf, 0, 25 * wf, 0); // light from the front, the back side in shadow
    g.addColorStop(0, 'rgba(0,0,0,0.45)'); g.addColorStop(0.45, 'rgba(0,0,0,0.05)'); g.addColorStop(1, 'rgba(0,0,0,0.25)');
    x.fillStyle = g; x.fillRect(-30, -L - 10, 60, L + 30);
    // quilting: puffs between seams, each shining on its upper half
    const seams = [0.08, 0.36, 0.64, 0.9];
    for (let i = 0; i < seams.length - 1; i++) {
      const v0 = seams[i] * L, v1 = seams[i + 1] * L, mid = (v0 + v1) / 2;
      x.beginPath(); x.ellipse(-4 * wf, -mid - 1.2, 18 * wf, (v1 - v0) * 0.3, 0, 0, 2 * PI);
      x.fillStyle = 'rgba(120,116,146,0.14)'; x.fill();
      x.beginPath(); x.ellipse(-8 * wf, -mid - 2.4, 8 * wf, (v1 - v0) * 0.09, -0.05, 0, 2 * PI);
      x.fillStyle = 'rgba(160,156,190,0.13)'; x.fill();
    }
    for (const v of seams.slice(1, 3).concat([0.36])) {
      const y = -v * L;
      x.beginPath(); x.moveTo(-26 * wf, y + 1); x.quadraticCurveTo(-4 * wf, y + 3.2, 26 * wf, y + 0.5);
      x.lineWidth = 0.7; x.strokeStyle = C.navy[0]; x.stroke();
      x.beginPath(); x.moveTo(-26 * wf, y + 2); x.quadraticCurveTo(-4 * wf, y + 4.2, 26 * wf, y + 1.5);
      x.lineWidth = 1.8; x.strokeStyle = 'rgba(6,4,10,0.25)'; x.stroke();
    }
    creases(x, 31 + cv.i, 16, -24 * wf, 22 * wf, -L * 0.95, D.jacket - 2, 3.4, 0.15);
    // wrinkles at the armhole
    x.lineWidth = 0.5; x.strokeStyle = 'rgba(6,4,10,0.5)';
    for (const [a, b, c2, d] of [[-20, -0.8, -15, -0.72], [-21, -0.6, -16, -0.55]]) { x.beginPath(); x.moveTo(a * wf, b * L); x.quadraticCurveTo((a + c2) / 2 * wf, (b + d) / 2 * L - 2, c2 * wf, d * L); x.stroke(); }
    x.restore();
    // the white tee in the jacket's opening (front views), with the jacket's front edges over it
    const SHIRT = [[[-3, 1.0], [14, 0.98], [15, -1], [-5, -1]], [[8, 1.0], [17, 0.93], [17.5, -1], [8.5, -1]], null][cv.i];
    if (SHIRT) {
      const sp = SHIRT.map(pt);
      x.beginPath(); sp.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath();
      x.fillStyle = C.tee[0]; x.fill();
      x.save(); x.clip();
      const tg = x.createLinearGradient(sp[0][0], 0, sp[2][0], 0);
      tg.addColorStop(0, 'rgba(120,110,124,0.55)'); tg.addColorStop(0.35, 'rgba(120,110,124,0)'); tg.addColorStop(0.85, 'rgba(120,110,124,0)'); tg.addColorStop(1, 'rgba(120,110,124,0.45)');
      x.fillStyle = tg; x.fillRect(-30, -L - 10, 60, L + 30);
      x.lineWidth = 0.5; x.strokeStyle = 'rgba(110,100,112,0.55)';
      for (const v of [0.55, 0.3]) { x.beginPath(); x.moveTo(sp[0][0] + 1, -v * L); x.quadraticCurveTo((sp[0][0] + sp[2][0]) / 2, -v * L + 2.5, sp[2][0] - 1, -v * L - 1); x.stroke(); }
      // the tee's neckline
      x.beginPath(); x.moveTo(sp[0][0], -L + 2); x.quadraticCurveTo((sp[0][0] + sp[1][0]) / 2 + 2, -L + 5, sp[1][0] + 1, -L + 1);
      x.lineWidth = 0.6; x.strokeStyle = C.tee[2]; x.stroke();
      x.restore();
      x.beginPath(); sp.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); outline(x, C.line * 0.8);
      // the jacket's front edges (zip tape): a dark band with a lighter piping, on both sides of the tee
      for (const [a, b] of [[sp[0], sp[3]], [sp[1], sp[2]]]) {
        x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]);
        x.lineWidth = 2.2; x.strokeStyle = C.navy[1]; x.stroke();
        x.lineWidth = 0.5; x.strokeStyle = C.navy[4]; x.stroke();
      }
    }
    if (Cc.seam) { const [a, b] = Cc.seam.map(pt); x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.lineWidth = 0.8; x.strokeStyle = C.navy[0]; x.stroke(); }
    PUPPET.blobPath(x, out); outline(x);
    x.restore();
  }
  function paintHem(x, D, J) { // the ribbed bottom band; its lower edge lags behind (spring)
    const { cv, Cc } = chestPts(D, J), w0 = Cc.hem[0] * cv.wf, w1 = Cc.hem[1] * cv.wf, sw = J.hem || 0, y1 = D.jacket + 1, y0 = y1 - 7;
    x.save(); x.translate(J.waist.x, J.waist.y); x.rotate(J.a.chest);
    const path = () => { x.beginPath(); x.moveTo(w0 - 0.5, y0); x.lineTo(w1 + 0.5, y0); x.lineTo(w1 + sw, y1); x.quadraticCurveTo((w0 + w1) / 2 + sw, y1 + 1.5, w0 + sw, y1); x.closePath(); };
    path(); x.fillStyle = C.navy[1]; x.fill();
    x.save(); x.clip();
    x.lineWidth = 0.4; x.strokeStyle = 'rgba(95,90,118,0.6)';
    for (let u = w0; u < w1; u += 1.5) { x.beginPath(); x.moveTo(u, y0); x.lineTo(u + sw, y1 + 1); x.stroke(); }
    const g = x.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, 'rgba(0,0,0,0.4)'); g.addColorStop(0.4, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.3)');
    x.fillStyle = g; x.fillRect(w0 - 2, y0, w1 - w0 + 6 + Math.abs(sw), 9);
    x.restore();
    path(); outline(x);
    x.restore();
  }
  function paintCollar(x, D, J) { // the stand collar's front, in front of the neck (3/4 front views only)
    const { L, cv } = chestPts(D, J), wf = cv.wf;
    if (cv.i === 2) return;
    x.save(); x.translate(J.waist.x, J.waist.y); x.rotate(J.a.chest);
    const nb = -L, near = cv.i === 0 ? [[-15, nb + 4], [-14, nb - 5], [-6, nb - 2], [1, nb + 4], [0, nb + 6]] : [[-12, nb + 4], [-11, nb - 5], [-3, nb - 2], [6, nb + 4], [5, nb + 6]];
    const farF = cv.i === 0 ? [[13, nb + 5], [14, nb - 3], [19, nb - 1], [20, nb + 6]] : null;
    for (const poly of [near, farF]) {
      if (!poly) continue;
      x.beginPath(); poly.forEach(([a, b], i) => (i ? x.lineTo(a * wf, b) : x.moveTo(a * wf, b))); x.closePath();
      x.fillStyle = C.navy[2]; x.fill();
      x.save(); x.clip(); x.lineWidth = 0.35; x.strokeStyle = 'rgba(95,90,118,0.55)';
      for (let u = -16; u < 22; u += 1.4) { x.beginPath(); x.moveTo(u * wf, nb - 8); x.lineTo(u * wf + 1, nb + 8); x.stroke(); }
      x.restore();
      x.beginPath(); poly.forEach(([a, b], i) => (i ? x.lineTo(a * wf, b) : x.moveTo(a * wf, b))); x.closePath(); outline(x);
    }
    x.restore();
  }

  // the foot: like the grey painter, mirrored for a foot that points back, shortened while it turns
  function paintFoot(x, J, s, far) {
    const ank = J['ank' + s], a = J.a['ft' + s], dv = J.P[I['dir' + s]], dir = dv >= 0 ? 1 : -1, part = ART.parts.foot;
    x.save(); x.translate(ank.x, ank.y); x.rotate(a - PI / 2); x.scale(clamp(Math.abs(dv), 0.08, 1), dir);
    x.scale(S, S); x.drawImage(far ? part.far : part.cv, -part.ox, -part.oy);
    x.restore();
  }

  const STYLE = Object.assign({}, PUPPET.GREY, {
    name: 'art', ready: false,
    fn: {
      head: paintHead, collar: paintCollar, chest: paintChest, hem: paintHem, hips: paintHips,
      upperArm: paintUpperArm, forearm: paintForearm, hand: paintHand,
      leg(x, D, J, s, far) { paintFoot(x, J, s, far); paintLeg(x, D, J, s, far); },
    },
  });
  function paintLeg(x, D, J, s, far) { // trousers: shin with its cuff, then the thigh over it
    const ank = J['ank' + s];
    inBone(x, J['kne' + s], ank, (L, ang) => {
      const side = lightSide(ang), r0 = D.shinR0, r1 = D.shinR1, end = Math.max(L - 4.2, L * 0.6);
      legPath(x, L, r0, r1, end); plaidFill(x, L);
      x.save(); x.clip();
      cylShade(x, r0 + 1, side, 0.6, 0.1);
      folds(x, [[end - 6, -r1, end - 3, -r1 * 0.2, end - 5, r1 * 0.6], [end - 2.5, -r1 * 0.6, end - 1, 0, end - 2.5, r1], [L * 0.35, side * r0 * 0.8, L * 0.42, side * r0 * 0.2, L * 0.3, -side * r0 * 0.2]]);
      x.restore();
      if (far) { legPath(x, L, r0, r1, end); x.fillStyle = C.far; x.fill(); }
      legPath(x, L, r0, r1, end); outline(x);
    });
    inBone(x, J['hip' + s], J['kne' + s], (L, ang) => {
      const side = lightSide(ang), r0 = D.thighR0, r1 = D.thighR1;
      legPath(x, L, r0, r1, L); plaidFill(x, L);
      x.save(); x.clip();
      cylShade(x, r0 + 1, side, 0.6, 0.1);
      folds(x, [[L * 0.62, side * r1 * 0.9, L * 0.8, side * r1 * 0.3, L * 0.95, side * r1 * 0.75], [L * 0.2, -side * r0 * 0.7, L * 0.4, -side * r0 * 0.3, L * 0.55, -side * r0 * 0.75]]);
      x.restore();
      if (far) { legPath(x, L, r0, r1, L); x.fillStyle = C.far; x.fill(); }
      legPath(x, L, r0, r1, L); outline(x);
    });
  }

  // ------------------------------------------------------------------ load: cut the parts, then switch the puppet to art
  const base = new URL('../assets/fighters/hsina/', document.currentScript ? document.currentScript.src : location.href);
  const load = n => new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = new URL(n + '.png', base).href; });
  ART.ready = Promise.all([load('sheet_idle'), load('sheet_hurt')]).then(([idle, hurt]) => {
    const sheets = { sheet_idle: idle, sheet_hurt: hurt };
    for (const k in LIFT) ART.parts[k] = cut(sheets[LIFT[k].sheet], LIFT[k]);
    ART.tile = plaidTile();
    ART.head = buildHead(idle);
    ART.eyes = []; // eye places on the head picture, for the blink (set once measured)
    STYLE.ready = true;
    PUPPET.RIGS.hsina.style = STYLE;
    root.dispatchEvent && root.dispatchEvent(new Event('puppet-art-ready'));
    return true;
  }).catch(e => { console.error('[puppet art] could not load his drawings', e); return false; });
  PUPPET.ART = ART; PUPPET.ART_STYLE = STYLE;
})(window);
