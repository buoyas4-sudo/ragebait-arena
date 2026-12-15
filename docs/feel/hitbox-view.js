// Hitbox look for the feel check (step 3). Load in the running game page after docs/feel/playtest.js is not needed:
//   const s = document.createElement('script'); s.src = '/docs/feel/hitbox-view.js'; document.head.appendChild(s);
// The game's own ` view draws only the body box (cyan, hurtbox() in js/core.js). This page-only overlay also draws the
// attack boxes the simulation queued on the current frame (red), by wrapping window.RB.hurtbox, which only the debug
// drawing calls (the fight itself uses the core's own copy). Reloading the page removes it. Changes no game file.
// HB.shoot(id) freezes the fight (S.debugFreeze), steps the real game path frame by frame (S.debugStep) and sends a
// cropped picture of each pose to a local receiver on port 8766, which saves it in ~/IPTVORE/backups/ragebait-arena/hitboxes/.
window.HB = (() => {
  const S = window.__rb, RB = window.RB, canvas = document.querySelector('canvas'), ctx = canvas.getContext('2d');
  const raf = () => new Promise(r => requestAnimationFrame(r));
  const key = (code, type) => window.dispatchEvent(new KeyboardEvent(type, { code, bubbles: true }));
  let boxes = [], boxFrame = -1, matrix = null;
  function hookQueue() {
    const q = S.game.hitQueue; if (q.__hb) return;
    const push = q.push; q.push = function (...a) { a.forEach(h => { if (S.game.frame !== boxFrame) { boxes = []; boxFrame = S.game.frame; } boxes.push(Object.assign({}, h.box)); }); return push.apply(this, a); }; q.__hb = 1;
  }
  const orig = RB.hurtbox;
  RB.hurtbox = function (f) {
    if (f.idx === 0) { // once per drawn frame, inside the world transform
      matrix = ctx.getTransform();
      ctx.save(); ctx.strokeStyle = '#ff3030'; ctx.lineWidth = 3; ctx.fillStyle = 'rgba(255,48,48,0.18)';
      if (boxFrame === S.game.frame) boxes.forEach(b => { ctx.fillRect(b.x, b.y, b.w, b.h); ctx.strokeRect(b.x, b.y, b.w, b.h); });
      ctx.restore();
    }
    return orig(f);
  };
  function reset() {
    const [a, b] = S.game.fighters;
    for (const f of [a, b]) Object.assign(f, { vx: 0, vy: 0, damage: 0, hitstun: 0, atk: null, dodge: null, invuln: 0, state: 'idle',
      grounded: true, y: 0, dead: false, cd: { light: 0, heavy: 0 }, recoveryUsed: false, jumpsLeft: 2, atkBuf: null, held: { l: 0, r: 0, u: 0, d: 0, light: 0, heavy: 0, dodge: 0 } });
    a.x = -45; b.x = 45; a.facing = 1; b.facing = -1; S.game.hitstop = 0; // 90 px: the jab's edge
  }
  async function start(id) {
    S.debugFreeze = false; S.screen = 'title'; await raf();
    key('Space', 'keydown'); key('Space', 'keyup'); await raf();
    const R = RB.ROSTER; S.sel[0].i = R.indexOf(id); S.sel[1].i = R.indexOf('ramo');
    key('Enter', 'keydown'); key('Enter', 'keyup');
    while (!(S.screen === 'play' && S.debugReady() && S.game.phase === 'play' && !S.game.freeze)) await raf();
    for (let i = 0; i < 20; i++) await raf();
    S.debugFreeze = true; hookQueue();
    if (!S.showHitboxes) { key('Backquote', 'keydown'); key('Backquote', 'keyup'); }
  }
  async function save(name) {
    for (let i = 0; i < 3; i++) await raf();
    const m = matrix, p = (x, y) => [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f];
    const [x0, y0] = p(-300, -360), [x1, y1] = p(300, 50);
    const c = document.createElement('canvas'); c.width = Math.round(x1 - x0); c.height = Math.round(y1 - y0);
    c.getContext('2d').drawImage(canvas, x0, y0, c.width, c.height, 0, 0, c.width, c.height);
    const blob = await new Promise(r => c.toBlob(r, 'image/png'));
    const res = await fetch('http://localhost:8766/hitboxes/' + name + '.png', { method: 'POST', body: blob });
    return res.ok;
  }
  // step until the fighter's attack reaches frame `t` (hit freeze frames do not count)
  function until(t, first) { S.debugStep(1, () => [first, {}]); for (let i = 0; i < 80; i++) { const a = S.game.fighters[0].atk; if (a && a.t >= t) return a; S.debugStep(1); } return S.game.fighters[0].atk; }
  async function shoot(id) {
    await start(id); const N = RB.MOVES[id].normals, out = {}, f = S.game.fighters[0];
    const info = () => { const a = f.atk; return { state: f.state, move: a && a.move.id, t: a && a.t, boxes: boxFrame === S.game.frame ? boxes.slice() : [], body: orig(f), p2body: orig(S.game.fighters[1]), x: f.x, y: f.y }; };
    reset(); S.debugStep(2); out.stand = info(); await save(id + '-1-stand');
    reset(); until(N.sweep.a[0], { d: true, light: true }); out.sweep = info(); await save(id + '-2-sweep');
    reset(); S.debugStep(1, () => [{ u: true }, {}]); S.debugStep(14, () => [{ u: true }, {}]); out.air = info(); await save(id + '-3-air');
    reset(); until(N.p1.a[0], { light: true }); out.jab = info(); await save(id + '-4-jab-hit');
    reset(); until(N.nsig.a[0], { heavy: true }); out.heavy = info(); await save(id + '-5-g-heavy-hit');
    reset(); S.debugStep(1); S.debugFreeze = false;
    return out;
  }
  return { shoot, start, save, reset, until };
})();
