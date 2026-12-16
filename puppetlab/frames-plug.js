/* Puppet lab (ours): runs inside the friend's game window (puppetlab/play.html?frames puts it there) and draws Hsina with
 * his painted sheets from ~/IPTVORE/backups/ragebait-arena/frames-hsina/ in every state (sheets.js, frames-map.js): idle
 * (one standing drawing, the game's own breathing), moving, air, every attack and special, hits and the knockout.
 * Every other fighter is drawn by the game as today. It wraps RIG.drawFighter and RIG.setRim from outside: no file of
 * his is changed, and the fight is never touched (drawing only, so online play is the same).
 */
(function (root) {
  'use strict';
  const RIG = root.RIG, SH = root.SHEETS;
  if (!RIG || !SH || RIG.__frames) return;
  const drawFighter = RIG.drawFighter, setRim = RIG.setRim;
  let rim = null, px = 1;
  RIG.setRim = function (r, p) { rim = r; px = p; return setRim.apply(this, arguments); };
  RIG.drawFighter = function (ctx, f, g, s, assets, extra) {
    if (f.char === 'hsina') { // the same sun edge light and soft shadow the sprites get (js/rig.js setRim)
      const filter = rim ? `drop-shadow(${rim.dx * px}px ${rim.dy * px}px 0 ${rim.col}) drop-shadow(${rim.sx * px}px ${rim.sy * px}px ${rim.sb * px}px ${rim.shadow})` : null;
      if (SH.draw(ctx, f, g, { filter, drawWith: A => drawFighter.call(RIG, ctx, f, g, s, A, extra) }, s)) return; // standing: the game's own breathing
    }
    return drawFighter.apply(this, arguments);
  };
  RIG.__frames = true;
  SH.load().then(st => { console.log('[frames pilot] ' + st); root.parent && root.parent.postMessage({ framesStatus: st }, '*'); });
})(window);
