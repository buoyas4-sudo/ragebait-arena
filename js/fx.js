/* Ragebait Arena — particles, impact sparks, comic sound-words, brush trails. World space. */
(function (root) {
  'use strict';
  const INK = '#1d1220', TAU = Math.PI * 2;
  // painted debris art (assets/fx/chunk_*.png); shapes without art keep their drawn fallback
  const CHUNK_ART = { tooth: 'tooth', claw: 'claw', star: 'star', drop: 'drop', bubble: 'bubble', steam: 'steam', brick: 'bricky', ball: 'bball' };
  const FX = {
    list: [], trails: {},
    clear() { this.list = []; this.trails = {}; },
    add(p) {
      p.t = 0;
      p.previousX = p.x; p.previousY = p.y;
      if (this.list.length >= 600) this.list.shift();
      this.list.push(p); return p;
    },
    spark(x, y, dirX, angleDeg, heavy, color) {
      const base = Math.atan2(-Math.sin(angleDeg * Math.PI / 180), Math.cos(angleDeg * Math.PI / 180) * dirX);
      const n = heavy ? 16 : 9;
      for (let i = 0; i < n; i++) {
        const a = base + (Math.random() - 0.5) * (heavy ? 1.3 : 1.0), sp = (heavy ? 9 : 6) + Math.random() * (heavy ? 12 : 7);
        this.add({ kind: 'spark', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 12 + Math.random() * 10, color: color || '#fff4c2', w: heavy ? 5 : 3.5 });
      }
      this.add({ kind: 'ring', x, y, life: heavy ? 16 : 10, r0: 10, r1: heavy ? 110 : 60, color: color || '#fff' });
      this.add({ kind: 'flash', x, y, life: 5, r: heavy ? 70 : 40 });
    },
    dust(x, y, n, spread) {
      for (let i = 0; i < (n || 6); i++) this.add({ kind: 'dust', x: x + (Math.random() - 0.5) * (spread || 30), y: y - 4, vx: (Math.random() - 0.5) * 3, vy: -Math.random() * 1.6, life: 22 + Math.random() * 12, r: 6 + Math.random() * 7 });
    },
    glint(x, y, big, color) { this.add({ kind: 'glint', x, y, life: big ? 22 : 14, s: big ? 30 : 18, color: color || '#ffe680' }); },
    word(x, y, text, color, size, rot) { this.add({ kind: 'word', x, y, text, color: color || '#fff', size: size || 34, life: 38, rot: rot == null ? (Math.random() - 0.5) * 0.3 : rot }); },
    burst(x, y, color) { // ring-out blast lines
      for (let i = 0; i < 28; i++) { const a = Math.random() * TAU, sp = 14 + Math.random() * 26; this.add({ kind: 'spark', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 26 + Math.random() * 14, color: i % 2 ? color : '#fff', w: 7 }); }
      this.add({ kind: 'ring', x, y, life: 30, r0: 20, r1: 420, color });
    },
    // character-themed hit debris (teeth, claws, sweat, sauce, stars, foam, laughs, bricks)
    chunks(x, y, dirX, shape, color, n, power) {
      for (let i = 0; i < n; i++) {
        const a = Math.atan2(-0.5 - Math.random() * 0.9, dirX * (0.4 + Math.random())) , sp = (5 + Math.random() * 7) * (power || 1);
        this.add({ kind: 'chunk', shape, x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 26 + Math.random() * 14, color, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.5, s: (0.8 + Math.random() * 0.5) * (power > 1 ? 1.25 : 1) });
      }
    },
    crack(x, y) { this.add({ kind: 'crack', x, y, life: 140 }); },
    trail(key, x, y) { (this.trails[key] = this.trails[key] || []).push({ x, y, t: 0 }); },
    update() {
      for (const p of this.list) {
        p.previousX = p.x; p.previousY = p.y;
        p.t++;
        if (p.vx !== undefined) { p.x += p.vx; p.y += p.vy; }
        if (p.kind === 'spark') { p.vx *= 0.86; p.vy = p.vy * 0.86 + 0.25; }
        if (p.kind === 'dust') { p.vx *= 0.93; p.vy *= 0.95; }
        if (p.kind === 'word') p.y -= 0.6;
        if (p.kind === 'chunk') { p.vx *= 0.96; p.vy = p.vy * 0.97 + (p.shape === 'bubble' || p.shape === 'steam' ? -0.08 : 0.45); p.rot += p.vr; }
      }
      let count = 0;
      for (const p of this.list) if (p.t < p.life) this.list[count++] = p;
      this.list.length = count;
      for (const k in this.trails) {
        const tr = this.trails[k];
        let live = 0;
        for (const q of tr) if (++q.t < 16) tr[live++] = q;
        tr.length = live;
        if (!live) delete this.trails[k];
      }
    },
    draw(ctx, alpha = 1) {
      // brush trails first (behind particles)
      for (const k in this.trails) {
        const tr = this.trails[k]; if (tr.length < 2) continue;
        for (let pass = 0; pass < 2; pass++) {
          for (let i = 1; i < tr.length; i++) {
            const a = tr[i - 1], b = tr[i], age = b.t / 16;
            ctx.strokeStyle = pass ? `rgba(255,255,255,${0.95 * (1 - age)})` : `rgba(29,18,32,${0.5 * (1 - age)})`;
            ctx.lineWidth = (pass ? 22 : 28) * (1 - age) * (0.4 + 0.6 * i / tr.length);
            ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
          }
        }
        // dry-brush bristle streaks
        ctx.strokeStyle = 'rgba(220,225,240,0.8)'; ctx.lineWidth = 1.5;
        for (let i = 2; i < tr.length; i += 2) { const a = tr[i - 2], b = tr[i]; for (let s = -2; s <= 2; s++) { ctx.beginPath(); ctx.moveTo(a.x, a.y + s * 4); ctx.lineTo(b.x, b.y + s * 4); ctx.stroke(); } }
      }
      for (const p of this.list) {
        ctx.save();
        ctx.translate(((p.previousX ?? p.x) - p.x) * (1 - alpha), ((p.previousY ?? p.y) - p.y) * (1 - alpha));
        const k = Math.max(0, p.t - 1 + alpha) / p.life;
        switch (p.kind) {
          case 'art': { // an fx/ image that puffs up and fades (e.g. Rouge's vape cloud)
            const A = typeof ASSETS !== 'undefined' && ASSETS.img && ASSETS.img('fx/' + p.name); if (!A || !A.width) break;
            const w = p.size * (0.6 + 0.6 * Math.sqrt(k)), h = w * A.height / A.width;
            ctx.save(); ctx.translate(p.x + (p.dir || 1) * k * 40, p.y - k * 20); ctx.scale(p.dir || 1, 1); ctx.globalAlpha *= 1 - k * k;
            ctx.drawImage(A, -w / 2, -h / 2, w, h); ctx.restore(); break;
          }
          case 'spark':
            ctx.strokeStyle = INK; ctx.lineWidth = p.w + 3; ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 1.8, p.y - p.vy * 1.8); ctx.stroke();
            ctx.strokeStyle = p.color; ctx.lineWidth = p.w * (1 - k * 0.6); ctx.stroke(); break;
          case 'ring':
            ctx.strokeStyle = p.color; ctx.globalAlpha = 1 - k; ctx.lineWidth = 6 * (1 - k) + 1;
            ctx.beginPath(); ctx.arc(p.x, p.y, p.r0 + (p.r1 - p.r0) * Math.sqrt(k), 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; break;
          case 'flash': {
            const im = root.ASSETS && root.ASSETS.img('fx/impact');
            if (im) { ctx.globalAlpha = 1 - k; ctx.drawImage(im, p.x - p.r * 1.4, p.y - p.r * 1.4, p.r * 2.8, p.r * 2.8); ctx.globalAlpha = 1; break; }
            const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
            g.addColorStop(0, `rgba(255,255,240,${1 - k})`); g.addColorStop(1, 'rgba(255,220,150,0)');
            ctx.fillStyle = g; ctx.fillRect(p.x - p.r, p.y - p.r, p.r * 2, p.r * 2); break;
          }
          case 'landing': {
            const width = 8 + p.width * (1 - (1 - k) ** 2);
            ctx.save(); ctx.translate(p.x, p.y); ctx.globalAlpha = 1 - k;
            for (const side of [-1, 1]) {
              ctx.save(); ctx.scale(side, 1);
              ctx.beginPath(); ctx.moveTo(width * 0.3, 1);
              ctx.quadraticCurveTo(width * 0.8, -1, width, -8 - 3 * k);
              ctx.quadraticCurveTo(width * 0.94, 4, width * 0.3, 1);
              ctx.fillStyle = p.color; ctx.fill(); ctx.restore();
            }
            ctx.restore(); break;
          }
          case 'dust':
            ctx.fillStyle = `rgba(250,225,200,${0.6 * (1 - k)})`; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (1 + k), 0, TAU); ctx.fill(); break;
          case 'chunk': {
            ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.scale(p.s, p.s); ctx.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1;
            const art = CHUNK_ART[p.shape], im = art && root.ASSETS && root.ASSETS.img('fx/chunk_' + art);
            if (im && im.width) { ctx.drawImage(im, -15, -15, 30, 30); ctx.restore(); break; }
            ctx.fillStyle = p.color; ctx.strokeStyle = INK; ctx.lineWidth = 2.5;
            switch (p.shape) {
              case 'tooth': ctx.fillStyle = '#fffbea'; ctx.beginPath(); ctx.moveTo(-7, -8); ctx.lineTo(7, -8); ctx.lineTo(6, 2); ctx.lineTo(3, 9); ctx.lineTo(0, 3); ctx.lineTo(-3, 9); ctx.lineTo(-6, 2); ctx.closePath(); ctx.fill(); ctx.stroke(); break;
              case 'claw': for (let j = -1; j <= 1; j++) { ctx.beginPath(); ctx.moveTo(-12, j * 7 - 4); ctx.quadraticCurveTo(0, j * 7 + 2, 13, j * 7 - 6); ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke(); ctx.lineWidth = 3; ctx.strokeStyle = p.color; ctx.stroke(); } break;
              case 'star': ctx.beginPath(); for (let j = 0; j < 10; j++) { const r = j % 2 ? 4 : 10, a = j * Math.PI / 5; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); ctx.fill(); ctx.stroke(); break;
              case 'drop': ctx.beginPath(); ctx.moveTo(0, -11); ctx.quadraticCurveTo(8, 2, 0, 8); ctx.quadraticCurveTo(-8, 2, 0, -11); ctx.fill(); ctx.stroke(); break;
              case 'bubble': ctx.fillStyle = 'rgba(255,250,235,0.9)'; ctx.beginPath(); ctx.arc(0, 0, 7, 0, TAU); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-2, -2, 2, 0, TAU); ctx.fill(); break;
              case 'steam': ctx.fillStyle = 'rgba(240,240,255,0.75)'; ctx.beginPath(); ctx.arc(0, 0, 9, 0, TAU); ctx.arc(8, 3, 6, 0, TAU); ctx.fill(); break;
              case 'brick': ctx.fillRect(-9, -5, 18, 10); ctx.strokeRect(-9, -5, 18, 10); break;
              case 'ball': ctx.fillStyle = '#f07a1a'; ctx.beginPath(); ctx.arc(0, 0, 8, 0, TAU); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(8, 0); ctx.moveTo(0, -8); ctx.lineTo(0, 8); ctx.lineWidth = 1.5; ctx.stroke(); break;
              case 'laugh': ctx.font = '900 16px Impact, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = 4; ctx.strokeText('HA', 0, 0); ctx.fillText('HA', 0, 0); break;
              default: ctx.beginPath(); ctx.arc(0, 0, 6, 0, TAU); ctx.fill(); ctx.stroke();
            }
            ctx.restore(); break;
          }
          case 'glint': {
            const s = p.s * Math.sin(k * Math.PI);
            ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(k * 1.2);
            ctx.fillStyle = p.color; ctx.strokeStyle = INK; ctx.lineWidth = 2;
            ctx.beginPath();
            for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i % 2 ? s * 0.22 : s; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
            ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore(); break;
          }
          case 'word': {
            const pop = k < 0.15 ? 0.6 + k / 0.15 * 0.6 : 1.2 - Math.min(0.2, (k - 0.15));
            ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.scale(pop, pop);
            ctx.globalAlpha = k > 0.75 ? (1 - k) / 0.25 : 1;
            ctx.font = `${p.size}px "Bangers", Impact, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.lineJoin = 'round'; ctx.strokeStyle = INK; ctx.lineWidth = 8; ctx.strokeText(p.text, 0, 0);
            ctx.fillStyle = p.color; ctx.fillText(p.text, 0, 0);
            ctx.restore(); break;
          }
          case 'crack':
            ctx.save(); ctx.globalAlpha = Math.min(1, (1 - k) * 3); ctx.strokeStyle = INK; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.moveTo(p.x - 24, p.y - 12); ctx.lineTo(p.x - 6, p.y - 4); ctx.lineTo(p.x, p.y - 16); ctx.lineTo(p.x + 8, p.y - 3); ctx.lineTo(p.x + 26, p.y - 10);
            ctx.moveTo(p.x, p.y - 2); ctx.lineTo(p.x + 3, p.y - 22); ctx.stroke(); ctx.restore(); break;
        }
        ctx.restore();
      }
    },
  };
  root.FX = FX;
})(window);
