/* Ragebait Arena — "Last Table Rooftop" stage renderer (procedural fallback + image layers). */
(function (root) {
  'use strict';
  const INK = '#1d1220';
  const TAU = Math.PI * 2;

  function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

  // offscreen pre-render for static skyline layers
  function makeLayer(w, h, fn) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    fn(c.getContext('2d'), w, h); return c;
  }

  const Stage = {
    tea: { glasses: [{ dy: 0, v: 0, rot: 0, tipped: false }, { dy: 0, v: 0, rot: 0 }, { dy: 0, v: 0, rot: 0 }], spill: 0 },
    built: false,
    build() {
      const R = rng(7);
      // far skyline
      this.far = makeLayer(3000, 700, (c, w, h) => {
        c.fillStyle = '#6b3a6e';
        let x = 0;
        while (x < w) {
          const bw = 60 + R() * 120, bh = 120 + R() * 320;
          c.fillRect(x, h - bh, bw, bh);
          if (R() < 0.3) { c.fillRect(x + bw * 0.4, h - bh - 50, 6, 50); }
          if (R() < 0.15) { c.beginPath(); c.arc(x + bw / 2, h - bh, bw * 0.35, Math.PI, 0); c.fill(); } // domes
          x += bw - 6;
        }
        // windows (sparse, warm)
        c.fillStyle = 'rgba(255,190,120,0.35)';
        for (let i = 0; i < 260; i++) c.fillRect(R() * w, h - R() * 380, 4, 6);
      });
      // mid rooftops: apartment blocks with dishes, tanks, antennas
      this.mid = makeLayer(3200, 760, (c, w, h) => {
        let x = 0; this.midRoofs = [];
        while (x < w) {
          const bw = 170 + R() * 200, top = 260 + R() * 260;
          const col = ['#8a4a5e', '#7d4258', '#94535f', '#6f3d55'][(R() * 4) | 0];
          c.fillStyle = col; c.fillRect(x, top, bw, h - top);
          c.strokeStyle = INK; c.lineWidth = 4; c.strokeRect(x, top, bw, h - top);
          // parapet
          c.fillStyle = '#a7616a'; c.fillRect(x - 4, top - 10, bw + 8, 12); c.strokeRect(x - 4, top - 10, bw + 8, 12);
          // sun-side rim
          c.fillStyle = 'rgba(255,160,90,0.35)'; c.fillRect(x, top, 8, h - top);
          // windows grid
          for (let wy = top + 30; wy < h - 20; wy += 52) for (let wx = x + 20; wx < x + bw - 30; wx += 42) {
            c.fillStyle = '#3c2440'; c.fillRect(wx, wy, 22, 30); c.strokeStyle = INK; c.lineWidth = 2; c.strokeRect(wx, wy, 22, 30);
            this.midRoofs.push({ wx, wy, lit: R() });
          }
          // roof props
          const kind = R();
          if (kind < 0.35) { // satellite dish
            const dx = x + 30 + R() * (bw - 70);
            c.save(); c.translate(dx, top - 10); c.rotate(-0.6);
            c.fillStyle = '#d7c9c4'; c.beginPath(); c.ellipse(0, -22, 20, 9, 0, 0, TAU); c.fill(); c.strokeStyle = INK; c.lineWidth = 3; c.stroke();
            c.beginPath(); c.moveTo(0, -22); c.lineTo(12, -38); c.stroke(); c.restore();
            c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); c.moveTo(dx, top - 10); c.lineTo(dx, top - 24); c.stroke();
          } else if (kind < 0.6) { // water tank
            const dx = x + 20 + R() * (bw - 80);
            c.fillStyle = '#5a3346'; c.fillRect(dx, top - 70, 50, 52); c.strokeStyle = INK; c.lineWidth = 3; c.strokeRect(dx, top - 70, 50, 52);
            c.beginPath(); c.moveTo(dx - 4, top - 70); c.lineTo(dx + 25, top - 90); c.lineTo(dx + 54, top - 70); c.closePath(); c.fill(); c.stroke();
            c.beginPath(); c.moveTo(dx + 8, top - 18); c.lineTo(dx + 4, top - 10); c.moveTo(dx + 42, top - 18); c.lineTo(dx + 46, top - 10); c.stroke();
          } else if (kind < 0.8) { // antenna
            const dx = x + bw * 0.6; c.strokeStyle = INK; c.lineWidth = 3;
            c.beginPath(); c.moveTo(dx, top - 10); c.lineTo(dx, top - 80); c.moveTo(dx - 16, top - 60); c.lineTo(dx + 16, top - 60); c.moveTo(dx - 10, top - 72); c.lineTo(dx + 10, top - 72); c.stroke();
          } else this.midRoofs.push({ laundry: true, x1: x + 20, x2: x + bw - 20, y: top - 50 });
          x += bw + 20 + R() * 60;
        }
      });
      this.laundry = [];
      const R2 = rng(11);
      for (let i = 0; i < 5; i++) this.laundry.push({ x: -1300 + i * 620 + R2() * 200, y: -330 + R2() * 90, w: 240, items: 4 + ((R2() * 3) | 0), seed: R2() * 10 });
      this.built = true;
    },

    reset() {
      this.tea = { glasses: [{ dy: 0, v: 0, rot: 0, vr: 0 }, { dy: 0, v: 0, rot: 0, vr: 0 }, { dy: 0, v: 0, rot: 0, vr: 0 }], spill: 0, tipped: false };
    },
    teaJump(strength) {
      this.tea.glasses.forEach((gl, i) => { if (gl.dy === 0 || gl.v > -2) gl.v = -(4 + strength * 4) * (0.8 + i * 0.15); gl.vr += (Math.random() - 0.5) * 0.25 * strength; });
    },
    teaTip() { const gl = this.tea.glasses[1]; this.tea.tipped = true; gl.v = -7; gl.tipping = true; },
    update() {
      const T = this.tea;
      T.glasses.forEach(gl => {
        gl.v += 0.7; gl.dy += gl.v;
        if (gl.dy > 0) { gl.dy = 0; gl.v = Math.abs(gl.v) > 2.5 ? -gl.v * 0.3 : 0; if (!gl.tipping) gl.vr *= 0.5; }
        if (gl.tipping) { gl.rot += (1.45 - gl.rot) * 0.12; if (gl.rot > 1.0) T.spill = Math.min(1, T.spill + 0.02); }
        else { gl.rot += gl.vr; gl.vr *= 0.85; gl.rot *= 0.85; }
      });
    },

    // ------------------------------------------------------------- drawing
    // cam: {x,y,zoom}, view: {w,h}; light = 0..1 café lights coming on
    drawBack(ctx, cam, view, t, light, assets) {
      const map = curMap();
      const lm = liveMap(); if (lm && drawLiveBack(ctx, lm, cam, view, t, assets, light)) return;
      if (map && assets && assets.lazy) {
        const pano = assets.lazy('stage/maps/' + map + '_panorama.jpg');
        if (pano) { coverImage(ctx, pano, view.w, view.h, cam, 0.055); return; }
        ctx.fillStyle = MAPSKY[map] || '#3a2a4a'; ctx.fillRect(0, 0, view.w, view.h); return;
      }
      const panorama = assets && assets.img('stage/panorama');
      if (panorama) {
        coverImage(ctx, panorama, view.w, view.h, cam, 0.055);
        ctx.fillStyle = `rgba(66,38,68,${0.08 * light})`;
        ctx.fillRect(0, 0, view.w, view.h);
        return;
      }
      if (!this.built) this.build();
      const W = view.w, H = view.h;
      // sky
      const sky = assets && assets.img('stage/sky');
      if (sky) coverImage(ctx, sky, W, H, cam, 0.03);
      else {
        const g = ctx.createLinearGradient(0, 0, 0, H);
        g.addColorStop(0, '#2a1d52'); g.addColorStop(0.35, '#6e2f6b'); g.addColorStop(0.62, '#e85b4a'); g.addColorStop(0.8, '#ffad5c'); g.addColorStop(1, '#ffd08a');
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
        // sun
        const sx = W * 0.32 - cam.x * 0.02, sy = H * 0.66 - cam.y * 0.02;
        const sg = ctx.createRadialGradient(sx, sy, 10, sx, sy, 260);
        sg.addColorStop(0, 'rgba(255,240,180,1)'); sg.addColorStop(0.25, 'rgba(255,200,120,0.75)'); sg.addColorStop(1, 'rgba(255,140,90,0)');
        ctx.fillStyle = sg; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); ctx.arc(sx, sy, 70, 0, TAU); ctx.fill();
        // painterly cloud streaks
        ctx.globalAlpha = 0.5;
        for (let i = 0; i < 7; i++) {
          const cy = H * (0.18 + i * 0.07), cx = ((i * 310 + t * (0.08 + i * 0.01)) % (W + 600)) - 300 - cam.x * 0.03;
          ctx.fillStyle = i < 3 ? '#9a4a80' : '#ff9a6a';
          ctx.beginPath(); ctx.ellipse(cx, cy, 220 - i * 10, 9 + (i % 3) * 3, 0, 0, TAU); ctx.fill();
        }
        ctx.globalAlpha = 1;
      }
      // far skyline (parallax 0.15)
      const far = assets && assets.img('stage/city_far');
      this.parallaxImage(ctx, far || this.far, cam, view, 0.15, -1500, -470, 3000, 700, far ? 1 : 1);
      // mid rooftops (parallax 0.4)
      const mid = assets && assets.img('stage/city_mid');
      this.parallaxImage(ctx, mid || this.mid, cam, view, 0.4, -1600, -380, 3200, 760, 1);
      if (!mid) this.drawMidLive(ctx, cam, view, t, light);
      // haze
      const hz = ctx.createLinearGradient(0, H * 0.55, 0, H);
      hz.addColorStop(0, 'rgba(255,150,110,0)'); hz.addColorStop(1, 'rgba(255,140,100,0.18)');
      ctx.fillStyle = hz; ctx.fillRect(0, 0, W, H);
    },

    parallaxImage(ctx, img, cam, view, f, wx, wy, ww, wh) {
      const z = 1 + (cam.zoom - 1) * f * 1.4;
      const sx = view.w / 2 + (wx - cam.x * f) * z, sy = view.h / 2 + (wy - cam.y * f) * z + 60;
      ctx.drawImage(img, sx, sy, ww * z, wh * z);
    },

    drawMidLive(ctx, cam, view, t, light) {
      const f = 0.4, z = 1 + (cam.zoom - 1) * f * 1.4;
      const ox = view.w / 2 + (-1600 - cam.x * f) * z, oy = view.h / 2 + (-380 - cam.y * f) * z + 60;
      ctx.save(); ctx.translate(ox, oy); ctx.scale(z * 3200 / 3200, z);
      // windows lighting up as the sun sets
      for (const r of this.midRoofs) {
        if (r.laundry) {
          // laundry line moving in the breeze
          ctx.strokeStyle = INK; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(r.x1, r.y); ctx.quadraticCurveTo((r.x1 + r.x2) / 2, r.y + 14, r.x2, r.y); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(r.x1, r.y); ctx.lineTo(r.x1, r.y + 50); ctx.moveTo(r.x2, r.y); ctx.lineTo(r.x2, r.y + 50); ctx.stroke();
          const n = 4, cols = ['#f2e6d0', '#7fb3c9', '#e8a33d', '#d9645a'];
          for (let i = 0; i < n; i++) {
            const u = (i + 0.7) / (n + 0.4), lx = r.x1 + (r.x2 - r.x1) * u, ly = r.y + Math.sin(u * Math.PI) * 13;
            const sw = Math.sin(t * 0.05 + i * 1.3 + r.x1) * 6;
            ctx.fillStyle = cols[i % 4];
            ctx.beginPath(); ctx.moveTo(lx - 11, ly); ctx.lineTo(lx + 11, ly); ctx.lineTo(lx + 11 + sw, ly + 26); ctx.lineTo(lx - 11 + sw * 1.2, ly + 24); ctx.closePath(); ctx.fill();
            ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
          }
        } else if (r.lit < light * 0.85) {
          ctx.fillStyle = r.lit < 0.25 ? '#ffd27a' : '#ffb35c';
          ctx.globalAlpha = 0.85; ctx.fillRect(r.wx + 2, r.wy + 2, 18, 26); ctx.globalAlpha = 1;
        }
      }
      ctx.restore();
    },

    // world-space terrace (behind fighters)
    drawWorldBack(ctx, t, light, assets, S) {
      const map = curMap();
      if (map) { // new maps: floating ledges drawn with that map's platform art
        const img = assets && assets.lazy && assets.lazy('stage/maps/' + map + '_plat');
        S.platforms.forEach((p, i) => {
          if (img) { const w = p.x2 - p.x1 + 16, h = w * img.height / img.width; ctx.drawImage(img, p.x1 - 8, p.y - h * (PLAT_TOP[map] || 0.02), w, h); }
          else drawAwning(ctx, p, i, t, light);
          ledge(ctx, p.x1, p.x2, p.y, 0.8);
        });
        return;
      }
      const fl = S.floor;
      // café string-light poles and back rail
      ctx.strokeStyle = INK; ctx.lineWidth = 6;
      [-600, -40, 600].forEach(px => { ctx.beginPath(); ctx.moveTo(px, -10); ctx.lineTo(px, -380); ctx.stroke(); ctx.strokeStyle = '#3a2a35'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(px + 1, -10); ctx.lineTo(px + 1, -378); ctx.stroke(); ctx.strokeStyle = INK; ctx.lineWidth = 6; });
      // back railing (quiet, low contrast)
      ctx.fillStyle = 'rgba(70,35,60,0.55)';
      ctx.fillRect(fl.x1 + 10, -64, fl.x2 - fl.x1 - 20, 6);
      for (let x = fl.x1 + 20; x < fl.x2 - 10; x += 34) ctx.fillRect(x, -60, 4, 40);
      // tea table on the right background
      const furniture = assets && assets.img('stage/cafe_table');
      this.drawTeaTable(ctx, S.teaTable.x, -22, furniture);
      // a second empty table, left — "Last Table" is the one with tea
      ctx.globalAlpha = 0.85; drawTable(ctx, -470, -22, furniture); ctx.globalAlpha = 1;
      // awnings: poles behind, canopy is the platform
      const awn = [S.platforms[0], S.platforms[1]];
      const aImgs = [assets && assets.img('stage/awning_left'), assets && assets.img('stage/awning_right')];
      awn.forEach((p, i) => {
        // wall-bracket posts down to the terrace
        ctx.strokeStyle = 'rgba(40,22,36,0.8)'; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(p.x1 + 18, p.y + 26); ctx.lineTo(p.x1 + 18, -24); ctx.moveTo(p.x2 - 18, p.y + 26); ctx.lineTo(p.x2 - 18, -24); ctx.stroke();
        if (aImgs[i]) {
          const c = assets.cfgStage(i ? 'awning_right' : 'awning_left');
          const w = p.x2 - p.x1 + c.padX * 2, h = w * aImgs[i].height / aImgs[i].width;
          ctx.drawImage(aImgs[i], p.x1 - c.padX, p.y - h * c.topFrac, w, h);
        } else drawAwning(ctx, p, i, t, light);
        // readable ledge line exactly on the surface
        ledge(ctx, p.x1, p.x2, p.y, 0.8);
      });
      // big arena: extra side ledges and a rooftop perch (2v2 / battle royale)
      S.platforms.slice(2).forEach((p, i) => {
        ctx.strokeStyle = 'rgba(40,22,36,0.8)'; ctx.lineWidth = 5;
        if (p.y > -300) { ctx.beginPath(); ctx.moveTo(p.x1 + 18, p.y + 26); ctx.lineTo(p.x1 + 18, -24); ctx.moveTo(p.x2 - 18, p.y + 26); ctx.lineTo(p.x2 - 18, -24); ctx.stroke(); }
        const img = assets && assets.img(i % 2 ? 'stage/awning_right' : 'stage/awning_left');
        if (img) { const c = assets.cfgStage(i % 2 ? 'awning_right' : 'awning_left'); const w = p.x2 - p.x1 + c.padX * 2, h = w * img.height / img.width; ctx.drawImage(img, p.x1 - c.padX, p.y - h * c.topFrac, w, h); }
        else drawAwning(ctx, p, i, t, light);
        ledge(ctx, p.x1, p.x2, p.y, 0.8);
      });
      // string lights between the poles (coming on)
      drawLights(ctx, [[-600, -380], [-40, -340], [600, -380]], t, light);
    },

    drawTeaTable(ctx, x, y, furniture) {
      drawTable(ctx, x, y, furniture);
      const T = this.tea;
      const top = y - 58;
      T.glasses.forEach((gl, i) => {
        const gx = x - 26 + i * 26;
        ctx.save(); ctx.translate(gx, top + gl.dy); ctx.rotate(gl.rot * (i === 1 ? 1 : 0.4));
        // saucer
        ctx.fillStyle = '#e9dccb'; ctx.beginPath(); ctx.ellipse(0, 0, 11, 3, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
        // tulip glass with amber tea
        ctx.beginPath(); ctx.moveTo(-6, -1); ctx.quadraticCurveTo(-9, -10, -5, -14); ctx.quadraticCurveTo(-8, -20, -7, -24); ctx.lineTo(7, -24); ctx.quadraticCurveTo(8, -20, 5, -14); ctx.quadraticCurveTo(9, -10, 6, -1); ctx.closePath();
        ctx.fillStyle = 'rgba(255,240,230,0.35)'; ctx.fill();
        ctx.save(); ctx.clip(); ctx.fillStyle = '#b8401c'; ctx.fillRect(-10, -19 + (i === 1 ? T.spill * 18 : 0), 20, 20); ctx.restore();
        ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-3, -20); ctx.lineTo(-4, -6); ctx.stroke();
        ctx.restore();
      });
      if (T.spill > 0) { ctx.fillStyle = 'rgba(184,64,28,0.85)'; ctx.beginPath(); ctx.ellipse(x + 18, top + 2, 6 + T.spill * 26, 3, 0, 0, TAU); ctx.fill(); if (T.spill > 0.4) { ctx.fillRect(x + 40, top + 2, 3, (T.spill - 0.4) * 60); } }
    },

    drawFloor(ctx, t, light, assets, S) {
      const map = curMap();
      if (map) {
        const img = assets && assets.lazy && assets.lazy('stage/maps/' + map + '_floor');
        S.grounds.forEach(gr => {
          if (img) drawGround(ctx, img, gr, FLOOR_TOP[map] || 0.01);
          else { ctx.fillStyle = '#7a5a4a'; ctx.fillRect(gr.x1, gr.y, gr.x2 - gr.x1, gr.bottom - gr.y); ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.strokeRect(gr.x1, gr.y, gr.x2 - gr.x1, gr.bottom - gr.y); }
          ledge(ctx, gr.x1, gr.x2, gr.y, 1);
        });
        return;
      }
      const fl = S.floor;
      const img = assets && assets.img('stage/floor');
      if (img) {
        const c = assets.cfgStage('floor');
        const w = (fl.x2 - fl.x1) + c.padX * 2;
        const h = (fl.bottom - fl.y) / (1 - c.topFrac);
        ctx.drawImage(img, fl.x1 - c.padX, fl.y - h * c.topFrac, w, h);
      } else {
        // building front face
        const bg = ctx.createLinearGradient(0, 0, 0, fl.bottom + 200);
        bg.addColorStop(0, '#b45f4e'); bg.addColorStop(0.5, '#7a3a4a'); bg.addColorStop(1, '#3a1c33');
        ctx.fillStyle = bg; ctx.fillRect(fl.x1, 8, fl.x2 - fl.x1, fl.bottom + 300);
        ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.strokeRect(fl.x1, 8, fl.x2 - fl.x1, fl.bottom + 300);
        // plaster cracks / brick hints
        ctx.strokeStyle = 'rgba(40,15,30,0.35)'; ctx.lineWidth = 2;
        for (let i = 0; i < 26; i++) { const bx = fl.x1 + 30 + (i * 137) % (fl.x2 - fl.x1 - 60), by = 60 + ((i * 89) % 380); ctx.strokeRect(bx, by, 34, 14); }
        // café windows below with warm light
        for (let i = 0; i < 4; i++) {
          const wx = fl.x1 + 90 + i * 260, wy = 110;
          ctx.fillStyle = `rgba(255,${180 + light * 40},110,${0.35 + light * 0.5})`; ctx.fillRect(wx, wy, 120, 150);
          ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.strokeRect(wx, wy, 120, 150);
          ctx.beginPath(); ctx.moveTo(wx + 60, wy); ctx.lineTo(wx + 60, wy + 150); ctx.moveTo(wx, wy + 75); ctx.lineTo(wx + 120, wy + 75); ctx.stroke();
        }
        // sign
        ctx.save(); ctx.translate(0, 56);
        ctx.fillStyle = '#2b1a2a'; roundRect(ctx, -130, -22, 260, 40, 8); ctx.fill(); ctx.strokeStyle = '#f4b52e'; ctx.lineWidth = 3; ctx.stroke();
        ctx.fillStyle = `rgba(255,214,120,${0.6 + light * 0.4})`; ctx.font = '900 24px "Bangers", Impact, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.shadowColor = '#ffb040'; ctx.shadowBlur = 10 * light; ctx.fillText('LAST TABLE  •  ÇAY & CAFÉ', 0, 0); ctx.shadowBlur = 0;
        ctx.restore();
        // terrace top surface (tiles, receding)
        ctx.fillStyle = '#e7b58a'; ctx.fillRect(fl.x1, -26, fl.x2 - fl.x1, 34);
        for (let x = fl.x1; x < fl.x2; x += 40) {
          ctx.fillStyle = ((x / 40) | 0) % 2 ? '#dfa57c' : '#efc29a';
          ctx.beginPath(); ctx.moveTo(x, -26); ctx.lineTo(x + 40, -26); ctx.lineTo(x + 40 + (x / 40 - 0) * 0, 0); ctx.lineTo(x, 0); ctx.closePath(); ctx.fill();
        }
        ctx.strokeStyle = 'rgba(120,60,50,0.45)'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(fl.x1, -13); ctx.lineTo(fl.x2, -13); ctx.stroke();
        // warm sunset wash across the tiles from the left
        const wash = ctx.createLinearGradient(fl.x1, 0, fl.x2, 0);
        wash.addColorStop(0, 'rgba(255,170,90,0.35)'); wash.addColorStop(1, 'rgba(120,60,120,0.25)');
        ctx.fillStyle = wash; ctx.fillRect(fl.x1, -26, fl.x2 - fl.x1, 26);
        ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.strokeRect(fl.x1, -26, fl.x2 - fl.x1, 34);
      }
      // bright ledge exactly at the walkable line
      ledge(ctx, fl.x1, fl.x2, fl.y, 1);
      // Brass corner brackets and amber lamps mark the two recovery walls.
      for (const side of [-1, 1]) {
        ctx.save(); ctx.translate(side < 0 ? fl.x1 : fl.x2, fl.y); ctx.scale(-side, 1);
        ctx.fillStyle = '#4b3041'; ctx.strokeStyle = INK; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(0, 1); ctx.lineTo(32, 1); ctx.lineTo(32, 8);
        ctx.lineTo(10, 15); ctx.lineTo(6, 29); ctx.lineTo(0, 29); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#d59b66'; ctx.fillRect(2, 3, 25, 2);
        ctx.shadowColor = '#ffac50'; ctx.shadowBlur = 5 + light * 8;
        ctx.fillStyle = '#ffe4aa'; ctx.fillRect(2, 8, 4, 14);
        ctx.restore();
      }
    },

    drawForeground(ctx, cam, view, t, light, assets) {
      const lm = liveMap(); if (lm && liveReady(lm)) { drawLiveFront(ctx, lm, cam, view, t); return; }
      const fg = assets && assets.img('stage/foreground');
      if (fg) { this.parallaxImage(ctx, fg, cam, view, 1.25, -1500, 120, 3000, 3000 * fg.height / fg.width); return; }
      // potted plants & railing silhouettes in front (parallax 1.25), kept to the edges
      const f = 1.25, z = cam.zoom * 1.12;
      const tx = x => view.w / 2 + (x - cam.x * f) * z, ty = y => view.h / 2 + (y - cam.y * f) * z;
      ctx.fillStyle = 'rgba(25,10,25,0.92)';
      [[-860, 1], [860, -1]].forEach(([x, s]) => {
        const X = tx(x), Y = ty(260);
        ctx.save(); ctx.translate(X, Y); ctx.scale(z * s, z);
        ctx.beginPath(); ctx.moveTo(-60, 0); ctx.lineTo(60, 0); ctx.lineTo(48, 110); ctx.lineTo(-48, 110); ctx.closePath(); ctx.fill();
        for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + (i - 4) * 0.28 + Math.sin(t * 0.02 + i) * 0.04; ctx.save(); ctx.rotate(a + Math.PI / 2); ctx.beginPath(); ctx.ellipse(0, -90, 16, 90, 0, 0, TAU); ctx.fill(); ctx.restore(); }
        ctx.restore();
      });
    },
  };

  // ---- extra maps
  const curMap = () => { const st = root.RB && root.RB.STAGE; return st && st.map && st.map !== 'rooftop' ? st.map : null; };
  const MAPSKY = { tanger: '#7fb7e8', meknes: '#e8a46a', ifrane: '#9fb6e0', chaouen: '#86b4e6', fes: '#e2a46e', sahara: '#e0844e' };
  const FLOOR_TOP = { tanger: 0.01, meknes: 0.01, ifrane: 0.012, chaouen: 0.012, fes: 0.01, sahara: 0.05 };
  const PLAT_TOP = { tanger: 0.02, meknes: 0.03, ifrane: 0.02, chaouen: 0.02, fes: 0.03, sahara: 0.03 };
  // A solid block drawn with the map's floor art: end caps kept, the middle tiled to any width.
  // Small blocks (side islands) just get the whole piece scaled down.
  function drawGround(ctx, img, gr, top) {
    const w = gr.x2 - gr.x1, pad = 10, H = 430, natW = H * img.width / img.height;
    if (w + pad * 2 < natW * 0.45) { const dw = w + pad * 2, dh = dw * img.height / img.width; ctx.drawImage(img, gr.x1 - pad, gr.y - dh * top, dw, dh); return; }
    const y = gr.y - H * top, X1 = gr.x1 - pad, X2 = gr.x2 + pad, cap = 0.14, capW = natW * cap, sCap = img.width * cap;
    ctx.drawImage(img, 0, 0, sCap, img.height, X1, y, capW, H);
    ctx.drawImage(img, img.width - sCap, 0, sCap, img.height, X2 - capW, y, capW, H);
    const midS = img.width - sCap * 2, midW = natW - capW * 2;
    for (let x = X1 + capW; x < X2 - capW - 0.5; x += midW) {
      const dw = Math.min(midW, X2 - capW - x);
      ctx.drawImage(img, sCap, 0, midS * dw / midW, img.height, x, y, dw + 0.6, H);
    }
  }
  function ledge(ctx, x1, x2, y, k) {
    ctx.fillStyle = '#693b39'; ctx.fillRect(x1, y, x2 - x1, 3 * k);
    ctx.fillStyle = '#f6c48c'; ctx.fillRect(x1 + 2, y - 1, x2 - x1 - 4, 1.8);
  }
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function drawTable(ctx, x, y, furniture) {
    if (furniture) {
      ctx.drawImage(furniture, x - 90, y - 98, 180, 120);
      return;
    }
    ctx.save(); ctx.translate(x, y);
    // chairs
    [-1, 1].forEach(s => {
      ctx.strokeStyle = '#3a2430'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(s * 52, 20); ctx.lineTo(s * 50, -26); ctx.lineTo(s * 30, -26); ctx.lineTo(s * 30, 20); ctx.moveTo(s * 52, -26); ctx.lineTo(s * 56, -64); ctx.stroke();
    });
    ctx.fillStyle = '#4a2c38'; ctx.fillRect(-4, -54, 8, 74);
    ctx.fillStyle = '#f2e3cf'; ctx.beginPath(); ctx.ellipse(0, -58, 46, 9, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#4a2c38'; ctx.beginPath(); ctx.ellipse(0, 20, 22, 4, 0, 0, TAU); ctx.fill();
    ctx.restore();
  }
  function drawAwning(ctx, p, i, t, light) {
    const w = p.x2 - p.x1, x = p.x1, y = p.y;
    const colA = i ? '#2f9c8f' : '#e0614a', colB = '#f6e7cf';
    // canopy top slope (behind) and front valance with scallops; top edge = walkable line
    const depth = 26;
    ctx.fillStyle = i ? '#1e6f66' : '#a8402f';
    ctx.beginPath(); ctx.moveTo(x + 8, y - depth); ctx.lineTo(x + w - 8, y - depth); ctx.lineTo(x + w, y); ctx.lineTo(x, y); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
    const stripes = Math.round(w / 26);
    for (let s = 0; s < stripes; s++) {
      const sx = x + s * (w / stripes), sw = w / stripes;
      ctx.fillStyle = s % 2 ? colB : colA;
      ctx.beginPath(); ctx.moveTo(sx, y); ctx.lineTo(sx + sw, y); ctx.lineTo(sx + sw, y + 30);
      ctx.quadraticCurveTo(sx + sw / 2, y + 44 + Math.sin(t * 0.04 + s) * 1.5, sx, y + 30); ctx.closePath(); ctx.fill();
    }
    ctx.strokeStyle = INK; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 30);
    for (let s = 0; s < stripes; s++) { const sx = x + s * (w / stripes), sw = w / stripes; ctx.quadraticCurveTo(sx + sw / 2, y + 44 + Math.sin(t * 0.04 + s) * 1.5, sx + sw, y + 30); }
    ctx.lineTo(x + w, y); ctx.stroke();
    // sunset rim on the canopy
    ctx.fillStyle = 'rgba(255,190,120,0.3)'; ctx.fillRect(x, y + 2, w, 6);
    // little bulbs under the awning
    for (let s = 0; s < stripes; s += 2) { const bx = x + (s + 0.5) * (w / stripes); ctx.fillStyle = `rgba(255,220,140,${0.3 + light * 0.7})`; ctx.beginPath(); ctx.arc(bx, y + 52, 3.5, 0, TAU); ctx.fill(); }
  }
  function drawLights(ctx, pts, t, light) {
    ctx.strokeStyle = INK; ctx.lineWidth = 2;
    for (let i = 0; i < pts.length - 1; i++) {
      const [x1, y1] = pts[i], [x2, y2] = pts[i + 1];
      const sag = 70;
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.quadraticCurveTo((x1 + x2) / 2, Math.max(y1, y2) + sag, x2, y2); ctx.stroke();
      const n = 11;
      for (let k = 1; k < n; k++) {
        const u = k / n;
        const bx = (1 - u) * (1 - u) * x1 + 2 * (1 - u) * u * (x1 + x2) / 2 + u * u * x2;
        const by = (1 - u) * (1 - u) * y1 + 2 * (1 - u) * u * (Math.max(y1, y2) + sag) + u * u * y2 + 8;
        const on = Math.min(1, Math.max(0, light * 1.4 - ((k * 7 + i * 3) % 10) / 14));
        const flick = 0.85 + 0.15 * Math.sin(t * 0.2 + k * 3);
        if (on > 0.05) {
          const gr = ctx.createRadialGradient(bx, by, 1, bx, by, 22);
          gr.addColorStop(0, `rgba(255,220,140,${0.65 * on * flick})`); gr.addColorStop(1, 'rgba(255,200,120,0)');
          ctx.fillStyle = gr; ctx.fillRect(bx - 22, by - 22, 44, 44);
        }
        ctx.fillStyle = on > 0.05 ? `rgb(255,${200 + 40 * on},${120 + 60 * on})` : '#6a4a4a';
        ctx.beginPath(); ctx.ellipse(bx, by, 4, 5.5, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.stroke();
      }
    }
  }
  function coverImage(ctx, img, W, H, cam, f) {
    const s = Math.max(W / img.width, H / img.height) * 1.08;
    ctx.drawImage(img, (W - img.width * s) / 2 - cam.x * f, (H - img.height * s) / 2 - cam.y * f, img.width * s, img.height * s);
  }

  // ================================================================== 2.5D living maps
  // A map listed in LIVE is drawn from separate depth layers (sky, far land, town…). Each layer slides at its own speed when
  // the camera moves or zooms, and a slow "breathing" drift keeps the depth visible even when the camera is still.
  // On top: drifting clouds, birds, weather (snow, blowing sand, valley mist, floating light specks), swaying plants in
  // front of the fighters, sun rays and a colour pass. Until its main layers have loaded the map keeps its flat panorama.
  // Layer box: w = width as a share of the screen width (height follows the picture), y = top as a share of the screen
  // height at the default camera, f = parallax (0 = fixed to the screen, 1 = moves with the fighters), blur = soft focus,
  // cx = which point of the picture (share of its width) sits at the screen centre (default the middle).
  // front: pivot = the point a prop hangs or stands on (share of the picture); x / y = where that point sits on screen.
  const CLOUDS_DAY = ['tanger_l_cloud1', 'tanger_l_cloud2', 'tanger_l_cloud3', 'tanger_l_cloud4', 'tanger_l_cloud5'];
  const CLOUDS_SUN = ['sun_cloud1', 'sun_cloud2', 'sun_cloud3', 'sun_cloud4', 'sun_cloud5'];
  const CLOUDS_SNOW = ['snow_cloud1', 'snow_cloud2', 'snow_cloud3', 'snow_cloud4', 'snow_cloud5'];
  const RIM_WARM = { col: 'rgba(255,226,180,0.5)', dx: -1, dy: -1, shadow: 'rgba(30,16,40,0.16)', sx: 3, sy: 3, sb: 3 };
  const LIVE = {
    tanger: {
      sky: { img: 'tanger_l_sky.jpg', w: 2.0, y: -0.12, f: 0.02, blur: 1.2 },
      sea: { img: 'tanger_l_sea', w: 1.7, y: 0.06, f: 0.06, blur: 0.7, horizon: 0.3 },
      town: { img: 'tanger_l_town', w: 1.6, y: 0.13, f: 0.2 },
      clouds: { imgs: CLOUDS_DAY, n: 6, y0: 0.02, y1: 0.27, w0: 0.15, w1: 0.32, f: 0.035 },
      birds: { n: 5, y0: 0.12, y1: 0.4, f: 0.1, kind: 'gull' },
      haze: '226,238,250',
      front: [
        { img: 'tanger_l_flowers', pivot: [0.12, 0.03], x: 0.01, y: -0.02, h: 0.56, sway: 0.03, sp: 0.013, blur: 3, f: 0.18 },
        { img: 'tanger_l_lantern', pivot: [0.5, 0], x: 0.9, y: -0.04, h: 0.3, sway: 0.09, sp: 0.021, blur: 1.4, f: 0.12 },
        { img: 'tanger_l_palm', pivot: [0.5, 1], x: 0.99, y: 1.06, h: 0.5, sway: 0.045, sp: 0.011, blur: 3.5, f: 0.2 },
        { img: 'tanger_l_pot', pivot: [0.5, 1], x: 0.04, y: 1.07, h: 0.34, sway: 0.015, sp: 0.017, blur: 3, f: 0.2 },
      ],
      sun: { x: 0.1, y: -0.12, col: '255,238,200' },
      grade: { vignette: 0.3, rays: 0.075 },
      rim: { col: 'rgba(255,236,190,0.5)', dx: -1, dy: -1, shadow: 'rgba(16,26,60,0.16)', sx: 3, sy: 3, sb: 3 },  // faint sun edge light + small soft shadow
    },
    rooftop: {   // Marrakech rooftop café at sunset
      sky: { img: 'rooftop_l_sky.jpg', w: 1.6, y: -0.53, f: 0.02, blur: 1.2 },
      town: { img: 'rooftop_l_town', w: 1.25, y: -0.08, f: 0.2 },
      clouds: { imgs: CLOUDS_SUN, n: 6, y0: 0.02, y1: 0.26, w0: 0.14, w1: 0.3, f: 0.035 },
      birds: { n: 6, y0: 0.1, y1: 0.36, f: 0.1, kind: 'dark' },
      weather: { kind: 'motes', n: 26, col: '255,214,150' },
      haze: '255,206,176',
      front: [
        { img: 'rooftop_l_flowers', pivot: [0.1, 0.03], x: 0.0, y: -0.03, h: 0.56, sway: 0.03, sp: 0.013, blur: 3, f: 0.18 },
        { img: 'rooftop_l_lantern', pivot: [0.5, 0], x: 0.88, y: -0.05, h: 0.36, sway: 0.09, sp: 0.021, blur: 1.4, f: 0.12 },
        { img: 'rooftop_l_palm', pivot: [0.5, 1], x: 0.98, y: 1.06, h: 0.52, sway: 0.045, sp: 0.011, blur: 3.5, f: 0.2 },
        { img: 'rooftop_l_pot', pivot: [0.5, 1], x: 0.05, y: 1.07, h: 0.3, sway: 0.015, sp: 0.017, blur: 3, f: 0.2 },
      ],
      sun: { x: 0.22, y: 0.42, col: '255,214,160', a: -0.55, glow: 0.26 },
      grade: { vignette: 0.32, rays: 0.06 },
      rim: RIM_WARM,
    },
    meknes: {
      sky: { img: 'meknes_l_sky.jpg', w: 2.0, y: -0.42, f: 0.02, blur: 1.2 },
      town: { img: 'meknes_l_town', w: 1.6, y: 0.12, f: 0.2 },
      clouds: { imgs: CLOUDS_SUN, n: 6, y0: 0.02, y1: 0.26, w0: 0.14, w1: 0.3, f: 0.035 },
      birds: { n: 5, y0: 0.1, y1: 0.36, f: 0.1, kind: 'dark' },
      weather: { kind: 'motes', n: 24, col: '255,220,160' },
      haze: '255,214,178',
      front: [
        { img: 'meknes_l_flowers', pivot: [0.1, 0.03], x: 0.0, y: -0.03, h: 0.56, sway: 0.03, sp: 0.013, blur: 3, f: 0.18 },
        { img: 'meknes_l_lantern', pivot: [0.5, 0], x: 0.88, y: -0.08, h: 0.42, sway: 0.09, sp: 0.021, blur: 1.4, f: 0.12 },
        { img: 'meknes_l_olive', pivot: [0.5, 1], x: 0.98, y: 1.07, h: 0.5, sway: 0.03, sp: 0.012, blur: 3.5, f: 0.2 },
        { img: 'meknes_l_oleander', pivot: [0.5, 1], x: 0.04, y: 1.07, h: 0.4, sway: 0.025, sp: 0.016, blur: 3, f: 0.2 },
      ],
      sun: { x: 0.12, y: 0.44, col: '255,218,160', a: -0.5, glow: 0.28 },
      grade: { vignette: 0.3, rays: 0.065 },
      rim: RIM_WARM,
    },
    ifrane: {    // snowy evening in the mountains: falling snow, no sun rays
      sky: { img: 'ifrane_l_sky.jpg', w: 2.0, y: -0.36, f: 0.02, blur: 1.0 },
      town: { img: 'ifrane_l_town', w: 1.6, y: -0.04, f: 0.2 },
      clouds: { imgs: CLOUDS_SNOW, n: 5, y0: 0.02, y1: 0.24, w0: 0.14, w1: 0.28, f: 0.035 },
      weather: { kind: 'snow', n: 140, nf: 22 },
      haze: '222,230,252',
      front: [
        { img: 'ifrane_l_branch', pivot: [0.02, 0.12], x: -0.01, y: -0.02, h: 0.4, sway: 0.025, sp: 0.012, blur: 3, f: 0.18 },
        { img: 'ifrane_l_lantern', pivot: [0.5, 0], x: 0.88, y: -0.08, h: 0.42, sway: 0.08, sp: 0.02, blur: 1.4, f: 0.12 },
        { img: 'ifrane_l_pine', pivot: [0.5, 1], x: 0.98, y: 1.07, h: 0.55, sway: 0.02, sp: 0.01, blur: 3.5, f: 0.2 },
        { img: 'ifrane_l_bush', pivot: [0.5, 1], x: 0.04, y: 1.08, h: 0.3, sway: 0.012, sp: 0.015, blur: 3, f: 0.2 },
      ],
      sun: { x: 0.0, y: 0.2, col: '255,200,220', a: 0.2, glow: 0.18 },
      grade: { vignette: 0.32, rays: 0 },
      rim: { col: 'rgba(236,240,255,0.45)', dx: -1, dy: -1, shadow: 'rgba(16,26,60,0.16)', sx: 3, sy: 3, sb: 3 },
    },
    chaouen: {   // the blue town in the green mountains, mist drifting in the valleys
      sky: { img: 'chaouen_l_sky.jpg', w: 2.0, y: -0.2, f: 0.02, blur: 1.0 },
      town: { img: 'chaouen_l_town', w: 1.6, y: 0.06, f: 0.2 },
      clouds: { imgs: CLOUDS_DAY, n: 6, y0: 0.02, y1: 0.24, w0: 0.14, w1: 0.3, f: 0.035 },
      birds: { n: 4, y0: 0.1, y1: 0.34, f: 0.1, kind: 'dark' },
      weather: { kind: 'mist', n: 6 },
      haze: '226,238,250',
      front: [
        { img: 'chaouen_l_flowers', pivot: [0.1, 0.03], x: 0.0, y: -0.03, h: 0.56, sway: 0.03, sp: 0.013, blur: 3, f: 0.18 },
        { img: 'chaouen_l_lantern', pivot: [0.5, 0], x: 0.88, y: -0.05, h: 0.36, sway: 0.09, sp: 0.021, blur: 1.4, f: 0.12 },
        { img: 'chaouen_l_lemon', pivot: [0.5, 1], x: 0.98, y: 1.07, h: 0.48, sway: 0.03, sp: 0.012, blur: 3.5, f: 0.2 },
        { img: 'chaouen_l_geranium', pivot: [0.5, 1], x: 0.04, y: 1.07, h: 0.3, sway: 0.02, sp: 0.017, blur: 3, f: 0.2 },
      ],
      sun: { x: 0.12, y: -0.12, col: '255,240,206', a: 0.55, glow: 0.3 },
      grade: { vignette: 0.28, rays: 0.07 },
      rim: { col: 'rgba(255,240,206,0.5)', dx: -1, dy: -1, shadow: 'rgba(16,26,60,0.16)', sx: 3, sy: 3, sb: 3 },
    },
    fes: {
      sky: { img: 'fes_l_sky.jpg', w: 2.0, y: -0.42, f: 0.02, blur: 1.2 },
      town: { img: 'fes_l_town', w: 1.6, y: 0.0, f: 0.2 },
      clouds: { imgs: CLOUDS_SUN, n: 6, y0: 0.02, y1: 0.26, w0: 0.14, w1: 0.3, f: 0.035 },
      birds: { n: 6, y0: 0.1, y1: 0.36, f: 0.1, kind: 'dark' },
      weather: { kind: 'motes', n: 24, col: '255,214,150' },
      haze: '255,212,176',
      front: [
        { img: 'fes_l_flowers', pivot: [0.1, 0.03], x: 0.0, y: -0.03, h: 0.56, sway: 0.03, sp: 0.013, blur: 3, f: 0.18 },
        { img: 'fes_l_lantern', pivot: [0.5, 0], x: 0.88, y: -0.05, h: 0.36, sway: 0.09, sp: 0.021, blur: 1.4, f: 0.12 },
        { img: 'fes_l_palm', pivot: [0.5, 1], x: 0.98, y: 1.07, h: 0.48, sway: 0.045, sp: 0.011, blur: 3.5, f: 0.2 },
        { img: 'fes_l_pot', pivot: [0.5, 1], x: 0.04, y: 1.07, h: 0.36, sway: 0.015, sp: 0.017, blur: 3, f: 0.2 },
      ],
      sun: { x: 0.14, y: 0.44, col: '255,214,160', a: -0.5, glow: 0.26 },
      grade: { vignette: 0.32, rays: 0.06 },
      rim: RIM_WARM,
    },
    sahara: {    // Merzouga dunes at sunset: the sun sits in the sky layer, sand blows across the dunes
      sky: { img: 'sahara_l_sky.jpg', w: 2.0, y: -0.53, f: 0.02, blur: 1.0, cx: 0.285 },
      town: { img: 'sahara_l_town', w: 1.6, y: 0.02, f: 0.2 },
      clouds: { imgs: CLOUDS_SUN, n: 5, y0: 0.02, y1: 0.24, w0: 0.14, w1: 0.28, f: 0.035 },
      birds: { n: 2, y0: 0.14, y1: 0.3, f: 0.1, kind: 'dark' },
      weather: { kind: 'sand', n: 60 },
      haze: '255,190,140',
      front: [
        { img: 'sahara_l_fronds', pivot: [0.04, 0.04], x: -0.01, y: -0.03, h: 0.62, sway: 0.04, sp: 0.012, blur: 3, f: 0.18 },
        { img: 'sahara_l_lantern', pivot: [0.5, 0], x: 0.88, y: -0.1, h: 0.45, sway: 0.09, sp: 0.021, blur: 1.4, f: 0.12 },
        { img: 'sahara_l_grass', pivot: [0.5, 1], x: 0.97, y: 1.06, h: 0.36, sway: 0.06, sp: 0.02, blur: 3.5, f: 0.2 },
        { img: 'sahara_l_amphora', pivot: [0.5, 1], x: 0.05, y: 1.07, h: 0.34, sway: 0.006, sp: 0.015, blur: 3, f: 0.2 },
      ],
      sun: { u: 0.22, v: 0.8, col: '255,206,140', a: -0.45, glow: 0.36 },
      grade: { vignette: 0.32, rays: 0.07 },
      rim: { col: 'rgba(255,210,150,0.5)', dx: -1, dy: -1, shadow: 'rgba(40,16,30,0.16)', sx: 3, sy: 3, sb: 3 },
    },
  };
  const CAM0 = { x: 0, y: -120, zoom: 0.82 };   // the camera the layer boxes are laid out for
  const FXL = { level: 'high' };
  try { FXL.level = localStorage.getItem('rba_fx') === 'low' ? 'low' : 'high'; } catch (e) { /* no storage */ }
  const CAN_FILTER = (() => { try { return 'filter' in document.createElement('canvas').getContext('2d'); } catch (e) { return false; } })();
  const high = () => FXL.level === 'high';
  // the map being played ('rooftop' when none is picked), if it has depth layers
  const liveMap = () => { const st = root.RB && root.RB.STAGE, m = (st && st.map) || 'rooftop'; return LIVE[m] ? m : null; };
  let A = null;                     // the assets module (handed in by drawBack)
  const prepCache = {}, liveState = {};
  const lz = n => A && A.lazy ? A.lazy('stage/maps/' + n) : null;

  // copy of a picture with richer colour (and soft focus on HIGH), made once: costs nothing per frame
  const RICH = 'saturate(1.18) contrast(1.06)';
  function prep(name, blur) {
    const img = lz(name);
    if (!img || !CAN_FILTER) return img;
    const b = high() ? blur || 0 : 0, key = name + '|' + b;
    if (!prepCache[key]) {
      const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
      const x = c.getContext('2d'); x.filter = RICH + (b ? ` blur(${b}px)` : ''); x.drawImage(img, 0, 0); prepCache[key] = c;
    }
    return prepCache[key];
  }
  // a soft round dot, tinted, made once (snow flakes, sand veils, mist, light specks)
  const dotCache = {};
  function dot(col) {
    if (dotCache[col]) return dotCache[col];
    const c = document.createElement('canvas'); c.width = c.height = 32;
    const x = c.getContext('2d'), g = x.createRadialGradient(16, 16, 0, 16, 16, 16);
    g.addColorStop(0, `rgba(${col},1)`); g.addColorStop(0.45, `rgba(${col},0.7)`); g.addColorStop(1, `rgba(${col},0)`);
    x.fillStyle = g; x.fillRect(0, 0, 32, 32);
    return (dotCache[col] = c);
  }
  function liveReady(map) {
    const L = LIVE[map];
    return !!(lz(L.sky.img) && lz(L.town.img) && (!L.sea || lz(L.sea.img)));
  }
  // where a layer lands on screen for this camera (zoom is about the screen centre)
  function layerBox(L, img, cam, view, t) {
    const zl = 1 + (cam.zoom - CAM0.zoom) * L.f * 1.4;
    const driftX = high() ? Math.sin(t * 0.0042) * 40 : 0, driftY = high() ? Math.sin(t * 0.0031 + 1) * 14 : 0;
    const w = view.w * L.w * zl, h = w * img.height / img.width;
    const cx = view.w / 2 - (cam.x + driftX - CAM0.x) * L.f * zl;
    const top = view.h / 2 + (view.h * L.y - view.h / 2) * zl - (cam.y + driftY - CAM0.y) * L.f * zl;
    return { x: cx - w * (L.cx === undefined ? 0.5 : L.cx), y: top, w, h, zl };
  }
  function state(map) {
    if (liveState[map]) return liveState[map];
    const L = LIVE[map], R = rng(map.length * 977 + map.charCodeAt(0) * 31 + 13), st = { clouds: [], birds: [], fx: [], glints: null, sky: null };
    const C = L.clouds;
    if (C) for (let i = 0; i < C.n; i++) st.clouds.push({ k: i % C.imgs.length, x0: (i + R() * 0.6) / C.n, y: C.y0 + R() * (C.y1 - C.y0), w: C.w0 + R() * (C.w1 - C.w0), sp: 0.05 + R() * 0.12, a: 0.82 + R() * 0.18 });
    st.clouds.sort((a, b) => a.w - b.w);   // small (far) clouds first
    const B = L.birds;
    if (B) for (let i = 0; i < B.n; i++) st.birds.push({ x0: R(), y: B.y0 + R() * (B.y1 - B.y0), sp: (0.35 + R() * 0.55) * (R() < 0.3 ? -1 : 1), s: (B.kind === 'gull' ? 6 : 4) + R() * 7, ph: R() * TAU, fr: 0.2 + R() * 0.12 });
    const W = L.weather;
    if (W) {
      const n = W.n + (W.nf || 0);
      for (let i = 0; i < n; i++) st.fx.push({ x0: R(), y0: R(), s: R(), sp: R(), ph: R() * TAU, front: i >= W.n });
    }
    return (liveState[map] = st);
  }
  // sparkle spots = deep-blue sea pixels of the sea layer, picked once
  function glints(map, img, horizon) {
    const st = state(map);
    if (st.glints) return st.glints;
    st.glints = [];
    try {
      const w = 360, h = Math.round(w * img.height / img.width), c = document.createElement('canvas'); c.width = w; c.height = h;
      const x = c.getContext('2d'); x.drawImage(img, 0, 0, w, h);
      const d = x.getImageData(0, 0, w, h).data, R = rng(99), pts = [];
      for (let y = Math.floor(h * (horizon + 0.04)); y < h; y++) for (let X = 0; X < w; X++) {
        const i = (y * w + X) * 4;
        if (d[i + 3] > 250 && d[i + 2] > d[i] + 55 && d[i + 2] > d[i + 1] + 10) pts.push([X / w, y / h]);
      }
      for (let k = 0; k < 90 && pts.length; k++) { const p = pts[(R() * pts.length) | 0]; st.glints.push({ u: p[0], v: p[1], ph: R() * TAU, sp: 0.03 + R() * 0.05 }); }
    } catch (e) { /* picture not readable: no glints */ }
    return st.glints;
  }

  // town picture made taller once: below the painting, its lowest band of rooftops repeats (mirrored every other
  // time, soft seams, a little darker deeper down), so a camera looking low still sees town, never a flat colour
  function tallTown(L, view) {
    const raw = lz(L.img), key = L.img + '|tall|' + (high() ? 1 : 0);
    if (!raw || !raw.width) return null;
    if (prepCache[key]) return prepCache[key];
    const Wd = raw.width, H0 = raw.height;
    // the most the camera can show below the painting: lowest camera (y 120), widest zoom (0.4), drift down
    const zl = 1 + (0.4 - CAM0.zoom) * L.f * 1.4, hs = view.w * L.w * zl * H0 / Wd;
    const bottom = view.h / 2 + (view.h * L.y - view.h / 2) * zl - (120 + 14 - CAM0.y) * L.f * zl + hs;
    const ext = Math.ceil(H0 * Math.max(0.12, (view.h - bottom) / hs + 0.12));
    const c = document.createElement('canvas'); c.width = Wd; c.height = H0 + ext;
    const x = c.getContext('2d');
    const pic = prep(L.img, L.blur) || raw;
    x.fillStyle = bottomColour(state(liveMap() || 'rooftop'), 'tall_' + L.img, raw); x.fillRect(0, H0 - 2, Wd, ext + 2);
    // one band of rooftops with a soft top edge, plain and mirrored
    const band = Math.round(H0 * 0.32), fe = Math.round(band * 0.35);
    const mk = flip => {
      const b = document.createElement('canvas'); b.width = Wd; b.height = band;
      const bx = b.getContext('2d');
      if (flip) { bx.translate(Wd, 0); bx.scale(-1, 1); }
      bx.drawImage(pic, 0, H0 - band, Wd, band, 0, 0, Wd, band);
      bx.setTransform(1, 0, 0, 1, 0, 0); bx.globalCompositeOperation = 'destination-in';
      const g = bx.createLinearGradient(0, 0, 0, fe); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,1)');
      bx.fillStyle = g; bx.fillRect(0, 0, Wd, band);
      return b;
    };
    const bands = [mk(true), mk(false)];
    x.drawImage(pic, 0, 0);
    for (let y = H0 - fe, i = 0; y < H0 + ext; y += band - fe, i++) x.drawImage(bands[i % 2], 0, y);
    // a little shade deeper down (further below the skyline = more in shadow)
    x.globalCompositeOperation = 'source-atop';
    const sh = x.createLinearGradient(0, H0 - fe, 0, H0 + ext); sh.addColorStop(0, 'rgba(30,16,36,0)'); sh.addColorStop(1, 'rgba(30,16,36,0.32)');
    x.fillStyle = sh; x.fillRect(0, H0 - fe, Wd, ext + fe);
    c.ratio = (H0 + ext) / H0;
    return (prepCache[key] = c);
  }
  // tall = use the taller town picture; if the view still reaches below it, it is pinned to the screen bottom
  function drawLayer(ctx, L, cam, view, t, tall) {
    const raw = lz(L.img), img = tall ? tallTown(L, view) : prep(L.img, L.blur);
    if (!img || !raw) return null;
    const b = layerBox(L, raw, cam, view, t);
    if (tall) { b.h *= img.ratio; if (b.y + b.h < view.h + 2) b.y = view.h + 2 - b.h; }
    ctx.drawImage(img, b.x, b.y, b.w, b.h);
    return b;
  }
  const wrap = (v, span) => ((v % span) + span) % span;
  // average colour of the bottom rows of a picture, found once
  function bottomColour(st, key, img) {
    const k = 'bottom_' + key;
    if (st[k]) return st[k];
    st[k] = '#c89070';
    try {
      const c = document.createElement('canvas'); c.width = 64; c.height = 4;
      const x = c.getContext('2d'); x.drawImage(img, 0, img.height - 6, img.width, 6, 0, 0, 64, 4);
      const d = x.getImageData(0, 0, 64, 4).data; let r = 0, g = 0, b = 0, n = 0;
      for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) { r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; }   // solid pixels only
      if (n) st[k] = `rgb(${(r / n) | 0},${(g / n) | 0},${(b / n) | 0})`;
    } catch (e) { /* not readable: keep the default */ }
    return st[k];
  }

  function drawLiveBack(ctx, map, cam, view, t, assets, light) {
    A = assets;
    const L = LIVE[map];
    if (!liveReady(map)) { [L.sky.img, L.sea && L.sea.img, L.town.img].concat(L.clouds ? L.clouds.imgs : [], L.front.map(p => p.img)).filter(Boolean).forEach(lz); return false; }
    const st = state(map), W = view.w, H = view.h;
    ctx.fillStyle = MAPSKY[map] || '#e8a070'; ctx.fillRect(0, 0, W, H);
    st.sky = drawLayer(ctx, L.sky, cam, view, t);
    if (st.sky && st.sky.y + st.sky.h < H) {   // below the picture: its own bottom colour (towns have gaps)
      ctx.fillStyle = bottomColour(st, 'sky', lz(L.sky.img)); ctx.fillRect(0, st.sky.y + st.sky.h - 1, W, H - st.sky.y - st.sky.h + 1);
    }
    // clouds drifting slowly across the sky (wrap around)
    const C = L.clouds, span = W * 1.6;
    if (C) st.clouds.forEach(c => {
      const img = prep(C.imgs[c.k], 0); if (!img) return;
      const w = W * c.w, h = w * img.height / img.width;
      const x = ((c.x0 * span + t * c.sp) % span) - W * 0.3 - (cam.x - CAM0.x) * C.f * cam.zoom;
      const y = H * c.y - (cam.y - CAM0.y) * C.f * cam.zoom;
      ctx.globalAlpha = c.a; ctx.drawImage(img, x - w / 2, y - h / 2, w, h);
    });
    ctx.globalAlpha = 1;
    // far sea with twinkling sun glints
    const sb = L.sea && drawLayer(ctx, L.sea, cam, view, t);
    if (sb) {
      const hy = sb.y + sb.h * L.sea.horizon;
      ctx.fillStyle = '#ffffff';
      for (const g of glints(map, lz(L.sea.img), L.sea.horizon)) {
        const k = Math.pow(Math.max(0, Math.sin(t * g.sp + g.ph)), 8); if (k < 0.04) continue;
        const gx = sb.x + g.u * sb.w, gy = sb.y + g.v * sb.h, s = (0.8 + (g.v - L.sea.horizon) * 4) * sb.zl;
        ctx.globalAlpha = k * 0.9; ctx.beginPath(); ctx.ellipse(gx, gy, s * 2.6, s * 0.7, 0, 0, TAU); ctx.fill();
        if (k > 0.6 && high()) { ctx.globalAlpha = (k - 0.6) * 1.5; ctx.fillRect(gx - 0.6, gy - s * 2.2, 1.2, s * 4.4); }
      }
      ctx.globalAlpha = 1;
      // aerial haze where sea meets sky
      const hz = ctx.createLinearGradient(0, hy - 50, 0, hy + 110);
      hz.addColorStop(0, `rgba(${L.haze},0)`); hz.addColorStop(0.35, `rgba(${L.haze},0.34)`); hz.addColorStop(1, `rgba(${L.haze},0)`);
      ctx.fillStyle = hz; ctx.fillRect(0, hy - 50, W, 160);
    }
    if (L.weather && L.weather.kind === 'mist') drawMist(ctx, st, cam, view, t);
    drawBirds(ctx, st.birds, L.birds, cam, view, t);
    const tb = drawLayer(ctx, L.town, cam, view, t, true);
    if (tb && tb.y + tb.h < H) { ctx.fillStyle = bottomColour(st, 'town', lz(L.town.img)); ctx.fillRect(0, tb.y + tb.h - 1, W, H - tb.y - tb.h + 1); }
    drawSunLight(ctx, L, st, view, t);
    // very light haze over the low town so the fighters' floor stands out (fades out above and below: no edge line)
    const gy = H / 2 + (0 - cam.y) * cam.zoom, g0 = gy - 240 * cam.zoom, g1 = gy + 200 * cam.zoom;
    const gh = ctx.createLinearGradient(0, g0, 0, g1), gm = (gy - g0) / (g1 - g0);
    gh.addColorStop(0, `rgba(${L.haze},0)`); gh.addColorStop(gm, `rgba(${L.haze},0.12)`); gh.addColorStop(1, `rgba(${L.haze},0)`);
    ctx.fillStyle = gh; ctx.fillRect(0, g0, W, g1 - g0);
    if (L.weather) drawWeather(ctx, L.weather, st, cam, view, t, false);
    if (map === 'rooftop' && light) { ctx.fillStyle = `rgba(66,38,68,${0.08 * light})`; ctx.fillRect(0, 0, W, H); }   // dusk as the café lights come on
    return true;
  }

  // gulls (white, dark wing tips) or small dark birds against a sunset
  function drawBirds(ctx, birds, G, cam, view, t) {
    if (!G || !birds.length) return;
    const W = view.w, span = W + 300, gull = G.kind === 'gull';
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    birds.forEach(b => {
      const x = wrap(b.x0 * span + t * b.sp, span) - 150 - (cam.x - CAM0.x) * G.f * cam.zoom;
      const y = view.h * b.y + Math.sin(t * 0.011 + b.ph) * 12 - (cam.y - CAM0.y) * G.f * cam.zoom;
      const glide = Math.sin(t * 0.004 + b.ph) > 0.35;
      const a = glide ? 0.18 : Math.sin(t * b.fr * (gull ? 1 : 1.6) + b.ph), s = b.s;
      const wing = dir => { ctx.moveTo(0, 0); ctx.quadraticCurveTo(dir * s * 0.45, -s * 0.5 - a * s * 0.35, dir * s, -a * s * 0.6 + s * 0.12); };
      ctx.save(); ctx.translate(x, y);
      ctx.strokeStyle = gull ? 'rgba(255,255,255,0.95)' : 'rgba(48,30,52,0.72)'; ctx.lineWidth = Math.max(1.3, s * (gull ? 0.26 : 0.22));
      ctx.beginPath(); wing(-1); wing(1); ctx.stroke();
      if (gull) {
        ctx.strokeStyle = 'rgba(40,50,70,0.75)'; ctx.lineWidth = Math.max(1, s * 0.18);   // dark wing tips
        ctx.beginPath();
        for (const dir of [-1, 1]) { const tx = dir * s, ty = -a * s * 0.6 + s * 0.12; ctx.moveTo(tx - dir * s * 0.22, ty - (ty + s * 0.3) * 0.18); ctx.lineTo(tx, ty); }
        ctx.stroke();
      }
      ctx.restore();
    });
  }

  // soft mist banks drifting slowly through the valleys, between the mountains and the town
  function drawMist(ctx, st, cam, view, t) {
    const W = view.w, H = view.h, spr = dot('255,255,255'), span = W * 2;
    st.fx.forEach((p, i) => {
      const w = W * (0.45 + p.s * 0.45), h = 46 + p.sp * 50;
      const x = wrap(p.x0 * span + t * (0.12 + p.sp * 0.15), span) - W * 0.5 - (cam.x - CAM0.x) * 0.06 * cam.zoom;
      const y = H * (0.4 + p.y0 * 0.18) + Math.sin(t * 0.003 + p.ph) * 8 - (cam.y - CAM0.y) * 0.06 * cam.zoom;
      ctx.globalAlpha = (high() ? 0.13 : 0.1) + 0.05 * Math.sin(t * 0.002 + p.ph);
      ctx.drawImage(spr, x - w / 2, y - h / 2, w, h);
    });
    ctx.globalAlpha = 1;
  }

  // weather particles: front = the big, close ones drawn over the fighters
  function drawWeather(ctx, Wc, st, cam, view, t, front) {
    if (Wc.kind === 'mist') return;
    const W = view.w, H = view.h, lo = !high();
    if (front && lo) return;
    let n = 0;
    if (Wc.kind === 'snow') {
      const spr = dot('255,255,255');
      st.fx.forEach(p => {
        if (p.front !== front || (lo && (n++ & 1))) return;
        const f = front ? 1.1 : 0.12 + p.s * 0.2, size = front ? 8 + p.s * 10 : 2.4 + p.s * 3.8;
        const fall = front ? 1.6 + p.sp * 1.4 : 0.35 + p.sp * 0.55, spanY = H + 80, spanX = W + 120;
        const y = wrap(p.y0 * spanY + t * fall - (cam.y - CAM0.y) * f * cam.zoom, spanY) - 40;
        const x = wrap(p.x0 * spanX + t * (0.25 + p.sp * 0.2) + Math.sin(t * 0.012 + p.ph) * (front ? 26 : 14) - (cam.x - CAM0.x) * f * cam.zoom, spanX) - 60;
        ctx.globalAlpha = front ? 0.6 : 0.75 + p.s * 0.25;
        ctx.drawImage(spr, x - size, y - size, size * 2, size * 2);
      });
    } else if (Wc.kind === 'sand') {
      const gy = H / 2 + (0 - cam.y) * cam.zoom;   // ground line on screen
      if (!front) {   // long sand veils blowing along the dunes
        const veil = dot('255,206,150');
        for (let i = 0; i < 3; i++) {
          const w = W * (0.7 + i * 0.2), h = 50 + i * 18, spanX = W * 2.2;
          const x = W * 1.6 - wrap(t * (0.7 + i * 0.35) + i * 700, spanX);
          ctx.globalAlpha = (lo ? 0.1 : 0.16) * (0.7 + 0.3 * Math.sin(t * 0.004 + i));
          ctx.drawImage(veil, x - w / 2, gy - 70 - i * 70 * cam.zoom - h / 2, w, h);
        }
      }
      ctx.fillStyle = 'rgb(255,222,170)';
      st.fx.forEach(p => {   // grains whipping past, half behind the fighters, half in front
        if ((p.sp < 0.5) !== front || (lo && (n++ & 1))) return;
        const spanX = W + 100, speed = 2.5 + p.s * 4.5;
        const x = W + 50 - wrap(p.x0 * spanX + t * speed, spanX);
        const y = gy - 20 - p.y0 * H * 0.55 + Math.sin(t * 0.05 + p.ph) * 10;
        ctx.globalAlpha = 0.35 + p.s * 0.45;
        ctx.fillRect(x, y, 1.5 + p.s * (front ? 3 : 1.5), 1 + p.s * 1.2);
      });
    } else if (Wc.kind === 'motes' && front) {   // specks of dust glowing in the low sun, floating up
      const spr = dot(Wc.col);
      ctx.globalCompositeOperation = 'lighter';
      st.fx.forEach(p => {
        const spanY = H + 60, spanX = W + 80;
        const y = H + 30 - wrap(p.y0 * spanY + t * (0.12 + p.sp * 0.25), spanY);
        const x = wrap(p.x0 * spanX + Math.sin(t * 0.01 + p.ph) * 30 - (cam.x - CAM0.x) * 0.3 * cam.zoom, spanX) - 40;
        const s = 2 + p.s * 4;
        ctx.globalAlpha = (0.25 + 0.35 * Math.max(0, Math.sin(t * 0.02 * (0.5 + p.sp) + p.ph))) * (y / H);
        ctx.drawImage(spr, x - s, y - s, s * 2, s * 2);
      });
      ctx.globalCompositeOperation = 'source-over';
    }
    ctx.globalAlpha = 1;
  }

  // props in front of the fighters: out of focus, swaying in the breeze (harder when hits shake the camera)
  function drawLiveFront(ctx, map, cam, view, t) {
    const L = LIVE[map], W = view.w, H = view.h;
    const gust = 0.75 + 0.25 * Math.sin(t * 0.0021) + Math.min(0.8, (cam.shake || 0) * 0.04);
    const zs = 1 + (cam.zoom - CAM0.zoom) * 0.35;
    if (L.weather) drawWeather(ctx, L.weather, state(map), cam, view, t, true);
    L.front.forEach((p, i) => {
      const img = prep(p.img, p.blur), raw = lz(p.img); if (!img || !raw) return;
      const h = H * p.h * zs, w = h * raw.width / raw.height;
      const x = W * p.x - (cam.x - CAM0.x) * p.f, y = H * p.y - (cam.y - CAM0.y) * p.f;
      const ang = Math.sin(t * p.sp + i * 1.7) * p.sway * gust + Math.sin(t * p.sp * 2.3 + i) * p.sway * 0.25;
      ctx.save(); ctx.translate(x, y); ctx.rotate(ang); if (p.flip) ctx.scale(-1, 1);
      ctx.drawImage(img, -w * p.pivot[0], -h * p.pivot[1], w, h);
      ctx.restore();
    });
  }

  // sun rays + glow over the sky and town only (drawn behind the floor and fighters, so their colours stay true)
  function drawSunLight(ctx, L, st, view, t) {
    if (!high()) return;
    const W = view.w, H = view.h, G = L.grade, S = L.sun, sky = st.sky;
    ctx.save();
    // the sun is either a fixed screen spot or a spot in the sky picture (then it slides with it)
    const sx = S.u !== undefined && sky ? sky.x + sky.w * S.u : W * S.x, sy = S.u !== undefined && sky ? sky.y + sky.h * S.v : H * S.y;
    const a0 = S.a === undefined ? 0.55 : S.a;
    ctx.globalCompositeOperation = 'screen';
    // soft sun rays fanning out, slowly breathing
    if (G.rays) for (let i = 0; i < 5; i++) {
      const a = a0 + i * 0.16 + Math.sin(t * 0.004 + i * 1.9) * 0.03, len = W * 1.5, spread = 0.035 + (i % 2) * 0.025;
      const k = G.rays * (0.6 + 0.4 * Math.sin(t * 0.007 + i * 2.3));
      const gr = ctx.createLinearGradient(sx, sy, sx + Math.cos(a) * len, sy + Math.sin(a) * len);
      gr.addColorStop(0, `rgba(${S.col},${k})`); gr.addColorStop(1, `rgba(${S.col},0)`);
      ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(sx, sy);
      ctx.lineTo(sx + Math.cos(a - spread) * len, sy + Math.sin(a - spread) * len); ctx.lineTo(sx + Math.cos(a + spread) * len, sy + Math.sin(a + spread) * len);
      ctx.closePath(); ctx.fill();
    }
    const sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, W * 0.45);
    sg.addColorStop(0, `rgba(${S.col},${(S.glow === undefined ? 0.32 : S.glow) * 0.6})`); sg.addColorStop(1, `rgba(${S.col},0)`);
    ctx.fillStyle = sg; ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
  // over the whole scene (before the HUD): only a light vignette, no colour tint
  Stage.drawGrade = function (ctx, view) {
    const map = liveMap(), L = map && LIVE[map];
    if (!L || !liveReady(map)) return;
    const W = view.w, H = view.h;
    const vg = ctx.createRadialGradient(W / 2, H * 0.55, H * 0.5, W / 2, H * 0.55, W * 0.8);
    vg.addColorStop(0, 'rgba(12,16,40,0)'); vg.addColorStop(1, `rgba(12,16,40,${L.grade.vignette * 0.55})`);
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  };
  // Before a fight (the GET READY screen): fetch this map's pictures, decode them off the main thread, then make the
  // prepared copies (richer colour, soft focus, taller town, clouds, props) a few ms per call: built on the first
  // frame of a fight they cost 50-70 ms. Each copy is drawn once as one pixel on ctx (painted over right after), so
  // the GPU does its work now. Call once per frame; returns 0..1 (1 = ready).
  const warmed = {};
  const msNow = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  Stage.warm = function (assets, view, budgetMs, ctx) {
    if (assets) A = assets;
    const map = liveMap();
    if (!map || !A || typeof document === 'undefined') return 1;
    const L = LIVE[map], key = map + '|' + (high() ? 1 : 0);
    const W = warmed[key] || (warmed[key] = { t0: msNow(), i: 0 });
    if (W.i < 0) return 1;
    const names = [L.sky.img, L.sea && L.sea.img, L.town.img].concat(L.clouds ? L.clouds.imgs : [], L.front.map(p => p.img)).filter(Boolean);
    const imgs = names.map(lz);   // also starts the downloads
    const settled = names.filter((n, i) => imgs[i] || (A.failed && A.failed('stage/maps/' + n))).length;
    if (settled < names.length) return 0.6 * settled / names.length;
    if (!W.dec) W.dec = Promise.all(imgs.filter(im => im && im.decode).map(im => im.decode().catch(() => {}))).then(() => { W.decoded = true; });
    if (!W.decoded && msNow() - W.t0 < 6000) return 0.6;
    const st = state(map);
    const jobs = W.jobs || (W.jobs = [
      () => prep(L.sky.img, L.sky.blur), () => bottomColour(st, 'sky', lz(L.sky.img)), () => tallTown(L.town, view),
      ...(L.sea ? [() => prep(L.sea.img, L.sea.blur), () => glints(map, lz(L.sea.img), L.sea.horizon)] : []),
      ...(L.clouds ? L.clouds.imgs.map(n => () => prep(n, 0)) : []),
      ...L.front.map(p => () => prep(p.img, p.blur)),
    ]);
    const t0 = msNow();
    do {
      try { const r = jobs[W.i](); if (ctx && r && r.width) ctx.drawImage(r, 0, 0, 1, 1); }
      catch (e) { /* a picture that cannot be prepared is drawn as it is */ }
      W.i++;
    }
    while (W.i < jobs.length && msNow() - t0 < (budgetMs || 6));
    if (W.i >= jobs.length) { W.i = -1; return 1; }
    return 0.6 + 0.4 * W.i / jobs.length;
  };
  // edge light on the fighters from this map's sun (null = none)
  Stage.rimLight = function () { const map = liveMap(), L = map && LIVE[map]; return L && high() && CAN_FILTER && liveReady(map) ? L.rim : null; };
  Stage.live = LIVE;   // layer settings (handy for tuning from the console)
  Stage.fxLevel = () => FXL.level;
  Stage.setFxLevel = lv => { FXL.level = lv === 'low' ? 'low' : 'high'; try { localStorage.setItem('rba_fx', FXL.level); } catch (e) { /* no storage */ } };

  root.STAGEART = Stage;
})(window);
