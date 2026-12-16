/* Puppet lab (ours): the bent-drawing test. Hsina's own painted drawings on the skeleton, whole, not cut into parts.
 *  - The joints of each drawing are placed by hand on the real body (bind-hsina.js; node puppetlab/test.js checks every
 *    bone lies on the painted body). A drawing whose bones cannot sit cleanly (the folded crouch) is never bent: it is
 *    shown as it is, as a plain key pose.
 *  - Each drawing stands for one of the puppet's poses (REF): at that pose it shows exactly as painted. Away from it, the
 *    skeleton bends it: a grid mesh lies over the drawing, every grid point is tied to its bone (inside the bone's
 *    capsule, the front layer first, else the nearest bone) and blended with the next bone at a joint. Every tick each
 *    bone of the drawing turns by as much as the puppet's bone turned from that pose (and the spine and the forearm
 *    stretch with it), joint after joint from the pelvis, with the planted feet kept on their spot.
 *  - The drawing whose pose is nearest the puppet's pose now (among those that fit the clip) is used; when it changes,
 *    the two crossfade (1 tick in a move, 2 in a hit, 3 elsewhere; no flip-flop back); a change of clip family (idle to hit, hit to landing) cuts at once.
 *  - Head B: idle drawing 0 uses headfix.js (the owner's pick, exactly); the others shrink the head on the mesh (head x0.9,
 *    hair 75 %; no forehead change, that needs landmarks per drawing). Hair and the jacket hem follow the puppet's springs.
 *  - Drawn with WebGL into one scratch canvas, put on the screen with one drawImage. Canvas 2D triangles (mode '2d') are
 *    the slow comparison; wire: true draws the mesh on top.
 */
