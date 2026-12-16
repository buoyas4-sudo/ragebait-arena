/* Ragebait Arena puppet lab (ours, branch hsinix-dev). Not part of the game: tools/build.sh copies only index.html,
 * js/ and assets/, so nothing in puppetlab/ ever ships. The plan: docs/PUPPET_PLAN.md.
 *
 * puppet.js: a fighter as a skeleton with parts on it.
 *  - The maths needs no browser (node puppetlab/test.js runs it): pose tables -> skeleton, clips timed on the fight's
 *    own numbers, blends between clips, springs for hair and jacket.
 *  - The painter draws grey blocks now (picture parts come at step 2) into ONE scratch canvas per fighter, put on the
 *    screen with one drawImage: the sun edge light, the hit flash and the dodge fade see one picture, like a sprite.
 *  - It only reads the fighter and the game, never changes them: the fight, and online play, stay exactly the same.
 * Local space: origin at the feet, +x = facing, -y = up, in world px of a 190 px tall body.
 * Angles: radians here, degrees in the tables. Angle a points along (sin a, -cos a): 0 = up, 90 = forward, 180 = down.
 * A bigger angle turns a bone clockwise when the fighter faces right (a spine leans forward, a hanging arm swings back).
 */
(function (root) {
  'use strict';
  const PI = Math.PI, DEG = PI / 180;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = u => u * u * (3 - 2 * u);
  const at = (p, a, l) => ({ x: p.x + Math.sin(a) * l, y: p.y - Math.cos(a) * l });
  const angTo = (p, q) => Math.atan2(q.x - p.x, p.y - q.y);
  const dist = (p, q) => Math.hypot(q.x - p.x, q.y - p.y);
  const wrap = a => a - 2 * PI * Math.floor((a + PI) / (2 * PI)); // to [-PI, PI)
  const hash = (n, s) => { const r = Math.sin(n * 12.9898 + s * 78.233) * 43758.5453; return r - Math.floor(r); };

  // ------------------------------------------------------------------ how a key is reached (u: 0..1 between two keys)
  const EASE = {
    linear: u => u,
    inOut: smooth,                                                   // slow out of the last key, slow into this one
    in: u => u * u,                                                  // starts slow, arrives fast
    out: u => 1 - (1 - u) * (1 - u),                                 // leaves fast, arrives slow
    snap: u => u * u * u,                                            // stays near the last key, lands hard on this one
    over: u => { const v = u - 1; return 1 + 2.9 * v * v * v + 1.9 * v * v; }, // fast, goes about 12 % past, comes back
    settle: u => 1 - Math.exp(-5 * u) * Math.cos(9 * u) * (1 - u),   // arrives with a small wobble
    hold: u => (u >= 1 ? 1 : 0),                                     // keeps the last key, switches on this key's tick
  };

  // ------------------------------------------------------------------ pose channels and their rest values
  // Degrees for angles, world px for positions. L = the lead arm and leg (the far ones: toward the opponent in his
  // guard), R = the rear ones (the near ones, nearer the camera).
  const CH = {
    px: 4, py: -63,   // pelvis (between the hip joints)
    hip: 0, chest: 0, neck: 0, head: 0, // spine: hip is the hips' own lean (0 = upright); the others bend from their parent
    tw: 0, htw: 0,    // twist of chest and hips: 0 = 3/4 front (as drawn), 45 = side, 90 = 3/4 back
    rot: 0,           // the whole body turns around its middle (tumbles)
    sq: 1,            // whole body squash (< 1) and stretch (> 1); the feet stay on the floor
    br: 0,            // breath: px the neck and shoulders rise
    uaL: 180, faL: 0, hdL: 0, sL: 1, // arm: upper arm from the chest (180 = hanging), forearm bend, hand bend, forearm
    uaR: 180, faR: 0, hdR: 0, sR: 1, //      stretch (< 1: points at the camera, > 1: a stretch flash)
    plL: 1, fxL: 14, fyL: 0, frL: 0, thL: 180, shL: 0, ftL: 0, dirL: 1, // leg: plant 1 = the foot is pinned at fx with
    plR: 1, fxR: -10, fyR: 0, frR: 0, thR: 180, shR: 0, ftR: 0, dirR: 1, // lift fy and roll fr (+ heel up), the knee is
    //  found by the solver; plant 0 = thigh / shin / foot angles. dir 1 = the foot points forward, -1 = backward.
    hL: 0, hR: 0,     // hand picture: 0 fist from the side, 1 fist from the front, 2 open, 3 pointing
    zL: 0, zR: 1, zK: 0, // layers: lead forearm over the chest (1) or behind (0); rear arm over the body; lead leg over
    face: 0,          // 0 scowl, 1 angry, 2 hurt, 3 shout, 4 laugh
  };
  const ANGLES = ['hip', 'chest', 'neck', 'head', 'tw', 'htw', 'rot', 'uaL', 'faL', 'hdL', 'uaR', 'faR', 'hdR',
    'frL', 'thL', 'shL', 'ftL', 'frR', 'thR', 'shR', 'ftR'];
  const STEPS = ['hL', 'hR', 'zL', 'zR', 'zK', 'face']; // pictures and layers switch, they never blend
  const NAMES = Object.keys(CH), N = NAMES.length, I = {};
  NAMES.forEach((n, i) => { I[n] = i; });
  const isAng = NAMES.map(n => ANGLES.includes(n)), isStep = NAMES.map(n => STEPS.includes(n));
  const REST = new Float64Array(N);
  NAMES.forEach((n, i) => { REST[i] = isAng[i] ? CH[n] * DEG : CH[n]; });

  function poseFrom(src, base) {
    const o = Float64Array.from(base || REST);
    for (const k in src) {
      if (k === 'base') continue;
      const i = I[k];
      if (i === undefined) throw Error('puppet: unknown channel "' + k + '"');
      o[i] = isAng[i] ? src[k] * DEG : src[k];
    }
    return o;
  }
  function mix(out, a, b, w) {
    for (let i = 0; i < N; i++) out[i] = isStep[i] ? (w < 0.5 ? a[i] : b[i]) : a[i] + (b[i] - a[i]) * w;
    return out;
  }
  function blendShort(out, a, b, w) { // between two clips: angles take the short way round (keys never need to)
    for (let i = 0; i < N; i++) out[i] = isStep[i] ? (w < 0.5 ? a[i] : b[i]) : isAng[i] ? a[i] + wrap(b[i] - a[i]) * w : a[i] + (b[i] - a[i]) * w;
    return out;
  }
  function toTable(P, only) { // a pose back to table numbers (degrees), for the trace tool
    const o = {};
    NAMES.forEach((n, i) => {
      const v = isAng[i] ? Math.round(P[i] / DEG * 10) / 10 : Math.round(P[i] * 100) / 100;
      if (!only || v !== (isAng[i] ? Math.round(REST[i] / DEG * 10) / 10 : REST[i])) o[n] = v;
    });
    return o;
  }

  // ------------------------------------------------------------------ fighters
  const RIGS = {};
  function define(id, spec) {
    const poses = {};
    const get = (name, chain) => {
      if (poses[name]) return poses[name];
      const src = spec.poses[name];
      if (!src) throw Error('puppet ' + id + ': no pose "' + name + '"');
      chain = chain || [];
      if (chain.includes(name)) throw Error('puppet ' + id + ': pose loop at "' + name + '"');
      return (poses[name] = poseFrom(src, src.base ? get(src.base, chain.concat(name)) : null));
    };
    Object.keys(spec.poses).forEach(n => get(n));
    const keysOf = list => list.map(([when, pose, ease]) => {
      if (ease && !EASE[ease]) throw Error('puppet ' + id + ': no ease "' + ease + '"');
      timeOf(when, { hit: 1, hitEnd: 2, end: 3 });
      return { when, name: pose, pose: get(pose), ease: ease || 'inOut' };
    });
    const clips = {};
    for (const k in spec.clips) clips[k] = Object.assign({}, spec.clips[k], { keys: keysOf(spec.clips[k].keys) });
    const cycles = {};
    for (const k in spec.cycles) cycles[k] = Object.assign({}, spec.cycles[k], { base: get(spec.cycles[k].pose) });
    const A = spec.air, H = spec.hit;
    const R = {
      id, dims: spec.dims, look: spec.look, poses, clips, cycles, get,
      idle: Object.assign({}, spec.idle, { base: get(spec.idle.pose) }),
      turn: Object.assign({}, spec.turn, { a: get(spec.turn.pose), b: get(spec.turn.to) }),
      air: Object.assign({}, A, { byVy: A.byVy.map(([v, p]) => [v, get(p)]), takeoff: get(A.takeoff), tuck: get(A.tuck) }),
      hit: Object.assign({}, H, { up: get(H.up), down: get(H.down), impact: get(H.impact) }),
    };
    RIGS[id] = R;
    return R;
  }
  function has(id) { return !!RIGS[id]; }

  // ------------------------------------------------------------------ clips: when, which pose, how
  // A key's time is a tick number or the move's own numbers: start, hit (first hit tick), hitEnd (last hit tick), end
  // (the move's total), each with +/- ticks. So the animation follows the frame data if the combat plan changes it.
  function timeOf(when, T) {
    if (typeof when === 'number') return when;
    const m = /^(start|hit|hitEnd|end)([+-]\d+(?:\.\d+)?)?$/.exec(when);
    if (!m) throw Error('puppet: bad key time "' + when + '"');
    return (m[1] === 'start' ? 0 : T[m[1]]) + (m[2] ? +m[2] : 0);
  }
  function moveTimes(move) {
    const hit = move.a ? move.a[0] : (move.startup || 0) + 1;
    return { hit, hitEnd: move.a ? move.a[1] : hit + 2, end: move.total };
  }
  function sampleKeys(keys, t, T, out, info) {
    let t0 = timeOf(keys[0].when, T);
    if (t <= t0 || keys.length === 1) { out.set(keys[0].pose); if (info) { info.key = keys[0].name; info.fast = false; } return out; }
    for (let i = 1; i < keys.length; i++) {
      const t1 = timeOf(keys[i].when, T);
      if (t <= t1) {
        const n = Math.max(1e-9, t1 - t0), E = EASE[keys[i].ease], u = clamp((t - t0) / n, 0, 1), w = E(u);
        mix(out, keys[i - 1].pose, keys[i].pose, w);
        // a "fast" tick covers most of a key-to-key change at once: a snap on purpose, not a pop
        if (info) {
          const dw = Math.abs(w - E(clamp((t - 1 - t0) / n, 0, 1))), strike = /^(snap|over|hold)$/.test(keys[i].ease);
          info.key = keys[i].name; info.fast = dw > 0.45 || (strike && dw > 0.2);
        }
        return out;
      }
      t0 = t1;
    }
    out.set(keys[keys.length - 1].pose);
    if (info) { info.key = keys[keys.length - 1].name; info.fast = false; }
    return out;
  }
  // Walk and run cycles: the phase moves with the distance the fighter really travelled, so a foot on the floor
  // stays put on the floor (it slides back under the body exactly as fast as the body moves forward).
  function sampleCycle(C, phi, out, info) {
    out.set(C.base);
    const c1 = Math.cos(2 * PI * phi), bob = Math.cos(4 * PI * (phi - C.low));
    out[I.py] += C.bob * bob;                       // lowest at phi = low and low + 0.5
    out[I.hip] += C.rock * DEG * bob;
    out[I.head] -= C.rock * DEG * bob * 0.8;        // the head stays level
    out[I.tw] += C.twist * DEG * c1;
    out[I.htw] -= C.hipTwist * DEG * c1;
    out[I.uaL] += C.arm * DEG * c1;                 // phi 0: the lead foot lands, the lead arm is back
    out[I.uaR] -= C.arm * DEG * c1;
    out[I.faL] -= C.elbow * DEG * Math.max(0, -c1); // the arm in front bends more
    out[I.faR] -= C.elbow * DEG * Math.max(0, c1);
    const beta = C.stance, travel = beta * C.stride;
    for (const s of ['L', 'R']) {
      const psi = (phi + (s === 'L' ? 0 : 0.5)) % 1;
      let x, lift = 0, roll, stance;
      if (psi < beta) {                             // on the floor: heel down, flat, heel up
        const u = psi / beta;
        x = (0.5 - u) * travel;
        roll = u < 0.15 ? -C.heel * (1 - u / 0.15) : u > 0.8 ? C.toeOff * (u - 0.8) / 0.2 : 0;
        stance = u >= 0.15 && u <= 0.8;
      } else {                                      // in the air: from behind to in front, lifted
        const u = (psi - beta) / (1 - beta);
        x = (smooth(u) - 0.5) * travel;
        lift = C.lift * Math.sin(PI * Math.pow(u, C.liftBias || 1));
        roll = lerp(C.toeOff, -C.heel, smooth(u));
        stance = false;
      }
      out[I['fx' + s]] = C.center[s] + x;
      out[I['fy' + s]] = lift;
      out[I['fr' + s]] = roll * DEG;
      out[I['pl' + s]] = 1;
      out[I['dir' + s]] = 1;
      if (info) info['stance' + s] = stance;
    }
    return out;
  }

  // ------------------------------------------------------------------ the skeleton: pose numbers -> joints
  function twoBone(A, T, a, b, bend) { // knee (or elbow) between A and T; bend +1 = in front, -1 = behind, 0 = straight
    let dx = T.x - A.x, dy = T.y - A.y;
    const dd = Math.hypot(dx, dy) || 1e-6, dc = clamp(dd, Math.abs(a - b) + 1e-3, a + b - 1e-3);
    dx *= dc / dd; dy *= dc / dd;
    const base = Math.atan2(dx, -dy);
    const alpha = Math.acos(clamp((a * a + dc * dc - b * b) / (2 * a * dc), -1, 1));
    const a1 = base - bend * alpha, mid = at(A, a1, a);
    return { a1, a2: angTo(mid, { x: A.x + dx, y: A.y + dy }) };
  }
  function leg(D, P, hip, aHip, s) {
    const pl = clamp(P[I['pl' + s]], 0, 1), dv = P[I['dir' + s]], dir = dv >= 0 ? 1 : -1;
    const aThF = aHip + P[I['th' + s]], aShF = aThF + P[I['sh' + s]];
    let aTh = aThF, aSh = aShF, aFt = aShF - dir * (PI / 2 - P[I['ft' + s]]);
    if (pl > 0) {
      const r = P[I['fr' + s]];
      // ankle height that keeps the lowest point of the sole on the floor at this roll
      const up = Math.max(D.toe * Math.sin(r), -D.heel * Math.sin(r)) + D.ankle * Math.cos(r);
      const k = twoBone(hip, { x: P[I['fx' + s]], y: -(up + Math.max(0, P[I['fy' + s]])) }, D.thigh, D.shin, clamp(dv * 2, -1, 1));
      const aFtP = dir * (PI / 2 + r);
      if (pl >= 1) { aTh = k.a1; aSh = k.a2; aFt = aFtP; }
      else { aTh += wrap(k.a1 - aTh) * pl; aSh += wrap(k.a2 - aSh) * pl; aFt += wrap(aFtP - aFt) * pl; }
    }
    const kne = at(hip, aTh, D.thigh), ank = at(kne, aSh, D.shin);
    return { kne, ank, aTh, aSh, aFt, dir, len: clamp(Math.abs(dv), 0.08, 1) }; // len < 1: the foot is turning round
  }
  const JOINTS = ['pel', 'waist', 'neckB', 'headP', 'headC', 'shoL', 'shoR', 'elbL', 'hndL', 'elbR', 'hndR', 'hipL', 'hipR',
    'kneL', 'ankL', 'kneR', 'ankR', 'toeL', 'heeL', 'toeR', 'heeR'];
  function solve(R, P) {
    const D = R.dims, J = { P };
    const pel = { x: P[I.px], y: P[I.py] };
    const aHip = P[I.hip], aChest = aHip + P[I.chest], aNeck = aChest + P[I.neck], aHead = aNeck + P[I.head], br = P[I.br];
    const waist = at(pel, aHip, D.hip);
    const neckB = at(waist, aChest, D.chest + br);
    const headP = at(neckB, aNeck, D.neck);
    const headC = at(headP, aHead, D.headC);
    // the shoulders slide across the chest with its twist (3/4 front: apart; side: together)
    const spread = D.shoW * Math.cos(PI / 4 + P[I.tw]);
    const sBase = at(waist, aChest, D.chest - D.shoDrop + br), fwd = aChest + PI / 2;
    const shoL = at(sBase, fwd, D.shoFwd + spread), shoR = at(sBase, fwd, D.shoFwd - spread);
    const arm = (sho, ua, fa, hd, st) => {
      const aUa = aChest + ua, elb = at(sho, aUa, D.upper), aFa = aUa + fa;
      return { elb, hnd: at(elb, aFa, D.fore * st), aUa, aFa, aHd: aFa + hd };
    };
    const aL = arm(shoL, P[I.uaL], P[I.faL], P[I.hdL], P[I.sL]), aR = arm(shoR, P[I.uaR], P[I.faR], P[I.hdR], P[I.sR]);
    const hs = D.hipW * Math.cos(PI / 4 + P[I.htw]);
    const hipL = at(pel, aHip + PI / 2, hs), hipR = at(pel, aHip + PI / 2, -hs);
    const lL = leg(D, P, hipL, aHip, 'L'), lR = leg(D, P, hipR, aHip, 'R');
    Object.assign(J, {
      pel, waist, neckB, headP, headC, shoL, shoR, elbL: aL.elb, hndL: aL.hnd, elbR: aR.elb, hndR: aR.hnd,
      hipL, hipR, kneL: lL.kne, ankL: lL.ank, kneR: lR.kne, ankR: lR.ank,
      a: {
        hip: aHip, chest: aChest, neck: aNeck, head: aHead, uaL: aL.aUa, faL: aL.aFa, hdL: aL.aHd, uaR: aR.aUa, faR: aR.aFa,
        hdR: aR.aHd, thL: lL.aTh, shL: lL.aSh, ftL: lL.aFt, thR: lR.aTh, shR: lR.aSh, ftR: lR.aFt,
      },
    });
    for (const [s, l] of [['L', lL], ['R', lR]]) { // the sole's two ends: toe and heel
      const down = l.aFt + l.dir * PI / 2;
      J['toe' + s] = at(at(l.ank, l.aFt, D.toe * l.len), down, D.ankle);
      J['hee' + s] = at(at(l.ank, l.aFt, -D.heel * l.len), down, D.ankle);
    }
    const rot = P[I.rot];
    if (rot) { // the whole body turns around its middle
      const c = { x: pel.x, y: pel.y - D.mid }, cs = Math.cos(rot), sn = Math.sin(rot);
      for (const k of JOINTS) {
        const p = J[k], x = p.x - c.x, y = p.y - c.y;
        J[k] = { x: c.x + x * cs - y * sn, y: c.y + y * cs + x * sn };
      }
      for (const k in J.a) J.a[k] += rot;
    }
    return J;
  }

  // ------------------------------------------------------------------ choosing the clip (mirrors RIG.frameFor's cases)
  function choose(R, f, g, s) {
    if (g.phase === 'victory' && f.idx === g.winner) return null;  // not in the puppet yet: the drawing shows
    if (g.phase === 'finalKO' && f.idx === g.loser) return null;
    switch (f.state) {
      case 'attack': {
        const a = f.atk, mv = a && a.move;
        const clip = mv && (R.clips[mv.id] || (mv.art && R.clips[mv.art]));
        if (!clip) return null;
        return { id: 'atk', key: a, clip, t: a.t, T: moveTimes(mv), blend: clip.blend == null ? 2 : clip.blend };
      }
      case 'hitstun': return { id: 'hit', key: f.lastHitT, blend: 0 };
      case 'land': return { id: 'land', blend: 0 };
      case 'run':
        if (f.turnT > 0) return { id: 'turn', blend: 0 };
        return Math.abs(f.vx) < 4.6 ? { id: 'walk', blend: 5 } : { id: 'run', blend: 5 };
      case 'air': case 'respawn':
        if (f.wall || (s && s.wjT > 0)) return null;
        return { id: 'air', blend: 4 };
      case 'idle':
        return f.turnT > 0 ? { id: 'turn', blend: 0 } : { id: 'idle', blend: 9 };
      default: return null; // held, dodge: later steps
    }
  }

  // ------------------------------------------------------------------ memory per fighter (drawing only)
  const MEM = new WeakMap();
  function newMem() {
    return {
      clock: -1, done: false, J: null, last: null, id: null, key: undefined, age: 0, from: null, blendN: 0, blendT: 0,
      x: null, vx: 0, vy: 0, prevVyId: null, facing: 0, phase: 0, lean: 0, leanV: 0, hit: null, fromGround: false,
      spr: { p1: null, p2: null, c: [0, 1, 2].map(() => ({ x: 0, y: 0, vx: 0, vy: 0 })), hem: 0, hemV: 0, q1: null, q2: null },
    };
  }
  function memOf(g, f) {
    let list = MEM.get(g);
    if (!list) MEM.set(g, (list = []));
    return list[f.idx || 0] || (list[f.idx || 0] = newMem());
  }

  function sampleClip(R, c, f, mem, out, info, calm) {
    const D = R.dims;
    switch (c.id) {
      case 'atk': sampleKeys(c.clip.keys, c.t, c.T, out, info); break;
      case 'idle': {
        const B = R.idle, t = mem.age, per = Math.round(B.breath * 60 * (f.idx % 2 ? 1.06 : 1));
        out.set(B.base);
        if (!calm) { // breathe in (40 %) and out (60 %), eased in over the first 24 ticks, like the drawn idle
          const u = (t % per) / per, b = u < 0.4 ? smooth(u / 0.4) : 1 - smooth((u - 0.4) / 0.6);
          const v = (2 * b - 1) * smooth(Math.min(1, t / 24));
          out[I.br] += B.rise * v;
          out[I.chest] -= B.open * DEG * v;
          out[I.hip] += B.sway * DEG * Math.sin(2 * PI * t / (per * 1.6));
          if (B.bounce) { // the knees pump lightly, the fists roll a little, the head stays steady
            const bp = Math.round(B.bounceT * 60), w = 2 * PI * t / bp, ramp = smooth(Math.min(1, t / 30));
            const dip = (0.5 - 0.5 * Math.cos(w)) * ramp;
            out[I.py] += B.bounce * dip;
            out[I.head] -= 1.5 * DEG * dip;
            out[I.uaL] += B.roll * DEG * Math.sin(w) * ramp; out[I.faL] -= B.roll * DEG * Math.cos(w) * ramp;
            out[I.uaR] -= B.roll * DEG * Math.sin(w + 1) * ramp;
          }
        }
        break;
      }
      case 'walk': case 'run': sampleCycle(R.cycles[c.id], mem.phase, out, info); break;
      case 'turn': mix(out, R.turn.a, R.turn.b, smooth(clamp((7 - (f.turnT || 0)) / 7, 0, 1))); break;
      case 'land': {
        const dur = Math.max(1, (f.stateT || 0) + (f.landT || 0));
        sampleKeys(R.clips.land.keys, f.stateT || 0, { hit: 1, hitEnd: 1, end: dur }, out, info);
        break;
      }
      case 'air': {
        const A = R.air, vy = mem.vy, pts = A.byVy; // smoothed: the game's jump-cut halves vy in one tick
        if (vy <= pts[0][0]) out.set(pts[0][1]);
        else if (vy >= pts[pts.length - 1][0]) out.set(pts[pts.length - 1][1]);
        else for (let i = 1; i < pts.length; i++) if (vy <= pts[i][0]) { mix(out, pts[i - 1][1], pts[i][1], smooth((vy - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0]))); break; }
        if (f.djumpT > 0) mix(out, A.tuck, out, smooth(clamp((22 - f.djumpT) / A.djumpOpen, 0, 1)));
        else if (mem.fromGround && mem.age < A.takeoffT && vy < 0) mix(out, A.takeoff, out, smooth(mem.age / A.takeoffT));
        break;
      }
      case 'hit': {
        const H = R.hit, h = mem.hit, t = mem.age;
        if (!h.launch) {
          sampleKeys(R.clips[h.back ? 'hitLight' : 'hitLightBehind'].keys, t, { hit: 1, hitEnd: 1, end: h.dur }, out, info);
          break;
        }
        // launched: the body follows its flight (up, then down), after a short impact pose; strong hits tumble once
        mix(out, H.up, H.down, smooth(clamp((mem.vy + 6) / 14, 0, 1)));
        if (t < H.impactT) mix(out, H.impact, out, smooth(t / H.impactT));
        if (h.kb >= H.tumbleKb) out[I.rot] -= 2 * PI * smooth(clamp(t / h.dur, 0, 1));
        if (!h.back) { out[I.rot] = -out[I.rot]; out[I.hip] = -out[I.hip]; out[I.chest] = -out[I.chest]; }
        break;
      }
    }
    if (calm) { out[I.sL] = Math.min(out[I.sL], 1.02); out[I.sR] = Math.min(out[I.sR], 1.02); } // no stretch flashes
    return out;
  }

  // The pose of a fighter now. Worked out once per fight tick (g.matchT, or g.phaseT after the fight), so it holds
  // still in a pause and in a hit freeze; drawing the same tick again returns the same joints.
  function pose(f, g, s, opt) {
    const R = f && RIGS[f.char];
    if (!R || !g) return null;
    const mem = memOf(g, f), clock = (g.matchT || 0) + (g.phaseT || 0);
    if (clock === mem.clock && mem.done) return mem.J;
    if (clock < mem.clock) Object.assign(mem, newMem());           // a new match on the same game object
    const calm = !!(opt && opt.calm), c = choose(R, f, g, s);
    const dx = mem.x == null ? 0 : f.x - mem.x;
    const flipped = !!mem.facing && mem.facing !== f.facing;
    mem.clock = clock; mem.done = true; mem.x = f.x;
    if (!c) { // the drawing shows: forget the pose, so the next clip starts clean
      Object.assign(mem, { J: null, last: null, id: null, key: undefined, facing: f.facing, vx: f.vx });
      mem.spr.p1 = mem.spr.q1 = null;
      return null;
    }
    if (c.id !== mem.id || c.key !== mem.key) {
      mem.fromGround = /^(idle|walk|run|land|turn)$/.test(mem.id || '');
      mem.from = c.blend > 0 && mem.last && !flipped ? Float64Array.from(mem.last) : null;
      if (mem.from) mem.from[I.rot] = wrap(mem.from[I.rot]);
      if ((c.id === 'walk' || c.id === 'run') && mem.id !== 'walk' && mem.id !== 'run') mem.phase = R.cycles[c.id].enter || 0;
      if (c.id === 'hit') {
        const kb = f.launchSpeed || 0;
        mem.hit = {
          kb, vx: f.vx, vy: f.vy, dur: Math.max(1, f.hitstun || 1),
          back: Math.sign(f.vx || -f.facing) !== f.facing, // pushed away from where he faces (hit from the front)
          launch: !f.grounded || f.vy < -2 || kb >= R.hit.launchKb,
        };
      }
      Object.assign(mem, { id: c.id, key: c.key, age: 0, blendN: c.blend, blendT: 0 });
    } else { mem.age++; mem.blendT++; }
    if (flipped) mem.from = null;
    mem.vy = mem.age === 0 && c.id !== mem.prevVyId ? f.vy : mem.vy + (f.vy - mem.vy) * 0.3; // vertical speed, smoothed
    mem.prevVyId = c.id;
    if (c.id === 'walk' || c.id === 'run') mem.phase = (mem.phase + Math.abs(dx) / R.cycles[c.id].stride) % 1;
    // lean into speed changes (a spring on the acceleration), in idle, walk and turn
    const acc = (f.vx - mem.vx) * f.facing;
    mem.leanV += (clamp(acc * R.look.lean, -R.look.leanMax, R.look.leanMax) - mem.lean) * 0.25; mem.leanV *= 0.7; mem.lean += mem.leanV;
    if (calm) mem.lean *= 0.5;
    const info = { clip: c.id, t: c.id === 'atk' ? c.t : mem.age, key: null, fast: false };
    const P = sampleClip(R, c, f, mem, new Float64Array(N), info, calm);
    if (c.id === 'idle' || c.id === 'walk' || c.id === 'turn') P[I.hip] += mem.lean * DEG;
    if (mem.from && mem.blendT < mem.blendN) { info.blend = (mem.blendT + 1) / (mem.blendN + 1); blendShort(P, mem.from, P, smooth(info.blend)); }
    const J = solve(R, P);
    stepSprings(R, mem, J, f, calm);
    J.info = info; J.rig = R.id; J.facing = f.facing;
    J.hair = mem.spr.c.map(o => ({ x: o.x * f.facing, y: o.y }));
    J.hem = mem.spr.hem * f.facing;
    J.blink = blinkOf(f, clock);
    mem.last = P; mem.J = J; mem.facing = f.facing; mem.vx = f.vx;
    return J;
  }
  // Hair clumps and the jacket hem lag behind the body: springs on the head's and the hips' real movement, in world
  // space (so a turn swings them through). One step per fight tick.
  function stepSprings(R, mem, J, f, calm) {
    const sp = mem.spr, H = R.look.hair, gain = calm ? 0.35 : 1;
    const hx = f.x + J.headC.x * f.facing, hy = f.y + J.headC.y;
    if (!sp.p1 || Math.abs(hx - sp.p1.x) > 90 || Math.abs(hy - sp.p1.y) > 90) sp.p1 = sp.p2 = { x: hx, y: hy };
    const vx = hx - sp.p1.x, vy = hy - sp.p1.y, ax = vx - (sp.p1.x - sp.p2.x), ay = vy - (sp.p1.y - sp.p2.y);
    sp.p2 = sp.p1; sp.p1 = { x: hx, y: hy };
    H.forEach((h, i) => {
      const o = sp.c[i];
      const tx = clamp(-vx * h.drag, -h.lim, h.lim) * gain, ty = clamp(-vy * h.drag * 0.6, -h.lim, h.lim) * gain;
      o.vx += (tx - o.x) * h.k - ax * h.gain * gain; o.vy += (ty - o.y) * h.k - ay * h.gain * gain;
      o.vx *= h.damp; o.vy *= h.damp;
      o.x = clamp(o.x + o.vx, -h.lim, h.lim); o.y = clamp(o.y + o.vy, -h.lim, h.lim);
    });
    const E = R.look.hem, qx = f.x + J.pel.x * f.facing;
    if (!sp.q1 || Math.abs(qx - sp.q1) > 90) sp.q1 = sp.q2 = qx;
    const qv = qx - sp.q1, qa = qv - (sp.q1 - sp.q2);
    sp.q2 = sp.q1; sp.q1 = qx;
    sp.hemV += (clamp(-qv * E.drag, -E.lim, E.lim) * gain - sp.hem) * E.k - qa * E.gain * gain;
    sp.hemV *= E.damp; sp.hem = clamp(sp.hem + sp.hemV, -E.lim, E.lim);
  }
  const BLINK = [0.45, 1, 1, 0.7, 0.3];
  function blinkOf(f, clock) { // one blink every ~3 s, never in step with the other fighter
    const per = 190, n = Math.floor(clock / per), start = n * per + 20 + Math.floor(hash(n, (f.idx || 0) + 1) * 140);
    const t = clock - start;
    return t >= 0 && t < BLINK.length ? BLINK[t] : 0;
  }

  // ------------------------------------------------------------------ the painter: grey blocks
  const GREY = {
    ink: '#24222a', line: 1.6,
    jacket: '#8d8c96', jacketFar: '#6c6b75', seam: '#74737d', shirt: '#dddce2',
    pants: '#aaa9b1', pantsFar: '#86858e', skin: '#d0ced6', skinFar: '#a8a6af',
    shoe: '#c6c5cc', shoeFar: '#9f9ea7', sole: '#5e5d65', hair: '#38343d', hairTop: '#45414b', face: '#26242b',
  };
  function fillStroke(x, fill, st) { x.fillStyle = fill; x.fill(); x.lineWidth = st.line; x.strokeStyle = st.ink; x.stroke(); }
  function capsule(x, a, b, ra, rb) { // a limb: round at both ends, ra wide at a, rb wide at b
    const g = Math.atan2(b.y - a.y, b.x - a.x);
    x.beginPath();
    x.arc(b.x, b.y, rb, g - PI / 2, g + PI / 2);
    x.arc(a.x, a.y, ra, g + PI / 2, g + PI * 1.5);
    x.closePath();
  }
  function blobPath(x, pts) { // a closed smooth outline through the middles of pts
    const n = pts.length, mid = i => [(pts[i][0] + pts[(i + 1) % n][0]) / 2, (pts[i][1] + pts[(i + 1) % n][1]) / 2];
    x.beginPath();
    const m0 = mid(n - 1);
    x.moveTo(m0[0], m0[1]);
    for (let i = 0; i < n; i++) { const m = mid(i); x.quadraticCurveTo(pts[i][0], pts[i][1], m[0], m[1]); }
    x.closePath();
  }
  function roundRect(x, x0, y0, w, h, r) {
    x.beginPath();
    x.moveTo(x0 + r, y0); x.arcTo(x0 + w, y0, x0 + w, y0 + h, r); x.arcTo(x0 + w, y0 + h, x0, y0 + h, r);
    x.arcTo(x0, y0 + h, x0, y0, r); x.arcTo(x0, y0, x0 + w, y0, r); x.closePath();
  }
  function paintFoot(x, D, J, s, far, st) {
    const ank = J['ank' + s], a = J.a['ft' + s], dv = J.P[I['dir' + s]], dir = dv >= 0 ? 1 : -1;
    const A = D.ankle, T = D.toe, Hh = D.heel;
    x.save(); x.translate(ank.x, ank.y); x.rotate(a - PI / 2); x.scale(clamp(Math.abs(dv), 0.08, 1), dir); // +x toward the toe, +y toward the sole
    x.beginPath();
    x.moveTo(-Hh + 2, A - 8);
    x.quadraticCurveTo(-Hh - 1, A - 6, -Hh, A - 1);
    x.quadraticCurveTo(-Hh, A, -Hh + 2, A);
    x.lineTo(T - 3, A);
    x.quadraticCurveTo(T + 1, A, T + 0.5, A - 3);
    x.quadraticCurveTo(T - 1, A - 7, T - 8, A - 9);
    x.quadraticCurveTo(3, A - 11, 1, -2);
    x.lineTo(-4, -1);
    x.closePath();
    fillStroke(x, far ? st.shoeFar : st.shoe, st);
    x.beginPath(); x.rect(-Hh + 1, A - 3, Hh + T - 2.5, 3); x.fillStyle = st.sole; x.fill();
    x.restore();
  }
  function paintLeg(x, D, J, s, far, st) {
    paintFoot(x, D, J, s, far, st);
    const col = far ? st.pantsFar : st.pants;
    capsule(x, J['kne' + s], J['ank' + s], D.shinR0, D.shinR1); fillStroke(x, col, st);
    capsule(x, J['hip' + s], J['kne' + s], D.thighR0, D.thighR1); fillStroke(x, col, st);
  }
  function paintUpperArm(x, D, J, s, far, st) {
    capsule(x, J['sho' + s], J['elb' + s], D.upperR0, D.upperR1); fillStroke(x, far ? st.jacketFar : st.jacket, st);
  }
  function paintForearm(x, D, J, s, far, st) {
    const e = J['elb' + s], h = J['hnd' + s];
    capsule(x, e, h, D.foreR0, D.foreR1); fillStroke(x, far ? st.jacketFar : st.jacket, st);
  }
  function paintHand(x, D, J, s, far, st) {
    const h = J['hnd' + s], a = J.a['hd' + s], kind = Math.round(J.P[I['h' + s]]), skin = far ? st.skinFar : st.skin;
    x.save(); x.translate(h.x, h.y); x.rotate(a - PI / 2); // +x along the forearm
    x.lineJoin = 'round';
    if (kind === 1) { // fist from the front
      x.beginPath(); x.arc(1, 0, 8.6, 0, 2 * PI); fillStroke(x, skin, st);
      x.beginPath(); x.moveTo(-3, -5); x.lineTo(-3, 5); x.moveTo(1.5, -6.5); x.lineTo(1.5, 6.5); x.moveTo(6, -5); x.lineTo(6, 5);
      x.lineWidth = st.line * 0.6; x.stroke();
    } else if (kind === 2) { // open hand
      for (const fy of [-4.5, -1.5, 1.5, 4.5]) { capsule(x, { x: 3, y: fy }, { x: 12.5 - Math.abs(fy) * 0.5, y: fy * 1.25 }, 2, 1.7); fillStroke(x, skin, st); }
      capsule(x, { x: -1, y: -5 }, { x: 4, y: -10.5 }, 2.2, 1.8); fillStroke(x, skin, st);
      roundRect(x, -6, -6.5, 11, 13, 4); fillStroke(x, skin, st);
    } else { // fist from the side, or pointing
      if (kind === 3) { capsule(x, { x: 5, y: -3.5 }, { x: 16, y: -3.5 }, 2.2, 1.9); fillStroke(x, skin, st); }
      roundRect(x, -7, -7.5, 15, 15, 5); fillStroke(x, skin, st);
      x.beginPath(); x.moveTo(4, -6); x.lineTo(4, 6); x.moveTo(-6, -2); x.quadraticCurveTo(-1, -4, 3, -2.5);
      x.lineWidth = st.line * 0.6; x.stroke();
    }
    x.restore();
  }
  // The puffer jacket's body from three sides, swapped on the nearest twist. [u forward px, v up as a share of the
  // chest]; v = -1 is the jacket's bottom edge (dims.jacket px below the waist). hem: the ribbed band's width.
  const CHEST = [
    { out: [[-19, -1], [-22, 0.35], [-25, 0.74], [-19, 0.95], [-7, 1.05], [7, 1.05], [18, 0.95], [25, 0.76], [22, 0.35], [19, -1]],
      shirt: [[0, 1.02], [13, 0.97], [12, -1], [1, -1]], seam: null, hem: [-19, 19] },
    { out: [[-15, -1], [-18, 0.35], [-18, 0.8], [-13, 0.97], [-5, 1.05], [7, 1.05], [14, 0.95], [18, 0.75], [18, 0.35], [16, -1]],
      shirt: [[10, 1.0], [16, 0.92], [16, -1], [11, -1]], seam: null, hem: [-15, 16] },
    { out: [[-18, -1], [-21, 0.35], [-24, 0.78], [-18, 0.96], [-7, 1.05], [7, 1.05], [19, 0.95], [25, 0.74], [22, 0.35], [19, -1]],
      shirt: null, seam: [[-1.5, 1.0], [-1.5, -1]], hem: [-18, 19] },
  ];
  function chestView(tw) { const v = tw / (PI / 4); const i = clamp(Math.round(v), 0, 2); return { i, wf: v < 0 ? 1 + 0.15 * Math.min(1, -v) : 1 - 0.3 * Math.min(0.5, Math.abs(v - i)) }; }
  function paintChest(x, D, J, st) {
    const L = D.chest + J.P[I.br], cv = chestView(J.P[I.tw]), C = CHEST[cv.i];
    const pt = ([u, v]) => [u * cv.wf, v === -1 ? D.jacket : -v * L];
    x.save(); x.translate(J.waist.x, J.waist.y); x.rotate(J.a.chest);
    blobPath(x, C.out.map(pt)); fillStroke(x, st.jacket, st);
    if (C.shirt) { x.beginPath(); C.shirt.map(pt).forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); fillStroke(x, st.shirt, st); }
    x.lineWidth = st.line * 0.7; x.strokeStyle = st.seam;
    for (const v of [0.3, 0.62]) { // puffer lines
      x.beginPath(); x.moveTo(-19 * cv.wf, -v * L); x.quadraticCurveTo(-4 * cv.wf, -v * L + 3, (C.shirt ? C.shirt[0][0] : 20) * cv.wf, -v * L); x.stroke();
    }
    if (C.seam) { x.beginPath(); const [a, b] = C.seam.map(pt); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.stroke(); }
    x.restore();
  }
  function paintHem(x, D, J, st) { // the jacket's ribbed bottom band; its lower edge lags behind (spring)
    const cv = chestView(J.P[I.tw]), C = CHEST[cv.i], w0 = C.hem[0] * cv.wf, w1 = C.hem[1] * cv.wf, sw = J.hem || 0, y1 = D.jacket, y0 = y1 - 7;
    x.save(); x.translate(J.waist.x, J.waist.y); x.rotate(J.a.chest);
    x.beginPath(); x.moveTo(w0, y0); x.lineTo(w1, y0); x.lineTo(w1 + sw, y1); x.quadraticCurveTo((w0 + w1) / 2 + sw, y1 + 2, w0 + sw, y1); x.closePath();
    fillStroke(x, st.jacket, st);
    if (C.shirt) { x.beginPath(); x.rect(C.shirt[3][0] * cv.wf, y0 - 1, (C.shirt[2][0] - C.shirt[3][0]) * cv.wf, 8); fillStroke(x, st.shirt, st); }
    x.restore();
  }
  function paintHips(x, D, J, st) {
    const hs = Math.abs(D.hipW * Math.cos(PI / 4 + J.P[I.htw])) + 8.5;
    x.save(); x.translate(J.pel.x, J.pel.y); x.rotate(J.a.hip);
    roundRect(x, -hs, -D.hip - 1, hs * 2, D.hip + 10, 7); fillStroke(x, st.pants, st);
    x.restore();
  }
  // hair offsets (springs) are in body space: turn them into the head's own space
  const inHead = (o, a) => ({ x: o.x * Math.cos(a) + o.y * Math.sin(a), y: o.y * Math.cos(a) - o.x * Math.sin(a) });
  // His big curly hair: one back mass (spring 1), curls at the nape (spring 2), and puffs on top (spring 0).
  const HAIR_BACK = [[-44, -12], [-40, -36], [-20, -52], [6, -56], [26, -48], [34, -30], [24, -14], [-2, -4], [-26, 12], [-42, 8]];
  const HAIR_TOP = [[-30, -26, 13, 0.45], [-15, -38, 15, 0.7], [4, -42, 15, 0.85], [20, -32, 13, 1], [27, -18, 9, 1]];
  const hairIn = (u, v, hk) => { const r = Math.hypot(u, v); if (r <= 21 || hk == null) return [u, v]; const q = (21 + (r - 21) * hk) / r; return [u * q, v * q]; };
  function paintHairBack(x, D, J, st) {
    const a = J.a.head, b = inHead(J.hair[1], a), c = inHead(J.hair[2], a), k = D.headR / 21, hk = D.hairK;
    x.save(); x.translate(J.headC.x, J.headC.y); x.rotate(a);
    blobPath(x, HAIR_BACK.map(([u, v]) => { const [p, q] = hairIn(u, v, hk); return [p * k + b.x, q * k + b.y]; }));
    fillStroke(x, st.hair, st);
    for (const [u, v, r] of [[-30, 10, 9], [-38, -2, 8]]) { const [p, q] = hairIn(u, v, hk); x.beginPath(); x.arc(p * k + c.x, q * k + c.y, r * k, 0, 2 * PI); fillStroke(x, st.hair, st); } // curls at the nape
    x.restore();
  }
  function paintHead(x, D, J, st) {
    const P = J.P, face = Math.round(P[I.face]), r = D.headR, bl = J.blink || 0, k = r / 21;
    x.save(); x.translate(J.headC.x, J.headC.y); x.rotate(J.a.head); x.scale(k, k);
    x.beginPath(); x.arc(-10, 3, 5.2, 0, 2 * PI); fillStroke(x, st.skin, st);                        // ear (back side)
    x.beginPath(); x.ellipse(1, 0, 20, 21, 0, 0, 2 * PI); fillStroke(x, st.skin, st);                // head
    x.beginPath(); x.moveTo(17.5, -3); x.lineTo(25.5, 4.5); x.lineTo(18.5, 7); fillStroke(x, st.skin, st); // nose
    x.fillStyle = st.face; x.strokeStyle = st.face; x.lineCap = 'round';
    const ex = 11, ey = 0.5;
    if (face === 2 || face === 4) { // squeezed shut
      x.lineWidth = 1.8; x.beginPath(); x.moveTo(ex - 3.5, ey - 1.8); x.lineTo(ex + 2.5, ey); x.lineTo(ex - 3.5, ey + 1.8); x.stroke();
    } else {
      x.beginPath(); x.ellipse(ex, ey, 2.5, Math.max(0.35, 3.1 * (1 - bl)), 0, 0, 2 * PI); x.fill();
    }
    const tilt = face === 1 || face === 3 ? 0.6 : face === 2 ? -0.4 : 0.35;                        // brow
    x.lineWidth = 2.7; x.beginPath(); x.moveTo(ex - 6, ey - 7 - tilt * 2); x.lineTo(ex + 5, ey - 5.5 + tilt * 3); x.stroke();
    x.lineWidth = 1.7;                                                                              // mouth
    if (face === 3 || face === 4) { x.beginPath(); x.ellipse(13, 11.5, face === 3 ? 4 : 5, face === 3 ? 4.6 : 3, 0, 0, 2 * PI); x.fill(); }
    else if (face === 2) { x.beginPath(); x.ellipse(13, 12, 3, 2, 0, 0, 2 * PI); x.fill(); }
    else { x.beginPath(); x.moveTo(9, 12); x.lineTo(16.5, face === 1 ? 11.5 : 11); x.stroke(); }
    x.restore();
  }
  function paintHairFront(x, D, J, st) {
    const a = J.a.head, t = inHead(J.hair[0], a), k = D.headR / 21;
    x.save(); x.translate(J.headC.x, J.headC.y); x.rotate(a);
    for (const [u, v, r, m] of HAIR_TOP) { const [p, q] = hairIn(u, v, D.hairK); x.beginPath(); x.arc(p * k + t.x * m, q * k + t.y * m, r * k * (D.hairK ? 0.5 + 0.5 * D.hairK : 1), 0, 2 * PI); fillStroke(x, st.hairTop, st); }
    x.restore();
  }
  function paint(x, R, J, opt) {
    const st = (opt && opt.style) || (R.style && R.style.ready ? R.style : GREY), D = R.dims, P = J.P, list = [];
    const F = st.fn || {}, leg = F.leg || paintLeg, upper = F.upperArm || paintUpperArm, fore = F.forearm || paintForearm;
    const hand = F.hand || paintHand, chest = F.chest || paintChest, hem = F.hem || paintHem, hips = F.hips || paintHips;
    const add = (z, fn) => list.push([z, fn]);
    add(P[I.zK] >= 0.5 ? 6.5 : -20, () => leg(x, D, J, 'L', true, st));
    add(-15, () => upper(x, D, J, 'L', true, st));
    add(P[I.zL] >= 0.5 ? 3 : -14, () => { fore(x, D, J, 'L', true, st); hand(x, D, J, 'L', true, st); });
    add(-10, () => hips(x, D, J, st));
    add(-5, () => leg(x, D, J, 'R', false, st));
    add(0, () => chest(x, D, J, st));
    add(2, () => hem(x, D, J, st));
    if (F.head) add(5, () => F.head(x, D, J, st));
    else { add(4, () => paintHairBack(x, D, J, st)); add(5, () => paintHead(x, D, J, st)); add(5.5, () => paintHairFront(x, D, J, st)); }
    if (F.collar) add(5.2, () => F.collar(x, D, J, st));
    add(P[I.zR] >= 0.5 ? 7 : -12, () => { upper(x, D, J, 'R', false, st); fore(x, D, J, 'R', false, st); hand(x, D, J, 'R', false, st); });
    list.sort((p, q) => p[0] - q[0]);
    x.save();
    x.lineJoin = 'round'; x.lineCap = 'round';
    const sq = P[I.sq];
    if (sq !== 1) x.scale(1 / Math.sqrt(sq), sq);
    for (const [, fn] of list) fn();
    x.restore();
  }

  // ------------------------------------------------------------------ on screen: one picture per fighter
  const MARGIN = { headC: 64, hndL: 18, hndR: 18, toeL: 8, toeR: 8, heeL: 8, heeR: 8 };
  function bbox(J) {
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const k of JOINTS) {
      const p = J[k], m = MARGIN[k] || 16;
      if (p.x - m < x0) x0 = p.x - m; if (p.x + m > x1) x1 = p.x + m;
      if (p.y - m < y0) y0 = p.y - m; if (p.y + m > y1) y1 = p.y + m;
    }
    const sq = J.P[I.sq], kx = 1 / Math.sqrt(sq);
    return { x0: Math.min(x0 * kx, x0) - 4, x1: Math.max(x1 * kx, x1) + 4, y0: Math.min(y0 * sq, y0) - 4, y1: Math.max(y1 * sq, y1, 4) + 4 };
  }
  const scratch = {};
  function composite(ctx, R, J, who, opt) {
    const m = ctx.getTransform(), k0 = Math.hypot(m.a, m.b) || 1, bb = bbox(J);
    let k = k0, W = Math.ceil((bb.x1 - bb.x0) * k), H = Math.ceil((bb.y1 - bb.y0) * k);
    if (W > 2048 || H > 2048) { k *= 2048 / Math.max(W, H); W = Math.ceil((bb.x1 - bb.x0) * k); H = Math.ceil((bb.y1 - bb.y0) * k); }
    const sc = scratch[who] || (scratch[who] = { cv: document.createElement('canvas'), x: null });
    if (sc.cv.width < W || sc.cv.height < H) { sc.cv.width = Math.max(sc.cv.width, W); sc.cv.height = Math.max(sc.cv.height, H); sc.x = null; }
    const x = sc.x || (sc.x = sc.cv.getContext('2d'));
    x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, W + 2, H + 2);
    x.setTransform(k, 0, 0, k, -bb.x0 * k, -bb.y0 * k);
    paint(x, R, J, opt);
    ctx.drawImage(sc.cv, 0, 0, W, H, bb.x0, bb.y0, W / k, H / k);
  }
  // Draw fighter f as a puppet, in world space (ctx as the game has it). false = no clip for this state yet: the
  // caller draws the sprite sheets instead. opt: { calm, filter (the sun edge light), who (scratch canvas key) }.
  function draw(ctx, f, g, s, opt) {
    const J = pose(f, g, s, opt);
    if (!J) return false;
    if (typeof document === 'undefined') return true;
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.scale(f.facing || 1, 1);
    const old = ctx.filter;
    if (opt && opt.filter) ctx.filter = opt.filter;
    composite(ctx, RIGS[f.char], J, opt && opt.who != null ? opt.who : f.idx || 0, opt);
    if (opt && opt.filter) ctx.filter = old;
    ctx.restore();
    return true;
  }

  // ------------------------------------------------------------------ lab helpers (trace view, boxes preview)
  function solvePose(id, table, base) { // table numbers (degrees) -> joints, no memory, no springs
    const R = RIGS[id], P = poseFrom(table || {}, base ? R.get(base) : null), J = solve(R, P);
    J.hair = [{ x: 0, y: 0 }, { x: 0, y: 0 }, { x: 0, y: 0 }]; J.hem = 0; J.blink = 0; J.info = {};
    return J;
  }
  // Joint points read off a drawing -> pose numbers (degrees). pts: { pel, waist, neckB, headC, shoL, elbL, hndL,
  // shoR, elbR, hndR, hipL, kneL, ankL, toeL, hipR, kneR, ankR, toeR } as [x, y] in local space, any subset.
  function fit(id, pts) {
    const R = RIGS[id], D = R.dims, o = {}, p = k => pts[k] && { x: pts[k][0], y: pts[k][1] };
    const r1 = v => Math.round(v * 10) / 10, deg = a => r1(a / DEG);
    const range = (a, lo) => { a /= DEG; while (a < lo) a += 360; while (a >= lo + 360) a -= 360; return r1(a); };
    const pel = p('pel') || { x: CH.px, y: CH.py };
    o.px = r1(pel.x); o.py = r1(pel.y);
    let aHip = 0, aChest = 0;
    if (p('waist')) { aHip = angTo(pel, p('waist')); o.hip = deg(aHip); }
    if (p('waist') && p('neckB')) { aChest = angTo(p('waist'), p('neckB')); o.chest = deg(aChest - aHip); }
    if (p('neckB') && p('headC')) { o.neck = 0; o.head = deg(wrap(angTo(p('neckB'), p('headC')) - aChest)); }
    if (p('shoL') && p('shoR')) {
      const perp = aChest + PI / 2, ux = Math.sin(perp), uy = -Math.cos(perp);
      const spread = ((p('shoL').x - p('shoR').x) * ux + (p('shoL').y - p('shoR').y) * uy) / 2;
      o.tw = deg(Math.acos(clamp(spread / D.shoW, -1, 1)) - PI / 4);
    }
    for (const s of ['L', 'R']) {
      const sho = p('sho' + s), elb = p('elb' + s), hnd = p('hnd' + s);
      if (sho && elb) {
        const aUa = angTo(sho, elb);
        o['ua' + s] = range(aUa - aChest, -90);
        if (hnd) { o['fa' + s] = range(angTo(elb, hnd) - aUa, -270); o['s' + s] = r1(dist(elb, hnd) / D.fore * 100) / 100; }
      }
      const hip = p('hip' + s), kne = p('kne' + s), ank = p('ank' + s), toe = p('toe' + s);
      if (ank) {
        const dir = toe ? Math.sign(toe.x - ank.x) || 1 : 1;
        o['dir' + s] = dir;
        if (ank.y > -(D.ankle + 4)) { o['pl' + s] = 1; o['fx' + s] = r1(ank.x); o['fy' + s] = r1(Math.max(0, -ank.y - D.ankle)); }
        else if (hip && kne) {
          o['pl' + s] = 0;
          const aTh = angTo(hip, kne), aSh = angTo(kne, ank);
          o['th' + s] = range(aTh - aHip, -90); o['sh' + s] = range(aSh - aTh, -180);
          if (toe) o['ft' + s] = deg(wrap(PI / 2 - dir * (aSh - angTo(ank, toe))));
        }
      }
    }
    return o;
  }
  // Capsules that follow the bones [a, b, radius]: a preview of the body boxes for the later combat plan. Owner's rule:
  // hair, the jacket hem and other swinging pieces are looks only, never a box; the head box is the skull, not the hair.
  function bones(J) {
    return [[J.pel, J.neckB, 17], [J.headC, J.headC, 20], [J.shoL, J.elbL, 7], [J.elbL, J.hndL, 8], [J.shoR, J.elbR, 7],
      [J.elbR, J.hndR, 8], [J.hipL, J.kneL, 10], [J.kneL, J.ankL, 8], [J.toeL, J.heeL, 6], [J.hipR, J.kneR, 10],
      [J.kneR, J.ankR, 8], [J.toeR, J.heeR, 6]];
  }

  root.PUPPET = {
    define, has, pose, draw, paint, solvePose, fit, bones, sampleCycle, sampleKeys, timeOf, moveTimes, poseFrom, toTable,
    mix, chestView, CH, I, NAMES, EASE, GREY, RIGS, JOINTS, DEG, CHEST, inHead, blobPath, capsule,
  };
})(typeof window !== 'undefined' ? window : globalThis);
