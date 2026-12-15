/* Ragebait Arena — layered character rig.
 * Hand-authored key poses + procedural cycles, drawn as inked cel-shaded caricatures.
 * Local space: origin at the feet, +x = facing direction, -y = up.
 * If illustrated assets exist (see ART_PROMPTS.md) they replace the procedural layers:
 *   assets/fighters/<char>/<pose>.png  -> full key-pose image (feet at bottom-center anchor)
 *   assets/fighters/<char>/head.png    -> illustrated head on the procedural body
 */
(function (root) {
  'use strict';
  const INK = '#1d1220';
  const TAU = Math.PI * 2;
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ease = t => t * t * (3 - 2 * t);
  const easeOut = t => 1 - (1 - t) * (1 - t);
  const dirv = th => ({ x: Math.sin(th), y: Math.cos(th) });

  const DIMS = {
    ramo: { hip: 50, torso: 46, neck: 5, headR: 39, thigh: 26, shin: 26, upper: 25, fore: 23, shoulderW: 10 },
  };

  // Puppet proportions, measured off the ChatGPT model sheet (whole figure ≈ 190 world px):
  // hat-to-chin ≈ 35%, neck-to-waist ≈ 23%, waist-to-floor ≈ 42%, hands hang to mid-thigh.
  const PDIMS = {
    ramo: { hip: 77, torso: 46, neck: 3, headR: 30, thigh: 39, shin: 41, upper: 30, fore: 33, shoulderW: 10,
      headH: 72, chin: 0.94, torsoH: 62, torsoDrop: 13 },
  };

  const PAL = {
    ramo: {
      skin: '#d49a73', skinShade: '#a86f52', shirt: '#17161a', shirtShade: '#0c0b0e', leaf: '#f1efe9', tee: '#c9c7c4',
      pants: '#3a3d4a', pantsShade: '#272934', shoe: '#ece8e1', hair: '#1c1410', hairHi: '#4a3326',
      accent: '#3fbf5a', glasses: '#2a221e', watch: '#9aa3ad', tooth: '#fffdf4',
    },
  };

  // --------------------------------------------------------- drawing helpers
  function seg(ctx, ax, ay, bx, by, w, col) {
    ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
  }
  function limb2(ctx, a, b, c, w1, w2, col, shade, ink) {
    // outline pass
    seg(ctx, a.x, a.y, b.x, b.y, w1 + 7, ink); seg(ctx, b.x, b.y, c.x, c.y, w2 + 7, ink);
    seg(ctx, a.x, a.y, b.x, b.y, w1, col); seg(ctx, b.x, b.y, c.x, c.y, w2, col);
    if (shade) { // cel shade stripe on the underside
      ctx.globalAlpha = 0.5;
      seg(ctx, a.x - 2, a.y + 2, b.x - 2, b.y + 2, w1 * 0.35, shade); seg(ctx, b.x - 2, b.y + 2, c.x - 2, c.y + 2, w2 * 0.35, shade);
      ctx.globalAlpha = 1;
    }
  }
  function circ(ctx, x, y, r, fill, ink, lw) {
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (ink) { ctx.strokeStyle = ink; ctx.lineWidth = lw || 3.5; ctx.stroke(); }
  }
  function blob(ctx, pts, fill, ink, lw) {
    ctx.beginPath(); ctx.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (ink) { ctx.strokeStyle = ink; ctx.lineWidth = lw || 4; ctx.lineJoin = 'round'; ctx.stroke(); }
  }
  function fluff(ctx, cx, cy, rx, ry, bumps, amp, phase) {
    ctx.beginPath();
    for (let i = 0; i <= bumps * 4; i++) {
      const a = (i / (bumps * 4)) * TAU;
      const k = 1 + amp * Math.max(0, Math.sin(a * bumps + (phase || 0)));
      const x = cx + Math.cos(a) * rx * k, y = cy + Math.sin(a) * ry * k;
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    }
    ctx.closePath();
  }
  function shoe(ctx, x, y, ang, col, len) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
    ctx.beginPath(); ctx.ellipse(len * 0.35, -2, len * 0.62, 6.5, 0, 0, TAU);
    ctx.fillStyle = col; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3.5; ctx.stroke(); ctx.restore();
  }
  function ik(hip, target, a, b, bendSign) {
    let dx = target.x - hip.x, dy = target.y - hip.y;
    let d = Math.hypot(dx, dy);
    const maxD = a + b - 0.5;
    if (d > maxD) { dx *= maxD / d; dy *= maxD / d; d = maxD; }
    const base = Math.atan2(dx, dy);
    const cosA = clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1);
    const ang = base + bendSign * Math.acos(cosA);
    const knee = { x: hip.x + Math.sin(ang) * a, y: hip.y + Math.cos(ang) * a };
    return { knee, foot: { x: hip.x + dx, y: hip.y + dy } };
  }

  // ------------------------------------------------------------------ poses
  const BASE = {
    y: 0, lean: 0, sq: 1, rot: 0, spin: 0, head: 0, hx: 0, hy: 0,
    aFs: 0.25, aFe: -0.6, aBs: -0.2, aBe: -0.5,
    plant: 1, freeF: 0, freeB: 0, fFx: 12, fBx: -12, fFy: 0, fBy: 0, // planted feet targets (IK)
    lFh: 0.1, lFk: -0.1, lBh: -0.1, lBk: -0.1,    // free legs (air)
    brow: 0, browL: 0, mouth: 0, eye: 1, look: 0, front: 0,
    jaw: 0, jawA: 0, phone: 0, toothHand: 0, tail: 0,
  };
  function P(o) { return Object.assign({}, BASE, o); }
  function mix(a, b, t) {
    const o = {};
    for (const k in a) o[k] = typeof a[k] === 'number' ? lerp(a[k], b[k] === undefined ? a[k] : b[k], t) : a[k];
    return o;
  }
  // keyframes: [[frame, poseObj], ...]
  function keys(list, t) {
    if (t <= list[0][0]) return P(list[0][1]);
    for (let i = 0; i < list.length - 1; i++) {
      const [t0, p0] = list[i], [t1, p1] = list[i + 1];
      if (t <= t1) return mix(P(p0), P(p1), ease((t - t0) / (t1 - t0)));
    }
    return P(list[list.length - 1][1]);
  }

  // ---- shared cycles
  function idlePose(ch, t) {
    const b = Math.sin(t * 0.07);
    return P({ y: 1 + b * 1.6, lean: 0.06 + b * 0.02, aFs: 0.35 + b * 0.05, aFe: -1.2, aBs: -0.35, aBe: -1.3, fFx: 18, fBx: -16, head: -0.04 + b * 0.03, mouth: 0.3 });
  }
  function runPose(ch, t, speed) {
    const ph = t * (ch === 'ramo' ? 0.36 : 0.32);
    const s = Math.sin(ph), c = Math.cos(ph);
    const lift = v => Math.max(0, v) * 18;
    const p = P({
      y: Math.abs(s) * -4 + 2, lean: ch === 'ramo' ? 0.28 : 0.16,
      fFx: s * 26 + 4, fFy: -lift(c), fBx: -s * 26 + 4, fBy: -lift(-c),
      aFs: -s * 0.9 + 0.2, aFe: -1.2, aBs: s * 0.9 + 0.1, aBe: -1.1, head: 0.05,
    });
    return p;
  }
  function walkPose(ch, t) {
    const ph = t * 0.22, s = Math.sin(ph), c = Math.cos(ph);
    const p = P({ y: Math.abs(s) * -2 + 1, lean: ch === 'ramo' ? 0.08 : 0.02, fFx: s * 16 + 2, fFy: -Math.max(0, c) * 9, fBx: -s * 16 + 2, fBy: -Math.max(0, -c) * 9,
      aFs: -s * 0.45 + 0.15, aFe: -0.6, aBs: s * 0.45, aBe: -0.5 });
    return p;
  }
  function airPose(ch, f, t) {
    const up = f.vy < -2, fall = f.vy > 3;
    if (f.djumpT > 0) {
      const k = 1 - f.djumpT / 22;
      return P({ plant: 0, lean: 0.2, lFh: 1.4, lFk: -2.0, lBh: -0.6, lBk: -0.4, aFs: 2.6, aFe: -0.3, aBs: -2.4, aBe: 0.3, mouth: 1, brow: 1 });
    }
    if (up) return P({ plant: 0, lean: 0.15, lFh: 1.0, lFk: -1.7, lBh: -0.3, lBk: -0.5, aFs: 2.4, aFe: -0.6, aBs: -0.6, aBe: -0.8, sq: 1.05 });
    if (fall) return P({ plant: 0, lean: -0.05, lFh: 0.4 + Math.sin(t * 0.4) * 0.3, lFk: -0.5, lBh: -0.4 - Math.sin(t * 0.4) * 0.3, lBk: -0.6, aFs: 2.2 + Math.sin(t * 0.5) * 0.3, aFe: -0.2, aBs: -2.2 - Math.sin(t * 0.5) * 0.3, aBe: 0.2, mouth: 0.7, brow: 0.6 });
    return P({ plant: 0, lean: 0.1, lFh: 0.7, lFk: -1.2, lBh: -0.2, lBk: -0.6, aFs: 1.6, aFe: -0.8, aBs: -1.0, aBe: -0.6 });
  }

  // ---- move animations (frame-matched to core.js timings)
  const ANIM = {
    ramo: {
      light: t => keys([
        [0, { lean: 0.05, head: 0 }],
        [5, { lean: -0.22, head: -0.25, hx: -6, aFs: -0.4, aFe: -1.4, aBs: -0.6, aBe: -1.3, mouth: 0.2 }], // chin draws back
        [7, { lean: 0.45, head: 0.35, hx: 10, aFs: -0.8, aFe: -0.6, aBs: -1.0, aBe: -0.4, fFx: 26, mouth: 1 }], // tooth-first lunge
        [11, { lean: 0.42, head: 0.3, hx: 8, aFs: -0.8, aFe: -0.6, aBs: -1.0, aBe: -0.4, fFx: 26, mouth: 1 }],
        [20, { lean: 0.06, head: 0, fFx: 18 }],
      ], t),
      heavy: (t, a) => {
        if (t <= 22) return keys([
          [0, { lean: 0.05 }],
          [8, { lean: -0.12, y: 3, aFs: 2.4, aFe: -0.5, aBs: -2.3, aBe: 0.4, fFx: 24, fBx: -22, mouth: 1, brow: 1, jaw: 1 }],
          [22, { lean: -0.16, y: 4, aFs: 2.6, aFe: -0.4, aBs: -2.5, aBe: 0.4, fFx: 26, fBx: -24, mouth: 1, brow: 1, jaw: 1 }],
        ], t);
        if (a && a.stuck) {
          if (t < 80) { // tooth stuck in the tiles: bent over, tugging
            const tug = Math.sin(t * 0.9) * 0.05;
            return P({ lean: 1.15 + tug, y: 10, head: 0.5, hx: 4, aFs: 0.4, aFe: -0.8, aBs: 0.2, aBe: -0.6, fFx: 30, fBx: -26, mouth: 1, brow: 1, jawA: t < 34 ? (34 - t) / 6 : 0 });
          }
          return keys([[80, { lean: -0.3, y: 0, head: -0.4, aFs: 2.0, aFe: -1.0, mouth: 1, brow: 1 }], [88, { lean: 0.05 }]], t);
        }
        return keys([
          [22, { lean: -0.16, y: 4, aFs: 2.6, aFe: -0.4, aBs: -2.5, aBe: 0.4, jaw: 1, fFx: 26, fBx: -24, mouth: 1, brow: 1 }],
          [24, { lean: 0.55, y: 4, aFs: 1.4, aFe: -0.2, aBs: 1.2, aBe: -0.2, jaw: 0, jawA: 1, fFx: 34, fBx: -22, mouth: 1 }],     // CLACK
          [34, { lean: 0.5, y: 4, aFs: 1.3, aFe: -0.3, aBs: 1.1, aBe: -0.3, jaw: 0, jawA: 0.6, fFx: 34, fBx: -22, mouth: 1 }],
          [50, { lean: 0.06, jawA: 0 }],
        ], t);
      },
      recover: t => {
        const spin = t >= 5 && t <= 30 ? (t - 5) / 25 * 3 : 0;
        return keys([
          [0, { y: 8, plant: 0, lFh: 0.6, lFk: -1.4, lBh: 0.3, lBk: -1.2, aFs: 0.5, aFe: -1.5, aBs: 0.4, aBe: -1.5, brow: 1 }],
          [5, { plant: 0, lean: 0.5, lFh: 0.2, lFk: -0.4, lBh: 0, lBk: -0.3, aFs: 2.9, aFe: -0.1, aBs: 2.7, aBe: 0, tail: 1, mouth: 1 }],
          [30, { plant: 0, lean: 0.5, lFh: 0.2, lFk: -0.4, lBh: 0, lBk: -0.3, aFs: 2.9, aFe: -0.1, aBs: 2.7, aBe: 0, tail: 1, mouth: 1 }],
          [40, { plant: 0, lean: 0.1, lFh: 0.6, lFk: -1.1, lBh: -0.3, lBk: -0.5, aFs: 1.6, aFe: -0.8, aBs: -1.0, aBe: -0.6, tail: 0 }],
        ], t);
      },
    },
  };
  // ---- KOF-style normals: wind-up pose → strike pose held through the active frames → settle
  const AIRLEGS = { plant: 0, lFh: 0.5, lFk: -1.0, lBh: -0.2, lBk: -0.6 };
  const NSPEC = {
    // Ramo — jab, hook, knee, roundhouse: everything leans in
    r_p1: { wind: { aFs: 1.0, aFe: -1.7, lean: 0.1 }, hit: { aFs: 1.6, aFe: 0, lean: 0.24, fFx: 24, mouth: 0.6 } },
    r_p2: { wind: { aBs: 0.3, aBe: -1.6, lean: -0.12 }, hit: { aBs: 1.45, aBe: -0.9, lean: 0.36, fFx: 26, mouth: 1, brow: 1 } },
    r_p3: { wind: { y: 11, lean: 0.25, aFs: 0.2, aFe: -1.9 }, hit: { aFs: 2.95, aFe: -0.25, lean: -0.15, sq: 1.1, jawA: 0.7, mouth: 1, brow: 1 } },
    r_k1: { wind: { freeF: 1, lFh: 0.8, lFk: -1.6, lean: 0.05 }, hit: { freeF: 1, lFh: 1.75, lFk: -2.3, lean: -0.05, aFs: 1.3, aFe: -1.7, aBs: 1.0, aBe: -1.6, mouth: 1 } },
    r_k2: { wind: { freeF: 1, lFh: 1.0, lFk: -1.8, lean: -0.15 }, hit: { freeF: 1, lFh: 1.82, lFk: -0.1, lean: -0.5, aFs: -0.8, aBs: -1.3, tail: 0.6, mouth: 1 } },
    r_up: { wind: { y: 11, lean: 0.25, aFs: 0.2, aFe: -1.9 }, hit: { aFs: 2.95, aFe: -0.25, lean: -0.15, sq: 1.1, jawA: 0.7, mouth: 1, brow: 1 } },
    r_sweep: { wind: { y: 18, lean: 0.25 }, hit: { y: 26, freeF: 1, lFh: 1.5, lFk: 0, lean: 0.4, aFs: 0.8, aFe: -0.6, aBs: -1.0, fBx: -22, mouth: 1 } },
    r_ap: { wind: Object.assign({ aFs: 3.0, aFe: -1.1, aBs: 2.8, aBe: -1.0, lean: -0.1 }, AIRLEGS), hit: Object.assign({ aFs: 1.1, aFe: 0, aBs: 1.0, aBe: 0, lean: 0.3, mouth: 1 }, AIRLEGS) },
    r_ak: { wind: { plant: 0, lFh: 0.5, lFk: -1.4, lBh: -0.2, lBk: -0.5 }, hit: { plant: 0, lFh: 1.85, lFk: -2.4, lBh: -0.5, lBk: -0.7, lean: 0.12, aFs: 2.4, aFe: -0.4, aBs: -1.2, mouth: 1 } },
    r_stomp: { wind: { plant: 0, lFh: 1.2, lFk: -2.2, lBh: 1.0, lBk: -2.0, lean: -0.1, aFs: 2.6 }, hit: { plant: 0, lFh: 0.1, lFk: 0, lBh: 0.05, lBk: 0, lean: 0.05, aFs: 2.4, aBs: -2.4, mouth: 1, brow: 1 } },
  };
  function normalPose(ch, a) {
    const mv = a.move, sp = NSPEC[mv.art || mv.id] || { wind: {}, hit: {} };
    const t = a.t, a0 = mv.a[0], a1 = mv.a[1];
    const air = !!(sp.wind && sp.wind.plant === 0);
    const rest = air ? AIRLEGS : { aFs: 0.35, aFe: -1.2, aBs: -0.35, aBe: -1.3, fFx: 18, fBx: -16 };
    const frames = [[0, rest], [Math.max(1, a0 - 1), sp.wind], [a0, sp.hit], [a1 + 1, sp.hit], [mv.total, Object.assign({}, rest, air ? {} : { lean: 0 })]];
    const p = keys(frames, t);
    if (sp.spin) p.rot = t < a0 ? 0 : t > a1 ? 0 : -TAU * ((t - a0) / (a1 - a0 + 1));
    return p;
  }

  // ---- abilities
  function superPose(ch, a) {
    const t = a.t;
    if (a.move.id === 'apex') return keys([[0, { lean: 0.1 }], [10, { y: 10, lean: 0.5, aFs: 2.8, aBs: 2.6, jaw: 1, mouth: 1, brow: 1 }], [14, { y: 14, lean: 0.7, aFs: 0.6, aBs: 0.5, jaw: 0, jawA: 0.6, mouth: 1, brow: 1 }], [76, { lean: 0.05 }]], t);
    if (a.grab) {
      const gt = a.gt;
      if (gt >= 48) return P({ rot: Math.min(1, (gt - 48) / 10) * TAU, lean: 0.4, aFs: 2.8, aBs: 2.6, mouth: 1, brow: 1 });
      const c = (gt % 12) / 12; // jaws open → slam shut each chomp
      return P({ lean: 0.35, aFs: 1.5, aFe: -0.6, aBs: 1.3, aBe: -0.6, fFx: 26, fBx: -24, jaw: c < 0.7 ? c / 0.7 : 0, jawA: 1, mouth: 1, brow: 1 });
    }
    if (t <= 10) return keys([[0, { lean: 0 }], [10, { y: 12, lean: 0.3, aFs: -1.2, aBs: -1.4, jaw: 1, mouth: 1, brow: 1 }]], t);
    if (t <= 34) return P({ plant: 0, lean: 0.75, lFh: -0.4, lFk: -0.6, lBh: -0.8, lBk: -0.3, aFs: -1.6, aFe: 0, aBs: -1.8, aBe: 0, jaw: 1, mouth: 1, brow: 1, tail: 0.5 });
    return keys([[34, { lean: 0.6, jaw: 0, jawA: 1 }], [62, { lean: 0.05 }]], t);
  }

  function spinOf(f) { // Death Roll rotates around the body center.
    if (f.char === 'ramo' && f.state === 'attack' && f.atk && f.atk.move.id === 'roll' && f.atk.t >= 5 && f.atk.t <= 30)
      return ((f.atk.t - 5) / 25) * 3 * TAU;
    return 0;
  }

  function hitPose(ch, f, t) {
    const k = Math.sin(t * 0.6) * 0.3;
    return P({ plant: f.grounded ? 1 : 0, lean: -0.55, head: -0.45, aFs: 2.6 + k, aFe: -0.2, aBs: -2.4 - k, aBe: 0.2, lFh: 0.8, lFk: -1.0, lBh: -0.6, lBk: -0.3, brow: 1, mouth: 1, eye: 1.3 });
  }

  function dodgePose(ch, f) {
    const d = f.dodge, t = d ? d.t : 0;
    if (d && d.kind === 'roll') return P({ plant: 0, y: 30, rot: -(t / 24) * TAU * f.facing * f.facing, lFh: 1.5, lFk: -2.4, lBh: 1.3, lBk: -2.3, aFs: 1.2, aFe: -2.0, aBs: 1.0, aBe: -2.0, sq: 0.8 });
    if (d && d.kind === 'spot') return P({ lean: -0.35, y: 6, aFs: -0.4, aFe: -0.4, aBs: -0.6, aBe: -0.3, fFx: 22, fBx: -20 });
    return P({ plant: 0, lean: d ? clamp(d.dx * f.facing, -1, 1) * 0.4 : 0, lFh: 0.6, lFk: -1.4, lBh: 0.2, lBk: -1.0, aFs: 1.0, aFe: -1.6, aBs: 0.6, aBe: -1.6, sq: 0.95 });
  }

  function victoryPose(ch, t) {
    // Ramo: polish tooth, phone selfie, sparkle
    const polish = Math.sin(t * 0.5) * 0.25;
    if (t < 90) return keys([[0, { phone: 0 }], [20, { phone: 1, aBs: 1.9, aBe: 0.55, aFs: 2.0 + polish, aFe: -2.3, toothHand: 1, lean: -0.05 }], [89, { phone: 1, aBs: 1.9, aBe: 0.55, aFs: 2.0 + polish, aFe: -2.3, toothHand: 1, lean: -0.05 }]], t);
    return keys([[90, { phone: 1, aBs: 1.9, aBe: 0.55, aFs: 2.0, aFe: -2.3, toothHand: 1 }], [100, { phone: 1, aBs: 2.0, aBe: 0.6, aFs: 0.9, aFe: -0.9, mouth: 0.6, front: 1, head: -0.08 }]], t);
  }

  function koPose(ch, t) {
    return P({ plant: 0, rot: t * 0.35, lean: -0.5, aFs: 2.8, aFe: 0, aBs: -2.8, aBe: 0, lFh: 1.0, lFk: -0.2, lBh: -0.8, lBk: -0.2, brow: 1, mouth: 1, browL: 0.6 });
  }

  // Choose a pose from fighter state. Also returns a pose image key for illustrated assets.
  function poseFor(f, g) {
    const ch = ANIM[f.char] ? f.char : 'ramo', t = f.stateT, gt = g.frame;
    if (g.phase === 'victory' && f.idx === g.winner) return { p: victoryPose(ch, g.phaseT), key: 'victory' };
    if (g.phase === 'finalKO' && f.idx === g.loser) return { p: koPose(ch, g.phaseT), key: 'ko' };
    switch (f.state) {
      case 'attack': {
        const a = f.atk;
        if (a.type === 'normal') return { p: normalPose(ch, a), key: a.move.kick ? 'kick' : 'punch' };
        if (a.type === 'super') return { p: superPose(ch, a), key: 'super' };
        const fn = ANIM[ch][a.type];
        return { p: fn(a.t, a), key: a.type === 'recover' ? 'recovery' : a.type };
      }
      case 'hitstun': case 'held': return { p: hitPose(ch, f, t), key: 'hit' };
      case 'dodge': return { p: dodgePose(ch, f), key: 'dodge' };
      case 'land': return { p: P(Object.assign(idlePose(ch, gt), { y: 9, sq: 0.9, fFx: 18, fBx: -18, aFs: 0.8, aFe: -0.8, aBs: -0.7, aBe: -0.5 })), key: 'land' };
      case 'run': {
        if (f.turnT > 0) return { p: P({ lean: -0.25, y: 4, sq: 0.94, fFx: 22, fBx: -8, aFs: -0.6, aFe: -0.8, aBs: 0.8, aBe: -0.6 }), key: 'turn' };
        if (Math.abs(f.vx) < 4.6) return { p: walkPose(ch, f.stateT), key: 'walk' };
        return { p: runPose(ch, gt, Math.abs(f.vx)), key: 'run' };
      }
      case 'air': case 'respawn':
        return { p: airPose(ch, f, gt), key: f.djumpT > 0 ? 'doublejump' : f.vy < 0 ? 'jump' : 'fall' };
      default: {
        if (f.turnT > 0) return { p: P({ lean: -0.2, y: 3, sq: 0.95, fFx: 20, fBx: -8 }), key: 'turn' };
        const p = idlePose(ch, gt);
        if (ch === 'ramo' && f.toothCheck > 0) { p.aFs = 2.3; p.aFe = -2.4; p.head = 0.15; p.toothHand = 1; p.brow = 0.5; }
        return { p, key: 'idle' };
      }
    }
  }

  // --------------------------------------------------------- secondary motion
  function makeSecondary() {
    return { stride: 0, curl: 0, curlV: 0, coat: 0, coatV: 0, curlY: 0, curlYV: 0, ears: 0, earsV: 0, tail: 0, shirt: 0, shirtV: 0, lastVx: 0, lastVy: 0, hatY: 0 };
  }
  function spring(s, key, target, k, c) {
    const v = key + 'V';
    s[v] += (target - s[key]) * k; s[v] *= c; s[key] += s[v];
  }
  function updateSecondary(s, f) {
    const vx = f.vx * f.facing, vy = f.vy;
    // Both locomotion sheets share the same six footfalls through speed changes.
    s.stride = f.state === 'run' ? (s.stride + Math.abs(vx) / 28) % 6 : 0;
    // Count once per simulation tick, even when shadows or redraws reuse a pose.
    if (f.wall && f.state === 'air') {
      s.wallT = s.wallSide === f.wall ? (s.wallT || 0) + 1 : 1;
      s.wallSide = f.wall;
      s.wjT = 0;
    } else {
      if (f.state !== 'air' || f.djumpT === 22) s.wjT = 0;
      else if (s.wallT && f.wallLock > 0) {
        s.wjClimb = f.wallLock <= 5;
        s.wjT = s.wjClimb ? 14 : 12;
      } else if (s.wjT > 0) s.wjT--;
      s.wallT = 0;
    }
    spring(s, 'curl', clamp(-vx * 0.09, -1, 1), 0.12, 0.82);
    spring(s, 'curlY', clamp(vy * 0.06, -1, 1), 0.12, 0.8);
    spring(s, 'coat', clamp(-vx * 0.1 - Math.abs(vy) * 0.04, -1.4, 1), 0.1, 0.84);
    spring(s, 'shirt', clamp(-vx * 0.1 + (vy < 0 ? 0.3 : -0.2) * Math.min(1, Math.abs(vy) / 10), -1.2, 1), 0.14, 0.8);
    spring(s, 'ears', clamp(-vx * 0.08, -1, 1), 0.2, 0.75);
  }

  // ------------------------------------------------------------------- heads
  function drawRamoHead(ctx, R, p, s, f, opt) {
    const pal = PAL.ramo, fr = p.front;
    const fx = lerp(R * 0.25, 0, fr);
    // ears
    circ(ctx, -R * 0.62 * (1 - fr) + fx * 0.2 - (fr ? R * 0.85 : 0), 0, 8, pal.skin, INK, 3.5);
    if (fr > 0.9) circ(ctx, R * 0.85, 0, 8, pal.skin, INK, 3.5);
    // face (slightly long jaw)
    ctx.beginPath();
    ctx.moveTo(-R * 0.75 + fx * 0.2, -R * 0.4);
    ctx.quadraticCurveTo(-R * 0.8 + fx * 0.2, R * 0.75, fx * 0.7, R * 1.0);
    ctx.quadraticCurveTo(R * 0.85 + fx * 0.6, R * 0.75, R * 0.82 + fx * 0.4, -R * 0.4);
    ctx.quadraticCurveTo(fx * 0.3, -R * 1.05, -R * 0.75 + fx * 0.2, -R * 0.4);
    ctx.closePath(); ctx.fillStyle = pal.skin; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.stroke();
    ctx.save(); ctx.clip();
    ctx.globalAlpha = 0.5; ctx.fillStyle = pal.skinShade;
    ctx.beginPath(); ctx.ellipse(-R * 0.75 + fx * 0.2, 0, R * 0.55, R * 1.2, 0, 0, TAU); ctx.fill();
    ctx.globalAlpha = 0.7; ctx.strokeStyle = '#ffb070'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(fx * 0.3 + (opt.rim || 1) * 2, 0, R * 0.82, R * 1.0, 0, opt.rim > 0 ? -1 : 2.1, opt.rim > 0 ? 1 : 4.2); ctx.stroke();
    ctx.restore();
    // styled curly hair: tall textured quiff, faded sides
    ctx.beginPath();
    ctx.moveTo(-R * 0.82 + fx * 0.2, -R * 0.25);
    ctx.quadraticCurveTo(-R * 0.95, -R * 1.05, -R * 0.2, -R * 1.25);
    ctx.quadraticCurveTo(R * 0.5, -R * 1.42, R * 0.9 + fx * 0.3, -R * 0.95);
    ctx.quadraticCurveTo(R * 0.95 + fx * 0.3, -R * 0.6, R * 0.75 + fx * 0.35, -R * 0.52);
    ctx.quadraticCurveTo(R * 0.1, -R * 0.75, -R * 0.55, -R * 0.5);
    ctx.closePath(); ctx.fillStyle = pal.hair; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.stroke();
    ctx.strokeStyle = pal.hairHi; ctx.lineWidth = 2;
    for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.arc(-R * 0.55 + i * R * 0.22, -R * 1.0 - Math.sin(i * 1.7) * 4, 4.5, 3.4, 6.0); ctx.stroke(); }
    // brows (expressive)
    const eyeY = -R * 0.2;
    const eyes = fr ? [-R * 0.32, R * 0.32] : [fx - R * 0.12, fx + R * 0.42];
    const crooked = f && f.glassesCrooked > 0 ? Math.sin(Math.min(1, f.glassesCrooked / 20) * Math.PI / 2) * 0.28 : 0;
    eyes.forEach((ex, i) => {
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(ex, eyeY, 6.5, 6 * p.eye, 0, 0, TAU); ctx.fill();
      circ(ctx, ex + (fr ? 0 : 1.8), eyeY + 0.5, 3.4, '#24160f');
      ctx.strokeStyle = INK; ctx.lineWidth = 4.5;
      const by = eyeY - 12 - p.brow * 4;
      ctx.beginPath(); ctx.moveTo(ex - 9, by + (i ? -p.brow * 2 : p.brow * 2)); ctx.lineTo(ex + 8, by - (i ? p.brow * 3 : 0)); ctx.stroke();
    });
    // thick round glasses (can go crooked after Death Roll)
    ctx.save(); ctx.translate((eyes[0] + eyes[1]) / 2, eyeY); ctx.rotate(crooked);
    ctx.strokeStyle = pal.glasses; ctx.lineWidth = 3.4;
    const half = (eyes[1] - eyes[0]) / 2;
    [-half, half].forEach(ex => { ctx.beginPath(); ctx.arc(ex, 0, 10.5, 0, TAU); ctx.stroke(); });
    ctx.beginPath(); ctx.moveTo(-half + 10.5, -1); ctx.quadraticCurveTo(0, -4, half - 10.5, -1); ctx.stroke();
    if (!fr) { ctx.beginPath(); ctx.moveTo(-half - 10.5, 0); ctx.lineTo(-half - 22, -2); ctx.stroke(); }
    ctx.globalAlpha = 0.45; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
    [-half, half].forEach(ex => { ctx.beginPath(); ctx.arc(ex, 0, 7.5, 3.6, 4.5); ctx.stroke(); });
    ctx.restore();
    // nose
    ctx.strokeStyle = INK; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(fx + R * 0.12, -R * 0.08); ctx.quadraticCurveTo(fx + R * 0.38 * (1 - fr) + 3, R * 0.22, fx + R * 0.06, R * 0.28); ctx.stroke();
    // mouth + giant tooth
    const my = R * 0.5, mx = fx * 0.9 + 2;
    ctx.fillStyle = '#5a1e1e';
    ctx.beginPath(); ctx.ellipse(mx, my + p.mouth * 3, 9 + p.mouth * 3, 2 + p.mouth * 5, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.stroke();
    // THE tooth
    const tw = 9, th = 15;
    ctx.beginPath(); ctx.moveTo(mx - tw / 2 + 1, my - 2); ctx.lineTo(mx + tw / 2 + 1, my - 2); ctx.lineTo(mx + tw / 2, my + th - 3); ctx.quadraticCurveTo(mx + 1, my + th + 1, mx - tw / 2, my + th - 3); ctx.closePath();
    ctx.fillStyle = pal.tooth; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.strokeStyle = 'rgba(180,200,230,0.8)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(mx + 2, my + 1); ctx.lineTo(mx + 2, my + th - 5); ctx.stroke();
    // moustache + goatee
    ctx.fillStyle = pal.hair;
    ctx.beginPath(); ctx.moveTo(mx - 13, my - 1); ctx.quadraticCurveTo(mx, my - 9, mx + 13, my - 1); ctx.quadraticCurveTo(mx, my - 4, mx - 13, my - 1); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(mx - 7, my + 10); ctx.quadraticCurveTo(mx, my + 26, mx + 8, my + 10); ctx.quadraticCurveTo(mx, my + 14, mx - 7, my + 10); ctx.fill(); ctx.stroke();
  }

  function drawCrocJaw(ctx, open, alpha, t) {
    // pivot at the back of Ramo's head/shoulders. open: 0 closed .. 1 wide
    ctx.save();
    ctx.globalAlpha = alpha;
    const ang = 0.06 + open * 0.55;
    const jaw = (upper) => {
      ctx.save(); ctx.rotate(upper ? -ang : ang * 0.8);
      const s = upper ? -1 : 1;
      const im = root.ASSETS && root.ASSETS.img(upper ? 'fx/croc_jaw_upper' : 'fx/croc_jaw_lower');
      if (im) { ctx.drawImage(im, -30, upper ? -110 : 0, 220, 110); ctx.restore(); return; }
      ctx.beginPath();
      ctx.moveTo(-30, 0); ctx.quadraticCurveTo(-20, s * 62, 60, s * 50); ctx.quadraticCurveTo(150, s * 34, 186, s * 14); ctx.quadraticCurveTo(200, s * 6, 190, 0); ctx.lineTo(-30, 0); ctx.closePath();
      const gr = ctx.createLinearGradient(0, 0, 0, s * 40);
      gr.addColorStop(0, 'rgba(120,255,150,0.55)'); gr.addColorStop(1, 'rgba(30,140,70,0.25)');
      ctx.fillStyle = gr; ctx.fill();
      ctx.strokeStyle = 'rgba(170,255,180,0.95)'; ctx.lineWidth = 4; ctx.stroke();
      // scutes
      ctx.strokeStyle = 'rgba(200,255,210,0.5)'; ctx.lineWidth = 2;
      for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(20 + i * 24, s * 22, 6, 0, Math.PI, upper); ctx.stroke(); }
      // teeth
      ctx.fillStyle = 'rgba(255,255,245,0.95)';
      for (let i = 0; i < 8; i++) { const x0 = 8 + i * 20; ctx.beginPath(); ctx.moveTo(x0, 0); ctx.lineTo(x0 + 7, s * -11); ctx.lineTo(x0 + 13, 0); ctx.closePath(); ctx.fill(); }
      if (upper) { circ(ctx, 6, -44, 9, 'rgba(255,240,120,0.9)', 'rgba(20,60,30,0.8)', 2); circ(ctx, 8, -44, 3.2, '#111'); ctx.strokeStyle = 'rgba(200,255,210,0.8)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(176, -14, 4, 0, TAU); ctx.stroke(); }
      ctx.restore();
    };
    jaw(false); jaw(true);
    ctx.restore();
  }
  function drawCrocTail(ctx, t, alpha, front) {
    // spectral tail corkscrewing around Ramo; tapered, with ridge scutes. front=true draws the near half only
    ctx.save(); ctx.globalAlpha = alpha;
    const N = 46, pts = [];
    for (let i = 0; i <= N; i++) {
      const u = i / N, a = u * TAU * 1.75 + t * 0.55, r = 74 * (1 - u * 0.45);
      pts.push({ x: Math.cos(a) * r, y: 10 - u * 190 + Math.sin(a) * 16, w: 30 * (1 - u) + 5, near: Math.sin(a) > 0 });
    }
    for (let pass = 0; pass < 3; pass++) {
      for (let i = 1; i < pts.length; i++) {
        const p0 = pts[i - 1], p1 = pts[i];
        if (p1.near !== !!front) continue;
        ctx.strokeStyle = pass === 0 ? 'rgba(200,255,210,0.95)' : pass === 1 ? 'rgba(80,220,120,0.6)' : 'rgba(220,255,225,0.7)';
        ctx.lineWidth = pass === 0 ? p1.w + 6 : pass === 1 ? p1.w : 3;
        ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(p0.x, p0.y - (pass === 2 ? p1.w * 0.25 : 0)); ctx.lineTo(p1.x, p1.y - (pass === 2 ? p1.w * 0.25 : 0)); ctx.stroke();
      }
    }
    ctx.fillStyle = 'rgba(230,255,235,0.85)';
    for (let i = 3; i < pts.length; i += 4) { const p = pts[i]; if (p.near !== !!front) continue; ctx.beginPath(); ctx.moveTo(p.x - 5, p.y - p.w * 0.4); ctx.lineTo(p.x, p.y - p.w * 0.4 - 9); ctx.lineTo(p.x + 5, p.y - p.w * 0.4); ctx.fill(); }
    ctx.restore();
  }

  // ---------------------------------------------------------- full fighter
  function drawFighter(ctx, f, g, s, assets, extra) {
    const realCh = f.char, ch = DIMS[realCh] ? realCh : 'ramo', pal = PAL[ch];
    const puppetParts = assets && assets.parts && assets.parts(ch);
    const D = puppetParts ? PDIMS[ch] : DIMS[ch];
    const { p, key } = poseFor(f, g);
    const spin = spinOf(f);
    const flip = f.wall && f.state !== 'attack' ? f.wall : (s && s.wjT > 0 && s.wjClimb ? s.wallSide : f.facing); // face the wall while clinging
    const rim = -flip; // sun-side rim (world left)

    ctx.save();
    ctx.translate(f.x, f.y);
    // Ramo's glowing tail and jaw are effects: no sun light on them (a filter on their ~280 strokes cost ~40 ms a frame)
    if (f.char === 'ramo' && p.tail) { ctx.save(); ctx.scale(flip, 1); drawCrocTail(ctx, g.frame, 0.85 * p.tail, false); ctx.restore(); }
    ctx.scale(flip, 1);
    if (spin) { ctx.translate(0, -69); ctx.rotate(spin); ctx.translate(0, 69); }

    // frame-by-frame sprite sheets take priority over every other art path
    const FR = assets && assets.frames && ((f.powerUp > 0 || (f.atk && f.atk.move.id === 'ssj' && f.atk.t >= 30)) && assets.frames(realCh + '_ssj') || assets.frames(realCh));
    if (FR && FR.idle) {
      drawFrameSprite(ctx, FR, realCh, f, g, p, s, extra);
      ctx.restore();
      if (f.char === 'ramo' && p.tail) { ctx.save(); ctx.translate(f.x, f.y); ctx.scale(flip, 1); drawCrocTail(ctx, g.frame, 0.85 * p.tail, true); ctx.restore(); }
      return;
    }
    if (rimFx) ctx.filter = rimLive;   // older art paths (no sprite sheets): live filter
    // illustrated full-pose override
    const poseImg = assets && assets.pose(ch, key);
    if (poseImg) {
      drawPoseImage(ctx, poseImg, p, f, g, assets, ch);
      ctx.restore();
      return;
    }

    ctx.translate(0, p.y);
    if (p.rot) { ctx.translate(0, -D.hip); ctx.rotate(p.rot); ctx.translate(0, D.hip); }
    ctx.scale(1 / Math.sqrt(p.sq), p.sq);

    const hip = { x: 0, y: -D.hip };
    const sh = { x: hip.x + Math.sin(p.lean) * D.torso, y: hip.y - Math.cos(p.lean) * D.torso };
    const neck = { x: hip.x + Math.sin(p.lean) * (D.torso + D.neck), y: hip.y - Math.cos(p.lean) * (D.torso + D.neck) };
    const headC = { x: neck.x + Math.sin(p.lean + p.head) * D.headR * 0.95 + p.hx, y: neck.y - Math.cos(p.lean + p.head) * D.headR * 0.95 + p.hy };

    const arm = (s0, e0, side) => {
      const so = { x: sh.x + side * (puppetParts ? 7 : 3), y: sh.y + (puppetParts ? 7 : 4) };
      const el = { x: so.x + Math.sin(s0) * D.upper, y: so.y + Math.cos(s0) * D.upper };
      const hand = { x: el.x + Math.sin(s0 - e0) * D.fore, y: el.y + Math.cos(s0 - e0) * D.fore };
      return { so, el, hand };
    };
    const legs = (side) => {
      const hp = { x: hip.x + side * 5, y: hip.y };
      if (p.plant && !(side > 0 && p.freeF > 0.5) && !(side < 0 && p.freeB > 0.5)) {
        const tgt = { x: (side > 0 ? p.fFx : p.fBx), y: -p.y + (side > 0 ? p.fFy : p.fBy) };
        // compensate root offset so feet stay planted on the surface
        const r = ik(hp, { x: tgt.x, y: tgt.y }, D.thigh, D.shin, 1);
        return { hp, knee: r.knee, foot: r.foot };
      }
      const h = side > 0 ? p.lFh : p.lBh, k = side > 0 ? p.lFk : p.lBk;
      const knee = { x: hp.x + Math.sin(h) * D.thigh, y: hp.y + Math.cos(h) * D.thigh };
      const foot = { x: knee.x + Math.sin(h + k) * D.shin, y: knee.y + Math.cos(h + k) * D.shin };
      return { hp, knee, foot };
    };
    const aF = arm(p.aFs, p.aFe, 1), aB = arm(p.aBs, p.aBe, -1);
    const lF = legs(1), lB = legs(-1);
    const parts = assets && assets.parts && assets.parts(ch);
    if (parts) {
      drawPuppet(ctx, parts, ch, D, p, s, g, f, { hip, sh, neck, headC, aF, aB, lF, lB }, extra);
      ctx.restore();
      if (f.char === 'ramo' && p.tail) { ctx.save(); ctx.translate(f.x, f.y); ctx.scale(flip, 1); drawCrocTail(ctx, g.frame, 0.85 * p.tail, true); ctx.restore(); }
      return;
    }

    const shade = (c) => c;
    // ---------- back layers
    // back arm
    limb2(ctx, aB.so, aB.el, aB.hand, 13, 11, pal.shirtShade, null, INK);
    if (ch === 'ramo') { limb2(ctx, aB.el, aB.el, aB.hand, 9, 9, pal.skinShade, null, INK); }
    circ(ctx, aB.hand.x, aB.hand.y, 6.5, pal.skinShade, INK, 3);
    // back leg
    limb2(ctx, lB.hp, lB.knee, lB.foot, 15, 13, pal.pantsShade, null, INK);
    shoe(ctx, lB.foot.x, lB.foot.y, 0, '#cfcac2', 18);


    // ---------- torso
    ctx.save(); ctx.translate(hip.x, hip.y); ctx.rotate(p.lean);
    {
      // tropical shirt with shirt-hem secondary motion
      const hem = s.shirt * 10;
      ctx.beginPath();
      ctx.moveTo(-22, 10 + hem * 0.3); ctx.lineTo(-23, -D.torso + 4); ctx.lineTo(-10, -D.torso - 4); ctx.lineTo(14, -D.torso - 4); ctx.lineTo(25, -D.torso + 5);
      ctx.lineTo(24 + hem * 0.6, 10 - hem * 0.4); ctx.quadraticCurveTo(2, 15 + hem, -22, 10 + hem * 0.3); ctx.closePath();
      ctx.fillStyle = pal.shirt; ctx.fill();
      ctx.save(); ctx.clip();
      // white palm-leaf print
      ctx.fillStyle = pal.leaf;
      const leaves = [[-12, -38, 0.6], [10, -30, -0.4], [-4, -16, 0.2], [14, -6, 1.1], [-16, 2, -0.8], [2, -46, 1.4], [-18, -22, 2.0], [18, -44, -1.2], [4, 4, 0.5]];
      leaves.forEach(([lx, ly, la]) => {
        ctx.save(); ctx.translate(lx, ly); ctx.rotate(la);
        ctx.beginPath(); ctx.ellipse(0, 0, 11, 3.5, 0, 0, TAU); ctx.fill();
        ctx.strokeStyle = pal.leaf; ctx.lineWidth = 1.3;
        for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(i * 2.5, 0); ctx.lineTo(i * 2.5 + 2, i % 2 ? 6 : -6); ctx.stroke(); }
        ctx.restore();
      });
      ctx.globalAlpha = 0.35; ctx.fillStyle = '#000'; ctx.fillRect(-20, -D.torso, 12, D.torso + 16); ctx.globalAlpha = 1;
      ctx.restore();
      ctx.strokeStyle = INK; ctx.lineWidth = 4.5; ctx.stroke();
      // open collar + grey tee
      blob(ctx, [0, -D.torso - 3, 10, -D.torso - 3, 6, -D.torso + 12], pal.tee, INK, 2.5);
      ctx.strokeStyle = 'rgba(255,160,90,0.7)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(rim * flip > 0 ? 24 : -22, 4); ctx.lineTo(rim * flip > 0 ? 25 : -23, -D.torso + 5); ctx.stroke();
    }
    ctx.restore();

    // ---------- front leg
    limb2(ctx, lF.hp, lF.knee, lF.foot, 15, 13, pal.pants, pal.pantsShade, INK);
    shoe(ctx, lF.foot.x, lF.foot.y, 0, pal.shoe, 19);

    // ---------- head
    const headImg = assets && assets.head(ch);
    ctx.save(); ctx.translate(headC.x, headC.y); ctx.rotate(p.lean * 0.3 + p.head);
    if (headImg) {
      const sz = D.headR * 3.1;
      ctx.drawImage(headImg, -sz / 2, -sz * 0.6, sz, sz);
    } else {
      drawRamoHead(ctx, D.headR, p, s, f, { rim: rim * flip });
    }
    ctx.restore();

    // ---------- front arm + props
    {
      // short sleeve then skin forearm + watch
      const mid = { x: lerp(aF.so.x, aF.el.x, 0.6), y: lerp(aF.so.y, aF.el.y, 0.6) };
      limb2(ctx, aF.so, mid, mid, 15, 15, pal.shirt, null, INK);
      limb2(ctx, mid, aF.el, aF.hand, 10, 9.5, pal.skin, null, INK);
      seg(ctx, mid.x, mid.y, mid.x, mid.y, 16, pal.shirt);
      const wx = lerp(aF.el.x, aF.hand.x, 0.75), wy = lerp(aF.el.y, aF.hand.y, 0.75);
      circ(ctx, wx, wy, 5, pal.watch, INK, 2.5);
      circ(ctx, aF.hand.x, aF.hand.y, 7, pal.skin, INK, 3);
      if (p.phone) {
        // phone in the back hand for the selfie
        ctx.save(); ctx.translate(aB.hand.x + 4, aB.hand.y - 10); ctx.rotate(0.15);
        ctx.fillStyle = '#2a2236'; ctx.fillRect(-5, -16, 10, 28); ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.strokeRect(-5, -16, 10, 28);
        ctx.fillStyle = 'rgba(200,150,255,0.9)'; ctx.fillRect(-5, -16, 3, 28); // purple case edge
        circ(ctx, 1, -11, 2, '#111');
        ctx.restore();
      }
    }
    // spectral croc jaw around the shoulders
    if (f.char === 'ramo' && (p.jaw > 0.01 || p.jawA > 0.01)) {
      ctx.save(); ctx.translate(sh.x - 30, sh.y - 14);
      drawCrocJaw(ctx, p.jaw, 0.25 + 0.75 * Math.max(p.jaw, p.jawA), g.frame);
      ctx.restore();
    }
    ctx.restore();
    if (f.char === 'ramo' && p.tail) { ctx.save(); ctx.translate(f.x, f.y); ctx.scale(flip, 1); drawCrocTail(ctx, g.frame, 0.85 * p.tail, true); ctx.restore(); }
  }

  // ------------------------------------------------ frame-by-frame sprites
  // Sheet layout (6 frames each, see ART_PROMPTS.md):
  //  idle:  0-3 idle loop, 4 turn, 5 land      walk/run: 0-5 cycle
  //  air:   0 rise, 1 double jump, 2 fall, 3 dodge, 4 hit, 5 KO
  //  punch / kick / special: per-character, mapped in MOVEFRAMES
  const MOVEFRAMES = {
    ramo: {
      r_p1: ['punch', 0, 1], r_p2: ['punch', 0, 2], r_p3: ['punch', 0, 3], r_up: ['punch', 0, 3], r_ap: ['punch', 4, 4],
      r_k1: ['kick', 0, 1], r_k2: ['kick', 0, 2], r_sweep: ['kick', 0, 3], r_ak: ['kick', 0, 4], r_stomp: ['kick', 4, 5],
      tooth: ['punch', 0, 5], chomp: ['special', 0, 1], roll: ['special', 3, 3], frenzy: ['special', 0, 4],
    },
  };
  // The fourth idle drawing is a gesture (phone, flex, salute or head toss)
  // on several sheets. Loop through the relaxed guards in both directions.
  const GUARD = [0, 1, 2, 1];
  const IDLE_ORDER = {
    ramo: [0, 2, 3, 2], abdo: [0, 2, 3, 2], zoubir: [0, 2],
  };
  // Breathing idle (drawing only, never read by the fight). Each fighter holds ONE idle drawing (0) as his base
  // pose and breathes in bands: feet and legs still, the belly and chest rising and widening, and everything above
  // NECK (shoulders, fists, head) carried up as one rigid piece, never stretched. The head moves 3 screen px at most.
  // His other idle drawings are a rare fidget, one every 4 to 8 s, faded in and out.
  // Per fighter: seconds per breath, head travel in world px (low to high), sway in degrees, average seconds
  // between fidgets. The sway runs 1.6 times slower than the breath, so the two never line up.
  const BREATH = {
    hsina: [1.3, 2.0, 0.20, 5.0], kalimiro: [1.4, 2.0, 0.25, 5.2], masteri: [1.5, 2.3, 0.35, 5.4], zoubir: [1.6, 2.4, 0.30, 5.6],
    ramo: [1.8, 2.4, 0.25, 5.8], eshiro: [1.9, 2.3, 0.18, 6.6], bishop: [2.1, 2.5, 0.15, 6.4], abdo: [2.2, 2.6, 0.22, 6.2],
    rikky: [2.3, 2.5, 0.20, 6.0], rouge: [2.4, 2.6, 0.20, 6.3], razzor: [2.5, 2.8, 0.18, 6.6], buoya: [2.6, 2.0, 0.30, 5.5],
    mayyoue: [2.7, 2.5, 0.20, 6.5], jokafi: [2.8, 2.1, 0.30, 5.3],
  };
  const BREATH_DEF = [2, 2.4, 0.22, 6];
  const NECK = 0.52; // fraction of body height: below every chin on the 14 base drawings (checked 15 Dec 2026)
  const BREATH_FADE = 6;   // ticks (100 ms) for one idle drawing to fade into another
  const FIDGET_HOLD = 36;  // ticks a fidget drawing shows (0.6 s), fades not counted
  // Entering idle, the fighter settles into his base pose from his nearest guard drawing (12 ticks, faded both ways).
  const SETTLE = 12;
  // In a mirror match the second fighter breathes 6 % slower, so the two never move in step.
  function breathOf(f) { return BREATH[f.char] || BREATH_DEF; }
  function breathTicks(f) { return Math.round(breathOf(f)[0] * 60 * (f.idx % 2 ? 1.06 : 1)); }
  function fidgetsOf(ch) { return [...new Set(IDLE_ORDER[ch] || GUARD)].filter(i => i !== 0); }
  function fidgetGap(f, n) { // 0.8 to 1.2 times the fighter's average gap: 4 to 8 s, never the same rhythm twice
    let seed = (f.idx || 0) * 7.1; for (const c of f.char || '') seed += c.charCodeAt(0);
    const r = Math.sin(n * 12.9898 + seed * 78.233) * 43758.5453;
    return Math.round(breathOf(f)[3] * 60 * (0.8 + 0.4 * (r - Math.floor(r))));
  }
  // Which idle drawing shows now, the one it replaced (-1 = none) and how many ticks ago that changed.
  function idleLoop(f) {
    const t = f.stateT || 0, fid = fidgetsOf(f.char);
    if (!fid.length) return { idx: 0, prev: -1, k: t };
    if (t < SETTLE) return { idx: fid[0], prev: 0, k: t };
    let s = SETTLE + fidgetGap(f, 0), n = 0, end = SETTLE;
    while (t >= s + FIDGET_HOLD) { end = s + FIDGET_HOLD; n++; s = end + fidgetGap(f, n); }
    if (t >= s) return { idx: fid[n % fid.length], prev: 0, k: t - s };
    return { idx: 0, prev: n > 0 ? fid[(n - 1) % fid.length] : fid[0], k: t - end };
  }
  // Is this fighter showing the idle loop right now (the same cases as frameFor's last branch)?
  function inIdleLoop(f, g) {
    if (/^(attack|hitstun|held|dodge|land|run|air|respawn)$/.test(f.state)) return false;
    if ((g.phase === 'victory' && f.idx === g.winner) || (g.phase === 'finalKO' && f.idx === g.loser)) return false;
    return !(f.turnT > 0) && !(f.char === 'ramo' && f.toothCheck > 0);
  }
  const calmMQ = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
  const fxLow = () => !!(root.STAGEART && root.STAGEART.fxLevel && root.STAGEART.fxLevel() === 'low');
  const TURN_GUARD = new Set(['hsina', 'mayyoue', 'razzor', 'masteri', 'rouge', 'rikky', 'kalimiro']);
  const RUN_ORDER = {
    masteri: [1, 2, 3, 4, 5, 3], // cell 0 is standing upright
    kalimiro: [0, 2, 3, 5, 4, 1],
    bishop: [0, 2, 4, 5, 1, 3],
  };
  function turnPose(ch) {
    return ['idle', TURN_GUARD.has(ch) ? 2 : 4];
  }
  function restPose(f) {
    if (f.grounded) return ['idle', 0];
    const i = f.vy < -4 ? 1 : f.vy < 2.5 ? 2 : 3;
    return ['jump', i, ['air', i === 1 ? 0 : 2]];
  }
  function frameFor(f, g, s) {
    const ch = f.char, t = f.stateT;
    if (g.phase === 'victory' && f.idx === g.winner) return ['hurt', 5];
    if (g.phase === 'finalKO' && f.idx === g.loser) return ['hurt', 4];
    switch (f.state) {
      case 'attack': {
        const a = f.atk, mf = MOVEFRAMES[ch] || {};
        const m = mf[a.move.art || a.move.id] || mf[a.move.id];
        if (typeof m === 'function') return m(a, f);
        // special cases that need more than wind-up → strike
        if (a.move.id === 'chomp') { if (a.stuck && a.t > 28 && a.t < 80) return ['special', 2]; return a.t <= 22 ? ['special', 0] : ['special', 1]; }
        if (a.move.id === 'frenzy') {
          if (a.grab) return a.gt >= 48 ? ['special', 3] : ['special', (a.gt % 12) < 8 ? 0 : 1];
          return a.t <= 10 ? ['special', 0] : a.t <= 34 ? ['special', 4] : ['idle', 0];
        }
        if (a.move.id === 'roll') {
          if (a.t < 5) return ['jump', 0, ['air', 0]];
          return a.t <= 30 ? ['special', 3] : ['air', f.vy < 0 ? 0 : 2];
        }
        if (a.move.id === 'apex') return a.t < 14 ? ['punch', 4] : ['special', 1];
        // AI combo sheet: jab, hook, uppercut each get their own wind-up + strike drawing
        const cm = /_(p1|p2|p3)$/.exec(a.move.id || '');
        const mm = cm ? ['combo', { p1: 0, p2: 2, p3: 4 }[cm[1]], { p1: 1, p2: 3, p3: 5 }[cm[1]], m] : m;
        if (!mm) return ['idle', 0];
        if (cm) { const st = a.move.a ? a.move.a[0] : 1; const rec = a.move.a ? (a.t - a.move.a[1]) / (a.move.total - a.move.a[1]) : 0;
          if (rec >= 0.8) return restPose(f);
          return a.t < st ? ['combo', mm[1], mm[3]] : ['combo', mm[2], mm[3]]; }
        if (!m) return ['idle', 0];
        const strikeAt = a.move.a ? a.move.a[0] : (a.move.startup || 1);
        // Some airborne attacks only have a strike drawing. Use tucked legs
        // during anticipation instead of holding the hit for the entire move.
        const aerial = /_(ap|ak|stomp)$/.test(a.move.art || a.move.id);
        if (a.t < strikeAt) return aerial ? ['jump', 2, ['air', 0]] : [m[0], m[1]];
        if (a.move.kind === 'normal') {
          const recovery = (a.t - a.move.a[1]) / (a.move.total - a.move.a[1]);
          if (recovery >= 0.8 || (aerial && recovery >= 0.38)) return restPose(f);
          if (recovery >= 0.38) return [m[0], m[1]];
        }
        return [m[0], m[2]];
      }
      case 'hitstun': case 'held': return ['hurt', f.state === 'held' || f.stateT < 12 || Math.abs(f.vx) + Math.abs(f.vy) < 9 ? 0 : 1];
      case 'dodge': return ['hurt', 2];
      case 'land': return ['jump', 5, ['hurt', 3]];
      case 'run':
        if (f.turnT > 0) return turnPose(ch);
        if (Math.abs(f.vx) < 4.6) return ['walk', Math.floor(s.stride)];
        return ['run', RUN_ORDER[ch]?.[Math.floor(s.stride)] ?? Math.floor(s.stride)];
      case 'air': case 'respawn':
        // AI wall sheet: 0 grab, 1-2 cling, 3 slide, 4 climb hop, 5 kick-off
        if (f.wall) {
          if ((s.wallT || 0) < 7) return ['wall', 0, ['air', 3]];
          if (f.vy > 3) return ['wall', 3, ['air', 3]];
          return ['wall', 1 + (Math.floor(s.wallT / 24) % 2), ['air', 3]];
        }
        if (s.wjT > 0) return ['wall', s.wjClimb ? 4 : 5, ['air', 0]];
        // Compress at the second impulse, then unfold into the normal rise.
        // Stay on the same jump sheet through the apex and descent.
        if (f.djumpT > 17) return ['jump', 2, ['air', 0]];
        // AI jump sheet: 0 takeoff, 1 rising, 2 apex, 3 falling, 4 fast fall, 5 landing squat
        if (f.state === 'air' && t < 5 && f.vy < 0 && !f.djumpT) return ['jump', 0, ['air', 0]];
        if (f.vy < -4) return ['jump', 1, ['air', 0]];
        if (f.vy < 2.5) return ['jump', 2, f.vy < -1 ? ['air', 0] : ['air', 2]];
        if (f.vy < 11 || ch === 'jokafi') return ['jump', 3, ['air', 2]];
        return ['jump', 4, ['air', 2]];
      default: {
        if (f.turnT > 0) return turnPose(ch);
        if (ch === 'ramo' && f.toothCheck > 0) return ['air', 4];
        return ['idle', idleLoop(f).idx];
      }
    }
  }
  const HURT_FALLBACK = [['air', 4], ['air', 4], ['air', 3], ['idle', 5], ['air', 5], ['special', 5]];
  // Edge light + soft shadow from the map's sun, set per fighter by the game. It goes on the sprite image only:
  // as a filter over the whole fighter it also hit Ramo's tail (~280 strokes: ~40 ms a frame during his roll).
  let rimFx = null, rimPx = 1, rimLive = '';
  function setRim(rim, px) {
    if (rim === rimFx && px === rimPx) return;
    rimFx = rim; rimPx = px;
    rimLive = rim ? `drop-shadow(${rim.dx * px}px ${rim.dy * px}px 0 ${rim.col}) drop-shadow(${rim.sx * px}px ${rim.sy * px}px ${rim.sb * px}px ${rim.shadow})` : '';
  }
  // Performance: sprite frames are cut at full source size (~1100 px tall) but drawn ~200-400 screen px tall.
  // Keep a pre-shrunk copy per power-of-two size level, never smaller than what lands on screen, and draw that.
  function frameMip(ctx, fr, fw, fh, sc) {
    if (typeof document === 'undefined' || !fr.img) return null;
    const m = ctx.getTransform(), onScreen = Math.hypot(m.a, m.b) * sc * 1.1; // screen px per source px (+10% margin)
    if (!(onScreen > 0) || onScreen >= 0.5) return null;                         // drawn big: use the original
    const r = Math.pow(2, Math.ceil(Math.log2(onScreen)));                        // 0.25, 0.125, ... (>= onScreen)
    const mips = fr._mips || (fr._mips = {});
    if (mips[r]) return mips[r];
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(fw * r)); c.height = Math.max(1, Math.round(fh * r));
    const x = c.getContext('2d'); x.imageSmoothingQuality = 'high';
    if (fr.sub) x.drawImage(fr.img, fr.src.x, fr.src.y, fr.src.w, fr.src.h, 0, 0, c.width, c.height);
    else x.drawImage(fr.img, 0, 0, c.width, c.height);
    return (mips[r] = c);
  }
  // Before a fight (the GET READY screen): decode these fighters' sheets off the main thread, then make the shrunk
  // copy of every frame for the sizes the camera shows (k = canvas px per view px, zooms = camera zooms to cover).
  // Made mid-fight, each new pose cost 10-40 ms. Each copy (or full-size sheet) is also drawn once as one pixel on
  // ctx (painted over by the scene right after): the GPU does its work for it now, not on the pose's first showing.
  // A few ms per call; returns 0..1 (1 = ready).
  function warmFrames(assets, chars, k, zooms, budgetMs, ctx) {
    if (typeof document === 'undefined' || !assets || !assets.frames) return 1;
    const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
    const t0 = now(), key = k.toFixed(3) + '|' + zooms.join(',');
    const sets = [];
    for (const ch of chars) for (const id of [ch, ch + '_ssj']) { const FR = assets.frames(id); if (FR) for (const n in FR) if (Array.isArray(FR[n])) sets.push(FR[n]); }
    // 1) decode the sheet pictures in the background
    let imgs = 0, ready = 0;
    for (const set of sets) for (const fr of set) {
      const im = fr && fr.img; if (!im || !im.decode || im._dec === 2) continue;
      if (!im._dec) { im._dec = 1; im.decode().catch(() => {}).then(() => { im._dec = 2; }); }
      imgs++;
    }
    for (const set of sets) for (const fr of set) if (fr && fr.img && fr.img._dec === 2) ready++;
    if (imgs && (now() - (warmFrames.t0 || (warmFrames.t0 = t0))) < 4000) return 0.3 * ready / (ready + imgs);
    warmFrames.t0 = 0;
    // 2) the shrunk copies
    let total = 0, done = 0;
    for (const set of sets) for (const fr of set) {
      if (!fr || !fr.img) continue; total++;
      if (fr._warm === key) { done++; continue; }
      if (now() - t0 > (budgetMs || 6)) continue;
      const sc = fr.scale || set.scale, fw = fr.sub ? fr.src.w : fr.img.width, fh = fr.sub ? fr.src.h : fr.img.height;
      for (const z of zooms) {
        const mip = frameMip({ getTransform: () => ({ a: k * z, b: 0 }) }, fr, fw, fh, sc);
        if (!ctx) continue;
        if (mip) ctx.drawImage(mip, 0, 0, 1, 1);
        else if (fr.sub) ctx.drawImage(fr.img, fr.src.x, fr.src.y, fr.src.w, fr.src.h, 0, 0, 1, 1);
        else ctx.drawImage(fr.img, 0, 0, 1, 1);
      }
      fr._warm = key; done++;
    }
    return total ? 0.3 + 0.7 * done / total : 1;
  }
  // Breathing in bands: the idle picture is cut into thin horizontal bands and each band is lifted by how high it
  // sits on the body (legs 0, chest growing, shoulders and head the full rise) and widened a little at the chest.
  // Each band is stretched to meet the next (2 px overlap), so there is no gap. The bands go into one scratch
  // canvas, which goes on screen in one draw: the sun edge light sees one picture, never the band edges.
  const bandCvs = {}; // one scratch canvas per fighter, never shared within a frame
  const lift = (u, rise) => rise * ease(clamp((u - 0.25) / (NECK - 0.25), 0, 1));               // u = height / body height
  const widen = (u, wide) => { const s = Math.sin(Math.PI * clamp((u - 0.28) / (NECK - 0.28), 0, 1)); return 1 + wide * s * s; };
  function frameRows(ctx, fr, sc) { // where to read the picture's rows: the shrunk copy when there is one
    const fw = fr.sub ? fr.src.w : fr.img.width, fh = fr.sub ? fr.src.h : fr.img.height;
    const mip = frameMip(ctx, fr, fw, fh, sc);
    if (mip) return { img: mip, x: 0, y: 0, r: mip.width / fw, fw, fh };
    return { img: fr.img, x: fr.sub ? fr.src.x : 0, y: fr.sub ? fr.src.y : 0, r: 1, fw, fh };
  }
  function drawBands(x, ctx, fr, sc, k, x0, y0, rise, wide) {
    const R = frameRows(ctx, fr, sc), Hb = fr.h * sc, rowAt = u => fr.ay - u * Hb / sc;
    const cuts = [R.fh];                                     // frame rows, from the feet up
    if (rise || wide) { cuts.push(rowAt(0.25)); for (let i = 1; i <= 12; i++) cuts.push(rowAt(0.25 + (NECK - 0.25) * i / 12)); }
    cuts.push(0);
    const ov = 2 / (k * sc);
    for (let i = 0; i < cuts.length - 1; i++) {
      const yb = clamp(cuts[i], 0, R.fh), ya = clamp(cuts[i + 1], 0, R.fh);
      if (yb - ya <= 0) continue;
      const yb2 = Math.min(R.fh, yb + ov);
      const ua = (fr.ay - ya) * sc / Hb, ub = (fr.ay - yb2) * sc / Hb, kx = widen((ua + ub) / 2, wide);
      const Ya = (ya - fr.ay) * sc - lift(ua, rise), Yb = (yb2 - fr.ay) * sc - lift(ub, rise);
      x.drawImage(R.img, R.x, R.y + ya * R.r, R.fw * R.r, (yb2 - ya) * R.r,
        (-fr.ax * sc * kx - x0) * k, (Ya - y0) * k, R.fw * sc * kx * k, (Yb - Ya) * k);
    }
  }
  function drawBreathing(ctx, set, fr, b, who) {
    const m = ctx.getTransform(), k = Math.hypot(m.a, m.b) || 1, frs = b.from ? [fr, b.from] : [fr];
    b = Object.assign({}, b, { rise: clamp(b.rise, -1.5 / k, 1.5 / k) }); // the head travels 3 screen px at most
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const o of frs) {
      const sc = o.scale || set.scale, fw = o.sub ? o.src.w : o.img.width, fh = o.sub ? o.src.h : o.img.height;
      x0 = Math.min(x0, -o.ax * sc * 1.05); x1 = Math.max(x1, (fw - o.ax) * sc * 1.05);
      y0 = Math.min(y0, -o.ay * sc - Math.abs(b.rise)); y1 = Math.max(y1, (fh - o.ay) * sc);
    }
    x0 -= 4; y0 -= 4; x1 += 4; y1 += 4;
    const W = Math.min(2048, Math.ceil((x1 - x0) * k)), H = Math.min(2048, Math.ceil((y1 - y0) * k));
    const bc = bandCvs[who] || (bandCvs[who] = { cv: document.createElement('canvas'), x: null });
    if (bc.cv.width < W || bc.cv.height < H) { bc.cv.width = Math.max(bc.cv.width, W); bc.cv.height = Math.max(bc.cv.height, H); bc.x = null; }
    const bandX = bc.x || (bc.x = bc.cv.getContext('2d')), bandCv = bc.cv;
    bandX.clearRect(0, 0, W + 1, H + 1);
    bandX.globalAlpha = 1;
    drawBands(bandX, ctx, fr, fr.scale || set.scale, k, x0, y0, b.rise, b.wide);
    if (b.from) { // the drawing before fades out on top of the new one, so the body is never see-through
      bandX.globalAlpha = b.a;
      drawBands(bandX, ctx, b.from, b.from.scale || set.scale, k, x0, y0, b.rise, b.wide);
      bandX.globalAlpha = 1;
    }
    ctx.drawImage(bandCv, 0, 0, W, H, x0, y0, W / k, H / k);
  }
  function drawFrameSprite(ctx, FR, ch, f, g, p, s, extra) {
    const ff = frameFor(f, g, s); let [sheet, idx] = ff;
    let set = FR[sheet];
    if (sheet === 'combo' && (!set || !set[idx])) { const old = ff[2]?.[0] === 'combo' ? null : ff[2]; [sheet, idx] = old ? [old[0], (idx % 2) ? old[2] : old[1]] : ['punch', idx % 2 ? 2 : 0]; set = FR[sheet]; }
    if (sheet === 'wall' && (!set || !set[idx])) { [sheet, idx] = ff[2]; set = FR[sheet]; }
    if (sheet === 'jump' && (!set || !set[idx])) { [sheet, idx] = ff[2] || (idx === 5 ? ['hurt', 3] : ['air', idx < 2 ? 0 : 2]); set = FR[sheet]; }
    if (sheet === 'hurt' && (!set || !set[idx])) { [sheet, idx] = HURT_FALLBACK[idx] || ['air', 4]; set = FR[sheet]; } // fighter without the AI hurt sheet yet
    if (!set || !set[idx]) { // missing sheet → nearest sensible fallback
      if (sheet === 'walk' && FR.run) { set = FR.run; } else { set = FR.idle; idx = 0; }
      if (!set[idx]) idx = 0;
    }
    const fr = set[idx], sc = fr.scale || set.scale;
    const fw = fr.sub ? fr.src.w : fr.img.width, fh = fr.sub ? fr.src.h : fr.img.height;
    const w = fw * sc, h = fh * sc;
    ctx.save();
    // Animate between the illustrated poses around the planted foot.
    if (f.state === 'attack' && f.atk.move.kind === 'normal') {
      const { move, t } = f.atk, [first, last] = move.a;
      const windup = ease(clamp(t / first, 0, 1));
      const settle = 1 - ease(clamp((t - last) / (move.total - last), 0, 1));
      const lean = t < first ? -0.033 * windup : (move.kick ? 0.035 : 0.055) * settle;
      ctx.rotate(lean);
    } else if (f.state === 'attack') {
      const a = f.atk;
      if (a.move.id === 'chefspecial') {
        const since = a.t - (a.move.releases.findLast(t => t <= a.t) ?? -6);
        if (since >= 0 && since < 6) ctx.rotate(0.07 * (1 - ease(since / 6)));
      } else if (sheet === 'special') {
        const dt = a.t - a.move.startup;
        ctx.rotate(dt < 0 ? -0.035 * ease(clamp(a.t / a.move.startup, 0, 1))
          : 0.045 * (1 - ease(clamp(dt / 10, 0, 1))));
      }
    }
    // Breathing idle: breathe in (40 %) and out (60 %) in bands, a small sway around the feet, fidgets faded in and out.
    // Reduced motion (SHAKE: REDUCED or the computer's setting): no breath, no sway, the fades stay.
    // Effects LOW: no fades. Reads only the fighter's own ticks, so it holds still in a hit freeze or a pause.
    let breath = null;
    if (sheet === 'idle' && inIdleLoop(f, g) && typeof document !== 'undefined' && ctx.getTransform) {
      const t = f.stateT || 0, P = breathTicks(f), [, travel, sway] = breathOf(f);
      breath = { rise: 0, wide: 0, from: null, a: 0 };
      if (!((extra && extra.calm) || (calmMQ && calmMQ.matches))) {
        const u = (t % P) / P, b = u < 0.4 ? ease(u / 0.4) : 1 - ease((u - 0.4) / 0.6);
        const v = (2 * b - 1) * ease(Math.min(1, t / 24)); // -1 out .. +1 in, eased in over the first 24 ticks
        breath.rise = travel / 2 * v; breath.wide = 0.025 * v;
        ctx.rotate(sway * Math.PI / 180 * Math.sin(TAU * t / (P * 1.6)));
      }
      const il = idleLoop(f);
      if (il.prev >= 0 && il.prev !== il.idx && il.k < BREATH_FADE && set[il.prev] && !fxLow()) {
        breath.from = set[il.prev]; breath.a = 1 - ease(il.k / BREATH_FADE);
      }
    }
    if (g.phase === 'finalKO' && f.idx === g.loser) { ctx.translate(0, -60); ctx.rotate(g.phaseT * 0.3); ctx.translate(0, 60); }
    // Rikky's atlas already includes a flying pot. Clip around the fingertips
    // so only the simulated projectile travels, with no stationary duplicate.
    if (ch === 'rikky' && sheet === 'special' && idx === 4 && fr.src.x === 1423) {
      ctx.translate((fr.ax - 171) * sc, 0);
      ctx.beginPath();
      for (const [x, y] of [[0, 0], [372, 0], [372, 151], [386, 166], [386, fh], [0, fh]])
        ctx.lineTo((x - fr.ax) * sc, (y - fr.ay) * sc);
      ctx.clip();
    }
    const old = rimFx ? ctx.filter : null; if (rimFx) ctx.filter = rimLive;   // sun edge light: on the sprite only
    if (breath) drawBreathing(ctx, set, fr, breath, f.idx || 0);
    else {
      const mip = frameMip(ctx, fr, fw, fh, sc);
      if (mip) ctx.drawImage(mip, -fr.ax * sc, -fr.ay * sc, w, h);
      else if (fr.sub) ctx.drawImage(fr.img, fr.src.x, fr.src.y, fr.src.w, fr.src.h, -fr.ax * sc, -fr.ay * sc, w, h);
      else ctx.drawImage(fr.img, -fr.ax * sc, -fr.ay * sc, w, h);
    }
    if (rimFx) ctx.filter = old;
    const H = fr.h * sc;
    if (f.char === 'ramo' && (p.jaw > 0.01 || p.jawA > 0.01)) {
      ctx.save(); ctx.translate(-10, -H * 0.72); ctx.scale(0.7, 0.7); drawCrocJaw(ctx, p.jaw, 0.2 + 0.6 * Math.max(p.jaw, p.jawA), g.frame); ctx.restore();
    }
    ctx.restore();
  }

  // ------------------------------------------------ illustrated cut-out puppet
  // Each part image is drawn along its bone: limbs are vertical in the sheet with the joint at the top.
  function bone(ctx, img, a, b, over, dark, widthK) {
    if (!img) return;
    const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
    const ang = Math.atan2(dx, dy);
    const sc = len * (1 + over) / img.height, w = img.width * sc * (widthK || 1);
    ctx.save(); ctx.translate(a.x, a.y); ctx.rotate(-ang);
    if (dark) ctx.filter = 'brightness(0.62) saturate(0.85)';
    ctx.drawImage(img, -w / 2, -len * over, w, img.height * sc); // all overlap tucked into the upper joint
    ctx.restore();
  }
  function drawPuppet(ctx, P_, ch, D, p, s, g, f, J, extra) {
    const { hip, sh, neck, headC, aF, aB, lF, lB } = J;
    // back arm + back leg (shaded); widths come from the art's own aspect ratio
    bone(ctx, P_.upperArm, aB.so, aB.el, 0.28, true);
    bone(ctx, P_.forearm, aB.el, aB.hand, 0.22, true);
    bone(ctx, P_.thigh, lB.hp, lB.knee, 0.25, true);
    bone(ctx, P_.shin, lB.knee, lB.foot, 0.22, true);
    // torso: bottom edge a little below the waist (the shirt/coat covers the hip joint), top at the neck
    if (P_.torso) {
      const im = P_.torso, hgt = D.torsoH, w = im.width * hgt / im.height;
      ctx.save(); ctx.translate(hip.x, hip.y + D.torsoDrop); ctx.rotate(p.lean);
      ctx.drawImage(im, -w / 2, -hgt, w, hgt); ctx.restore();
    }
    // front leg
    bone(ctx, P_.thigh, lF.hp, lF.knee, 0.25, false);
    bone(ctx, P_.shin, lF.knee, lF.foot, 0.22, false);
    // head (with hat/hair) — bottom-center sits on the neck
    const hd = (root.ASSETS && root.ASSETS.head(ch)) || P_.head;
    if (hd) {
      const im = hd, isHD = hd !== P_.head, hgt = D.headH, sc = hgt / im.height, chin = isHD ? D.chin : 0.97;
      ctx.save(); ctx.translate(neck.x + 2, neck.y + 2); ctx.rotate(p.lean * 0.3 + p.head);
      ctx.drawImage(im, -im.width * sc * 0.5, -hgt * chin, im.width * sc, hgt);
      ctx.restore();
    }
    // front arm + phone
    bone(ctx, P_.upperArm, aF.so, aF.el, 0.28, false);
    bone(ctx, P_.forearm, aF.el, aF.hand, 0.22, false);
    if (ch === 'ramo' && p.phone) {
      ctx.save(); ctx.translate(aB.hand.x + 4, aB.hand.y - 10); ctx.rotate(0.15);
      ctx.fillStyle = '#2a2236'; ctx.fillRect(-5, -16, 10, 28); ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.strokeRect(-5, -16, 10, 28); ctx.restore();
    }
    if (f.char === 'ramo' && (p.jaw > 0.01 || p.jawA > 0.01)) {
      ctx.save(); ctx.translate(sh.x - 30, sh.y - 14); drawCrocJaw(ctx, p.jaw, 0.25 + 0.75 * Math.max(p.jaw, p.jawA), g.frame); ctx.restore();
    }
  }

  function drawPoseImage(ctx, img, p, f, g, assets, ch) {
    // Key-pose art: 512x512, character faces right, feet centered at (256, 480).
    const cfg = assets.cfg(ch);
    const scale = cfg.scale, w = img.width * scale, h = img.height * scale;
    ctx.save();
    ctx.translate(0, p.y);
    ctx.scale(1 / Math.sqrt(p.sq), p.sq);
    if (p.rot) { ctx.translate(0, -60); ctx.rotate(p.rot); ctx.translate(0, 60); }
    ctx.rotate(p.lean * 0.35);
    ctx.drawImage(img, -cfg.footX * scale, -cfg.footY * scale, w, h);
    ctx.restore();
    if (f.char === 'ramo' && (p.jaw > 0.01 || p.jawA > 0.01)) { ctx.save(); ctx.translate(-10, -112); drawCrocJaw(ctx, p.jaw, 0.25 + 0.75 * Math.max(p.jaw, p.jawA), g.frame); ctx.restore(); }
    if (f.char === 'ramo' && p.tail) drawCrocTail(ctx, g.frame, 0.85, true);
  }

  // Portrait (procedural bust) for HUD / versus screen
  function drawPortrait(ctx, ch, x, y, size, opts) {
    opts = opts || {};
    const R = DIMS[ch].headR, sc = size / (R * 3.2);
    const s = makeSecondary();
    const p = P({ front: opts.front ? 1 : 0.55, browL: opts.browL || 0, brow: opts.brow || 0, mouth: opts.mouth || 0 });
    ctx.save(); ctx.translate(x, y); ctx.scale(sc * (opts.flip || 1), sc);
    // shoulders
    const pal = PAL[ch];
    blob(ctx, [-R * 1.4, R * 2.6, -R * 1.2, R * 1.35, R * 1.2, R * 1.35, R * 1.4, R * 2.6], pal.shirt, INK, 5);
    {
      ctx.save(); ctx.fillStyle = pal.leaf; [[-R * 0.9, R * 1.9], [R * 0.7, R * 2.0], [-R * 0.2, R * 2.3]].forEach(([lx, ly]) => { ctx.beginPath(); ctx.ellipse(lx, ly, 10, 4, 0.5, 0, TAU); ctx.fill(); }); ctx.restore();
      blob(ctx, [-R * 0.2, R * 1.3, R * 0.25, R * 1.3, 0, R * 2.0], pal.tee, INK, 3);
      drawRamoHead(ctx, R, p, s, null, { rim: -1 });
    }
    ctx.restore();
  }

  root.RIG = { frameFor, drawFighter, setRim, warm: warmFrames, drawPortrait: (ctx, ch, ...r) => drawPortrait(ctx, DIMS[ch] ? ch : 'ramo', ...r), drawCrocJaw, makeSecondary, updateSecondary, poseFor, PAL, INK, DIMS, MOVEFRAMES };
})(typeof window !== 'undefined' ? window : globalThis);