(function (root) {
  'use strict';
  const PUPPET = root.PUPPET, BIND = root.PUPPET_BIND, HF = root.HEADFIX;
  if (!PUPPET || !BIND || !PUPPET.RIGS.hsina) return;
  const RIG = PUPPET.RIGS.hsina, I = PUPPET.I, B = BIND.hsina, BONES = BIND.BONES, NB = BONES.length;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const smooth = u => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
  const CELL = 4.5, BAND = 7, HAIR = 0.5; // HAIR: share of the hair springs on the painting (full strength stretches the curls)
  const FADE = { atk: 1, hit: 2 }, HOLD = 3; // ticks of crossfade (3 elsewhere); ticks before it may switch BACK to the last drawing

  // which puppet pose each drawing stands for, and which drawings each clip may use
  const REF = { idle0: 'guard', combo0: 'jabLoad', combo1: 'jabSnap', hurt0: 'hitImpact', hurt1: 'hitUp', jump5: 'landHit', jump3: 'airFall' };
  const USE = { idle: ['idle0'], walk: ['idle0'], run: ['idle0'], turn: ['idle0'], atk: ['idle0', 'combo0', 'combo1'],
    hit: ['hurt0', 'hurt1'], land: ['jump5', 'idle0'], air: ['jump3'] };
  const RIGJ = { wriL: 'hndL', wriR: 'hndR' }, rj = n => RIGJ[n] || n;
  // bone capsules (world px): radius, and how far past its end the bone still reaches (the hand past the wrist)
  const CAP = { hip: [17, 0], chest: [21, 0], head: [26, 0], uaL: [10, 0], faL: [9, 9], uaR: [10, 0], faR: [9, 9],
    thL: [13, 0], shL: [11, 0], ftL: [8, 0], thR: [13, 0], shR: [11, 0], ftR: [8, 0] };
  const BI = {}; BONES.forEach(([n], i) => { BI[n] = i; });
  const LINKS = BONES.map(() => []);
  [['hip', 'chest'], ['chest', 'head'], ['chest', 'uaL'], ['uaL', 'faL'], ['chest', 'uaR'], ['uaR', 'faR'], ['hip', 'thL'],
    ['thL', 'shL'], ['shL', 'ftL'], ['hip', 'thR'], ['thR', 'shR'], ['shR', 'ftR']].forEach(([a, b]) => { LINKS[BI[a]].push(BI[b]); LINKS[BI[b]].push(BI[a]); });
  function layer(n, fr) { // the paint order of the puppet (puppet.js paint): who is in front where two bones overlap
    if (/^(th|sh|ft)L$/.test(n)) return fr.K ? 6.5 : -20;
    if (/^(th|sh|ft)R$/.test(n)) return -5;
    return { hip: -10, chest: 0, head: 5, uaL: -15, faL: fr.L ? 3 : -14, uaR: fr.R ? 7 : -12, faR: fr.R ? 7 : -12 }[n];
  }
  const segDist = (px, py, ax, ay, bx, by, ext) => {
    const dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy) || 1e-6;
    const t = clamp(((px - ax) * dx + (py - ay) * dy) / L, 0, L + ext);
    return Math.hypot(px - ax - dx / L * t, py - ay - dy / L * t);
  };

  // ------------------------------------------------------------------ the puppet's pose in the torso's own frame (picking)
  const KEYJ = ['headC', 'neckB', 'hndL', 'hndR', 'elbL', 'elbR', 'kneL', 'kneR', 'ankL', 'ankR'];
  function torso(J) {
    const ux = J.neckB.x - J.pel.x, uy = J.neckB.y - J.pel.y, L = Math.hypot(ux, uy) || 1, cx = ux / L, cy = uy / L, out = [];
    for (const k of KEYJ) { const dx = J[k].x - J.pel.x, dy = J[k].y - J.pel.y; out.push(dx * -cy + dy * cx, dx * cx + dy * cy); }
    return out;
  }
  const far = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += (a[i] - b[i]) ** 2; return s; };

  // ------------------------------------------------------------------ meshes (built once, when his drawings are loaded)
  const M = {};
  let hiIdle = null;
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
  function texOf(name) {
    const d = B[name], FR = root.ASSETS.frames('hsina'), set = FR[d.sheet], fr = set[d.i], ts = fr.scale || set.scale, P = 2;
    if (name === 'idle0' && hiIdle) { // head B exactly as picked: headfix on the large idle sheet, brought down to the same texel size
      const S = 190 / 691, q = S / ts, out = HF.fix(hiIdle, HF.LANDMARKS.idle0, HF.VERSIONS[HF.PICK]).cv;
      const c = canvas(out.width * q + 2 * P, out.height * q + 2 * P), x = c.getContext('2d');
      const half = canvas(out.width / 2, out.height / 2), hx = half.getContext('2d'); // in two steps: one big step aliases the outline
      hx.imageSmoothingQuality = 'high'; hx.drawImage(out, 0, 0, half.width, half.height);
      x.imageSmoothingQuality = 'high'; x.drawImage(half, P, P, out.width * q, out.height * q);
      return { c, ts, ox: 163 * q + P, oy: 705 * q + P, headfix: true };
    }
    const c = canvas(fr.src.w + 2 * P, fr.src.h + 2 * P);
    c.getContext('2d').drawImage(fr.img, fr.src.x, fr.src.y, fr.src.w, fr.src.h, P, P, fr.src.w, fr.src.h);
    return { c, ts, ox: fr.ax + P, oy: fr.ay + P, headfix: false };
  }
  function build(name) {
    const d = B[name], T = texOf(name), tw = T.c.width, th = T.c.height;
    const x0 = -T.ox * T.ts, y0 = -T.oy * T.ts, x1 = (tw - T.ox) * T.ts, y1 = (th - T.oy) * T.ts;
    const cols = Math.ceil((x1 - x0) / CELL), rows = Math.ceil((y1 - y0) / CELL), cw = (x1 - x0) / cols, ch = (y1 - y0) / rows;
    const A = T.c.getContext('2d').getImageData(0, 0, tw, th).data;
    const keep = (i, j) => { // any painted texel in the cell (one texel round it too)
      const u0 = Math.max(0, Math.floor(i * tw / cols) - 1), u1 = Math.min(tw - 1, Math.ceil((i + 1) * tw / cols) + 1);
      const v0 = Math.max(0, Math.floor(j * th / rows) - 1), v1 = Math.min(th - 1, Math.ceil((j + 1) * th / rows) + 1);
      for (let v = v0; v <= v1; v++) for (let u = u0; u <= u1; u++) if (A[(v * tw + u) * 4 + 3] > 8) return true;
      return false;
    };
    const id = new Int32Array((cols + 1) * (rows + 1)).fill(-1), P = [], UV = [], idx = [];
    const vert = (i, j) => { const k = j * (cols + 1) + i; if (id[k] < 0) { id[k] = P.length / 2; P.push(x0 + i * cw, y0 + j * ch); UV.push(i / cols, j / rows); } return id[k]; };
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) if (keep(i, j)) {
      const a = vert(i, j), b = vert(i + 1, j), c = vert(i, j + 1), e = vert(i + 1, j + 1);
      idx.push(a, b, e, a, e, c);
    }
    const n = P.length / 2, J = {}; for (const k in d.J) J[k] = { x: d.J[k][0], y: d.J[k][1] };
    const b1 = new Uint8Array(n), b2 = new Uint8Array(n), w2 = new Float32Array(n), PB = new Float32Array(n * 2);
    const hairW = new Float32Array(n * 3), hemW = new Float32Array(n);
    const lay = BONES.map(([bn]) => layer(bn, d.front)), ds = new Float64Array(NB);
    const hd = BI.head, ux0 = J.headC.x - J.neckB.x, uy0 = J.headC.y - J.neckB.y, uL = Math.hypot(ux0, uy0), ux = ux0 / uL, uy = uy0 / uL;
    const pv = { x: J.neckB.x + 0.1 * ux0, y: J.neckB.y + 0.1 * uy0 }, hc = { x: pv.x + (J.headC.x - pv.x) * 0.9, y: pv.y + (J.headC.y - pv.y) * 0.9 }, RS = 19;
    const sx = J.waist ? J.neckB.x - J.waist.x : 0, sy = J.waist ? J.neckB.y - J.waist.y : -1, sL = Math.hypot(sx, sy);
    for (let v = 0; v < n; v++) {
      const px = P[2 * v], py = P[2 * v + 1];
      let best = -1, bz = -1e9, near = 0, nd = 1e9;
      if (!d.bend && !J.pel) { ds.fill(1e9); ds[hd] = (px - J.neckB.x) * ux + (py - J.neckB.y) * uy > -3 && Math.hypot(px - J.headC.x, py - J.headC.y) < 42 ? -1 : 1e9; nd = 1e9; best = ds[hd] < 0 ? hd : -1; near = best < 0 ? BI.chest : hd; }
      else for (let i = 0; i < NB; i++) {
        const [bn, a, b] = BONES[i];
        ds[i] = segDist(px, py, J[a].x, J[a].y, J[b].x, J[b].y, CAP[bn][1]) - CAP[bn][0];
        if (ds[i] < 0 && lay[i] > bz) { bz = lay[i]; best = i; }
        if (ds[i] < nd) { nd = ds[i]; near = i; }
      }
      const p1 = best >= 0 ? best : near;
      let p2 = p1, d2 = 1e9;
      for (const q of LINKS[p1]) if (ds[q] < d2) { d2 = ds[q]; p2 = q; }
      const w = p2 === p1 ? 0 : 0.5 * (1 - smooth((d2 - ds[p1]) / BAND));
      b1[v] = p1; b2[v] = p2; w2[v] = w;
      const wh = (p1 === hd ? 1 - w : 0) + (p2 === hd ? w : 0);
      // head B on the mesh (not on idle 0, whose picture already has it): smaller about the chin, hair pulled in on top
      let qx = pv.x + (px - pv.x) * 0.9, qy = pv.y + (py - pv.y) * 0.9;
      const rx = qx - hc.x, ry = qy - hc.y, r = Math.hypot(rx, ry) || 1e-6, up = -(rx * ux + ry * uy) / r;
      if (r > RS) { const k = (RS + (r - RS) * (1 - 0.25 * smooth((up + 0.35) / 0.6))) / r; qx = hc.x + rx * k; qy = hc.y + ry * k; }
      PB[2 * v] = T.headfix ? px : px + (qx - px) * wh; PB[2 * v + 1] = T.headfix ? py : py + (qy - py) * wh;
      // hair: past the skull it follows the three hair springs (top tuft, back mass, nape curls)
      const side = (rx * -uy + ry * ux) / r, hw = wh * smooth((r - RS) / 12);
      const c0 = Math.max(0, up), c1 = Math.max(0, -side), c2 = Math.max(0, -up) * 0.8, cs = c0 + c1 + c2 + 1e-6;
      hairW[3 * v] = hw * c0 / cs; hairW[3 * v + 1] = hw * c1 / cs; hairW[3 * v + 2] = hw * c2 / cs;
      // the jacket hem: a band just under the waist
      if (J.waist && (p1 === BI.hip || p1 === BI.chest)) { const t = ((px - J.waist.x) * sx + (py - J.waist.y) * sy) / sL; hemW[v] = 1 - smooth(Math.abs(t + 5) / 9); }
    }
    const ref = PUPPET.solvePose('hsina', {}, REF[name]);
    const m = { name, d, J, tex: T.c, ts: T.ts, n, P, UV: new Float32Array(UV), idx: new Uint16Array(idx), b1, b2, w2, PB, hairW, hemW,
      ref, refT: torso(ref), out: new Float32Array(n * 2), gl: null, cells: idx.length / 6 };
    return m;
  }

  // ------------------------------------------------------------------ bending: the drawing's own joints moved by the pose
  const Q = {};
  function posed(m, Jn) {
    const d = m.J, Jr = m.ref, ang = (J, a, b) => Math.atan2(J[rj(b)].y - J[rj(a)].y, J[rj(b)].x - J[rj(a)].x);
    const turn = (a, b) => ang(Jn, a, b) - ang(Jr, a, b);
    const len = (J, a, b) => Math.hypot(J[rj(b)].x - J[rj(a)].x, J[rj(b)].y - J[rj(a)].y);
    const put = (k, from, base, th, s) => { // Q[k] = Q[from] + rotate(d[k] - d[base or from]) * s
      const o = d[base || from], dx = (d[k].x - o.x) * (s || 1), dy = (d[k].y - o.y) * (s || 1), c = Math.cos(th), sn = Math.sin(th);
      const f = Q[base ? '_' + base : from];
      Q[k] = { x: f.x + dx * c - dy * sn, y: f.y + dx * sn + dy * c };
    };
    Q.pel = { x: d.pel.x + Jn.pel.x - Jr.pel.x, y: d.pel.y + Jn.pel.y - Jr.pel.y }; Q._pel = Q.pel;
    const tHip = turn('pel', 'waist'), tChest = turn('waist', 'neckB');
    put('waist', 'pel', null, tHip, len(Jn, 'pel', 'waist') / len(Jr, 'pel', 'waist')); Q._waist = Q.waist;
    put('neckB', 'waist', null, tChest, len(Jn, 'waist', 'neckB') / len(Jr, 'waist', 'neckB'));
    put('headC', 'neckB', null, turn('neckB', 'headC'));
    for (const s of ['L', 'R']) {
      put('sho' + s, null, 'waist', tChest);
      put('elb' + s, 'sho' + s, null, turn('sho' + s, 'elb' + s));
      put('wri' + s, 'elb' + s, null, turn('elb' + s, 'wri' + s), clamp(len(Jn, 'elb' + s, 'wri' + s) / len(Jr, 'elb' + s, 'wri' + s), 0.7, 1.5));
      put('hip' + s, null, 'pel', tHip);
      put('kne' + s, 'hip' + s, null, turn('hip' + s, 'kne' + s));
      put('ank' + s, 'kne' + s, null, turn('kne' + s, 'ank' + s));
      const pl = clamp(Jn.P[I['pl' + s]], 0, 1) * clamp(Jr.P[I['pl' + s]], 0, 1);
      if (pl > 0) { // a planted foot stays where the puppet's foot is (as far from the drawing's foot as the puppet's moved)
        const tx = d['ank' + s].x + Jn['ank' + s].x - Jr['ank' + s].x, ty = d['ank' + s].y + Jn['ank' + s].y - Jr['ank' + s].y;
        const ox = (tx - Q['ank' + s].x) * pl, oy = (ty - Q['ank' + s].y) * pl;
        Q['kne' + s] = { x: Q['kne' + s].x + ox * 0.5, y: Q['kne' + s].y + oy * 0.5 };
        Q['ank' + s] = { x: Q['ank' + s].x + ox, y: Q['ank' + s].y + oy };
      }
      put('toe' + s, 'ank' + s, null, turn('ank' + s, 'toe' + s));
    }
    return Q;
  }
  const FRM = new Float64Array(NB * 8);
  function skin(m, J) { // -> m.out, local px; null J = the drawing as it is
    const out = m.out, PB = m.PB, n = m.n;
    if (!J || !m.d.bend) { out.set(PB); return out; }
    const Q = posed(m, J), d = m.J;
    for (let i = 0; i < NB; i++) { // each bone: the drawing's segment onto the moved one (turn, stretch along the bone only)
      const a = BONES[i][1], b = BONES[i][2], ax = d[a].x, ay = d[a].y, dx = d[b].x - ax, dy = d[b].y - ay, L0 = Math.hypot(dx, dy) || 1e-6;
      const qx = Q[b].x - Q[a].x, qy = Q[b].y - Q[a].y, L1 = Math.hypot(qx, qy) || 1e-6, o = i * 8;
      FRM[o] = ax; FRM[o + 1] = ay; FRM[o + 2] = dx / L0; FRM[o + 3] = dy / L0; FRM[o + 4] = L0;
      FRM[o + 5] = L1 / L0; FRM[o + 6] = Math.atan2(qy, qx); FRM[o + 7] = 0;
    }
    const cs = new Float64Array(NB), sn = new Float64Array(NB);
    for (let i = 0; i < NB; i++) { cs[i] = Math.cos(FRM[i * 8 + 6]); sn[i] = Math.sin(FRM[i * 8 + 6]); }
    const tf = (i, px, py, r) => {
      const o = i * 8, ex = FRM[o + 2], ey = FRM[o + 3], L0 = FRM[o + 4], k = FRM[o + 5];
      const rx = px - FRM[o], ry = py - FRM[o + 1];
      let al = rx * ex + ry * ey; const pe = -rx * ey + ry * ex;
      al = al <= 0 ? al : al <= L0 ? al * k : al + L0 * (k - 1);
      const A = Q[BONES[i][1]];
      r[0] = A.x + al * cs[i] - pe * sn[i]; r[1] = A.y + al * sn[i] + pe * cs[i];
    };
    const r1 = [0, 0], r2 = [0, 0], hair = J.hair || [], hem = J.hem || 0, sq = J.P[I.sq], kx = 1 / Math.sqrt(sq);
    for (let v = 0; v < n; v++) {
      const px = PB[2 * v], py = PB[2 * v + 1], w = m.w2[v];
      tf(m.b1[v], px, py, r1);
      let x = r1[0], y = r1[1];
      if (w > 0) { tf(m.b2[v], px, py, r2); x += (r2[0] - x) * w; y += (r2[1] - y) * w; }
      for (let c = 0; c < 3; c++) { const hw = m.hairW[3 * v + c]; if (hw && hair[c]) { x += hair[c].x * hw * HAIR; y += hair[c].y * hw * HAIR; } }
      x += hem * m.hemW[v];
      out[2 * v] = x * kx; out[2 * v + 1] = y * sq;
    }
    return out;
  }

  // ------------------------------------------------------------------ WebGL: one shared scratch canvas
  let G = null;
  function glInit() {
    if (G) return G.ok ? G : null;
    const cv = canvas(1024, 1024), g = cv.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: true, preserveDrawingBuffer: true });
    if (!g) { G = { ok: false }; return null; }
    const sh = (t, s) => { const o = g.createShader(t); g.shaderSource(o, s); g.compileShader(o); if (!g.getShaderParameter(o, g.COMPILE_STATUS)) throw Error(g.getShaderInfoLog(o)); return o; };
    const pr = g.createProgram();
    g.attachShader(pr, sh(g.VERTEX_SHADER, 'attribute vec2 p;attribute vec2 t;uniform vec4 m;varying vec2 v;void main(){v=t;gl_Position=vec4(p.x*m.x+m.z,p.y*m.y+m.w,0.,1.);}'));
    g.attachShader(pr, sh(g.FRAGMENT_SHADER, 'precision mediump float;uniform sampler2D s;uniform float a;varying vec2 v;void main(){gl_FragColor=texture2D(s,v)*a;}'));
    g.linkProgram(pr); g.useProgram(pr);
    g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
    g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    G = { ok: true, cv, g, lp: g.getAttribLocation(pr, 'p'), lt: g.getAttribLocation(pr, 't'), um: g.getUniformLocation(pr, 'm'), ua: g.getUniformLocation(pr, 'a'), pb: g.createBuffer() };
    g.enableVertexAttribArray(G.lp); g.enableVertexAttribArray(G.lt);
    return G;
  }
  function glMesh(m) {
    const g = G.g, o = { tex: g.createTexture(), uv: g.createBuffer(), ix: g.createBuffer() };
    g.bindTexture(g.TEXTURE_2D, o.tex);
    g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, m.tex);
    for (const [k, v] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, k, v);
    g.bindBuffer(g.ARRAY_BUFFER, o.uv); g.bufferData(g.ARRAY_BUFFER, m.UV, g.STATIC_DRAW);
    g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, o.ix); g.bufferData(g.ELEMENT_ARRAY_BUFFER, m.idx, g.STATIC_DRAW);
    return (m.gl = o);
  }
  function glDraw(m, pos, bb, k, alpha) { // the mesh into the top-left W x H of the scratch canvas
    const g = G.g, o = m.gl || glMesh(m), W = bb.W, H = bb.H;
    if (G.cv.width < W || G.cv.height < H) { G.cv.width = Math.max(G.cv.width, W); G.cv.height = Math.max(G.cv.height, H); }
    const top = G.cv.height - H;
    g.viewport(0, top, W, H); g.enable(g.SCISSOR_TEST); g.scissor(0, top, W, H);
    g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT);
    g.uniform4f(G.um, 2 * k / W, -2 * k / H, -1 - 2 * bb.x0 * k / W, 1 + 2 * bb.y0 * k / H);
    g.uniform1f(G.ua, alpha);
    g.bindTexture(g.TEXTURE_2D, o.tex);
    g.bindBuffer(g.ARRAY_BUFFER, G.pb); g.bufferData(g.ARRAY_BUFFER, pos, g.DYNAMIC_DRAW); g.vertexAttribPointer(G.lp, 2, g.FLOAT, false, 0, 0);
    g.bindBuffer(g.ARRAY_BUFFER, o.uv); g.vertexAttribPointer(G.lt, 2, g.FLOAT, false, 0, 0);
    g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, o.ix);
    g.drawElements(g.TRIANGLES, m.idx.length, g.UNSIGNED_SHORT, 0);
    return G.cv;
  }
  // Canvas 2D: one clipped, transformed drawImage per triangle (slow; shows hairline seams where the clips meet)
  function draw2d(x, m, pos, bb, k, alpha) {
    const tw = m.tex.width, th = m.tex.height, ix = m.idx, UV = m.UV;
    x.setTransform(k, 0, 0, k, -bb.x0 * k, -bb.y0 * k); x.globalAlpha = alpha;
    for (let t = 0; t < ix.length; t += 3) {
      const a = ix[t], b = ix[t + 1], c = ix[t + 2];
      const u0 = UV[2 * a] * tw, v0 = UV[2 * a + 1] * th, u1 = UV[2 * b] * tw, v1 = UV[2 * b + 1] * th, u2 = UV[2 * c] * tw, v2 = UV[2 * c + 1] * th;
      const x0 = pos[2 * a], y0 = pos[2 * a + 1], x1 = pos[2 * b], y1 = pos[2 * b + 1], x2 = pos[2 * c], y2 = pos[2 * c + 1];
      const den = (u1 - u0) * (v2 - v0) - (u2 - u0) * (v1 - v0);
      if (!den) continue;
      const A = ((x1 - x0) * (v2 - v0) - (x2 - x0) * (v1 - v0)) / den, C = ((x2 - x0) * (u1 - u0) - (x1 - x0) * (u2 - u0)) / den;
      const Bc = ((y1 - y0) * (v2 - v0) - (y2 - y0) * (v1 - v0)) / den, D = ((y2 - y0) * (u1 - u0) - (y1 - y0) * (u2 - u0)) / den;
      const cx = (x0 + x1 + x2) / 3, cy = (y0 + y1 + y2) / 3, g = 1 + 0.6 / k / CELL; // each clip a hair bigger: fewer seams
      x.save(); x.beginPath();
      x.moveTo(cx + (x0 - cx) * g, cy + (y0 - cy) * g); x.lineTo(cx + (x1 - cx) * g, cy + (y1 - cy) * g); x.lineTo(cx + (x2 - cx) * g, cy + (y2 - cy) * g);
      x.closePath(); x.clip();
      x.transform(A, Bc, C, D, x0 - A * u0 - C * v0, y0 - Bc * u0 - D * v0);
      x.drawImage(m.tex, 0, 0);
      x.restore();
    }
    x.globalAlpha = 1;
  }

  // ------------------------------------------------------------------ choosing the drawing, then drawing it
  const MEM = {};
  const OPT = { mode: 'gl', wire: false };
  let ready = false;
  function pick(mem, J) {
    if (mem.J === J) return;
    mem.J = J; mem.fadeT++;
    const list = (USE[J.info && J.info.clip] || ['idle0']).filter(n => M[n]), T = torso(J);
    let best = list[0], bd = Infinity;
    for (const n of list) { const dd = far(T, M[n].refT); if (dd < bd) { bd = dd; best = n; } }
    const cur = mem.cur && list.includes(mem.cur) ? far(T, M[mem.cur].refT) : Infinity;
    const fade = FADE[J.info && J.info.clip] || 3, settled = best !== mem.prev || mem.fadeT >= mem.fade + HOLD || cur === Infinity;
    if (best !== mem.cur && bd < 0.7 * cur && settled) { mem.from = cur === Infinity ? null : mem.cur; mem.prev = mem.cur; mem.cur = best; mem.fadeT = 0; mem.fade = fade; } // a new kind of clip (hit, landing) cuts at once: a snap
  }
  const box = (pos, bb) => { for (let i = 0; i < pos.length; i += 2) { const x = pos[i], y = pos[i + 1]; if (x < bb.x0) bb.x0 = x; if (x > bb.x1) bb.x1 = x; if (y < bb.y0) bb.y0 = y; if (y > bb.y1) bb.y1 = y; } };
  const fadeCv = {};
  function draw(ctx, f, g, s, opt) {
    if (!ready) return false;
    const J = PUPPET.pose(f, g, s, opt);
    if (!J) return false;
    const who = (opt && opt.who) || 'bend' + (f.idx || 0), mem = MEM[who] || (MEM[who] = { cur: null, from: null, prev: null, fadeT: 99, fade: 3, J: null });
    pick(mem, J);
    const u = mem.from ? Math.min(1, (mem.fadeT + 1) / (mem.fade + 1)) : 1;
    if (u >= 1) mem.from = null;
    const A = M[mem.cur], posA = skin(A, J).slice(), Bm = mem.from ? M[mem.from] : null, posB = Bm ? skin(Bm, J) : null;
    ctx.save(); ctx.translate(f.x, f.y); ctx.scale(f.facing || 1, 1);
    const t = ctx.getTransform(), k = Math.min(4, Math.hypot(t.a, t.b) || 1);
    const bb = { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 }; box(posA, bb); if (posB) box(posB, bb);
    bb.x0 -= 2; bb.y0 -= 2; bb.x1 += 2; bb.y1 += 2; bb.W = Math.ceil((bb.x1 - bb.x0) * k); bb.H = Math.ceil((bb.y1 - bb.y0) * k);
    const old = ctx.filter; if (opt && opt.filter) ctx.filter = opt.filter;
    const one = (m, pos, a) => { // -> a canvas holding the mesh in its top-left W x H
      if (OPT.mode === 'gl' && glInit()) return glDraw(m, pos, bb, k, a);
      const c = fadeCv['2d' + who] || (fadeCv['2d' + who] = canvas(bb.W, bb.H));
      if (c.width < bb.W || c.height < bb.H) { c.width = Math.max(c.width, bb.W); c.height = Math.max(c.height, bb.H); }
      const x = c.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, bb.W + 2, bb.H + 2);
      draw2d(x, m, pos, bb, k, a); return c;
    };
    if (!Bm) ctx.drawImage(one(A, posA, 1), 0, 0, bb.W, bb.H, bb.x0, bb.y0, bb.W / k, bb.H / k);
    else { // crossfade: old * (1 - u) + new * u, summed ('lighter'), so the body never turns see-through midway
      const c = fadeCv[who] || (fadeCv[who] = canvas(bb.W, bb.H));
      if (c.width < bb.W || c.height < bb.H) { c.width = Math.max(c.width, bb.W); c.height = Math.max(c.height, bb.H); }
      const x = c.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height);
      x.globalCompositeOperation = 'source-over'; x.drawImage(one(Bm, posB, 1 - u), 0, 0, bb.W, bb.H, 0, 0, bb.W, bb.H);
      x.globalCompositeOperation = 'lighter'; x.drawImage(one(A, posA, u), 0, 0, bb.W, bb.H, 0, 0, bb.W, bb.H);
      x.globalCompositeOperation = 'source-over';
      ctx.drawImage(c, 0, 0, bb.W, bb.H, bb.x0, bb.y0, bb.W / k, bb.H / k);
    }
    if (opt && opt.filter) ctx.filter = old;
    if (OPT.wire) wire(ctx, A, posA);
    ctx.restore();
    mem.info = { drawing: mem.cur, from: mem.from, u, bent: A.d.bend, cells: A.cells };
    return true;
  }
  function wire(x, m, pos) {
    x.save(); x.lineWidth = 0.35; x.strokeStyle = 'rgba(0,255,170,.55)'; x.beginPath();
    for (let t = 0; t < m.idx.length; t += 3) {
      const a = m.idx[t], b = m.idx[t + 1], c = m.idx[t + 2];
      x.moveTo(pos[2 * a], pos[2 * a + 1]); x.lineTo(pos[2 * b], pos[2 * b + 1]); x.lineTo(pos[2 * c], pos[2 * c + 1]); x.closePath();
    }
    x.stroke(); x.restore();
  }

  // ------------------------------------------------------------------ load: his large idle sheet (for head B), then the meshes
  function start() {
    if (ready || !root.ASSETS || !root.ASSETS.frames('hsina')) return false;
    for (const n in B) M[n] = build(n);
    ready = true;
    return true;
  }
  const base = new URL('../assets/fighters/hsina/', document.currentScript ? document.currentScript.src : location.href);
  const im = new Image();
  const loaded = new Promise(res => { im.onload = () => { hiIdle = HF ? im : null; res(); }; im.onerror = () => res(); });
  im.src = new URL('sheet_idle.png', base).href;
  root.BEND = { draw, start, loaded, M, MEM, OPT, REF, USE, skin, posed, torso, get ready() { return ready; },
    info: who => MEM[who] && MEM[who].info };
})(window);
