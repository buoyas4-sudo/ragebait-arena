/* Puppet lab (ours): runs inside the friend's game window (puppetlab/play.html puts it there) and draws every fighter
 * that has a puppet (Hsina) as the puppet; any state the puppet does not have yet falls back to his sprite sheets.
 * It wraps RIG.drawFighter and RIG.setRim from outside: no file of his is changed, and the fight is never touched.
 * Key U: puppet on / off (to compare in the same match).
 */
(function (root) {
  'use strict';
  const RIG = root.RIG, P = root.PUPPET;
  if (!RIG || !P || RIG.__puppet) return;
  const drawFighter = RIG.drawFighter, setRim = RIG.setRim;
  let rim = null, px = 1, on = true;
  RIG.setRim = function (r, p) { rim = r; px = p; return setRim.apply(this, arguments); };
  RIG.drawFighter = function (ctx, f, g, s, assets, extra) {
    if (on && P.has(f.char)) {
      // the same sun edge light and soft shadow the sprites get (js/rig.js setRim), on the one finished picture
      const filter = rim ? `drop-shadow(${rim.dx * px}px ${rim.dy * px}px 0 ${rim.col}) drop-shadow(${rim.sx * px}px ${rim.sy * px}px ${rim.sb * px}px ${rim.shadow})` : null;
      if (P.draw(ctx, f, g, s, { calm: !!(extra && extra.calm), filter })) return;
    }
    return drawFighter.apply(this, arguments);
  };
  RIG.__puppet = true;
  root.addEventListener('keydown', e => { if (e.code === 'KeyU' && !e.repeat) { on = !on; console.log('[puppet lab] puppet ' + (on ? 'on' : 'off')); } });
  console.log('[puppet lab] puppet plugged in for: ' + Object.keys(P.RIGS).join(', ') + ' (U: on / off)');
})(window);
