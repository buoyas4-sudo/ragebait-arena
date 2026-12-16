/* Puppet lab (ours): Hsina's head proportions, changed on his own drawing (owner, 16 Dec 2026: "the forehead looks
 * too long, the hair is too big, check the head against the body").
 * Three knobs, applied in this order to the head cut from a drawing (the body is not touched):
 *   forehead: share of the eyebrows-to-hairline height taken out (the hair above moves down to meet the brows)
 *   hair:     share of the hair's thickness that stays (the curls are pulled in toward the skull; the outer curls keep
 *             their shape, the middle of the mass gets denser; the hair at chin level and below is left alone)
 *   head:     the whole head and hair scaled about the neck, so the chin stays on the collar
 * Landmarks are measured by eye on the high-resolution sheet (assets/fighters/hsina/sheet_idle.png, read only).
 * Step 2 reuses this to lift his head at the size the owner picks, instead of the old drawing's size.
 */
(function (root) {
  'use strict';
  const smooth = u => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

  // idle drawing 0 (the guard the puppet is traced on). Sheet pixels; the figure is 691 px from hair top to sole.
  const LANDMARKS = {
    idle0: {
      sheet: 'sheet_idle', rect: [0, 0, 360, 725],
      feet: 705, hairTop: 14, hairline: 125, browTop: 156, brow: 163, chin: 257,
      crown: 100,            // top of the skull under the hair (hidden: estimated from the face's thirds)
      pivot: [212, 256],     // the chin on the collar: the head scales about this point, so the chin stays put
      neck: [[150, 245], [165, 263], [216, 263], [216, 250], [200, 238], [172, 224]], // under the head, from the collar
      neckBack: [[146, 208], [132, 221]], // the back of the neck: under the ear (moves with the head), at the collar
      ink: '#070507', line: 3.2,          // his outline: near black, about 3 px on this sheet
      skin: ['#a8603d', '#fba975'], // neck shadow under the jaw, neck skin (sampled at 170,232 and 160,245)
      cut: [[0, 222], [128, 218], [140, 226], [150, 245], [165, 262], [205, 262], [215, 256], [240, 256], [262, 262], [360, 262]],
      skull: { cx: 195, cy: 165, rx: 80, ryT: 70, ryB: 120 },
    },
  };
  // The owner's pick, 16 Dec 2026: B. The puppet's head is lifted at this size.
  const PICK = 1;
  const VERSIONS = [
    { name: 'A · as drawn', head: 1, forehead: 0, hair: 1 },
    { name: 'B · a little smaller', head: 0.9, forehead: 0.3, hair: 0.75 },
    { name: 'C · clearly smaller', head: 0.8, forehead: 0.5, hair: 0.55 },
  ];

  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  function polyAbove(x, cut, w) { // the region above the cut line
    x.beginPath(); x.moveTo(0, 0); x.lineTo(w, 0);
    for (let i = cut.length - 1; i >= 0; i--) x.lineTo(cut[i][0], cut[i][1]);
    x.closePath();
  }

  // img: the sheet picture. Returns { cv (the whole figure, frame size), n (numbers in sheet px) }.
  function fix(img, L, V) {
    const [fx, fy, W, H] = L.rect;
    const F = canvas(W, H), f = F.getContext('2d');
    f.drawImage(img, fx, fy, W, H, 0, 0, W, H);

    // 1. head and body apart
    const Hd = canvas(W, H), h = Hd.getContext('2d');
    h.save(); polyAbove(h, L.cut, W); h.clip(); h.drawImage(F, 0, 0); h.restore();
    if (V.head !== 1) { // the neck's cut edge fades into the neck drawn below, so no seam line shows
      const fg = h.createLinearGradient(0, 253, 0, 263); fg.addColorStop(0, 'rgba(0,0,0,0)'); fg.addColorStop(1, 'rgba(0,0,0,1)');
      h.save(); h.globalCompositeOperation = 'destination-out'; h.fillStyle = fg; h.fillRect(140, 253, 55, 10); h.restore();
    }
    const B = canvas(W, H), b = B.getContext('2d');
    b.drawImage(F, 0, 0);
    b.save(); polyAbove(b, L.cut, W); b.globalCompositeOperation = 'destination-out'; b.fill(); b.restore();
    // the neck, drawn in code: a smaller head leaves part of the collar's opening empty, so a neck fills it: skin,
    // shaded under the jaw, with an outline on its back edge (from under the ear, where the smaller head puts it,
    // down to the collar)
    {
      const [pvx, pvy] = L.pivot, k = V.head, sc = ([px, py]) => [pvx + (px - pvx) * k, pvy + (py - pvy) * k];
      const back = [sc(L.neckBack[0]), L.neckBack[1]], poly = [back[0], back[1]].concat(L.neck);
      b.save(); b.beginPath(); poly.forEach(([px, py], i) => (i ? b.lineTo(px, py) : b.moveTo(px, py))); b.closePath();
      b.globalCompositeOperation = 'destination-over';
      const ng = b.createLinearGradient(0, 215, 0, 250); ng.addColorStop(0, L.skin[0]); ng.addColorStop(1, L.skin[1]);
      b.fillStyle = ng; b.fill();
      b.globalCompositeOperation = 'source-over';
      b.beginPath(); b.moveTo(back[0][0], back[0][1]); b.lineTo(back[1][0], back[1][1] + 2);
      b.strokeStyle = L.ink; b.lineWidth = L.line; b.lineCap = 'round'; b.stroke();
      b.restore();
    }

    // 2. shorter forehead: the band between the hairline and the brows is squeezed (a smooth squeeze over that band,
    // no seam), and everything above it moves down by c
    const c = Math.round(V.forehead * (L.brow - L.hairline)), ys = L.browTop, Z = ys - L.hairline + 10;
    let H2 = Hd;
    if (c > 0) {
      H2 = canvas(W, H); const x = H2.getContext('2d');
      x.drawImage(Hd, 0, ys, W, H - ys, 0, ys, W, H - ys);              // brows and below: as drawn
      x.drawImage(Hd, 0, 0, W, ys - Z - c, 0, c, W, ys - Z - c);        // above the band: moved down by c
      for (let y = ys - Z; y < ys; y++) {                               // the band, row by row
        const sy = y - c * smooth((ys - y) / Z);
        x.drawImage(Hd, 0, sy, W, 1, 0, y, W, 1);
      }
    }

    // 3. smaller hair: every pixel outside the skull is pulled in along its ray from the skull's middle
    let H3 = H2;
    const S = L.skull, ryT = S.ryT - c;
    if (V.hair < 1) {
      const src = H2.getContext('2d').getImageData(0, 0, W, H), sd = src.data;
      H3 = canvas(W, H); const x = H3.getContext('2d'), dst = x.createImageData(W, H), dd = dst.data;
      const NA = 720, rIn = new Float32Array(NA), rOut = new Float32Array(NA), wt = new Float32Array(NA);
      const alphaAt = (px, py) => { px = Math.round(px); py = Math.round(py); return px < 0 || py < 0 || px >= W || py >= H ? 0 : sd[(py * W + px) * 4 + 3]; };
      for (let i = 0; i < NA; i++) {
        const th = (i / NA) * 2 * Math.PI - Math.PI, cs = Math.cos(th), sn = Math.sin(th), ry = sn < 0 ? ryT : S.ryB;
        rIn[i] = 1 / Math.sqrt((cs / S.rx) ** 2 + (sn / ry) ** 2);
        let ro = rIn[i];
        for (let r = rIn[i]; r < 320; r += 1) if (alphaAt(S.cx + cs * r, S.cy + sn * r) > 20) ro = r;
        rOut[i] = ro;
        wt[i] = smooth((-sn + 0.35) / 0.6); // full above the ears, none from 20 degrees below level
      }
      const ro2 = Float32Array.from(rOut, (_, i) => { let m = 0; for (let k = -4; k <= 4; k++) m = Math.max(m, rOut[(i + k + NA) % NA]); return m; });
      for (let i = 0; i < NA; i++) { let s = 0; for (let k = -3; k <= 3; k++) s += ro2[(i + k + NA) % NA]; rOut[i] = s / 7; }
      const sample = (sx, sy, o) => { // bilinear
        const x0 = Math.floor(sx), y0 = Math.floor(sy), ax = sx - x0, ay = sy - y0;
        for (let ch = 0; ch < 4; ch++) {
          let v = 0;
          for (const [dx, dy, w] of [[0, 0, (1 - ax) * (1 - ay)], [1, 0, ax * (1 - ay)], [0, 1, (1 - ax) * ay], [1, 1, ax * ay]]) {
            const px = x0 + dx, py = y0 + dy;
            if (px >= 0 && py >= 0 && px < W && py < H) v += sd[(py * W + px) * 4 + ch] * w;
          }
          dd[o + ch] = v;
        }
      };
      for (let y = 0; y < H; y++) for (let xx = 0; xx < W; xx++) {
        const o = (y * W + xx) * 4, dx = xx - S.cx, dy = y - S.cy, r = Math.hypot(dx, dy);
        const i = clamp(Math.floor(((Math.atan2(dy, dx) + Math.PI) / (2 * Math.PI)) * NA), 0, NA - 1);
        if (r <= rIn[i] || wt[i] <= 0) { for (let ch = 0; ch < 4; ch++) dd[o + ch] = sd[o + ch]; continue; }
        const D = Math.max(1, rOut[i] - rIn[i]), cut = (1 - V.hair) * D * wt[i], span = D - cut;
        const s = r + cut * smooth((r - rIn[i]) / span);
        sample(S.cx + dx / r * s, S.cy + dy / r * s, o);
      }
      x.putImageData(dst, 0, 0);
    }

    // 4. the head scaled about the neck, on top of the body
    const out = canvas(W, H), o = out.getContext('2d'), [pvx, pvy] = L.pivot, k = V.head;
    o.drawImage(B, 0, 0);
    o.save(); o.translate(pvx, pvy); o.scale(k, k); o.translate(-pvx, -pvy); o.drawImage(H3, 0, 0); o.restore();
    const head = canvas(W, H), hx = head.getContext('2d'); // the head alone (for the puppet), same place and size
    hx.save(); hx.translate(pvx, pvy); hx.scale(k, k); hx.translate(-pvx, -pvy); hx.drawImage(H3, 0, 0); hx.restore();

    // numbers (sheet px): the real hair top is measured on the result
    const od = o.getImageData(0, 0, W, H).data;
    let top = 0;
    outer: for (let y = 0; y < H; y++) for (let xx = 0; xx < W; xx++) if (od[(y * W + xx) * 4 + 3] > 40) { top = y; break outer; }
    const sc = y => pvy - (pvy - y) * k;
    const n = {
      top, feet: L.feet, height: L.feet - top, chin: sc(L.chin), crown: sc(L.crown + c),
      forehead: (L.brow - L.hairline - c) * k, browToNose: 44 * k,
    };
    n.skull = n.chin - n.crown; n.withHair = n.chin - top;
    return { cv: out, head, n };
  }

  root.HEADFIX = { LANDMARKS, VERSIONS, PICK, fix };
})(typeof window !== 'undefined' ? window : globalThis);
