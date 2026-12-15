/* Ragebait Arena — extra fighters: Abdo "The Tiger", Zoubir "Triceps", Rikky "The Big Nose", Kalimiro "The Pocket Baller",
 * Rouge "Small But Swole", Masteri "The Troll", Bishop "The Builder".
 * Built from the core's own building blocks (RB.KIT) and registered with RB.registerFighter.
 * Also provides their effect drawings (ROSTER_DRAW), on-body overlays (ROSTER_OVERLAY) and sprite-frame maps.
 */
(function (root) {
  'use strict';
  const RB = root.RB, K = RB.KIT;
  const { normal, variant, emit, frontBox, queueHit, applyHit, hitFreeze, entityHit, other, sign, setState, STAGE } = K;
  const TAU = Math.PI * 2, INK = '#1d1220';

  // ------------------------------------------------------------------ shared builders
  function restPose(f) {
    if (f.grounded) return ['idle', 0];
    return ['jump', f.vy < -4 ? 1 : f.vy < 2.5 ? 2 : 3, ['air', f.vy < 0 ? 0 : 2]];
  }
  function throwPose(wind, release) {
    return (a, f) => {
      const elapsed = a.t - a.move.startup;
      if (elapsed < 0) return ['special', wind];
      if (elapsed < 9) return release;
      return f.grounded && elapsed < 15 ? ['idle', 2] : restPose(f);
    };
  }
  function specialPose(index) {
    return (a, f) => {
      if (a.move.recovery && a.t < 5) return ['jump', 0, ['air', 0]];
      if (a.t < a.move.startup) return f.grounded ? ['punch', 0] : ['air', 0];
      if (a.t >= a.move.total - (a.move.recovery ? 10 : 4)) return restPose(f);
      return ['special', index];
    };
  }
  // 15 Brawlhalla/KOF normals from one template; t = { spd: extra startup frames, dmg: extra damage, reach: extra px }
  function buildNormals(px, names, t) {
    const sd = Math.round(t.spd || 0), dd = Math.round(t.dmg || 0), rr = t.reach || 0, A = a => [a[0] + sd, a[1] + sd]; // whole frames only: the sim checks exact frames
    const n = {
      p1: normal({ id: px + 'p1', name: names.p1, a: A([4, 6]), total: 14 + sd, box: [8, -116, 58 + rr, 32], dmg: 3 + dd, base: 2.5, growth: 1.5, angle: 18, lunge: 2.5, next: { lp: 'p2', hp: 'p3', lk: 'k1', hk: 'k2' }, cancel: true }),
      p2: normal({ id: px + 'p2', name: names.p2, a: A([5, 7]), total: 17 + sd, box: [6, -120, 62 + rr, 36], dmg: 4 + dd, base: 3, growth: 2.5, angle: 22, lunge: 3, next: { hp: 'p3', lk: 'k1', hk: 'k2' }, cancel: true }),
      p3: normal({ id: px + 'p3', name: names.p3, a: A([7, 10]), total: 27 + sd, box: [-4, -175, 70 + rr, 115], dmg: 8 + dd, base: 6.5, growth: 9, angle: 72, lunge: 3, cancel: true }),
      k1: normal({ id: px + 'k1', name: names.k1, kick: true, a: A([5, 8]), total: 17 + sd, box: [8, -72, 64 + rr, 44], dmg: 4 + dd, base: 3, growth: 2, angle: 26, lunge: 2, next: { lk: 'k1', hk: 'k2', lp: 'p2', hp: 'p3' }, cancel: true }),
      k2: normal({ id: px + 'k2', name: names.k2, kick: true, a: A([8, 12]), total: 29 + sd, box: [0, -126, 88 + rr, 50], dmg: 8 + dd, base: 7, growth: 11.5, angle: 36, lunge: 2.5, cancel: true }),
      up: normal({ id: px + 'up', name: names.up, a: A([6, 10]), total: 26 + sd, box: [-6, -205, 70, 135], dmg: 7 + dd, base: 6.3, growth: 8.5, angle: 82, hop: 3, cancel: true }),
      sweep: normal({ id: px + 'sweep', name: names.sweep, kick: true, a: A([7, 11]), total: 27 + sd, box: [8, -32, 94 + rr, 32], dmg: 6 + dd, base: 5, growth: 5, angle: 76, cancel: true }),
      ap: normal({ id: px + 'ap', name: names.ap, a: A([5, 9]), total: 21, box: [4, -118, 66 + rr, 62], dmg: 5 + dd, base: 4.2, growth: 6.5, angle: 30, next: { lk: 'ak', hk: 'ak' }, cancel: true }),
      ak: normal({ id: px + 'ak', name: names.ak, kick: true, a: A([5, 13]), total: 23, box: [6, -88, 70 + rr, 46], dmg: 7 + dd, base: 5.2, growth: 9, angle: 36, cancel: true }),
      stomp: normal({ id: px + 'stomp', name: names.stomp, kick: true, a: A([7, 16]), total: 26, box: [-30, -36, 64, 44], dmg: 8 + dd, base: 6, growth: 8, angle: -70, dive: 10, cancel: false }),
    };
    n.dair = variant(n.stomp, { id: px + 'dair', name: names.dair, a: [5, 9], total: 19, box: [-18, -20, 60, 54], dive: 0, dmg: 5 + dd, base: 4, growth: 5, angle: -65 });
    n.pound = variant(n.stomp, { id: px + 'pound', name: names.pound, dive: 13, heavy: true, groundPound: true });
    n.nsig = variant(n.up, { id: px + 'nsig', name: names.nsig, a: [12 + sd, 17 + sd], total: 38 + sd, dmg: 10 + dd, base: 8, growth: 13, angle: 79, heavy: true });
    n.ssig = variant(n.k2, { id: px + 'ssig', name: names.ssig, a: [14 + sd, 19 + sd], total: 41 + sd, box: [4, -138, 115 + rr, 86], dmg: 12 + dd, base: 9, growth: 15, angle: 33, lunge: 12, heavy: true });
    n.dsig = variant(n.sweep, { id: px + 'dsig', name: names.dsig, a: [13 + sd, 18 + sd], total: 40 + sd, box: [-35, -52, 144 + rr, 60], dmg: 11 + dd, base: 8, growth: 13, angle: 55, heavy: true });
    return n;
  }

  // flying entity that hits once (cards, dishes, soup pot...)
  function shoot(g, f, o) {
    const e = Object.assign({ owner: f.idx, t: 0, dir: sign(o.vx) || f.facing, grav: 0, rot: 0, spin: 0 }, o);
    e.update = (g, e) => {
      e.x += e.vx; e.y += e.vy; e.vy += e.grav; e.rot += e.spin;
      if (!e.spent && entityHit(g, e, { x: e.x - e.w / 2, y: e.y - e.h / 2, w: e.w, h: e.h }, e.props)) {
        emit(g, 'rosterHit', { kind: e.kind, x: e.x, y: e.y });
        if (e.pierce) e.spent = true; else e.dead = true;
      }
      if (e.floorDie && e.vy > 0 && e.y >= -6 && Math.abs(e.x) < STAGE.floor.x2) { e.dead = true; emit(g, 'rosterPop', { kind: e.kind, x: e.x, y: 0 }); }
    };
    g.entities.push(e); return e;
  }
  // beam glued to the fighter's eyes / hands while the move lasts; multi-hit, optional strong final tick
  function beam(g, f, o) {
    const e = { kind: o.kind, owner: f.idx, t: 0, life: o.life, dir: f.facing, len: o.len, hgt: o.hgt, x: f.x, y: f.y + o.yOff, big: !!o.big };
    e.update = (g, e) => {
      const ff = g.fighters[e.owner];
      if (ff.dead || ff.state !== 'attack') { e.dead = true; return; }
      e.dir = ff.facing; e.x = ff.x + ff.facing * (o.xOff || 26); e.y = ff.y + o.yOff;
      const box = e.dir > 0 ? { x: e.x, y: e.y - e.hgt / 2, w: e.len, h: e.hgt } : { x: e.x - e.len, y: e.y - e.hgt / 2, w: e.len, h: e.hgt };
      if (e.t % o.every === 1 && e.t < e.life - 3) entityHit(g, e, box, o.props);
      if (e.t === e.life - 2 && o.finalProps) entityHit(g, e, box, o.finalProps);
    };
    g.entities.push(e); return e;
  }
  // Brawlhalla-style upward recovery with a hitbox; lift curve + steering
  function recovery(id, name, o) {
    return {
      id, name, total: o.total || 40, startup: 4, recovery: true,
      tick(g, f, a) {
        if (a.t === 1) { emit(g, 'sfx', { name: o.sfx || 'hatPop', who: f.idx }); f.vy = Math.min(f.vy, 0) * 0.3 - 2; f.vx *= 0.5; if (o.start) o.start(g, f, a); }
        if (a.t >= 5 && a.t <= o.liftEnd) {
          f.vy = -o.lift + (a.t - 5) * o.decay;
          const dir = (f.held.r ? 1 : 0) - (f.held.l ? 1 : 0);
          f.vx += ((o.drift || 0) * f.facing + dir * 3.8 - f.vx) * 0.25;
          if (a.t <= o.hitEnd && (a.t - 5) % (o.every || 99) === 0) queueHit(g, f, o.box(f), Object.assign({ key: id + a.t, multi: !!o.every }, o.props));
          if (!o.every && a.t === 6) queueHit(g, f, o.box(f), Object.assign({ key: id }, o.props));
        }
      },
      gravity(a) { return a.t > o.liftEnd; },
    };
  }
  // dash that grabs on contact, then a flurry, then a launching finisher
  function rushGrab(id, name, o) {
    return {
      id, name, total: 999, startup: o.startup,
      tick(g, f, a) {
        const foe = other(g, f);
        if (a.t === 1) { f.vx = 0; emit(g, 'sfx', { name: o.sfx || 'jawOpen', who: f.idx }); }
        if (!a.grab && a.t > o.startup && a.t <= o.startup + o.dashFrames) {
          f.vx = f.facing * o.speed; f.vy = 0;
          const box = frontBox(f, -10, -160, 125, 160);
          const dodging = foe.state === 'dodge' && foe.dodge && foe.dodge.t >= foe.dodge.inv[0] && foe.dodge.t <= foe.dodge.inv[1];
          if (!foe.dead && foe.invuln <= 0 && !dodging && K.overlap(box, K.hurtbox(foe))) {
            a.grab = true; a.gt = 0; f.vx = 0;
            foe.atk = null; foe.dodge = null; foe.vx = foe.vy = 0; foe.comboHits = 0; foe.comboDmg = 0;
            setState(foe, 'held'); f.invuln = Math.max(f.invuln, 80);
            emit(g, 'grab', { who: f.idx, text: o.grabText }); emit(g, 'sfx', { name: 'hitHeavy', who: f.idx });
          }
        }
        if (a.grab) {
          a.gt++; f.vx = 0; f.vy = 0;
          if (foe.state === 'held') { foe.x = f.x + f.facing * 80; foe.y = f.y; foe.vx = foe.vy = 0; }
          if (a.gt % o.hitEvery === 0 && a.gt <= o.hitEvery * o.hits) {
            foe.comboHits++; foe.comboDmg += o.hitDmg; foe.damage += o.hitDmg; foe.hurtT = 10; foe.meter = Math.min(200, foe.meter + 2);
            hitFreeze(g, 4, false, false);
            emit(g, 'hit', { by: f.idx, who: foe.idx, x: foe.x, y: foe.y - 90, dirX: f.facing, angle: 0, kb: 5, heavy: false, move: id, damage: foe.damage });
            if (foe.comboHits >= 2) emit(g, 'combo', { by: f.idx, who: foe.idx, hits: foe.comboHits, dmg: foe.comboDmg });
            emit(g, 'sfx', { name: 'punchHit', who: f.idx });
          }
          const fin = o.hitEvery * o.hits + 12;
          if (a.gt === fin) {
            if (foe.state === 'held') setState(foe, 'hitstun');
            applyHit(g, f, foe, Object.assign({ key: id + 'Fin', isSuper: true, heavy: true }, o.finalProps), f.facing, foe.x, foe.y - 90);
            emit(g, 'sfx', { name: o.finSfx || 'hitHeavy', who: f.idx });
          }
          if (a.gt >= fin + 14) return 'end';
        } else if (a.t > o.startup + o.dashFrames) { f.vx *= 0.8; if (a.t >= o.startup + o.dashFrames + 26) return 'end'; }
      },
      gravity(a) { return !a.grab && (a.t <= o.startup || a.t > o.startup + o.dashFrames); },
    };
  }
  // simple timed lunge special (body hitbox moves with the fighter)
  function lunge(id, name, o) {
    return {
      id, name, total: o.total, startup: o.startup,
      tick(g, f, a) {
        if (a.t === 1 && o.sfx0) emit(g, 'sfx', { name: o.sfx0, who: f.idx });
        if (a.t === o.startup) { f.vx = f.facing * o.speed; emit(g, 'sfx', { name: o.sfx || 'kickSwing', who: f.idx }); if (o.event) emit(g, o.event, { who: f.idx }); }
        if (a.t > o.startup && a.t <= o.startup + o.active) {
          if (o.keepSpeed) f.vx = f.facing * o.speed * (1 - (a.t - o.startup) / (o.active * 2));
          queueHit(g, f, frontBox(f, o.box[0], o.box[1], o.box[2], o.box[3]), Object.assign({ key: id }, o.props));
        }
      },
    };
  }

  // ================================================================== ABDO "THE TIGER"
  const abdo = {
    stats: { name: 'ABDO', title: 'THE TIGER', accent: '#ff8a2a', runSpeed: 7.7, groundAccel: 1.6, airSpeed: 6.9, airAccel: 0.9, jump: 17.8, djump: 15.6 },
    normals: buildNormals('a_', {
      p1: 'Belly Jab', p2: 'Paw Swipe', p3: 'Tiger Uppercut', k1: 'Stubby Kick', k2: 'Belly Bump Roundhouse', up: 'Roaring Uppercut',
      sweep: 'Tail Sweep', ap: 'Air Claw', ak: 'Cannonball Kick', stomp: 'Belly Flop', dair: 'Belly Drop', pound: 'Belly Flop Pound',
      nsig: 'Tiger Roar Launcher', ssig: 'Rolling Belly Bump', dsig: 'Big Cat Sweep',
    }, { spd: 1, dmg: 1, reach: 4 }),
    heavy: { // TIGER POUNCE — a spectral tiger leaps out of Abdo and bowls through the opponent
      id: 'pounce', name: 'Tiger Pounce', total: 44, startup: 16,
      tick(g, f, a) {
        if (a.t === 2) emit(g, 'sfx', { name: 'roar', who: f.idx });
        if (a.t === 16) {
          const e = { kind: 'tiger', owner: f.idx, t: 0, life: 30, x: f.x + f.facing * 30, y: f.y - 95, vx: f.facing * 17, vy: -3, dir: f.facing, hit: false, base: f.y };
          e.update = (g, e) => {
            e.x += e.vx; e.y += e.vy; e.vy += 0.4; if (e.y > e.base - 50) { e.y = e.base - 50; e.vy = 0; e.vx *= 0.92; }
            if (!e.hit && e.t >= 2 && e.t <= 20 && entityHit(g, e, { x: e.x - 65, y: e.y - 55, w: 130, h: 110 }, { dmg: 13, base: 7.5, growth: 15, angle: 40, hitstop: 9, heavy: true, key: 'pounce' })) { e.hit = true; emit(g, 'rosterHit', { kind: 'tiger', x: e.x, y: e.y }); }
          };
          g.entities.push(e);
          emit(g, 'sfx', { name: 'pounce', who: f.idx });
        }
      },
    },
    light: lunge('tigerdash', 'Tiger Dash', { startup: 9, active: 15, total: 44, speed: 17, keepSpeed: true, box: [-10, -150, 120, 140], sfx0: 'roar', sfx: 'whoosh',
      props: { dmg: 9, base: 7.5, growth: 10, angle: 34, hitstop: 8 } }), // low pounce forward, claws first
    recover: recovery('tigerleap', 'Tiger Leap', { lift: 17, decay: 0.33, liftEnd: 27, hitEnd: 20, sfx: 'roar', drift: 1.5,
      box: f => frontBox(f, -30, -230, 110, 120), props: { dmg: 7, base: 6.5, growth: 7, angle: 78, hitstop: 5 } }),
    super: rushGrab('tigerrush', 'TIGER RUSH', { startup: 10, dashFrames: 24, speed: 16, hits: 5, hitEvery: 7, hitDmg: 3, grabText: 'RAWR!', sfx: 'roar',
      finalProps: { dmg: 10, base: 10, growth: 13, angle: 42, hitstop: 12 } }),
    max: { // EYE OF THE TIGER — a screen-long mega laser
      id: 'eyeoftiger', name: 'MAX: EYE OF THE TIGER', total: 80, startup: 20,
      tick(g, f, a) {
        if (a.t === 1) emit(g, 'sfx', { name: 'laserCharge', who: f.idx });
        if (a.t === 20) {
          beam(g, f, { kind: 'laser', big: true, life: 44, len: 1300, hgt: 120, yOff: -150, xOff: 24, every: 5,
            props: { dmg: 2, base: 3, growth: 0.3, angle: 20, hitstop: 2, key: 'eyeTiger', isSuper: true },
            finalProps: { dmg: 14, base: 11, growth: 14, angle: 30, hitstop: 14, heavy: true, key: 'eyeTigerEnd', isSuper: true } });
          emit(g, 'sfx', { name: 'laser', who: f.idx }); emit(g, 'shake', { amount: 10 });
        }
        if (!f.grounded) f.vy = Math.min(f.vy, 0.6);
      },
    },
    frames: (px => ({
      [px + 'p1']: ['punch', 0, 1], [px + 'p2']: ['punch', 0, 2], [px + 'p3']: ['punch', 0, 3], [px + 'up']: ['punch', 0, 3], [px + 'ap']: ['punch', 4, 4],
      [px + 'k1']: ['kick', 0, 1], [px + 'k2']: ['kick', 0, 2], [px + 'sweep']: ['kick', 0, 3], [px + 'ak']: ['kick', 4, 4], [px + 'stomp']: ['kick', 4, 5],
      pounce: (a, f) => a.t < 16 ? ['special', 0] : a.t < 34 ? ['special', 1] : restPose(f),
      tigerdash: (a, f) => a.t < 9 ? ['special', 0] : a.t < 26 ? ['special', 4] : restPose(f), eyeoftiger: specialPose(2),
      tigerleap: specialPose(3),
      tigerrush: a => a.grab ? ['punch', (a.gt % 7) < 4 ? 1 : 2] : a.t <= 10 ? ['special', 0] : ['special', 4],
    }))('a_'),
    victoryCaption: t => t < 70 ? 'Belly laugh incoming…' : 'The tiger is fed.',
  };

  // ================================================================== ZOUBIR "TRICEPS"
  const zoubir = {
    stats: { name: 'ZOUBIR', title: 'TRICEPS', accent: '#e8384f', runSpeed: 9.1, groundAccel: 2.1, airSpeed: 7.8, airAccel: 1.05, jump: 18.6, djump: 16.2 },
    normals: buildNormals('z_', {
      p1: 'Quick Jab', p2: 'Triceps Hook', p3: 'Flex Uppercut', k1: 'Snap Kick', k2: 'Roundhouse', up: 'Pump Uppercut',
      sweep: 'Leg Sweep', ap: 'Elbow Drop', ak: 'Flying Knee', stomp: 'Stomp', dair: 'Spike Elbow', pound: 'Gym Slam',
      nsig: 'Bicep Curl Launcher', ssig: 'Triceps Lariat', dsig: 'Deadlift Sweep',
    }, { spd: -1, dmg: 0, reach: 0 }),
    heavy: { // POKER CARD — one playing card thrown straight
      id: 'poker', name: 'Poker Card', total: 30, startup: 12,
      tick(g, f, a) {
        if (a.t === 3) emit(g, 'sfx', { name: 'cardShuffle', who: f.idx });
        if (a.t === 12) {
          shoot(g, f, { kind: 'card', suit: 4, x: f.x + f.facing * 40, y: f.y - 118, vx: 17 * f.facing, vy: 0, w: 41, h: 36, life: 30, spin: 0.45 * f.facing, scale: 1.2,
            props: { dmg: 8, base: 5, growth: 10, angle: 30, hitstop: 5, key: 'card' } });
          emit(g, 'sfx', { name: 'cardThrow', who: f.idx });
        }
      },
    },
    light: lunge('allin', 'All-In Elbow', { startup: 10, active: 18, total: 45, speed: 15, keepSpeed: true, box: [0, -150, 76, 95], sfx0: 'flex', sfx: 'kickSwing',
      props: { dmg: 10, base: 7, growth: 13, angle: 35, hitstop: 8, heavy: true } }),
    recover: recovery('cardtornado', 'Ace Up My Sleeve', { lift: 16, decay: 0.28, liftEnd: 28, hitEnd: 26, every: 6, sfx: 'cardShuffle',
      box: f => ({ x: f.x - 60, y: f.y - 170, w: 120, h: 180 }), props: { dmg: 3, base: 3.5, growth: 1.5, angle: 72, hitstop: 2 },
      start: (g, f) => emit(g, 'cardTornado', { who: f.idx }) }),
    super: { // ROYAL ACE — one giant playing card thrown straight ahead, plows through
      id: 'royalace', name: 'ROYAL ACE', total: 50, startup: 16,
      tick(g, f, a) {
        if (a.t === 3) emit(g, 'sfx', { name: 'cardShuffle', who: f.idx });
        if (a.t === 16) {
          shoot(g, f, { kind: 'card', big: true, scale: 1.6, suit: 4, x: f.x + f.facing * 70, y: f.y - 125, vx: 15 * f.facing, vy: 0, w: 118, h: 160, life: 60, spin: 0.25 * f.facing,
            props: { dmg: 16, base: 9, growth: 12, angle: 38, hitstop: 12, heavy: true, key: 'royalace', isSuper: true } });
          emit(g, 'sfx', { name: 'cardThrow', who: f.idx }); emit(g, 'shake', { amount: 8 });
        }
      },
    },
    max: { // FULL HOUSE — giant cards rain on the opponent, then the triceps finish it
      id: 'fullhouse', name: 'MAX: FULL HOUSE', total: 88, startup: 12,
      tick(g, f, a) {
        const foe = other(g, f);
        if (a.t === 2) emit(g, 'sfx', { name: 'cardShuffle', who: f.idx });
        if (a.t >= 12 && a.t <= 32 && (a.t - 12) % 5 === 0) {
          const k = (a.t - 12) / 5;
          if (k === 0) a.tx = Math.max(f.x - 560, Math.min(f.x + 560, foe.dead ? f.x + f.facing * 260 : foe.x));
          shoot(g, f, { kind: 'card', big: true, suit: k, x: a.tx + (k - 2) * 22, y: Math.min(f.y, foe.y) - 600, vx: 0, vy: 17, w: 140, h: 192, scale: 2, life: 60, spin: 0.2, floorDie: true,
            props: { dmg: 4, base: 3, growth: 0.5, angle: 86, hitstop: 4, key: 'fullhouse', isSuper: true } });
          emit(g, 'sfx', { name: 'cardThrow', who: f.idx });
        }
        if (a.t === 46) {
          emit(g, 'sfx', { name: 'hitHeavy', who: f.idx }); emit(g, 'shake', { amount: 20 }); emit(g, 'tricepsSlam', { who: f.idx, x: a.tx || f.x, y: f.y });
          const e = { kind: 'shockwave', owner: f.idx, t: 0, life: 10, x: a.tx || f.x, y: Math.max(f.y, 0), dir: f.facing, big: true };
          e.update = (g, e) => { if (e.t === 2) entityHit(g, e, { x: e.x - 140, y: e.y - 260, w: 280, h: 265 }, { dmg: 14, base: 11, growth: 14, angle: 60, hitstop: 14, heavy: true, key: 'fullhouseSlam', isSuper: true }); };
          g.entities.push(e);
        }
      },
    },
    frames: (px => ({
      [px + 'p1']: ['punch', 0, 1], [px + 'p2']: ['punch', 0, 2], [px + 'p3']: ['punch', 0, 3], [px + 'up']: ['punch', 0, 3], [px + 'ap']: ['punch', 4, 4],
      [px + 'k1']: ['kick', 0, 1], [px + 'k2']: ['kick', 0, 2], [px + 'sweep']: ['kick', 0, 3], [px + 'ak']: ['kick', 4, 4], [px + 'stomp']: ['kick', 4, 5],
      poker: throwPose(0, ['special', 1]),
      allin: specialPose(2),
      // The old tornado drawing has three arms. The orbiting cards are drawn separately.
      cardtornado: (a, f) => a.t < 5 ? ['jump', 0] : a.t < 13 ? ['punch', 3]
        : a.t < 23 ? ['jump', 1] : a.t < 29 ? ['jump', 3] : restPose(f),
      royalace: throwPose(0, ['special', 1]),
      fullhouse: a => a.t < 46 ? ['special', 1] : ['special', 4],
    }))('z_'),
    victoryCaption: t => t < 70 ? 'Checking the pump…' : 'Triceps: undefeated.',
  };

  // ================================================================== RIKKY "THE BIG NOSE"
  const CHEF_THROWS = [12, 18, 24, 30, 40];
  const rikky = {
    stats: { name: 'RIKKY', title: 'THE BIG NOSE', accent: '#4aa8ff', runSpeed: 8.4, groundAccel: 1.8, airSpeed: 7.3, airAccel: 1.0, jump: 18.4, djump: 16 },
    normals: buildNormals('k_', {
      p1: 'Spoon Jab', p2: 'Ladle Hook', p3: 'Rolling Pin Uppercut', k1: 'Kitchen Kick', k2: 'Spin Kick', up: 'Nose Uppercut',
      sweep: 'Slippery Sweep', ap: 'Air Spatula', ak: 'Flying Kick', stomp: 'Stomp', dair: 'Spoon Spike', pound: 'Pancake Pound',
      nsig: 'Nose Launcher', ssig: 'Big Nose Charge', dsig: 'Grease Slide',
    }, { spd: 0, dmg: 1, reach: 14 }),
    heavy: lunge('noseram', 'Nose Ram', { startup: 11, active: 10, total: 36, speed: 13.5, keepSpeed: true, box: [8, -185, 100, 80], sfx0: 'sniff', sfx: 'kickSwing', event: 'noseRam',
      props: { dmg: 14, base: 9, growth: 15, angle: 32, hitstop: 10, heavy: true } }),
    light: { // HOT PAN — a flaming frying pan swing
      id: 'hotpan', name: 'Hot Pan', total: 27, startup: 7,
      tick(g, f, a) {
        if (a.t === 1) emit(g, 'sfx', { name: 'sizzle', who: f.idx });
        if (a.t === 7) { emit(g, 'sfx', { name: 'pan', who: f.idx }); emit(g, 'hotPan', { who: f.idx }); if (f.grounded) f.vx += f.facing * 4; }
        if (a.t >= 7 && a.t <= 13) queueHit(g, f, frontBox(f, -10, -170, 140, 145), { dmg: 11, base: 7.5, growth: 13, angle: 50, hitstop: 8, key: 'hotpan' }); // hitbox halved (was 280x290)
      },
    },
    recover: recovery('sneeze', 'Sneeze Rocket', { lift: 20, decay: 0.42, liftEnd: 24, hitEnd: 9, sfx: 'sneeze',
      box: f => ({ x: f.x - 70, y: f.y - 30, w: 140, h: 100 }), props: { dmg: 6, base: 5.5, growth: 6, angle: -62, hitstop: 5 },
      start: (g, f) => emit(g, 'sneeze', { who: f.idx, x: f.x, y: f.y }) }),
    super: { // CHEF'S SPECIAL — four hot dishes and a soup pot lobbed at the opponent
      id: 'chefspecial', name: "CHEF'S SPECIAL", releases: CHEF_THROWS, total: 66, startup: 12,
      tick(g, f, a) {
        const foe = other(g, f);
        if (a.t === 2) emit(g, 'sfx', { name: 'sizzle', who: f.idx });
        if (CHEF_THROWS.includes(a.t)) {
          const big = a.t === 40, T = big ? 34 : 28;
          const tx = foe.dead ? f.x + f.facing * 300 : foe.x, ty = foe.dead ? f.y : foe.y - 60;
          const sx = f.x + f.facing * 82, sy = f.y - 110, grav = 0.5;
          const vx = (tx - sx) / T, vy = (ty - sy - 0.5 * grav * T * (T - 1)) / T;
          shoot(g, f, { kind: big ? 'pot' : 'dish', x: sx, y: sy, vx, vy, grav, w: big ? 70 : 44, h: big ? 60 : 30, life: 60, spin: big ? 0.08 : 0.3, floorDie: true,
            props: big ? { dmg: 9, base: 10, growth: 13, angle: 48, hitstop: 12, heavy: true, key: 'pot', isSuper: true } : { dmg: 3, base: 5, growth: 4, angle: 70, hitstop: 5, key: 'dish', isSuper: true } });
          emit(g, 'sfx', { name: 'cardThrow', who: f.idx });
        }
      },
    },
    max: { // THE BIG SNIFF — vacuums the opponent in with that nose, then one cataclysmic sneeze
      id: 'bigsniff', name: 'MAX: THE BIG SNIFF', total: 56, startup: 26,
      tick(g, f, a) {
        const foe = other(g, f);
        if (a.t === 1) emit(g, 'sfx', { name: 'sniff', who: f.idx });
        if (a.t > 4 && a.t < 26 && !foe.dead && foe.invuln <= 0 && Math.abs(foe.x - f.x) < 760) {
          const dir = sign(f.x - foe.x), dodging = foe.state === 'dodge';
          if (!dodging && Math.abs(foe.x - f.x) > 70) { foe.x += dir * 15; if (!foe.grounded) foe.vy *= 0.9; }
          if (a.t % 6 === 5) emit(g, 'sfx', { name: 'sniff', who: f.idx });
        }
        if (a.t === 26) {
          emit(g, 'sfx', { name: 'sneeze', who: f.idx }); emit(g, 'shake', { amount: 18 }); emit(g, 'bigSneeze', { who: f.idx, x: f.x, y: f.y });
          queueHit(g, f, frontBox(f, -20, -460, 600, 470), { dmg: 22, base: 12, growth: 15, angle: 36, hitstop: 14, heavy: true, key: 'bigsneeze', isSuper: true });
        }
      },
    },
    frames: (px => ({
      [px + 'p1']: ['punch', 0, 1], [px + 'p2']: ['punch', 0, 2], [px + 'p3']: ['punch', 0, 3], [px + 'up']: ['punch', 0, 3], [px + 'ap']: ['punch', 4, 4],
      [px + 'k1']: ['kick', 0, 1], [px + 'k2']: ['kick', 0, 2], [px + 'sweep']: ['kick', 0, 3], [px + 'ak']: ['kick', 4, 4], [px + 'stomp']: ['kick', 4, 5],
      noseram: (a, f) => a.t < a.move.startup ? ['special', 0] : a.t <= 23 ? ['special', 1] : restPose(f),
      hotpan: specialPose(2), sneeze: specialPose(3),
      chefspecial: a => {
        if (a.t >= 59) return ['idle', 0];
        if (a.t >= 48) return ['special', 5];
        return CHEF_THROWS.some(t => a.t >= t && a.t < t + (t === 40 ? 8 : 4))
          ? ['special', 4] : ['punch', 0];
      },
      bigsniff: a => a.t < 26 ? ['special', 0] : ['special', 1],
    }))('k_'),
    victoryCaption: t => t < 70 ? 'Tasting the sauce…' : "Chef's kiss.",
  };

  // ================================================================== KALIMIRO "THE POCKET BALLER"
  // Short (about 85% of the others), fast, jumps high; smaller target but gets launched a little further.
  function ballEntity(g, f, o) { // basketball that bounces off the floor and hits once
    const e = Object.assign({ kind: 'ball', owner: f.idx, t: 0, life: 52, dir: f.facing, rot: 0, bounces: 0, hit: false }, o);
    e.update = (g, e) => {
      e.x += e.vx; e.y += e.vy; e.vy += e.grav; e.rot += e.vx * 0.03;
      if (e.vy > 0 && e.y >= -e.r && e.y - e.vy < -e.r + 1 && Math.abs(e.x) < STAGE.floor.x2 && e.bounces < 2) {
        e.y = -e.r; e.vy *= -0.62; e.vx *= 0.92; e.bounces++; emit(g, 'sfx', { name: 'dribble' });
      }
      if (!e.hit && entityHit(g, e, { x: e.x - e.r, y: e.y - e.r, w: e.r * 2, h: e.r * 2 }, e.props)) {
        e.hit = true; e.vx *= -0.35; e.vy = -8; emit(g, 'rosterHit', { kind: 'ball', x: e.x, y: e.y }); emit(g, 'sfx', { name: 'dribble' });
      }
    };
    g.entities.push(e); return e;
  }
  const kalimiro = {
    stats: { name: 'KALIMIRO', title: 'THE POCKET BALLER', accent: '#ffc21a', runSpeed: 9.7, groundAccel: 2.3, airSpeed: 8.2, airAccel: 1.15, jump: 20.5, djump: 17.5,
      size: 0.85, knockback: 1.08 },
    normals: buildNormals('m_', {
      p1: 'Quick Jab', p2: 'Elbow Screen', p3: 'Rising Uppercut', k1: 'Low Kick', k2: 'Spin Move Kick', up: 'Block Shot',
      sweep: 'Ankle Breaker', ap: 'Air Chop', ak: 'Fast-Break Knee', stomp: 'Rebound Stomp', dair: 'Spike', pound: 'Slam Down',
      nsig: 'Skyhook Launcher', ssig: 'Driving Layup', dsig: 'Low Post Sweep',
    }, { spd: -1, dmg: -1, reach: -4 }),
    heavy: { // CHEST PASS — a hard bounce pass that skips off the tiles
      id: 'chestpass', name: 'Chest Pass', total: 30, startup: 12,
      tick(g, f, a) {
        if (a.t === 2) emit(g, 'sfx', { name: 'dribble', who: f.idx });
        if (a.t === 12) {
          ballEntity(g, f, { x: f.x + f.facing * 40, y: f.y - 100, vx: f.facing * 16.5, vy: 1.5, grav: 0.42, r: 18,
            props: { dmg: 7, base: 6, growth: 9.5, angle: 38, hitstop: 6, key: 'chestpass' } });
          emit(g, 'sfx', { name: 'cardThrow', who: f.idx });
        }
      },
    },
    light: lunge('crossover', 'Crossover', { startup: 6, active: 10, total: 32, speed: 17, keepSpeed: true, box: [0, -95, 72, 95], sfx0: 'dribble', sfx: 'kickSwing', event: 'crossover',
      props: { dmg: 7, base: 5.5, growth: 9, angle: 74, hitstop: 7 } }), // ankle-breaker: pops them up
    recover: recovery('rimrocket', 'Rim Rocket', { lift: 21, decay: 0.38, liftEnd: 26, hitEnd: 14, sfx: 'swish',
      box: f => ({ x: f.x - 50, y: f.y - 235, w: 100, h: 115 }), props: { dmg: 7, base: 6.5, growth: 7, angle: 80, hitstop: 5 } }),
    super: { // ALLEY-OOP — tosses the ball up, leaps after it and slams it down on the opponent
      id: 'alleyoop', name: 'ALLEY-OOP', total: 70, startup: 10,
      tick(g, f, a) {
        const foe = other(g, f);
        if (a.t === 2) emit(g, 'sfx', { name: 'dribble', who: f.idx });
        if (a.t === 8) emit(g, 'alleyToss', { who: f.idx });
        if (a.t === 14) {
          const tx = foe.dead ? f.x + f.facing * 260 : foe.x;
          f.vx = Math.max(-17, Math.min(17, (tx - f.x) / 24)); f.vy = -19; f.grounded = false; f.surface = null;
          if (tx !== f.x) f.facing = sign(tx - f.x);
          emit(g, 'sfx', { name: 'swish', who: f.idx });
        }
        if (a.t > 14 && !a.slammed) {
          if (a.t >= 32) { f.vy = Math.max(f.vy, 24); f.vx *= 0.9; }
          if ((a.t > 20 && f.grounded) || a.t >= 48) {
            a.slammed = a.t;
            emit(g, 'sfx', { name: 'hitHeavy', who: f.idx }); emit(g, 'shake', { amount: 16 }); emit(g, 'dunk', { who: f.idx, x: f.x, y: f.y });
            queueHit(g, f, { x: f.x - 120, y: f.y - 200, w: 240, h: 205 }, { dmg: 16, base: 10.5, growth: 14, angle: 68, hitstop: 12, heavy: true, key: 'slamdunk', isSuper: true });
          }
        }
        if (a.slammed && a.t >= a.slammed + 18) return 'end';
      },
    },
    max: { // BUZZER BEATER — a blazing half-court shot that homes in and explodes
      id: 'buzzer', name: 'MAX: BUZZER BEATER', total: 72, startup: 24,
      tick(g, f, a) {
        const foe = other(g, f);
        if (a.t === 1) emit(g, 'sfx', { name: 'buzzer', who: f.idx });
        if (a.t === 24) {
          const tx = foe.dead ? f.x + f.facing * 420 : foe.x, ty = foe.dead ? f.y : foe.y - 70;
          const sx = f.x + f.facing * 30, sy = f.y - 150, grav = 0.55, T = 36;
          const e = { kind: 'megaball', owner: f.idx, t: 0, life: 70, x: sx, y: sy, vx: (tx - sx) / T, vy: (ty - sy - 0.5 * grav * T * T) / T, grav, dir: f.facing, rot: 0, boom: 0 };
          e.update = (g, e) => {
            if (e.boom) { if (e.t - e.boom === 1) entityHit(g, e, { x: e.x - 150, y: e.y - 160, w: 300, h: 210 }, { dmg: 22, base: 12, growth: 15, angle: 52, hitstop: 14, heavy: true, key: 'buzzerBoom', isSuper: true }); if (e.t - e.boom > 16) e.dead = true; return; }
            const ff = other(g, g.fighters[e.owner]);
            if (!ff.dead) e.vx += Math.max(-0.5, Math.min(0.5, (ff.x - e.x) * 0.01)); // gentle homing
            e.x += e.vx; e.y += e.vy; e.vy += e.grav; e.rot += 0.25;
            const near = !ff.dead && K.overlap({ x: e.x - 40, y: e.y - 40, w: 80, h: 80 }, K.hurtbox(ff));
            if (near || (e.vy > 0 && e.y >= -10 && Math.abs(e.x) < STAGE.floor.x2) || e.t > 60) {
              e.boom = e.t; e.vx = e.vy = 0; emit(g, 'sfx', { name: 'hitHeavy' }); emit(g, 'shake', { amount: 20 }); emit(g, 'buzzerBoom', { x: e.x, y: e.y });
            }
          };
          g.entities.push(e);
          emit(g, 'sfx', { name: 'swish', who: f.idx });
        }
      },
    },
    frames: (px => ({
      [px + 'p1']: ['punch', 0, 1], [px + 'p2']: ['punch', 0, 2], [px + 'p3']: ['punch', 0, 3], [px + 'up']: ['punch', 0, 3], [px + 'ap']: ['punch', 4, 4],
      [px + 'k1']: ['kick', 0, 1], [px + 'k2']: ['kick', 0, 2], [px + 'sweep']: ['kick', 0, 3], [px + 'ak']: ['kick', 4, 4], [px + 'stomp']: ['kick', 4, 5],
      chestpass: throwPose(0, ['special', 1]),
      crossover: specialPose(0), rimrocket: specialPose(3), // low-dribble frame (frame 2 also holds a stray pass ball)
      alleyoop: a => a.t < 14 ? ['special', 0] : a.slammed ? ['special', 4] : a.t < 30 ? ['special', 3] : ['special', 4],
      buzzer: throwPose(0, ['special', 1]),
    }))('m_'),
    victoryCaption: t => t < 70 ? 'Spinning it on one finger…' : 'Nothing but net.',
  };

  // ================================================================== ROUGE "SMALL BUT SWOLE"
  // Short and very muscular: slower, hits harder, hard to launch. Vape-smoke moves: smoke balls, smoke blasts, smoke clouds.
  const rouge = {
    stats: { name: 'ROUGE', title: 'SMALL BUT SWOLE', accent: '#e8508f', runSpeed: 8.2, groundAccel: 1.9, airSpeed: 7.2, airAccel: 0.95, jump: 18.2, djump: 15.8,
      size: 1, knockback: 0.93 },
    normals: buildNormals('g_', {
      p1: 'Short Jab', p2: 'Swole Hook', p3: 'Rocket Uppercut', k1: 'Shin Kick', k2: 'Heavy Roundhouse', up: 'Bicep Launcher',
      sweep: 'Low Sweep', ap: 'Air Hammer', ak: 'Flying Knee', stomp: 'Keg Stomp', dair: 'Elbow Drop', pound: 'Body Slam',
      nsig: 'Flex Launcher', ssig: 'Shoulder Charge', dsig: 'Bar-Room Sweep',
    }, { spd: 1, dmg: 1, reach: 0 }),
    heavy: { // CLOUD BALL — blows a dense ball of vape smoke that drifts forward
      id: 'bottletoss', name: 'Cloud Ball', total: 32, startup: 11,
      tick(g, f, a) {
        if (a.t === 2) emit(g, 'sfx', { name: 'inhale', who: f.idx });
        if (a.t === 11) {
          shoot(g, f, { kind: 'vapeball', x: f.x + f.facing * 40, y: f.y - 130, vx: f.facing * 11, vy: -3, grav: 0.12, w: 44, h: 44, life: 60, spin: 0.05 * f.facing, floorDie: true,
            props: { dmg: 9, base: 7, growth: 11, angle: 45, hitstop: 8, key: 'bottletoss' } });
          emit(g, 'sfx', { name: 'exhale', who: f.idx });
        }
      },
    },
    light: { // VAPE BLAST — a big hit from the vape, then a cone of smoke
      id: 'foamspray', name: 'Vape Blast', total: 36, startup: 12,
      tick(g, f, a) {
        if (a.t === 1) emit(g, 'sfx', { name: 'inhale', who: f.idx });
        if (a.t === 12) { emit(g, 'sfx', { name: 'exhale', who: f.idx }); emit(g, 'vapePuff', { who: f.idx, x: f.x + f.facing * 90, y: f.y - 120, dir: f.facing }); }
        if (a.t >= 12 && a.t < 24 && (a.t - 12) % 4 === 0) queueHit(g, f, frontBox(f, 10, -150, 150, 72), { dmg: 2, base: 3, growth: 0.6, angle: 20, hitstop: 2, key: 'foam' + a.t, multi: true });
        if (a.t === 24) queueHit(g, f, frontBox(f, 10, -150, 160, 72), { dmg: 4, base: 6, growth: 9, angle: 30, hitstop: 6, key: 'foamEnd', multi: true });
      },
    },
    recover: recovery('foamrocket', 'Vape Rocket', { lift: 19, decay: 0.36, liftEnd: 25, hitEnd: 12, sfx: 'exhale',
      box: f => ({ x: f.x - 60, y: f.y - 20, w: 120, h: 90 }), props: { dmg: 6, base: 5.5, growth: 6, angle: -60, hitstop: 5 } }),
    super: { // SMOKE SCREEN — a thick cloud swallows the opponent, then he bursts through it with a lariat
      id: 'smokescreen', name: 'SMOKE SCREEN', total: 72, startup: 12,
      tick(g, f, a) {
        const foe = other(g, f);
        if (a.t === 2) emit(g, 'sfx', { name: 'smoke', who: f.idx });
        if (a.t === 12) {
          const tx = foe.dead ? f.x + f.facing * 260 : foe.x, ty = foe.dead ? f.y : foe.y;
          const e = { kind: 'smoke', owner: f.idx, t: 0, life: 70, x: tx, y: ty - 80, dir: f.facing };
          e.update = (g, e) => { if (e.t % 10 === 5 && e.t < 50) entityHit(g, e, { x: e.x - 120, y: e.y - 100, w: 240, h: 200 }, { dmg: 2, base: 2.2, growth: 0.2, angle: 85, hitstop: 2, key: 'smokeTick', isSuper: true }); };
          g.entities.push(e); emit(g, 'smokeCloud', { who: f.idx, x: tx, y: ty });
        }
        if (a.t === 38 && !foe.dead) f.facing = sign(foe.x - f.x) || f.facing;
        if (a.t >= 40 && a.t <= 54) {
          f.vx = f.facing * 18;
          queueHit(g, f, frontBox(f, -10, -150, 90, 130), { dmg: 12, base: 9.5, growth: 13, angle: 38, hitstop: 12, heavy: true, key: 'smokeLariat', isSuper: true });
        }
        if (a.t === 40) emit(g, 'sfx', { name: 'kickSwing', who: f.idx });
        if (a.t > 54) f.vx *= 0.8;
      },
    },
    max: { // CLOUD NINE — a giant rolling wall of vape smoke sweeps the rooftop
      id: 'lastround', name: 'MAX: CLOUD NINE', total: 60, startup: 20,
      tick(g, f, a) {
        if (a.t === 2) emit(g, 'sfx', { name: 'inhale', who: f.idx });
        if (a.t === 20) {
          const e = { kind: 'cloudroll', owner: f.idx, t: 0, life: 80, x: f.x + f.facing * 90, y: f.y - 90, dir: f.facing, rot: 0, hit: false };
          e.update = (g, e) => {
            e.x += e.dir * 13; e.rot += e.dir * 0.22;
            if (!e.hit && entityHit(g, e, { x: e.x - 100, y: e.y - 90, w: 200, h: 180 }, { dmg: 24, base: 12, growth: 15, angle: 40, hitstop: 14, heavy: true, key: 'lastround', isSuper: true })) {
              e.hit = true; e.dead = true; emit(g, 'kegBurst', { x: e.x, y: e.y }); emit(g, 'shake', { amount: 18 }); emit(g, 'sfx', { name: 'exhale' });
            }
            if (Math.abs(e.x) > STAGE.floor.x2 + 40) e.dead = true;
          };
          g.entities.push(e); emit(g, 'sfx', { name: 'exhale', who: f.idx });
        }
      },
    },
    frames: (px => ({
      [px + 'p1']: ['punch', 0, 1], [px + 'p2']: ['punch', 0, 2], [px + 'p3']: ['punch', 0, 3], [px + 'up']: ['punch', 0, 3], [px + 'ap']: ['punch', 4, 4],
      [px + 'k1']: ['kick', 0, 1], [px + 'k2']: ['kick', 0, 2], [px + 'sweep']: ['kick', 0, 3], [px + 'ak']: ['kick', 4, 4], [px + 'stomp']: ['kick', 4, 5],
      bottletoss: throwPose(0, ['special', 1]),
      foamspray: a => a.t < 12 ? ['special', 0] : ['special', 2], foamrocket: specialPose(3),
      smokescreen: a => a.t < 38 ? ['special', 0] : ['special', 4],
      lastround: a => a.t < 20 ? ['special', 0] : ['special', 4],
    }))('g_'),
    victoryCaption: t => t < 70 ? 'Flexing for the crowd…' : 'Lost in the clouds.',
  };

  // ================================================================== MASTERI "THE TROLL"
  // Lives in his car, never stops talking, trolls everyone. Horn blasts, speech bubbles and a car.
  const masteri = {
    stats: { name: 'MASTERI', title: 'THE TROLL', accent: '#9b7bff', runSpeed: 8.6, groundAccel: 1.9, airSpeed: 7.5, airAccel: 1.0, jump: 18.4, djump: 16 },
    normals: buildNormals('t_', {
      p1: 'Poke', p2: 'Slap', p3: 'Uppercut', k1: 'Toe Kick', k2: 'Lazy Roundhouse', up: 'Keys Uppercut',
      sweep: 'Trip', ap: 'Air Slap', ak: 'Drop Kick', stomp: 'Stomp', dair: 'Elbow', pound: 'Ground Slam',
      nsig: 'Troll Launcher', ssig: 'Shoulder Shove', dsig: 'Tripwire',
    }, { spd: 0, dmg: 0, reach: 2 }),
    heavy: { // WHISKY SMASH — baseball-bat swing with a whisky bottle that shatters on the opponent
      id: 'whisky', name: 'Whisky Smash', total: 34, startup: 11,
      tick(g, f, a) {
        if (a.t === 2) emit(g, 'sfx', { name: 'whoosh', who: f.idx });
        if (a.t === 11) { emit(g, 'sfx', { name: 'punchSwing', who: f.idx, big: true }); if (f.grounded) f.vx += f.facing * 3; }
        if (a.t >= 11 && a.t <= 16) {
          queueHit(g, f, frontBox(f, -10, -200, 150, 120), { dmg: 10, base: 8, growth: 11, angle: 26, hitstop: 9, heavy: true, key: 'whisky' });
        }
      },
    },
    light: { // YAP YAP — three speech bubbles fired while he never stops talking
      id: 'yap', name: 'Yap Yap', total: 34, startup: 8,
      tick(g, f, a) {
        if ([8, 14, 20].includes(a.t)) {
          const k = (a.t - 8) / 6;
          shoot(g, f, { kind: 'bubble', word: ['BLA', 'BLA', 'BLAA!'][k], x: f.x + f.facing * 40, y: f.y - 150 + k * 12, vx: f.facing * 11, vy: -0.4 + k * 0.3, w: 56, h: 36, life: 34,
            props: { dmg: 3, base: 3.5, growth: 4, angle: 25, hitstop: 3, key: 'yap' } });
          emit(g, 'sfx', { name: 'blabla', who: f.idx });
        }
      },
    },
    recover: recovery('handbrake', 'Handbrake Hop', { lift: 20, decay: 0.4, liftEnd: 24, hitEnd: 12, sfx: 'honk',
      box: f => ({ x: f.x - 55, y: f.y - 200, w: 110, h: 110 }), props: { dmg: 6, base: 6, growth: 7, angle: 78, hitstop: 5 } }),
    super: { // ROAD TRIP — his car comes speeding across the rooftop
      id: 'roadtrip', name: 'ROAD TRIP!', total: 64, startup: 14,
      tick(g, f, a) {
        if (a.t === 2) emit(g, 'sfx', { name: 'engine', who: f.idx });
        if (a.t === 14) {
          const e = { kind: 'car', owner: f.idx, t: 0, life: 70, x: f.x - f.facing * 420, y: f.y, dir: f.facing, hit: false };
          e.update = (g, e) => {
            e.x += e.dir * 24;
            if (!e.hit && entityHit(g, e, { x: e.x - 110, y: e.y - 100, w: 220, h: 100 }, { dmg: 19, base: 10, growth: 14, angle: 35, hitstop: 12, heavy: true, key: 'roadtrip', isSuper: true })) { e.hit = true; emit(g, 'shake', { amount: 14 }); }
          };
          g.entities.push(e); emit(g, 'sfx', { name: 'honk', who: f.idx });
        }
      },
    },
    max: { // NIGHTCLUB — a disco ball drops, the lights go wild and he dances; every beat hits everyone nearby, then a big finish
      id: 'nightclub', name: 'MAX: NIGHTCLUB', total: 104, startup: 18,
      tick(g, f, a) {
        if (a.t === 1) emit(g, 'sfx', { name: 'laugh', who: f.idx });
        if (a.t === 18) {
          const e = { kind: 'disco', owner: f.idx, t: 0, life: 86, x: f.x, y: f.y, dir: f.facing };
          e.update = (g, e) => {
            const box = { x: e.x - 420, y: e.y - 330, w: 840, h: 340 };
            if (e.t >= 14 && e.t <= 64 && e.t % 10 === 4) { entityHit(g, e, box, { dmg: 3, base: 2, growth: 0, angle: 80, hitstop: 3, key: 'beat' + e.t, isSuper: true }); emit(g, 'shake', { amount: 4 }); emit(g, 'sfx', { name: 'hit' }); }
            if (e.t === 72) { emit(g, 'shake', { amount: 18 }); if (entityHit(g, e, box, { dmg: 13, base: 11, growth: 15, angle: 60, hitstop: 14, heavy: true, key: 'nightclub', isSuper: true })) emit(g, 'trolled', { x: e.x, y: e.y - 120 }); }
          };
          g.entities.push(e); emit(g, 'sfx', { name: 'blabla', who: f.idx });
        }
      },
    },
    frames: (px => ({
      [px + 'p1']: ['punch', 0, 1], [px + 'p2']: ['punch', 0, 2], [px + 'p3']: ['punch', 0, 3], [px + 'up']: ['punch', 0, 3], [px + 'ap']: ['punch', 4, 4],
      [px + 'k1']: ['kick', 0, 1], [px + 'k2']: ['kick', 0, 2], [px + 'sweep']: ['kick', 0, 3], [px + 'ak']: ['kick', 4, 4], [px + 'stomp']: ['kick', 4, 5],
      whisky: a => ['whisky', a.t <= 4 ? 0 : a.t <= 8 ? 1 : a.t <= 10 ? 2 : a.t <= 16 ? 3 : a.t <= 23 ? 4 : 5], yap: specialPose(1), handbrake: specialPose(3),
      roadtrip: specialPose(2),
      nightclub: a => a.t < 18 ? ['special', 0] : a.t >= 88 ? ['dance', 5] : ['dance', ((a.t - 18) / 8 | 0) % 5],
    }))('t_'),
    victoryCaption: t => t < 70 ? 'Still talking…' : 'Get trolled.',
  };

  // ================================================================== BISHOP "THE BUILDER"
  // Builds houses, loves farms and WW2 history: bricks, a sledgehammer, a pitchfork, a wall and a vintage biplane.
  const bishop = {
    stats: { name: 'BISHOP', title: 'THE BUILDER', accent: '#8bc34a', runSpeed: 8.0, groundAccel: 1.8, airSpeed: 7.1, airAccel: 0.95, jump: 18.0, djump: 15.8,
      size: 1, knockback: 0.96 },
    normals: buildNormals('b_', {
      p1: 'Work Jab', p2: 'Trowel Hook', p3: 'Rising Hammer', k1: 'Boot Kick', k2: 'Steel-Toe Roundhouse', up: 'Scaffold Uppercut',
      sweep: 'Plank Sweep', ap: 'Air Chop', ak: 'Flying Boot', stomp: 'Foundation Stomp', dair: 'Nail Drop', pound: 'Pile Driver',
      nsig: 'Crane Launcher', ssig: 'Wrecking Shoulder', dsig: 'Trench Sweep',
    }, { spd: 1, dmg: 1, reach: 4 }),
    heavy: { // BRICK TOSS — two bricks lobbed one after the other
      id: 'bricktoss', name: 'Brick Toss', total: 34, startup: 12,
      tick(g, f, a) {
        if (a.t === 12 || a.t === 18) {
          const k = a.t === 12 ? 0 : 1;
          shoot(g, f, { kind: 'brick', x: f.x + f.facing * 30, y: f.y - 150, vx: f.facing * (11 + k * 3), vy: -8 + k * 2, grav: 0.55, w: 34, h: 20, life: 60, spin: 0.3 * f.facing, floorDie: true,
            props: { dmg: 6, base: 5.5, growth: 9, angle: 42, hitstop: 6, key: 'brick' + k } });
          emit(g, 'sfx', { name: 'cardThrow', who: f.idx });
        }
      },
    },
    light: { // SLEDGEHAMMER BONK — dash forward, hop, and slam the hammer straight down
      id: 'sledge', name: 'Sledgehammer Bonk', total: 46, startup: 6,
      tick(g, f, a) {
        if (a.t === 1) emit(g, 'sfx', { name: 'whoosh', who: f.idx });
        if (a.t >= 6 && a.t <= 18) f.vx = f.facing * 15 * (1 - (a.t - 6) / 26);  // the dash
        if (a.t === 19 && f.grounded) f.vy = -6;                                    // little hop for the overhead slam
        if (a.t >= 19 && a.t <= 22) f.vx *= 0.8;
        if (a.t === 23) { emit(g, 'sfx', { name: 'hitHeavy', who: f.idx }); emit(g, 'shake', { amount: 10 }); emit(g, 'bonk', { who: f.idx, x: f.x + f.facing * 90, y: f.y }); }
        if (a.t >= 22 && a.t <= 26) queueHit(g, f, frontBox(f, 10, -210, 130, 215), { dmg: 13, base: 9, growth: 14, angle: 62, hitstop: 12, heavy: true, key: 'sledge' });
        if (a.t > 26) f.vx *= 0.7;
      },
    },
    recover: recovery('vault', 'Pitchfork Vault', { lift: 19, decay: 0.34, liftEnd: 26, hitEnd: 16, sfx: 'whoosh', drift: 2,
      box: f => frontBox(f, -20, -220, 110, 120), props: { dmg: 7, base: 6.5, growth: 7, angle: 74, hitstop: 5 } }),
    super: { // WRECKING BALL — a crane's wrecking ball swings in from behind Bishop and smashes through the opponent
      id: 'wreckball', name: 'WRECKING BALL', total: 62, startup: 20,
      tick(g, f, a) {
        const foe = other(g, f);
        if (a.t === 2) emit(g, 'sfx', { name: 'whoosh', who: f.idx });
        if (a.t === 20) {
          const dir = foe.dead ? f.facing : (Math.sign(foe.x - f.x) || f.facing);
          f.facing = dir;
          // pivot hangs above the gap between Bishop and the opponent, so the bottom of the swing lands on them
          const mid = foe.dead ? f.x + dir * 220 : f.x + Math.max(-520, Math.min(520, (foe.x - f.x) * 0.75));
          const e = { kind: 'wreckball', owner: f.idx, t: 0, life: 56, dir, px: mid, py: f.y - 640, L: 560, x: 0, y: 0, ang: 0, struck: false };
          const pos = e => { const k = Math.min(1, e.t / 40), th = e.dir * 1.25 * -Math.cos(Math.PI * k); e.ang = th; e.x = e.px + Math.sin(th) * e.L; e.y = e.py + Math.cos(th) * e.L; };
          pos(e);
          e.update = (g, e) => {
            pos(e);
            if (!e.struck && e.t > 6 && e.t < 36 && entityHit(g, e, { x: e.x - 78, y: e.y - 78, w: 156, h: 156 },
              { dmg: 15, base: 8.5, growth: 10, angle: 38, hitstop: 12, heavy: true, key: 'wreck', isSuper: true })) {
              e.struck = true; emit(g, 'shake', { amount: 16 }); emit(g, 'sfx', { name: 'hitHeavy' });
            }
          };
          g.entities.push(e); emit(g, 'sfx', { name: 'engine', who: f.idx });
        }
      },
    },
    max: { // HAY DROP — a vintage biplane flies over and bombs the opponent with hay bales
      id: 'haydrop', name: 'MAX: HAY DROP', total: 70, startup: 20,
      tick(g, f, a) {
        const foe = other(g, f);
        if (a.t === 2) emit(g, 'sfx', { name: 'engine', who: f.idx });
        if (a.t === 20) {
          // fly TOWARD the opponent (even if they're behind Bishop), starting well before them
          const tdir = foe.dead ? f.facing : (Math.sign(foe.x - f.x) || f.facing), sx0 = (foe.dead ? f.x : foe.x) - tdir * 900;
          const e = { kind: 'plane', owner: f.idx, t: 0, life: 130, x: sx0, y: Math.min(f.y, foe.y) - 620, dir: tdir, drops: 0, last: -99 };
          e.update = (g, e) => {
            const target = other(g, g.fighters[e.owner]);
            const near = !target.dead && Math.abs(e.x - target.x) < 380;
            e.x += e.dir * (near ? 11 : 19); // slows down over the target so the whole payload lands
            if (e.drops < 5 && near && e.t - e.last >= 6) {
              e.drops++; e.last = e.t;
              // aim at where the opponent WILL be: solve the fall time, lead their movement
              const sy = e.y + 60, dy = Math.max(40, target.y - 40 - sy), vy0 = 7, gr = 0.75, T = (-vy0 + Math.sqrt(vy0 * vy0 + 2 * gr * dy)) / gr;
              const aimX = target.x + Math.max(-260, Math.min(260, target.vx * T * 0.7)), big = e.drops === 5;
              shoot(g, g.fighters[e.owner], { kind: 'hay', x: e.x, y: sy, vx: (aimX - e.x) / T, vy: vy0, grav: gr, w: big ? 240 : 172, h: big ? 184 : 128, life: 90, spin: 0.05, floorDie: true,
                props: big ? { dmg: 14, base: 11.5, growth: 15, angle: 55, hitstop: 13, heavy: true, key: 'hayBig', isSuper: true }
                  : { dmg: 4, base: 4, growth: 3, angle: 88, hitstop: 5, key: 'hay' + e.drops, isSuper: true } });
            }
          };
          g.entities.push(e);
        }
      },
    },
    frames: (px => ({
      [px + 'p1']: ['punch', 0, 1], [px + 'p2']: ['punch', 0, 2], [px + 'p3']: ['punch', 0, 3], [px + 'up']: ['punch', 0, 3], [px + 'ap']: ['punch', 4, 4],
      [px + 'k1']: ['kick', 0, 1], [px + 'k2']: ['kick', 0, 2], [px + 'sweep']: ['kick', 0, 3], [px + 'ak']: ['kick', 4, 4], [px + 'stomp']: ['kick', 4, 5],
      bricktoss: (a, f) => a.t >= 27 ? restPose(f) : ['special', a.t < 12 || (a.t >= 16 && a.t < 18) ? 0 : 1],
      sledge: a => ['sledge', a.t <= 5 ? 0 : a.t <= 12 ? 1 : a.t <= 18 ? 2 : a.t <= 22 ? 3 : a.t <= 32 ? 4 : 5], vault: specialPose(3),
      wreckball: specialPose(4), haydrop: specialPose(4),
    }))('b_'),
    victoryCaption: t => t < 70 ? 'Admiring the brickwork…' : 'Built different.',
  };

  // ================================================================== ESHIRO "THE OTAKU"
  // Anime-obsessed gamer who trained by watching fights: ki blasts, a big energy wave and a golden power-up.
  const eshiro = {
    stats: { name: 'ESHIRO', title: 'THE OTAKU', accent: '#ffb020', runSpeed: 8.0, groundAccel: 1.8, airSpeed: 7.1, airAccel: 0.95, jump: 18.2, djump: 16,
      size: 1, knockback: 0.98 },
    normals: buildNormals('es_', {
      p1: 'Anime Jab', p2: 'Filler-Arc Hook', p3: 'Power-Level Uppercut', k1: 'Front Kick', k2: 'Tournament Roundhouse', up: 'Rising Dragon',
      sweep: 'Low Sweep', ap: 'Air Palm', ak: 'Flying Kick', stomp: 'Meteor Stomp', dair: 'Spike Drop', pound: 'Crater Slam',
      nsig: 'Ki Launcher', ssig: 'Afterimage Dash', dsig: 'Sweep Combo',
    }, { spd: 1, dmg: 1, reach: 4 }),
    heavy: { // KI BLAST — a glowing energy ball from cupped hands
      id: 'kiblast', name: 'Ki Blast', total: 36, startup: 14,
      tick(g, f, a) {
        if (a.t === 1) emit(g, 'sfx', { name: 'laserCharge', who: f.idx });
        if (a.t === 14) {
          shoot(g, f, { kind: 'kiball', x: f.x + f.facing * 60, y: f.y - 120, vx: f.facing * 15, vy: 0, w: 46, h: 46, life: 60,
            props: { dmg: 8, base: 6, growth: 8, angle: 35, hitstop: 7, key: 'ki' } });
          emit(g, 'sfx', { name: 'laser', who: f.idx });
        }
      },
    },
    light: lunge('elbowdash', 'Afterimage Elbow', { startup: 10, active: 8, total: 36, speed: 14, keepSpeed: true, box: [0, -150, 110, 90], sfx0: 'whoosh', sfx: 'kickSwing',
      props: { dmg: 10, base: 8, growth: 11, angle: 38, hitstop: 8 } }),
    recover: recovery('flyknee', 'Flying Knee', { lift: 19.5, decay: 0.34, liftEnd: 26, hitEnd: 16, sfx: 'whoosh', drift: 2.5,
      box: f => frontBox(f, -20, -200, 110, 120), props: { dmg: 7, base: 6.5, growth: 7, angle: 72, hitstop: 5 } }),
    super: { // KAME-HAHA WAVE — charge at the hip, then a long blue energy beam
      id: 'kamehaha', name: 'KAME-HAHA WAVE', total: 70, startup: 28,
      tick(g, f, a) {
        if (a.t === 1) emit(g, 'sfx', { name: 'laserCharge', who: f.idx });
        if (a.t === 28) {
          // a BIG ki ball that plows forward and hits several times, then blows up
          const e = { kind: 'kiball', big: true, owner: f.idx, t: 0, life: 110, x: f.x + f.facing * 110, y: f.y - 125, vx: f.facing * 7, dir: f.facing, w: 150, h: 150, hits: 0 };
          e.update = (g, e) => {
            e.x += e.vx;
            const box = { x: e.x - 75, y: e.y - 75, w: 150, h: 150 };
            if (e.hits < 3 && e.t % 4 === 0 && entityHit(g, e, box, { dmg: 3, base: 0.6, growth: 0, angle: 0, hitstop: 3, key: 'kb' + e.hits, isSuper: true })) e.hits++;
            else if (e.hits >= 3 && !e.boom && entityHit(g, e, box, { dmg: 10, base: 10, growth: 13, angle: 35, hitstop: 12, heavy: true, key: 'kbEnd', isSuper: true })) {
              e.boom = true; e.life = e.t + 8; e.vx = 0; emit(g, 'shake', { amount: 14 });
            }
          };
          g.entities.push(e);
          emit(g, 'sfx', { name: 'laser', who: f.idx }); emit(g, 'shake', { amount: 10 });
        }
      },
    },
    max: { // SUPER SAIYAN — golden power-up: 5 s of +50% speed and +50% damage
      id: 'ssj', name: 'MAX: SUPER SAIYAN', total: 50, startup: 30,
      tick(g, f, a) {
        if (a.t === 1) emit(g, 'sfx', { name: 'laserCharge', who: f.idx });
        if (a.t === 30) {
          f.powerUp = 300;
          const s = RB.CHARS[f.char];
          f.stats = Object.assign({}, s, { runSpeed: s.runSpeed * 1.5, groundAccel: s.groundAccel * 1.5, airSpeed: s.airSpeed * 1.5, airAccel: s.airAccel * 1.5 });
          emit(g, 'shake', { amount: 14 }); emit(g, 'sfx', { name: 'hitHeavy', who: f.idx });
          // the burst of power knocks away anyone standing right next to him
          const e = { kind: 'ssjburst', owner: f.idx, t: 0, life: 18, x: f.x, y: f.y - 110, dir: f.facing };
          e.update = (g, e) => { if (e.t < 6) entityHit(g, e, { x: e.x - 130, y: e.y - 130, w: 260, h: 240 }, { dmg: 3, base: 7, growth: 7, angle: 55, hitstop: 8, key: 'ssj', isSuper: true }); };
          g.entities.push(e);
        }
      },
    },
    frames: (px => ({
      [px + 'p1']: ['punch', 0, 1], [px + 'p2']: ['punch', 0, 2], [px + 'p3']: ['combo', 4, 5], [px + 'up']: ['combo', 4, 5], [px + 'ap']: ['punch', 4, 4],
      [px + 'k1']: ['kick', 0, 1], [px + 'k2']: ['kick', 2, 3], [px + 'sweep']: ['kick', 4, 5], [px + 'ak']: ['kick', 2, 3], [px + 'stomp']: ['kick', 4, 5],
      kiblast: throwPose(0, ['special', 1]),
      elbowdash: specialPose(3), flyknee: specialPose(2),
      kamehaha: a => a.t < 28 ? ['special', 0] : ['special', 1],
      ssj: a => a.t < 30 ? ['special', 4] : ['special', 5],
    }))('es_'),
    victoryCaption: t => t < 70 ? 'Power level: over 9000…' : 'Just like in the anime.',
  };

  // ================================================================== RAZZOR "THE GYM RAT"
  // Lives at the gym: dumbbells, a pre-workout shoulder charge, deadlift slams and flying weight plates.
  const razzor = {
    stats: { name: 'RAZZOR', title: 'THE GYM RAT', accent: '#9e9aa8', runSpeed: 7.8, groundAccel: 1.7, airSpeed: 6.9, airAccel: 0.9, jump: 17.6, djump: 15.4,
      size: 1, knockback: 0.94 },
    normals: buildNormals('rz_', {
      p1: 'Warm-up Jab', p2: 'Curl Hook', p3: 'Bicep Uppercut', k1: 'Leg-Day Kick', k2: 'Squat Roundhouse', up: 'Shrug Uppercut',
      sweep: 'Lunge Sweep', ap: 'Air Curl', ak: 'Flying Calf Raise', stomp: 'Box Jump Stomp', dair: 'Drop Set', pound: 'Plate Drop',
      nsig: 'Clean & Press', ssig: 'Sled Push', dsig: 'Burpee Sweep',
    }, { spd: 1, dmg: 1, reach: 4 }),
    heavy: { // DUMBBELL TOSS — a heavy dumbbell lobbed in an arc
      id: 'dumbbelltoss', name: 'Dumbbell Toss', total: 36, startup: 13,
      tick(g, f, a) {
        if (a.t === 13) {
          shoot(g, f, { kind: 'dumbbell', x: f.x + f.facing * 34, y: f.y - 140, vx: f.facing * 12, vy: -7, grav: 0.55, w: 48, h: 28, life: 70, spin: 0.25 * f.facing, floorDie: true,
            props: { dmg: 9, base: 7, growth: 11, angle: 40, hitstop: 8, heavy: true, key: 'dumbbell' } });
          emit(g, 'sfx', { name: 'cardThrow', who: f.idx });
        }
      },
    },
    light: lunge('prerush', 'Pre-Workout Rush', { startup: 12, active: 10, total: 42, speed: 13, keepSpeed: true, box: [0, -165, 110, 160], sfx0: 'flex', sfx: 'whoosh',
      props: { dmg: 12, base: 8.5, growth: 13, angle: 35, hitstop: 9, heavy: true } }),
    recover: recovery('pullup', 'Pull-Up Pop', { lift: 18, decay: 0.32, liftEnd: 26, hitEnd: 16, sfx: 'whoosh', drift: 2,
      box: f => frontBox(f, -30, -220, 100, 120), props: { dmg: 7, base: 6.5, growth: 7, angle: 76, hitstop: 5 } }),
    super: { // DEADLIFT SLAM — lifts a loaded barbell overhead and slams it: shockwaves both ways
      id: 'deadlift', name: 'DEADLIFT SLAM', total: 68, startup: 22,
      tick(g, f, a) {
        if (a.t === 2) emit(g, 'sfx', { name: 'flex', who: f.idx });
        if (a.t === 22) {
          emit(g, 'sfx', { name: 'hitHeavy', who: f.idx }); emit(g, 'shake', { amount: 18 });
          queueHit(g, f, frontBox(f, -20, -150, 170, 155), { dmg: 15, base: 10, growth: 13, angle: 60, hitstop: 12, heavy: true, key: 'deadlift', isSuper: true });
          [-1, 1].forEach(dir => {
            const e = { kind: 'shockwave', art: 'groundwave', owner: f.idx, t: 0, life: 34, x: f.x + dir * 80, y: f.y, dir, hit: false };
            e.update = (g, e) => { e.x += e.dir * 15; if (!e.hit && entityHit(g, e, { x: e.x - 40, y: e.y - 95, w: 80, h: 95 }, { dmg: 9, base: 7.5, growth: 10, angle: 70, hitstop: 7, key: 'dlwave', isSuper: true })) e.hit = true; };
            g.entities.push(e);
          });
        }
      },
    },
    max: { // PLATE STORM — a fan of spinning weight plates, then a giant 45 kg plate
      id: 'platestorm', name: 'MAX: PLATE STORM', total: 76, startup: 14,
      tick(g, f, a) {
        if (a.t === 2) emit(g, 'sfx', { name: 'flex', who: f.idx });
        if (a.t >= 14 && a.t <= 46 && (a.t - 14) % 8 === 0) {
          const k = (a.t - 14) / 8, big = k === 4;
          shoot(g, f, { kind: 'plate', big, x: f.x + f.facing * 40, y: f.y - 130 + (k % 2) * 30, vx: f.facing * (big ? 13 : 17), vy: big ? -1 : -2 + k, grav: big ? 0.08 : 0.12, w: big ? 220 : 120, h: big ? 220 : 120, life: 80, spin: 0.4 * f.facing,
            props: big ? { dmg: 14, base: 11, growth: 15, angle: 42, hitstop: 13, heavy: true, key: 'plateBig', isSuper: true }
              : { dmg: 5, base: 4, growth: 3, angle: 30, hitstop: 5, key: 'plate' + k, isSuper: true } });
          emit(g, 'sfx', { name: 'cardThrow', who: f.idx });
        }
      },
    },
    frames: (px => ({
      [px + 'p1']: ['punch', 0, 1], [px + 'p2']: ['punch', 0, 2], [px + 'p3']: ['punch', 0, 3], [px + 'up']: ['punch', 0, 3], [px + 'ap']: ['punch', 4, 4],
      [px + 'k1']: ['kick', 0, 1], [px + 'k2']: ['kick', 0, 2], [px + 'sweep']: ['kick', 0, 3], [px + 'ak']: ['kick', 4, 4], [px + 'stomp']: ['kick', 4, 5],
      dumbbelltoss: throwPose(0, ['special', 1]),
      prerush: specialPose(2), pullup: specialPose(3),
      deadlift: a => a.t < 22 ? ['special', 3] : ['special', 4],
      platestorm: (a, f) => a.t > 53 ? restPose(f) : a.t < 14 || (a.t - 14) % 8 >= 5 ? ['combo', 2] : ['special', 5],
    }))('rz_'),
    victoryCaption: t => t < 70 ? 'Checking the pump in the mirror…' : 'Never skip leg day.',
  };

  // ================================================================== JOKAFI "FANTÔME FANTOMATIQUE"
  // A grinning phantom: ghost orbs, phasing through attacks, a swarm of spirits and a possession.
  const jokafi = {
    stats: { name: 'JOKAFI', title: 'FANTÔME FANTOMATIQUE', accent: '#7fd8ff', runSpeed: 8.2, groundAccel: 1.9, airSpeed: 7.4, airAccel: 1.0, jump: 18.2, djump: 16.2,
      size: 0.95, knockback: 1.02 },
    normals: buildNormals('jk_', {
      p1: 'Cold Jab', p2: 'Chill Hook', p3: 'Spook Uppercut', k1: 'Shade Kick', k2: 'Specter Roundhouse', up: 'Rising Wail',
      sweep: 'Ghost Trip', ap: 'Ecto Chop', ak: 'Phantom Kick', stomp: 'Haunted Stomp', dair: 'Grave Drop', pound: 'Tombstone',
      nsig: 'Boo Launcher', ssig: 'Poltergeist Push', dsig: 'Cold Spot Sweep',
    }, { spd: 1, dmg: 1, reach: 2 }),
    heavy: { // ECTO ORB — a slow, wobbling ghost orb that floats across the stage
      id: 'ectoorb', name: 'Ecto Orb', total: 36, startup: 14,
      tick(g, f, a) {
        if (a.t === 2) emit(g, 'sfx', { name: 'laserCharge', who: f.idx });
        if (a.t === 14) {
          const e = shoot(g, f, { kind: 'ghostorb', x: f.x + f.facing * 50, y: f.y - 115, vx: f.facing * 9, vy: 0, w: 52, h: 52, life: 80,
            props: { dmg: 9, base: 6.5, growth: 10, angle: 38, hitstop: 8, key: 'ectoorb' } });
          const up = e.update; e.update = (g, e) => { e.vy = Math.sin(e.t * 0.25) * 2.2; up(g, e); };
          emit(g, 'sfx', { name: 'whoosh', who: f.idx });
        }
      },
    },
    light: { // PHASE DASH — turns see-through and glides forward, untouchable, then a chilling shove
      id: 'phasedash', name: 'Phase Dash', total: 40, startup: 6,
      tick(g, f, a) {
        if (a.t === 1) emit(g, 'sfx', { name: 'whoosh', who: f.idx });
        if (a.t >= 6 && a.t <= 20) { f.vx = f.facing * 15; f.invuln = Math.max(f.invuln, 2); }
        if (a.t >= 18 && a.t <= 24) queueHit(g, f, frontBox(f, -10, -160, 110, 160), { dmg: 10, base: 7.5, growth: 12, angle: 36, hitstop: 8, key: 'phasedash' });
        if (a.t > 20) f.vx *= 0.8;
      },
    },
    recover: recovery('hauntrise', 'Haunt Rise', { lift: 18.5, decay: 0.3, liftEnd: 28, hitEnd: 18, sfx: 'whoosh', drift: 2,
      box: f => frontBox(f, -30, -220, 100, 130), props: { dmg: 7, base: 6.5, growth: 7, angle: 78, hitstop: 5 } }),
    super: { // SPIRIT SWARM — five ghosts burst out and home in on the opponent
      id: 'spiritswarm', name: 'SPIRIT SWARM', total: 60, startup: 18,
      tick(g, f, a) {
        if (a.t === 2) emit(g, 'sfx', { name: 'laugh', who: f.idx });
        if (a.t >= 18 && a.t <= 34 && (a.t - 18) % 4 === 0) {
          const k = (a.t - 18) / 4;
          const e = { kind: 'spirit', owner: f.idx, t: 0, life: 70, x: f.x, y: f.y - 200 - k * 12, vx: f.facing * (4 + k), vy: -6 + k * 2, dir: f.facing, hit: false, k };
          e.update = (g, e) => {
            const foe = other(g, g.fighters[e.owner]);
            if (!foe.dead) { const dx = foe.x - e.x, dy = foe.y - 90 - e.y, d = Math.hypot(dx, dy) || 1; e.vx += dx / d * 1.1; e.vy += dy / d * 1.1; }
            const sp = Math.hypot(e.vx, e.vy); if (sp > 14) { e.vx *= 14 / sp; e.vy *= 14 / sp; }
            e.x += e.vx; e.y += e.vy; e.dir = sign(e.vx) || e.dir;
            if (!e.hit && e.t > 6 && entityHit(g, e, { x: e.x - 30, y: e.y - 30, w: 60, h: 60 },
              k === 4 ? { dmg: 10, base: 9, growth: 12, angle: 45, hitstop: 10, heavy: true, key: 'spirit4', isSuper: true }
                : { dmg: 4, base: 3, growth: 2, angle: 60, hitstop: 4, key: 'spirit' + k, isSuper: true })) { e.hit = true; e.dead = true; emit(g, 'rosterHit', { kind: 'spirit', x: e.x, y: e.y }); }
          };
          g.entities.push(e);
        }
      },
    },
    max: { // SPIRIT INFERNO — gathers spirit fire, summons a giant flaming ghost overhead and slams it down: a big fire blast around him that also heals him
      id: 'inferno', name: 'MAX: SPIRIT INFERNO', total: 78, startup: 40,
      tick(g, f, a) {
        if (a.t === 2) emit(g, 'sfx', { name: 'laugh', who: f.idx });
        if (a.t === 14) { // the ghost forms above him
          const e = { kind: 'firespirit', owner: f.idx, t: 0, life: 50, x: f.x, y: f.y - 460, dir: f.facing };
          e.update = (g, e) => {
            const o = g.fighters[e.owner];
            if (e.t < 26) { e.x = o.x + o.facing * 20; e.y = o.y - 460 - Math.sin(e.t * 0.2) * 16; }   // hovers over him while he lifts it
            else { e.x += o.facing * 6; e.y = Math.min(o.y - 120, e.y + 50); }                       // slammed down in front of him
            if (e.t === 30) {
              emit(g, 'shake', { amount: 22 }); emit(g, 'sfx', { name: 'hitHeavy' }); emit(g, 'spiritBlast', { x: e.x, y: o.y });
              const hit = entityHit(g, e, { x: e.x - 600, y: o.y - 640, w: 1200, h: 650 }, { dmg: 22, base: 12, growth: 15, angle: 70, hitstop: 15, heavy: true, key: 'inferno', isSuper: true });
              if (hit) o.damage = Math.max(0, o.damage - 15); // blood-moon style lifesteal: heals 15%
            }
          };
          g.entities.push(e); emit(g, 'sfx', { name: 'whoosh', who: f.idx });
        }
        if (a.t >= 26 && a.t <= 38 && f.grounded && a.t === 26) f.vy = -9; // leap for the slam
      },
    },
    frames: (px => ({
      [px + 'p1']: ['punch', 0, 1], [px + 'p2']: ['punch', 0, 2], [px + 'p3']: ['combo', 4, 5], [px + 'up']: ['combo', 4, 5], [px + 'ap']: ['punch', 4, 4],
      [px + 'k1']: ['kick', 0, 1], [px + 'k2']: ['kick', 2, 3], [px + 'sweep']: ['kick', 4, 5], [px + 'ak']: ['kick', 2, 3], [px + 'stomp']: ['kick', 4, 5],
      ectoorb: throwPose(0, ['punch', 1]),
      phasedash: (a, f) => a.t < 6 ? ['jump', 0] : a.t <= 20 ? ['special', 2] : a.t <= 26 ? ['combo', 3] : restPose(f),
      hauntrise: specialPose(3),
      spiritswarm: specialPose(4),
      inferno: a => ['inferno', a.t <= 10 ? 0 : a.t <= 18 ? 1 : a.t <= 26 ? 2 : a.t <= 40 ? 3 : a.t <= 54 ? 4 : 5],
    }))('jk_'),
    victoryCaption: t => t < 70 ? 'Floating over the rooftops…' : 'BOO. You lost.',
  };

  // ================================================================== HSINA "THE TOXIC KID"
  // Lives in pajamas and a puffer jacket, rage-quits everything: controllers, pillows, keyboards and a headset scream.
  const hsina = {
    stats: { name: 'HSINA', title: 'THE TOXIC KID', accent: '#b6ff5a', runSpeed: 8.4, groundAccel: 2.0, airSpeed: 7.2, airAccel: 1.0, jump: 18.4, djump: 16.0,
      size: 0.95, knockback: 1.0 },
    normals: buildNormals('hs_', {
      p1: 'Ping Jab', p2: 'Lag Hook', p3: 'Rage Uppercut', k1: 'Slipper Kick', k2: 'Pajama Roundhouse', up: 'Tilt Uppercut',
      sweep: 'Couch Sweep', ap: 'Air Spam', ak: 'Flying Slipper', stomp: 'Tantrum Stomp', dair: 'Spike', pound: 'Ground Pound Tilt',
      nsig: 'Uninstall Launcher', ssig: 'Rage Shove', dsig: 'Trip Sweep',
    }, { spd: 1, dmg: 1, reach: 2 }),
    heavy: { // CONTROLLER TOSS — hurls his controller by the cable
      id: 'controllertoss', name: 'Controller Toss', total: 34, startup: 12,
      tick(g, f, a) {
        if (a.t === 12) {
          shoot(g, f, { kind: 'controller', x: f.x + f.facing * 40, y: f.y - 125, vx: f.facing * 15, vy: -2.5, grav: 0.18, w: 50, h: 32, life: 60, spin: 0.35 * f.facing, floorDie: true,
            props: { dmg: 8, base: 6.5, growth: 10, angle: 36, hitstop: 7, key: 'controller' } });
          emit(g, 'sfx', { name: 'cardThrow', who: f.idx });
        }
      },
    },
    light: lunge('ragedash', 'Rage Dash', { startup: 10, active: 30, total: 46, speed: 14, keepSpeed: true, box: [0, -150, 105, 150], sfx0: 'whoosh', sfx: 'kickSwing',
      props: { dmg: 11, base: 8, growth: 12, angle: 34, hitstop: 8, heavy: true } }),
    recover: recovery('pillowpop', 'Pillow Pop', { lift: 18.5, decay: 0.3, liftEnd: 27, hitEnd: 17, sfx: 'whoosh', drift: 2,
      box: f => frontBox(f, -20, -230, 110, 130), props: { dmg: 7, base: 7, growth: 7, angle: 80, hitstop: 5 } }),
    super: { // KEYBOARD SMASH — smashes his RGB keyboard on the floor, keycaps fly everywhere
      id: 'keyboardsmash', name: 'KEYBOARD SMASH', total: 64, startup: 20,
      tick(g, f, a) {
        if (a.t === 2) emit(g, 'sfx', { name: 'whoosh', who: f.idx });
        if (a.t === 20) {
          emit(g, 'sfx', { name: 'hitHeavy', who: f.idx }); emit(g, 'shake', { amount: 14 });
          queueHit(g, f, frontBox(f, -10, -170, 150, 175), { dmg: 10, base: 10, growth: 13, angle: 55, hitstop: 12, heavy: true, key: 'kbsmash', isSuper: true });
          const keys = ['W', 'A', 'S', 'D', 'Q', 'E', 'R', 'F'];
          keys.forEach((key, i) => {
            const dir = i % 2 ? 1 : -1, sp = 6 + (i >> 1) * 2.5;
            shoot(g, f, { kind: 'keycap', key, hue: i * 45, x: f.x + f.facing * 60, y: f.y - 40, vx: dir * sp, vy: -11 - (i % 3) * 2, grav: 0.55, w: 26, h: 26, life: 70, spin: 0.3 * dir, floorDie: true,
              props: { dmg: 2, base: 3.5, growth: 2, angle: 70, hitstop: 3, key: 'keycap' + i, isSuper: true } });
          });
        }
      },
    },
    max: { // MAX: RAGE QUIT SCREAM — screams into the headset: a toxic sonic beam full of trash talk
      id: 'ragescream', name: 'MAX: RAGE QUIT SCREAM', total: 70, startup: 16,
      tick(g, f, a) {
        if (a.t === 2) emit(g, 'sfx', { name: 'laugh', who: f.idx });
        if (a.t === 16) {
          emit(g, 'shake', { amount: 10 });
          beam(g, f, { kind: 'scream', life: 46, len: 720, hgt: 150, yOff: -130, xOff: 40, every: 5,
            props: { dmg: 2, base: 2.4, growth: 0.4, angle: 10, hitstop: 2, key: 'scream', isSuper: true },
            finalProps: { dmg: 12, base: 11, growth: 14, angle: 32, hitstop: 14, heavy: true, key: 'screamEnd', isSuper: true } });
        }
      },
    },
    frames: (px => ({
      [px + 'p1']: ['punch', 0, 1], [px + 'p2']: ['punch', 0, 3], [px + 'p3']: ['combo', 4, 5], [px + 'up']: ['combo', 4, 5], [px + 'ap']: ['punch', 4, 4],
      [px + 'k1']: ['kick', 0, 1], [px + 'k2']: ['kick', 2, 3], [px + 'sweep']: ['kick', 4, 5], [px + 'ak']: ['kick', 2, 3], [px + 'stomp']: ['kick', 4, 5],
      controllertoss: throwPose(0, ['special', 1]),
      ragedash: a => ['ragedash', a.t <= 6 ? 0 : a.t <= 10 ? 1 : a.t <= 22 ? 2 : a.t <= 34 ? 3 : a.t <= 40 ? 4 : 5], pillowpop: specialPose(3),
      keyboardsmash: (a, f) => a.t < 20 ? ['special', 4] : a.t < 32 ? ['hurt', 3] : a.t < 40 ? ['jump', 5] : restPose(f),
      ragescream: specialPose(5),
    }))('hs_'),
    victoryCaption: t => t < 70 ? 'Typing "GG EZ" in chat…' : 'Skill issue. Uninstall.',
  };

  // ================================================================== BUOYA "THE ALIEN"
  // Bald green alien with a ray gun, a tractor beam, a UFO and his fluffy white cat Lulu.
  const buoya = {
    stats: { name: 'BUOYA', title: 'THE ALIEN', accent: '#9dff3a', runSpeed: 8.0, groundAccel: 1.8, airSpeed: 7.2, airAccel: 1.0, jump: 18.0, djump: 15.8,
      size: 1, knockback: 1.0 },
    normals: buildNormals('by_', {
      p1: 'Probe Jab', p2: 'Antenna Hook', p3: 'Orbit Uppercut', k1: 'Moon Kick', k2: 'Crater Roundhouse', up: 'Liftoff Uppercut',
      sweep: 'Crop Circle Sweep', ap: 'Zero-G Chop', ak: 'Comet Kick', stomp: 'Meteor Stomp', dair: 'Re-entry', pound: 'Crash Landing',
      nsig: 'Beam Me Up', ssig: 'Warp Shove', dsig: 'Gravity Sweep',
    }, { spd: 1, dmg: 1, reach: 3 }),
    heavy: { // RAY GUN — a fast green laser bolt
      id: 'raygun', name: 'Ray Gun', total: 34, startup: 12,
      tick(g, f, a) {
        if (a.t === 2) emit(g, 'sfx', { name: 'laserCharge', who: f.idx });
        if (a.t === 12) {
          shoot(g, f, { kind: 'raybolt', x: f.x + f.facing * 70, y: f.y - 120, vx: f.facing * 19, vy: 0, w: 60, h: 22, life: 50,
            props: { dmg: 8, base: 6.5, growth: 9, angle: 32, hitstop: 7, key: 'raygun' } });
        }
      },
    },
    light: { // PROBE GRAB "ABDUCTION!" — lunges with a glowing tractor hand, lifts the victim overhead and throws them behind him
      id: 'probegrab', name: 'Probe Grab', total: 999, startup: 7,
      tick(g, f, a) {
        if (a.t === 1) emit(g, 'sfx', { name: 'laserCharge', who: f.idx });
        if (!a.grab && a.t > 7 && a.t <= 19) {
          f.vx = f.facing * 12;
          const box = frontBox(f, -10, -170, 120, 170);
          const list = g.fighters.length === 2 ? [other(g, f)] : RB.enemies(g, f);
          for (const foe of list) {
            const dodging = foe.state === 'dodge' && foe.dodge && foe.dodge.t >= foe.dodge.inv[0] && foe.dodge.t <= foe.dodge.inv[1];
            if (foe.dead || foe.invuln > 0 || dodging || foe.state === 'held' || !K.overlap(box, K.hurtbox(foe))) continue;
            a.grab = true; a.gt = 0; a.foe = foe.idx; f.vx = 0;
            foe.atk = null; foe.dodge = null; foe.vx = foe.vy = 0;
            setState(foe, 'held'); f.invuln = Math.max(f.invuln, 50);
            emit(g, 'grab', { who: f.idx, text: 'ABDUCTION!' }); emit(g, 'sfx', { name: 'laser', who: f.idx });
            break;
          }
        }
        if (a.grab) {
          a.gt++; f.vx = 0;
          const foe = g.fighters[a.foe];
          if (foe.state === 'held') { // held in front, then floated up over his head in the tractor glow
            const k = Math.min(1, Math.max(0, (a.gt - 6) / 12));
            foe.x = f.x + f.facing * 80 * (1 - k); foe.y = f.y - 170 * k; foe.vx = foe.vy = 0;
          }
          if (a.gt === 22) {
            if (foe.state === 'held') setState(foe, 'hitstun');
            f.facing = -f.facing; // turns to throw over his shoulder
            applyHit(g, f, foe, { dmg: 12, base: 9.5, growth: 13, angle: 40, hitstop: 10, heavy: true, key: 'probegrab' }, f.facing, foe.x, foe.y - 60);
            f.facing = -f.facing;
          }
          if (a.gt >= 36) return 'end';
        } else if (a.t > 19) { f.vx *= 0.75; if (a.t >= 36) return 'end'; }
      },
      gravity(a) { return !a.grab; },
    },
    recover: recovery('tractorlift', 'Tractor Beam Lift', { lift: 18.5, decay: 0.3, liftEnd: 28, hitEnd: 18, sfx: 'laserCharge', drift: 2,
      box: f => frontBox(f, -40, -220, 110, 130), props: { dmg: 7, base: 6.5, growth: 7, angle: 80, hitstop: 5 } }),
    super: { // UFO ABDUCTION — his saucer flies over the opponent and beams them up
      id: 'abduction', name: 'UFO ABDUCTION', total: 56, startup: 16,
      tick(g, f, a) {
        if (a.t === 2) emit(g, 'sfx', { name: 'laserCharge', who: f.idx });
        if (a.t === 16) {
          const foe = other(g, f);
          const e = { kind: 'ufo', owner: f.idx, dir: f.facing, t: 0, life: 80, x: f.x + f.facing * 200, y: f.y - 420, beam: false };
          e.update = (g, e) => {
            const target = other(g, g.fighters[e.owner]);
            if (!target.dead) e.x += (target.x - e.x) * 0.12;
            e.beam = e.t >= 18 && e.t < 70;
            const box = { x: e.x - 70, y: e.y + 20, w: 140, h: 440 };
            if (e.beam && e.t % 9 === 0 && e.t < 63) entityHit(g, e, box, { dmg: 3, base: 3, growth: 1, angle: 90, hitstop: 3, key: 'ufo' + e.t, isSuper: true });
            if (e.t === 66) entityHit(g, e, box, { dmg: 11, base: 10, growth: 13, angle: 88, hitstop: 12, heavy: true, key: 'ufoEnd', isSuper: true });
          };
          g.entities.push(e);
        }
      },
    },
    max: { // MAX: COSMIC TELEKINESIS — a huge psychic wave, Lulu rides it for the finisher
      id: 'telekinesis', name: 'MAX: COSMIC TELEKINESIS', total: 70, startup: 16,
      tick(g, f, a) {
        if (a.t === 2) emit(g, 'sfx', { name: 'laserCharge', who: f.idx });
        if (a.t === 16) {
          emit(g, 'shake', { amount: 10 });
          beam(g, f, { kind: 'tkwave', life: 46, len: 700, hgt: 170, yOff: -120, xOff: 50, every: 5,
            props: { dmg: 2, base: 2.4, growth: 0.4, angle: 12, hitstop: 2, key: 'tkwave', isSuper: true },
            finalProps: { dmg: 12, base: 11, growth: 14, angle: 40, hitstop: 14, heavy: true, key: 'tkEnd', isSuper: true } });
        }
      },
    },
    frames: (px => ({
      [px + 'p1']: ['punch', 0, 1], [px + 'p2']: ['punch', 0, 2], [px + 'p3']: ['combo', 4, 5], [px + 'up']: ['combo', 4, 5], [px + 'ap']: ['punch', 4, 4],
      [px + 'k1']: ['kick', 0, 1], [px + 'k2']: ['kick', 2, 3], [px + 'sweep']: ['kick', 4, 5], [px + 'ak']: ['kick', 2, 3], [px + 'stomp']: ['kick', 4, 5],
      raygun: (a, f) => a.t >= 24 ? restPose(f) : ['special', a.t >= 12 && a.t < 16 ? 1 : 0],
      probegrab: a => ['probe', !a.grab ? (a.t <= 7 ? 0 : 1) : a.gt <= 6 ? 2 : a.gt <= 20 ? 3 : a.gt <= 28 ? 4 : 5], tractorlift: specialPose(3),
      abduction: specialPose(4), telekinesis: specialPose(5),
    }))('by_'),
    victoryCaption: t => t < 70 ? 'Lulu purring on his shoulder…' : 'Earthlings. So weak.',
  };

  // ================================================================== MAYYOUE "THE LEGEND"
  // 1.92 m of Canadian legend: a cursed charging punch, a rising cursed tackle, curse pillars and a cursed beatdown.
  const mayyoue = {
    stats: { name: 'MAYYOUE', title: 'THE LEGEND', accent: '#a64dff', runSpeed: 8.0, groundAccel: 1.8, airSpeed: 7.0, airAccel: 0.95, jump: 17.8, djump: 15.6,
      size: 1.1, knockback: 0.9 },
    normals: buildNormals('my_', {
      p1: 'Legend Jab', p2: 'Moose Hook', p3: 'Timber Uppercut', k1: 'Snowboot Kick', k2: 'Rockies Roundhouse', up: 'Northern Uppercut',
      sweep: 'Ice Rink Sweep', ap: 'Blizzard Chop', ak: 'Avalanche Kick', stomp: 'Glacier Stomp', dair: 'Icefall', pound: 'Permafrost Pound',
      nsig: 'Maple Launcher', ssig: 'Hockey Check', dsig: 'Slapshot Sweep',
    }, { spd: 1, dmg: 1, reach: 6 }),
    heavy: { // BUSTER HYENA — winds up, charges forward with a cursed straight punch that explodes on contact
      id: 'busterhyena', name: 'Buster Hyena', total: 46, startup: 14,
      tick(g, f, a) {
        if (a.t === 2) emit(g, 'sfx', { name: 'laserCharge', who: f.idx });
        if (a.t >= 14 && a.t <= 26) {
          f.vx = f.facing * 17;
          if (!a.boom) queueHit(g, f, frontBox(f, 0, -165, 120, 120), { dmg: 7, base: 5, growth: 4, angle: 30, hitstop: 6, key: 'hyena' });
          const foe = other(g, f);
          if (!a.boom && !foe.dead && Math.abs(foe.x - f.x) < 150 && Math.abs(foe.y - f.y) < 140) a.boom = a.t + 3;
        }
        if (a.t === 27 && !a.boom) a.boom = 27;
        if (a.boom && a.t === a.boom) { // the cursed explosion
          f.vx *= 0.2; emit(g, 'shake', { amount: 12 }); emit(g, 'sfx', { name: 'hitHeavy', who: f.idx });
          const e = { kind: 'curseburst', owner: f.idx, dir: f.facing, t: 0, life: 22, x: f.x + f.facing * 110, y: f.y - 110 };
          e.update = (g, e) => { if (e.t === 1) entityHit(g, e, { x: e.x - 85, y: e.y - 85, w: 170, h: 170 }, { dmg: 9, base: 9, growth: 12, angle: 38, hitstop: 11, heavy: true, key: 'hyenaBoom' }); };
          g.entities.push(e);
        }
        if (a.t > 27) f.vx *= 0.8;
      },
    },
    light: { // RISING CURSE — a spinning, cursed shoulder tackle that rockets upward (anti-air)
      id: 'risingcurse', name: 'Rising Curse', total: 44, startup: 5,
      tick(g, f, a) {
        if (a.t === 1) { emit(g, 'sfx', { name: 'whoosh', who: f.idx }); f.vx = f.facing * 4; }
        if (a.t >= 5 && a.t <= 20) { f.vy = -15 + (a.t - 5) * 0.55; f.vx = f.facing * 5; }
        if (a.t >= 5 && a.t <= 17 && (a.t - 5) % 4 === 0)
          queueHit(g, f, frontBox(f, -40, -210, 130, 200), { dmg: 2, base: 3, growth: 1, angle: 80, hitstop: 3, key: 'rcurse' + a.t, multi: true });
        if (a.t === 20) queueHit(g, f, frontBox(f, -40, -220, 130, 200), { dmg: 5, base: 8, growth: 10, angle: 70, hitstop: 9, heavy: true, key: 'rcurseEnd' });
      },
    },
    recover: recovery('mapleuppercut', 'Maple Uppercut', { lift: 18.5, decay: 0.3, liftEnd: 28, hitEnd: 18, sfx: 'whoosh', drift: 2,
      box: f => frontBox(f, -30, -230, 110, 140), props: { dmg: 7, base: 7, growth: 7, angle: 80, hitstop: 5 } }),
    super: { // CURSE QUAKE — slams both fists into the ground: three cursed pillars erupt forward
      id: 'cursequake', name: 'CURSE QUAKE', total: 66, startup: 20,
      tick(g, f, a) {
        if (a.t === 2) emit(g, 'sfx', { name: 'laserCharge', who: f.idx });
        if (a.t === 20) {
          emit(g, 'sfx', { name: 'hitHeavy', who: f.idx }); emit(g, 'shake', { amount: 16 });
          queueHit(g, f, frontBox(f, -20, -150, 160, 155), { dmg: 12, base: 8, growth: 9, angle: 70, hitstop: 10, heavy: true, key: 'quake', isSuper: true });
          [0, 1, 2].forEach(k => {
            const e = { kind: 'cursepillar', owner: f.idx, dir: f.facing, t: -k * 7, life: 30, x: f.x + f.facing * (170 + k * 140), y: f.y, k };
            e.update = (g, e) => { if (e.t === 2) entityHit(g, e, { x: e.x - 45, y: e.y - 230, w: 90, h: 230 },
              k === 2 ? { dmg: 9, base: 10, growth: 13, angle: 84, hitstop: 11, heavy: true, key: 'pillar2', isSuper: true }
                : { dmg: 6, base: 5, growth: 3, angle: 86, hitstop: 6, key: 'pillar' + k, isSuper: true }); };
            g.entities.push(e);
          });
        }
      },
    },
    max: { // MAX: DOMAIN EXPANSION — hand seal, a cursed purple dome swallows the arena and slashes everything inside
      id: 'cursedomain', name: 'MAX: DOMAIN EXPANSION', total: 108, startup: 30,
      tick(g, f, a) {
        f.vx *= 0.6; f.invuln = Math.max(f.invuln, 2);
        if (a.t === 2) emit(g, 'sfx', { name: 'laserCharge', who: f.idx });
        if (a.t === 30) {
          emit(g, 'domain', { x: f.x, y: f.y }); emit(g, 'shake', { amount: 18 });
          const e = { kind: 'cursedomain', owner: f.idx, t: 0, life: 78, x: f.x, y: f.y, dir: f.facing, n: 0 };
          e.update = (g, e) => {
            const box = { x: e.x - 520, y: e.y - 520, w: 1040, h: 540 };
            if (e.t >= 14 && e.t <= 56 && e.t % 6 === 2) { // rapid curse slashes
              e.n++; e.slash = e.t;
              entityHit(g, e, box, { dmg: 2, base: 1.5, growth: 0, angle: 80, hitstop: 3, key: 'dslash' + e.n, isSuper: true });
            }
            if (e.t === 64) { // the final giant cross slash
              e.slash = e.t; e.big = true; emit(g, 'shake', { amount: 22 });
              entityHit(g, e, box, { dmg: 13, base: 12, growth: 14, angle: 45, hitstop: 16, heavy: true, key: 'dslashF', isSuper: true });
            }
          };
          g.entities.push(e);
        }
      },
    },
    frames: (px => ({
      [px + 'p1']: ['punch', 0, 1], [px + 'p2']: ['punch', 0, 3], [px + 'p3']: ['combo', 4, 5], [px + 'up']: ['combo', 4, 5], [px + 'ap']: ['punch', 4, 4],
      [px + 'k1']: ['kick', 0, 1], [px + 'k2']: ['kick', 2, 3], [px + 'sweep']: ['kick', 4, 5], [px + 'ak']: ['kick', 2, 3], [px + 'stomp']: ['kick', 4, 5],
      busterhyena: a => a.t < 14 ? ['special', 0] : a.t <= 30 ? ['special', 1] : ['punch', 0],
      // Use the new raised-fist poses for the
      // uppercut through lift-off, the multi-hit climb and the finisher.
      risingcurse: (a, f) => {
        if (a.t < 5) return ['combo', 4];
        if (a.t < 10) return ['punch', 5];
        if (a.t <= 23) return ['special', 3];
        if (f.grounded) return a.t < 34 ? ['jump', 5, ['hurt', 3]] : ['idle', 0];
        return restPose(f);
      },
      mapleuppercut: specialPose(3),
      cursequake: a => a.t < 14 ? ['special', 5] : ['special', 4],
      cursedomain: a => ['domain', a.t < 12 ? 0 : a.t < 24 ? 1 : a.t < 34 ? 2 : a.t < 44 ? 3 : a.t < 96 ? ((a.t >> 2) % 3 === 0 ? 3 : 4) : 5],
    }))('my_'),
    victoryCaption: t => t < 70 ? 'Standing tall over the Rockies…' : 'Legends never die. Sorry, eh.',
  };

  const DEFS = { abdo, zoubir, rikky, kalimiro, rouge, masteri, bishop, razzor, jokafi, hsina, buoya, mayyoue, eshiro };
  for (const id in DEFS) RB.registerFighter(id, DEFS[id]);
  RB.ROSTER = ['ramo', 'abdo', 'zoubir', 'rikky', 'kalimiro', 'rouge', 'masteri', 'bishop', 'razzor', 'jokafi', 'hsina', 'buoya', 'mayyoue', 'eshiro'];
  RB.ROSTER_DEFS = DEFS;
  if (root.RIG && root.RIG.MOVEFRAMES) for (const id in DEFS) root.RIG.MOVEFRAMES[id] = DEFS[id].frames;

  // Lulu: Buoya's fluffy white cat with green eyes (pose: sit | run | leap)
  function drawLulu(ctx, x, y, dir, pose, t) {
    const fr = pose === 'sit' ? ((t >> 6) & 1) : pose === 'run' ? 2 + ((t >> 2) & 1) : pose === 'leap' ? 4 : 5;
    const IMG = typeof ASSETS !== 'undefined' && ASSETS.img && ASSETS.img('fx/lulu_' + fr);
    if (IMG && IMG.width && fxArt(ctx, 'lulu_' + fr, x, y, IMG.width * 0.27, { dir, cy: 1 })) return;
    ctx.save(); ctx.translate(x, y); ctx.scale(dir, 1);
    const bob = pose === 'run' ? Math.abs(Math.sin(t * 0.6)) * 6 : 0, tilt = pose === 'leap' ? -0.35 : 0;
    ctx.translate(0, -bob); ctx.rotate(tilt);
    ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.fillStyle = '#fbfaf6';
    ctx.beginPath(); ctx.moveTo(-26, -22); ctx.quadraticCurveTo(-62, -40 - Math.sin(t * 0.15) * 10, -50, -70); ctx.lineWidth = 16; ctx.strokeStyle = INK; ctx.stroke();
    ctx.lineWidth = 11; ctx.strokeStyle = '#fbfaf6'; ctx.stroke(); ctx.lineWidth = 3; ctx.strokeStyle = INK;
    if (pose === 'sit') { ctx.beginPath(); ctx.ellipse(-4, -26, 26, 27, 0, 0, TAU); ctx.fill(); ctx.stroke(); }
    else { ctx.beginPath(); ctx.ellipse(-2, -24, 36, 18, 0, 0, TAU); ctx.fill(); ctx.stroke(); }
    const hx = pose === 'sit' ? 10 : 30, hy = pose === 'sit' ? -58 : -38;
    ctx.beginPath(); ctx.moveTo(hx - 15, hy - 8); ctx.lineTo(hx - 12, hy - 28); ctx.lineTo(hx - 2, hy - 14); ctx.lineTo(hx + 8, hy - 28); ctx.lineTo(hx + 14, hy - 8); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(hx, hy, 17, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#5fd35a'; ctx.beginPath(); ctx.arc(hx - 5, hy - 2, 3.6, 0, TAU); ctx.arc(hx + 7, hy - 2, 3.6, 0, TAU); ctx.fill();
    ctx.fillStyle = '#f2a2b0'; ctx.beginPath(); ctx.arc(hx + 2, hy + 5, 2.2, 0, TAU); ctx.fill();
    ctx.restore();
  }
  // ------------------------------------------------------------------ effect drawings (world space)
  function glowLine(ctx, x1, y1, x2, y2, w, core, glow) {
    ctx.lineCap = 'round';
    ctx.strokeStyle = glow; ctx.lineWidth = w * 2.4; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    ctx.strokeStyle = core; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  }
  function drawTigerShape(ctx, s, t, alpha) {
    // spectral tiger mid-pounce, facing right
    ctx.save(); ctx.globalAlpha = alpha; ctx.scale(s, s);
    ctx.shadowColor = '#ffb347'; ctx.shadowBlur = 22;
    ctx.fillStyle = 'rgba(255,150,40,0.85)'; ctx.strokeStyle = '#3a1606'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(0, 0, 62, 26, -0.08, 0, TAU); ctx.fill(); ctx.stroke();                     // body
    ctx.beginPath(); ctx.ellipse(62, -10, 26, 22, 0, 0, TAU); ctx.fill(); ctx.stroke();                      // head
    ctx.beginPath(); ctx.moveTo(48, -26); ctx.lineTo(54, -40); ctx.lineTo(62, -28); ctx.moveTo(70, -30); ctx.lineTo(78, -42); ctx.lineTo(82, -26); ctx.fill(); ctx.stroke(); // ears
    ctx.shadowBlur = 0; ctx.strokeStyle = '#2a0f04'; ctx.lineWidth = 5;
    for (let i = -3; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * 16, -24); ctx.quadraticCurveTo(i * 16 + 6, -8, i * 16 - 2, 8); ctx.stroke(); } // stripes
    ctx.fillStyle = '#fff4c8'; ctx.beginPath(); ctx.ellipse(76, -2, 11, 8, 0, 0, TAU); ctx.fill();            // muzzle
    ctx.fillStyle = '#ffef5a'; ctx.beginPath(); ctx.arc(70, -16, 3.5, 0, TAU); ctx.fill();                    // eye
    ctx.fillStyle = 'rgba(255,150,40,0.85)'; ctx.strokeStyle = '#3a1606'; ctx.lineWidth = 3;
    const k = Math.sin(t * 0.5) * 6;
    [[40, 18, 1], [52, 16, -1], [-44, 18, 1], [-56, 14, -1]].forEach(([x, y, d]) => { ctx.beginPath(); ctx.ellipse(x + 18 + d * k, y + 6, 18, 8, 0.3, 0, TAU); ctx.fill(); ctx.stroke(); }); // legs stretched
    ctx.beginPath(); ctx.moveTo(-60, -4); ctx.quadraticCurveTo(-96, -30 + k, -110, -8); ctx.lineWidth = 9; ctx.strokeStyle = 'rgba(255,150,40,0.85)'; ctx.stroke(); // tail
    ctx.restore();
  }
  function drawCard(ctx, e) {
    const w = e.big ? 74 : 30, h = e.big ? 100 : 42;
    ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(e.rot); if (e.scale) ctx.scale(e.scale, e.scale);
    ctx.fillStyle = '#fffdf6'; ctx.strokeStyle = INK; ctx.lineWidth = e.big ? 4 : 2.5;
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-w / 2, -h / 2, w, h, 5) : ctx.rect(-w / 2, -h / 2, w, h); ctx.fill(); ctx.stroke();
    const red = (e.suit || 0) % 2 === 0, glyph = ['♥', '♠', '♦', '♣', 'A'][(e.suit || 0) % 5];
    ctx.fillStyle = red ? '#d8283c' : '#1d1220'; ctx.font = `${e.big ? 46 : 20}px serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(glyph, 0, 2);
    if (e.big) { ctx.font = '18px serif'; ctx.fillText('A', -w / 2 + 12, -h / 2 + 14); }
    ctx.restore();
    if (!e.big) { ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(e.x - e.vx * 2, e.y - e.vy * 2); ctx.stroke(); }
  }
  function drawDish(ctx, e) {
    if (fxArt(ctx, e.kind === 'pot' ? 'pot' : 'dish', e.x, e.y, e.kind === 'pot' ? 92 : 60, { rot: e.rot })) return;
    ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(e.rot);
    if (e.kind === 'pot') {
      ctx.fillStyle = '#4a4f5a'; ctx.strokeStyle = INK; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.rect(-32, -18, 64, 40); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#e8743b'; ctx.beginPath(); ctx.ellipse(0, -18, 32, 8, 0, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#4a4f5a'; ctx.fillRect(-44, -10, 12, 6); ctx.fillRect(32, -10, 12, 6);
    } else {
      ctx.fillStyle = '#f5efe6'; ctx.strokeStyle = INK; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(0, 0, 24, 9, 0, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = ['#e0a33a', '#c0392b', '#7cb342'][Math.abs(Math.round(e.x)) % 3]; ctx.beginPath(); ctx.ellipse(0, -4, 13, 6, 0, 0, TAU); ctx.fill();
    }
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) { const ox = e.x - 10 + i * 10; ctx.beginPath(); ctx.moveTo(ox, e.y - 20); ctx.quadraticCurveTo(ox + 6, e.y - 32, ox, e.y - 44); ctx.stroke(); } // steam
  }
  function drawBall(ctx, x, y, r, rot) { // basketball: orange with black seams
    if (fxArt(ctx, 'ball', x, y, r * 2.15, { rot: rot || 0 })) return;
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0);
    ctx.fillStyle = '#e8762b'; ctx.strokeStyle = INK; ctx.lineWidth = Math.max(2, r * 0.14);
    ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.lineWidth = Math.max(1.5, r * 0.09);
    ctx.beginPath(); ctx.moveTo(-r, 0); ctx.lineTo(r, 0); ctx.moveTo(0, -r); ctx.lineTo(0, r); ctx.stroke();
    ctx.beginPath(); ctx.arc(-r * 1.25, 0, r * 0.85, -0.8, 0.8); ctx.stroke(); ctx.beginPath(); ctx.arc(r * 1.25, 0, r * 0.85, Math.PI - 0.8, Math.PI + 0.8); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.beginPath(); ctx.arc(-r * 0.35, -r * 0.4, r * 0.3, 0, TAU); ctx.fill();
    ctx.restore();
  }
  // painted FX art (assets/fx/<name>.png); returns false when the picture isn't there so the vector drawing is used
  const ASSETS_OK = name => { const A = typeof ASSETS !== 'undefined' && ASSETS.img && ASSETS.img('fx/' + name); return !!(A && A.width); };
  function fxArt(ctx, name, x, y, w, o) {
    const A = typeof ASSETS !== 'undefined' && ASSETS.img && ASSETS.img('fx/' + name);
    if (!A || !A.width) return false;
    o = o || {}; const h = w * A.height / A.width;
    ctx.save(); ctx.translate(x, y); if (o.dir) ctx.scale(o.dir, 1); if (o.rot) ctx.rotate(o.rot);
    if (o.alpha !== undefined) ctx.globalAlpha *= o.alpha;
    ctx.drawImage(A, -w * (o.cx === undefined ? 0.5 : o.cx), -h * (o.cy === undefined ? 0.5 : o.cy), w, h);
    ctx.restore(); return true;
  }
  const DRAW = {
    tiger(ctx, e) { const fade = e.t > e.life - 8 ? (e.life - e.t) / 8 : 1;
      if (fxArt(ctx, 'tiger', e.x, e.y + Math.sin(e.t * 0.5) * 3, 300, { dir: e.dir, alpha: 0.95 * fade })) return;
      ctx.save(); ctx.translate(e.x, e.y); ctx.scale(e.dir, 1); drawTigerShape(ctx, 1.05, e.t, 0.92 * fade); ctx.restore(); },
    kiball(ctx, e) { // blue-white ki ball with a short trail (big: the Kame-HAHA)
      const p = (1 + Math.sin(e.t * 0.8) * 0.12) * (e.big ? 3 : 1) * (e.boom ? 1.4 : 1);
      // painted energy-ball art (ball is ~63% of the image width, its centre at 62% across; the tail trails behind)
      const R = (e.gold ? 40 : 26) * p, k = e.boom ? Math.max(0, 1 - (e.t - (e.life - 8)) / 8) : 1;
      if (fxArt(ctx, e.gold ? 'kiball_gold' : 'kiball_blue', e.x, e.y, 2 * R / 0.63, { dir: e.dir, cx: 0.62, cy: 0.5, alpha: k })) return;
      glowLine(ctx, e.x - e.dir * 60, e.y, e.x, e.y, 20, 'rgba(220,245,255,0.7)', 'rgba(60,160,255,0.35)');
      ctx.save(); ctx.shadowColor = '#3aa0ff'; ctx.shadowBlur = 30;
      if (e.gold) { ctx.shadowColor = '#ffb000'; ctx.fillStyle = 'rgba(255,200,60,0.9)'; ctx.beginPath(); ctx.arc(e.x, e.y, 40 * p, 0, TAU); ctx.fill(); }
      else { ctx.fillStyle = 'rgba(90,180,255,0.85)'; ctx.beginPath(); ctx.arc(e.x, e.y, 26 * p, 0, TAU); ctx.fill(); }
      ctx.fillStyle = '#f2fbff'; ctx.beginPath(); ctx.arc(e.x, e.y, 14 * p, 0, TAU); ctx.fill(); ctx.restore();
    },
    kiwave(ctx, e) { // big blue energy wave
      const k = Math.min(1, e.t / 3) * (e.t > e.life - 5 ? (e.life - e.t) / 5 : 1), x2 = e.x + e.dir * e.len;
      const w = 62 * k + Math.sin(e.t * 1.5) * 6;
      glowLine(ctx, e.x, e.y, x2, e.y, w, 'rgba(235,250,255,0.95)', 'rgba(50,150,255,0.55)');
      ctx.save(); ctx.shadowColor = '#3aa0ff'; ctx.shadowBlur = 40; ctx.fillStyle = 'rgba(120,200,255,0.95)';
      ctx.beginPath(); ctx.arc(e.x + e.dir * 20, e.y, w * 0.45 + 8, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.arc(x2, e.y, w * 1.1 + 12, 0, TAU); ctx.fill(); ctx.restore();
    },
    ssjburst(ctx, e) { // golden shockwave ring
      const k = e.t / e.life; ctx.save(); ctx.globalAlpha = 1 - k; ctx.strokeStyle = '#ffd84a'; ctx.lineWidth = 18 * (1 - k) + 4;
      ctx.shadowColor = '#ffb000'; ctx.shadowBlur = 30; ctx.beginPath(); ctx.ellipse(e.x, e.y, 60 + k * 200, 50 + k * 150, 0, 0, TAU); ctx.stroke(); ctx.restore();
    },
    laser(ctx, e) {
      const k = Math.min(1, e.t / 3) * (e.t > e.life - 4 ? (e.life - e.t) / 4 : 1), x2 = e.x + e.dir * e.len;
      const w = (e.big ? 54 : 9) * k + Math.sin(e.t * 1.7) * (e.big ? 6 : 1.5);
      if (e.big) glowLine(ctx, e.x, e.y, x2, e.y, w, 'rgba(255,245,235,0.95)', 'rgba(255,40,40,0.45)');
      else { glowLine(ctx, e.x, e.y - 7, x2, e.y - 7, w, 'rgba(255,240,240,0.95)', 'rgba(255,30,30,0.55)'); glowLine(ctx, e.x + e.dir * 8, e.y + 5, x2, e.y + 5, w * 0.8, 'rgba(255,240,240,0.95)', 'rgba(255,30,30,0.55)'); }
      ctx.fillStyle = 'rgba(255,80,60,0.9)'; ctx.beginPath(); ctx.arc(x2, e.y, w * 1.2 + 6, 0, TAU); ctx.fill();
    },
    scream(ctx, e) { // toxic sonic scream: rings + chat words flying down the beam
      const k = Math.min(1, e.t / 3) * (e.t > e.life - 5 ? (e.life - e.t) / 5 : 1);
      ctx.save(); ctx.globalAlpha = k;
      for (let i = 0; i < 7; i++) { const d = ((e.t * 22 + i * e.len / 7) % e.len), r = 20 + d / e.len * e.hgt * 0.6;
        ctx.strokeStyle = i % 2 ? 'rgba(160,255,80,0.8)' : 'rgba(255,90,200,0.7)'; ctx.lineWidth = 6; ctx.beginPath(); ctx.ellipse(e.x + e.dir * d, e.y, r * 0.35, r, 0, 0, TAU); ctx.stroke(); }
      const words = ['GG EZ', 'L', 'NOOB', 'RATIO', 'SKILL ISSUE'];
      ctx.font = '30px "Bangers", Impact, sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.fillStyle = '#b6ff5a';
      for (let i = 0; i < 4; i++) { const d = ((e.t * 16 + i * 150) % e.len), w = words[(i + Math.floor(e.t / 12)) % words.length];
        ctx.strokeText(w, e.x + e.dir * d, e.y - 40 + (i % 2) * 80); ctx.fillText(w, e.x + e.dir * d, e.y - 40 + (i % 2) * 80); }
      ctx.restore();
    },
    raybolt(ctx, e) { // green alien laser bolt
      glowLine(ctx, e.x - e.dir * 34, e.y, e.x + e.dir * 26, e.y, 9, '#eaffc8', 'rgba(120,255,60,0.45)');
    },
    lulu(ctx, e) { drawLulu(ctx, e.x, e.y, e.dir, e.hit ? 'pounce' : e.leap ? 'leap' : 'run', e.t); },
    ufo(ctx, e) { // flying saucer with a green tractor beam
      if (e.beam) { const k = 0.35 + 0.15 * Math.sin(e.t * 0.5); ctx.fillStyle = `rgba(140,255,80,${k})`;
        ctx.beginPath(); ctx.moveTo(e.x - 30, e.y + 18); ctx.lineTo(e.x + 30, e.y + 18); ctx.lineTo(e.x + 90, e.y + 460); ctx.lineTo(e.x - 90, e.y + 460); ctx.fill(); }
      if (fxArt(ctx, 'ufo', e.x, e.y + Math.sin(e.t * 0.2) * 5, 200)) return;
      ctx.save(); ctx.translate(e.x, e.y + Math.sin(e.t * 0.2) * 5);
      ctx.fillStyle = 'rgba(160,230,255,0.85)'; ctx.strokeStyle = INK; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(0, -12, 34, 26, 0, Math.PI, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#8a93a6'; ctx.beginPath(); ctx.ellipse(0, 4, 90, 22, 0, 0, TAU); ctx.fill(); ctx.stroke();
      for (let i = 0; i < 6; i++) { ctx.fillStyle = (i + (e.t >> 3)) % 2 ? '#9dff3a' : '#fff59a'; ctx.beginPath(); ctx.arc(-62 + i * 25, 6, 5, 0, TAU); ctx.fill(); }
      ctx.restore();
    },
    tkwave(ctx, e) { // psychic green wave with Lulu riding it
      const k = Math.min(1, e.t / 3) * (e.t > e.life - 5 ? (e.life - e.t) / 5 : 1);
      ctx.save(); ctx.globalAlpha = k;
      for (let i = 0; i < 6; i++) { const d = ((e.t * 20 + i * e.len / 6) % e.len), r = 24 + d / e.len * e.hgt * 0.55;
        ctx.strokeStyle = i % 2 ? 'rgba(157,255,58,0.85)' : 'rgba(120,220,255,0.7)'; ctx.lineWidth = 7; ctx.beginPath(); ctx.ellipse(e.x + e.dir * d, e.y, r * 0.3, r, 0, 0, TAU); ctx.stroke(); }
      drawLulu(ctx, e.x + e.dir * Math.min(e.len - 60, e.t * 18), e.y + 30 + Math.sin(e.t * 0.4) * 14, e.dir, 'leap', e.t);
      ctx.restore();
    },
    curseburst(ctx, e) { // cursed purple explosion
      const k = e.t / e.life, r = 40 + k * 110;
      ctx.save(); ctx.globalAlpha = 1 - k;
      ctx.fillStyle = 'rgba(60,0,90,0.55)'; ctx.beginPath(); ctx.arc(e.x, e.y, r, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#c77dff'; ctx.lineWidth = 10 * (1 - k) + 2; ctx.beginPath(); ctx.arc(e.x, e.y, r, 0, TAU); ctx.stroke();
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + e.t * 0.1; glowLine(ctx, e.x + Math.cos(a) * r * 0.4, e.y + Math.sin(a) * r * 0.4, e.x + Math.cos(a) * r * 1.1, e.y + Math.sin(a) * r * 1.1, 4, '#f3d9ff', 'rgba(166,77,255,0.5)'); }
      ctx.restore();
    },
    cursepillar(ctx, e) { // column of cursed purple flame erupting from the ground
      if (e.t < 0) { ctx.fillStyle = 'rgba(166,77,255,0.5)'; ctx.beginPath(); ctx.ellipse(e.x, e.y, 46, 10, 0, 0, TAU); ctx.fill(); return; }
      const k = Math.min(1, e.t / 5), fade = e.t > e.life - 10 ? (e.life - e.t) / 10 : 1, h = 240 * k;
      ctx.save(); ctx.globalAlpha = fade;
      const gr = ctx.createLinearGradient(0, e.y, 0, e.y - h); gr.addColorStop(0, 'rgba(70,0,110,0.9)'); gr.addColorStop(0.6, 'rgba(166,77,255,0.75)'); gr.addColorStop(1, 'rgba(240,200,255,0)');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(e.x - 46, e.y);
      for (let i = 0; i <= 6; i++) ctx.lineTo(e.x - 46 + i * 15.3 + Math.sin(e.t * 0.7 + i) * 6, e.y - h * (i % 2 ? 1 : 0.8));
      ctx.lineTo(e.x + 46, e.y); ctx.fill();
      ctx.restore();
    },
    controller(ctx, e) { // game controller with a trailing cable
      ctx.strokeStyle = '#222'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(e.x, e.y);
      ctx.quadraticCurveTo(e.x - e.vx * 3, e.y + 20, e.x - e.vx * 6, e.y - e.vy * 4); ctx.stroke();
      if (fxArt(ctx, 'controller', e.x, e.y, 64, { rot: e.rot })) return;
      ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(e.rot);
      ctx.fillStyle = '#2a2a34'; ctx.strokeStyle = INK; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-26, -10); ctx.quadraticCurveTo(0, -18, 26, -10); ctx.quadraticCurveTo(34, 14, 22, 16); ctx.quadraticCurveTo(10, 6, 0, 6);
      ctx.quadraticCurveTo(-10, 6, -22, 16); ctx.quadraticCurveTo(-34, 14, -26, -10); ctx.fill(); ctx.stroke();
      [['#4caf50', 12, -6], ['#f44336', 18, 0], ['#2196f3', 6, 0], ['#ffeb3b', 12, 5]].forEach(([c, x, y]) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y - 2, 2.6, 0, TAU); ctx.fill(); });
      ctx.fillStyle = '#888'; ctx.fillRect(-18, -6, 10, 3); ctx.fillRect(-14.5, -9.5, 3, 10);
      ctx.restore();
    },
    keycap(ctx, e) { // flying RGB keyboard key
      ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(e.rot);
      ctx.fillStyle = `hsl(${(e.hue + e.t * 8) % 360},90%,60%)`; ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.fillRect(-11, -11, 22, 22); ctx.strokeRect(-11, -11, 22, 22);
      ctx.fillStyle = INK; ctx.font = '13px "Bangers", Impact, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(e.key || 'W', 0, 1);
      ctx.restore();
    },
    card: drawCard, dish: drawDish, pot: drawDish,
    ball(ctx, e) { drawBall(ctx, e.x, e.y, e.r || 18, e.rot); ctx.strokeStyle = 'rgba(255,190,90,0.4)'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(e.x - e.vx * 2.5, e.y - e.vy * 2.5); ctx.stroke(); },
    bottle(ctx, e) { // generic brown beer bottle with a plain label (no brand)
      if (fxArt(ctx, 'bottle', e.x, e.y, 84, { rot: e.rot })) return;
      ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(e.rot);
      ctx.fillStyle = '#7a4a1c'; ctx.strokeStyle = INK; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-11, -8, 22, 30, 5) : ctx.rect(-11, -8, 22, 30); ctx.fill(); ctx.stroke();
      ctx.fillRect(-5, -24, 10, 18); ctx.strokeRect(-5, -24, 10, 18);
      ctx.fillStyle = '#f3e6c8'; ctx.fillRect(-10, 2, 20, 11);
      ctx.restore();
    },
    vapeball(ctx, e) { // dense lavender smoke ball with a wispy trail
      const wob = Math.sin(e.t * 0.3);
      if (fxArt(ctx, 'vapeball', e.x - (e.vx || 0) * 2.4, e.y + 4, 46, { alpha: 0.4, rot: e.t * 0.08 })) { fxArt(ctx, 'vapeball', e.x, e.y, 84 + wob * 4, { rot: e.t * 0.12 * Math.sign(e.vx || 1) }); }
      else if (ASSETS_OK('smoke')) { fxArt(ctx, 'smoke', e.x - (e.vx || 0) * 2.2, e.y, 60, { alpha: 0.45, rot: e.t * 0.05 }); fxArt(ctx, 'smoke', e.x, e.y, 78 + wob * 4, { alpha: 0.95, rot: -e.t * 0.04 }); }
      else for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + e.t * 0.1; ctx.fillStyle = 'rgba(190,175,225,0.75)'; ctx.beginPath(); ctx.arc(e.x + Math.cos(a) * 14, e.y + Math.sin(a) * 12, 18, 0, TAU); ctx.fill(); }
    },
    cloudroll(ctx, e) { // MAX: a rolling wall of smoke
      const fade = e.t > e.life - 12 ? (e.life - e.t) / 12 : 1;
      if (fxArt(ctx, 'vapewave', e.x - e.dir * 20, e.y - 60, 460 + 16 * Math.sin(e.t * 0.3), { dir: e.dir, alpha: fade, rot: 0.06 * Math.sin(e.t * 0.25) })) return;
      for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + e.rot, r = 68;
        if (ASSETS_OK('smoke')) fxArt(ctx, 'smoke', e.x + Math.cos(a) * r, e.y + Math.sin(a) * r, 240, { alpha: 0.85 * fade, rot: a });
        else { ctx.fillStyle = `rgba(185,170,225,${0.6 * fade})`; ctx.beginPath(); ctx.arc(e.x + Math.cos(a) * r, e.y + Math.sin(a) * r, 92, 0, TAU); ctx.fill(); } }
    },
    smoke(ctx, e) {
      const k = Math.min(1, e.t / 10), fade = e.t > e.life - 15 ? (e.life - e.t) / 15 : 1;
      if (ASSETS_OK('smoke')) { for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + e.t * 0.015, r = (i ? 70 : 0) * k;
        fxArt(ctx, 'smoke', e.x + Math.cos(a) * r, e.y + Math.sin(a) * r * 0.6, (i ? 170 : 220) * k * (1 + 0.06 * Math.sin(e.t * 0.08 + i)), { alpha: 0.82 * fade, rot: a * 0.3 }); } return; }
      for (let i = 0; i < 9; i++) {
        const a = i / 9 * TAU + e.t * 0.02, r = 70 * k + (i % 3) * 18;
        ctx.fillStyle = `rgba(${170 + (i % 3) * 20},${170 + (i % 3) * 20},${175 + (i % 3) * 20},${0.55 * fade})`;
        ctx.beginPath(); ctx.arc(e.x + Math.cos(a) * r, e.y + Math.sin(a) * r * 0.7, (55 + (i % 4) * 10) * k, 0, TAU); ctx.fill();
      }
    },
    keg(ctx, e) {
      if (fxArt(ctx, 'keg', e.x, e.y, 112, { rot: e.rot })) return;
      ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(e.rot);
      ctx.fillStyle = '#9a6a3c'; ctx.strokeStyle = INK; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(0, 0, 44, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#4a4f5a'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(0, 0, 32, 0, TAU); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, 14, 0, TAU); ctx.stroke();
      ctx.restore();
    },
    honkwave(ctx, e) {
      const a = 1 - e.t / e.life;
      for (let i = 0; i < 3; i++) { ctx.strokeStyle = `rgba(190,170,255,${a * (1 - i * 0.25)})`; ctx.lineWidth = 7 - i * 2; ctx.beginPath(); ctx.arc(e.x - e.dir * i * 16, e.y, 26 + i * 14, e.dir > 0 ? -0.9 : Math.PI - 0.9, e.dir > 0 ? 0.9 : Math.PI + 0.9); ctx.stroke(); }
    },
    bubble(ctx, e) {
      if (fxArt(ctx, 'speech', e.x, e.y + 4, 86, { dir: e.dir })) { ctx.fillStyle = INK; ctx.font = '18px "Bangers", Impact, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(e.word || 'BLA', e.x, e.y - 1); return; }
      ctx.save(); ctx.translate(e.x, e.y);
      ctx.fillStyle = '#ffffff'; ctx.strokeStyle = INK; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(0, 0, 34, 22, 0, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-e.dir * 18, 16); ctx.lineTo(-e.dir * 30, 30); ctx.lineTo(-e.dir * 6, 20); ctx.fill(); ctx.stroke();
      ctx.fillStyle = INK; ctx.font = '18px "Bangers", Impact, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(e.word || 'BLA', 0, 1);
      ctx.restore();
    },
    car(ctx, e) { // cartoon hatchback with speed lines
      ctx.save(); ctx.translate(e.x, e.y); ctx.scale(e.dir, 1);
      ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 5; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-130 - i * 10, -30 - i * 18); ctx.lineTo(-200 - i * 30, -30 - i * 18); ctx.stroke(); }
      if (fxArt(ctx, 'car', 0, 6 + (e.t % 6 < 3 ? -1 : 0), 300, { cy: 1 })) { ctx.restore(); return; }
      ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 5; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-130 - i * 10, -30 - i * 18); ctx.lineTo(-200 - i * 30, -30 - i * 18); ctx.stroke(); }
      ctx.fillStyle = '#5b4bd6'; ctx.strokeStyle = INK; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(-115, -20); ctx.lineTo(-110, -60); ctx.lineTo(-60, -62); ctx.lineTo(-30, -105); ctx.lineTo(55, -105); ctx.lineTo(90, -62); ctx.lineTo(115, -55); ctx.lineTo(118, -20); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#bfe6ff'; ctx.beginPath(); ctx.moveTo(-20, -66); ctx.lineTo(-2, -96); ctx.lineTo(40, -96); ctx.lineTo(62, -66); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffe680'; ctx.fillRect(100, -52, 14, 10);
      [[-70, -18], [70, -18]].forEach(([x, y]) => { ctx.fillStyle = '#1d1220'; ctx.beginPath(); ctx.arc(x, y, 22, 0, TAU); ctx.fill(); ctx.fillStyle = '#9aa3ad'; ctx.beginPath(); ctx.arc(x, y, 9, 0, TAU); ctx.fill(); });
      ctx.restore();
    },
    disco(ctx, e) { // MAX: disco ball drops over Masteri, coloured spotlights sweep, the floor flashes on every beat
      const fade = e.t > e.life - 12 ? (e.life - e.t) / 12 : 1, drop = Math.min(1, e.t / 12);
      const bx = e.x, by = e.y - 520 + 200 * drop, swing = Math.sin(e.t * 0.12) * 0.12;
      const cols = ['255,80,200', '120,220,255', '255,215,90', '170,110,255'];
      ctx.save(); ctx.globalAlpha = fade;
      for (let i = 0; i < 4; i++) { // spotlight beams from the ball to the floor
        const a = Math.sin(e.t * 0.09 + i * 1.7) * 0.9, fx = bx + Math.sin(a) * 420;
        ctx.fillStyle = `rgba(${cols[i]},0.16)`; ctx.beginPath(); ctx.moveTo(bx, by + 40); ctx.lineTo(fx - 70, e.y); ctx.lineTo(fx + 70, e.y); ctx.closePath(); ctx.fill();
        ctx.fillStyle = `rgba(${cols[i]},0.35)`; ctx.beginPath(); ctx.ellipse(fx, e.y, 75, 14, 0, 0, TAU); ctx.fill();
      }
      if (e.t >= 14 && e.t <= 66 && e.t % 10 < 3) { ctx.strokeStyle = `rgba(${cols[(e.t / 10 | 0) % 4]},0.7)`; ctx.lineWidth = 6; ctx.beginPath(); ctx.ellipse(e.x, e.y, 420, 40, 0, 0, TAU); ctx.stroke(); } // beat pulse
      ctx.strokeStyle = '#3a3040'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(bx, by - 400); ctx.lineTo(bx, by - 60); ctx.stroke();
      const img = typeof ASSETS !== 'undefined' && ASSETS.img('fx/discoball');
      ctx.translate(bx, by); ctx.rotate(swing);
      if (img) ctx.drawImage(img, -80, -120, 160, 240);
      else { ctx.fillStyle = '#c9a8ff'; ctx.beginPath(); ctx.arc(0, 40, 70, 0, TAU); ctx.fill(); }
      ctx.restore();
    },
    cursedomainBack(ctx, e) { // MAX: the full purple cursed dome, behind the fighters
      const grow = Math.min(1, e.t / 10), fade = e.t > 68 ? Math.max(0, (78 - e.t) / 10) : 1;
      const rise = 1 - Math.pow(1 - grow, 3); // the cursed shrine rises out of the ground behind him
      ctx.save(); ctx.beginPath(); ctx.rect(e.x - 600, e.y - 1200, 1200, 1210); ctx.clip();
      fxArt(ctx, 'shrine', e.x - e.dir * 60, e.y + 10 + (1 - rise) * 520, 520, { cy: 1, alpha: fade });
      ctx.restore();
    },
    cursedomain(ctx, e) { // slash marks on top of everyone
      if (e.slash != null && e.t - e.slash < 6) { // slashes flash across the dome
        const k = 1 - (e.t - e.slash) / 6, big = e.big && e.t - e.slash < 6;
        ctx.save(); ctx.lineCap = 'round';
        const lines = big ? 2 : 4;
        for (let i = 0; i < lines; i++) {
          const r = Math.sin((e.slash + 1) * 12.9898 + i * 78.233) * 43758.5453, u = r - Math.floor(r);
          const cx = e.x + (u - 0.5) * 440, cy = e.y - 80 - ((u * 7) % 1) * 180, ang = (i % 2 ? 0.7 : -0.7) + (u - 0.5) * 0.6, L = big ? 520 : 160;
          const dx = Math.cos(ang) * L / 2, dy = Math.sin(ang) * L / 2;
          for (const [w, c] of [[big ? 40 : 18, 'rgba(170,40,255,' + 0.6 * k + ')'], [big ? 14 : 6, 'rgba(255,230,255,' + k + ')']]) {
            ctx.strokeStyle = c; ctx.lineWidth = w * k; ctx.beginPath(); ctx.moveTo(cx - dx, cy - dy); ctx.lineTo(cx + dx, cy + dy); ctx.stroke();
          }
        }
        ctx.restore();
      }
    },
    firespirit(ctx, e) { // MAX: the giant flaming ghost
      const grow = Math.min(1, e.t / 10), fade = e.t > 30 ? Math.max(0, 1 - (e.t - 30) / 10) : 1;
      if (fxArt(ctx, 'firespirit', e.x, e.y, 600 * grow * (e.t > 30 ? 1 + (e.t - 30) * 0.08 : 1), { dir: e.dir, alpha: fade, rot: Math.sin(e.t * 0.15) * 0.08 })) return;
      ctx.fillStyle = `rgba(110,220,255,${0.7 * fade})`; ctx.beginPath(); ctx.arc(e.x, e.y, 240 * grow, 0, TAU); ctx.fill();
    },
    lolwave(ctx, e) {
      const a = e.t > e.life - 8 ? (e.life - e.t) / 8 : 1, wob = Math.sin(e.t * 0.6) * 6;
      ctx.save(); ctx.globalAlpha = 0.9 * a; ctx.translate(e.x, e.y + wob);
      if (fxArt(ctx, 'lol', 0, 0, 300, { rot: Math.sin(e.t * 0.2) * 0.05 })) { ctx.fillStyle = '#fff'; ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.font = '84px "Bangers", Impact, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.strokeText('LOL', 0, 4); ctx.fillText('LOL', 0, 4); ctx.restore(); return; }
      ctx.fillStyle = 'rgba(155,123,255,0.85)'; ctx.strokeStyle = INK; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.ellipse(0, 0, 130, 95, 0, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.font = '84px "Bangers", Impact, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('LOL', 0, 4);
      ctx.restore();
    },
    brick(ctx, e) {
      if (fxArt(ctx, 'brick', e.x, e.y, 46, { rot: e.rot })) return;
      ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(e.rot);
      ctx.fillStyle = '#b5532f'; ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.fillRect(-17, -10, 34, 20); ctx.strokeRect(-17, -10, 34, 20);
      ctx.strokeStyle = 'rgba(255,220,190,0.6)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-17, 0); ctx.lineTo(17, 0); ctx.stroke();
      ctx.restore();
    },
    dumbbell(ctx, e) { // hex dumbbell
      if (fxArt(ctx, 'dumbbell', e.x, e.y, 70, { rot: e.rot })) return;
      ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(e.rot);
      ctx.fillStyle = '#9aa0a8'; ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.fillRect(-16, -4, 32, 8); ctx.strokeRect(-16, -4, 32, 8);
      [-1, 1].forEach(s => { ctx.fillStyle = '#2b2b33'; ctx.beginPath();
        for (let i = 0; i < 6; i++) { const an = i * TAU / 6; ctx.lineTo(s * 24 + Math.cos(an) * 12, Math.sin(an) * 16); }
        ctx.closePath(); ctx.fill(); ctx.stroke(); });
      ctx.restore();
    },
    ghostorb(ctx, e) { // glowing ghost orb with a little skull face
      if (ASSETS_OK('ghostorb')) { for (let i = 1; i <= 3; i++) { ctx.fillStyle = `rgba(127,216,255,${0.3 - i * 0.08})`; ctx.beginPath(); ctx.arc(e.x - e.dir * i * 14, e.y + Math.sin(e.t * 0.3 + i) * 4, 22 - i * 4, 0, TAU); ctx.fill(); }
        fxArt(ctx, 'ghostorb', e.x, e.y - 8, 58); return; }
      ctx.save(); ctx.translate(e.x, e.y); ctx.shadowColor = '#7fd8ff'; ctx.shadowBlur = 26;
      for (let i = 1; i <= 4; i++) { ctx.fillStyle = `rgba(127,216,255,${0.3 - i * 0.06})`; ctx.beginPath(); ctx.arc(-e.dir * i * 12, Math.sin(e.t * 0.3 + i) * 4, 24 - i * 3, 0, TAU); ctx.fill(); }
      ctx.fillStyle = 'rgba(200,240,255,0.95)'; ctx.beginPath(); ctx.arc(0, 0, 24, 0, TAU); ctx.fill(); ctx.shadowBlur = 0;
      ctx.fillStyle = '#1b3a52'; ctx.beginPath(); ctx.arc(-8, -4, 5, 0, TAU); ctx.arc(8, -4, 5, 0, TAU); ctx.fill(); ctx.fillRect(-6, 8, 12, 4);
      ctx.restore();
    },
    spirit(ctx, e) { // little cartoon ghost
      if (ASSETS_OK('spirit')) { const fade0 = e.t < 6 ? e.t / 6 : 1; fxArt(ctx, 'spirit', e.x, e.y, e.k === 4 ? 96 : 64, { dir: e.dir || 1, alpha: 0.92 * fade0 }); return; }
      const big = e.k === 4, s = big ? 1.5 : 1, fade = e.t < 6 ? e.t / 6 : 1;
      ctx.save(); ctx.translate(e.x, e.y); ctx.scale(s * (e.dir || 1), s); ctx.globalAlpha = 0.9 * fade; ctx.shadowColor = '#7fd8ff'; ctx.shadowBlur = 18;
      ctx.fillStyle = '#e8f8ff'; ctx.beginPath(); ctx.arc(0, -6, 22, Math.PI, 0);
      const w = Math.sin(e.t * 0.5) * 3; ctx.lineTo(22, 18); for (let i = 0; i < 4; i++) ctx.quadraticCurveTo(16 - i * 11, 26 + (i % 2 ? w : -w), 11 - i * 11, 18); ctx.closePath(); ctx.fill();
      ctx.shadowBlur = 0; ctx.fillStyle = '#1b3a52'; ctx.beginPath(); ctx.ellipse(-2, -10, 3.5, 5, 0, 0, TAU); ctx.ellipse(10, -10, 3.5, 5, 0, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.ellipse(5, 3, 5, 4, 0, 0, TAU); ctx.fill();
      ctx.restore();
    },
    plate(ctx, e) { // spinning weight plate
      if (fxArt(ctx, 'plate', e.x, e.y, e.big ? 232 : 128, { rot: e.rot })) return;
      const r = e.big ? 110 : 60;
      ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(e.rot);
      ctx.fillStyle = '#26262e'; ctx.strokeStyle = INK; ctx.lineWidth = e.big ? 5 : 3; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#55555f'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, r * 0.72, 0, TAU); ctx.stroke();
      ctx.fillStyle = '#b8bcc4'; ctx.beginPath(); ctx.arc(0, 0, r * 0.18, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#d8d8e0'; ctx.font = `${e.big ? 26 : 14}px "Bangers", Impact, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(e.big ? '45' : '20', 0, -r * 0.45);
      ctx.restore();
    },
    wreckball(ctx, e) {
      const fade = e.t > e.life - 10 ? (e.life - e.t) / 10 : 1;
      ctx.save(); ctx.globalAlpha = fade;
      // crane jib across the top
      ctx.strokeStyle = '#e0a21c'; ctx.lineWidth = 14; ctx.beginPath(); ctx.moveTo(e.px - e.dir * 420, e.py - 30); ctx.lineTo(e.px + e.dir * 60, e.py); ctx.stroke();
      ctx.strokeStyle = '#2a1c12'; ctx.lineWidth = 3; ctx.stroke();
      for (let i = 0; i < 8; i++) { const x = e.px - e.dir * (i * 55); ctx.beginPath(); ctx.moveTo(x, e.py - 30 + i * 3.7); ctx.lineTo(x - e.dir * 27, e.py - 34 + i * 3.7); ctx.stroke(); }
      // chain
      const n = 16;
      for (let i = 0; i < n; i++) { const u = i / n, x = e.px + (e.x - e.px) * u, y = e.py + (e.y - e.py) * u;
        ctx.save(); ctx.translate(x, y); ctx.rotate(-e.ang + (i % 2 ? Math.PI / 2 : 0)); ctx.strokeStyle = '#3b3b44'; ctx.lineWidth = 5; ctx.strokeRect(-6, -14, 12, 28); ctx.restore(); }
      // motion smear
      ctx.globalAlpha = fade * 0.25; ctx.fillStyle = '#6b6b78';
      for (let k = 1; k <= 3; k++) { const th = e.ang - e.dir * 0.07 * k; ctx.beginPath(); ctx.arc(e.px + Math.sin(th) * e.L, e.py + Math.cos(th) * e.L, 70, 0, Math.PI * 2); ctx.fill(); }
      ctx.globalAlpha = fade;
      // the ball
      const gr = ctx.createRadialGradient(e.x - 22, e.y - 22, 8, e.x, e.y, 74); gr.addColorStop(0, '#8d8d99'); gr.addColorStop(0.6, '#3d3d46'); gr.addColorStop(1, '#1a1a20');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(e.x, e.y, 72, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#120c10'; ctx.lineWidth = 6; ctx.stroke();
      ctx.fillStyle = '#e0a21c'; ctx.fillRect(e.x - 14, e.y - 86, 28, 20); ctx.strokeRect(e.x - 14, e.y - 86, 28, 20);
      ctx.restore();
    },
    wall(ctx, e) {
      const rise = Math.min(1, e.t / 4), fade = e.t > e.life - 12 ? (e.life - e.t) / 12 : 1, h = 230 * rise;
      ctx.save(); ctx.globalAlpha = fade;
      if (ASSETS_OK('wall')) { ctx.beginPath(); ctx.rect(e.x - 90, e.y - h - 20, 180, h + 22); ctx.clip(); fxArt(ctx, 'wall', e.x, e.y + 2, 128, { cy: 1 }); ctx.restore(); return; }
      for (let row = 0; row * 26 < h; row++) for (let c = 0; c < 4; c++) {
        const x = e.x - 55 + c * 28 + (row % 2 ? 14 : 0) - (row % 2 ? 14 : 0) * (c === 3 ? 1 : 0), y = e.y - 26 - row * 26;
        ctx.fillStyle = (row + c) % 3 ? '#b5532f' : '#a2462a'; ctx.fillRect(x, y, 27, 25); ctx.strokeStyle = '#e6c8a8'; ctx.lineWidth = 2; ctx.strokeRect(x, y, 27, 25);
      }
      ctx.restore();
    },
    plane(ctx, e) { // vintage biplane, cartoon
      ctx.save(); ctx.translate(e.x, e.y); ctx.scale(e.dir, 1);
      if (fxArt(ctx, 'plane', 0, Math.sin(e.t * 0.15) * 8, 480, { rot: Math.sin(e.t * 0.1) * 0.04 })) { ctx.restore(); return; }
      ctx.fillStyle = '#6b8e3d'; ctx.strokeStyle = INK; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.ellipse(0, 0, 90, 20, 0, 0, TAU); ctx.fill(); ctx.stroke();               // body
      ctx.fillRect(-40, -46, 90, 12); ctx.strokeRect(-40, -46, 90, 12); ctx.fillRect(-40, 18, 90, 12); ctx.strokeRect(-40, 18, 90, 12); // wings
      ctx.beginPath(); ctx.moveTo(-30, -34); ctx.lineTo(-30, 18); ctx.moveTo(40, -34); ctx.lineTo(40, 18); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-85, -6); ctx.lineTo(-110, -36); ctx.lineTo(-95, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); // tail
      ctx.fillStyle = '#ddd'; ctx.globalAlpha = 0.7; ctx.beginPath(); ctx.ellipse(96, 0, 6, 34 * Math.abs(Math.sin(e.t * 1.3)) + 4, 0, 0, TAU); ctx.fill(); // propeller
      ctx.restore();
    },
    hay(ctx, e) {
      if (fxArt(ctx, 'hay', e.x, e.y, (e.w || 70) * 1.2, { rot: e.rot })) return;
      ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(e.rot);
      ctx.fillStyle = '#e8c55a'; ctx.strokeStyle = '#7a5a1a'; ctx.lineWidth = 3; ctx.fillRect(-32, -24, 64, 48); ctx.strokeRect(-32, -24, 64, 48);
      ctx.strokeStyle = '#9a7a2a'; ctx.lineWidth = 2; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(-30, i * 9); ctx.lineTo(30, i * 9 + 3); ctx.stroke(); }
      ctx.strokeStyle = '#6b3a1a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-12, -24); ctx.lineTo(-12, 24); ctx.moveTo(12, -24); ctx.lineTo(12, 24); ctx.stroke();
      ctx.restore();
    },
    megaball(ctx, e) {
      if (e.boom) { const k = (e.t - e.boom) / 16, a = 1 - k; // flaming blast
        ctx.fillStyle = `rgba(255,150,40,${0.75 * a})`; ctx.beginPath(); ctx.arc(e.x, e.y - 40, 50 + k * 140, 0, TAU); ctx.fill();
        ctx.strokeStyle = `rgba(255,240,180,${a})`; ctx.lineWidth = 10; ctx.beginPath(); ctx.arc(e.x, e.y - 40, 30 + k * 170, 0, TAU); ctx.stroke(); return; }
      for (let i = 1; i <= 6; i++) { ctx.fillStyle = `rgba(255,${120 + i * 15},40,${0.5 - i * 0.07})`; ctx.beginPath(); ctx.arc(e.x - e.vx * i * 2.2, e.y - e.vy * i * 2.2, 34 - i * 3, 0, TAU); ctx.fill(); } // fire trail
      ctx.save(); ctx.shadowColor = '#ff8a1a'; ctx.shadowBlur = 30; drawBall(ctx, e.x, e.y, 34, e.rot); ctx.restore();
    },
    shockwave(ctx, e) {
      const k = e.t / e.life, a = 1 - k;
      if (e.art && fxArt(ctx, e.art, e.x, e.y + 4, 320 + 100 * Math.min(1, e.t / 8), { dir: e.dir, cx: 0.7, cy: 1, alpha: Math.min(1, a * 1.6) })) return; // AI-drawn rock wave
      if (e.big) { ctx.strokeStyle = `rgba(255,90,90,${a})`; ctx.lineWidth = 12; ctx.beginPath(); ctx.ellipse(e.x, e.y, 60 + k * 260, 16 + k * 40, 0, 0, TAU); ctx.stroke(); return; }
      ctx.fillStyle = `rgba(255,120,110,${0.8 * a})`; ctx.strokeStyle = `rgba(60,10,20,${a})`; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(e.x - 40, e.y); ctx.quadraticCurveTo(e.x + e.dir * 10, e.y - 95 * (1 - k * 0.4), e.x + 40 * e.dir, e.y); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(80,40,30,0.8)'; for (let i = 0; i < 4; i++) ctx.fillRect(e.x - 30 + i * 16, e.y - 10 - (i % 2) * 14, 7, 6);
    },
  };
  // on-body effects while a move is active
  const OVERLAY = {
    abdo(ctx, f, g) {
      const a = f.atk; if (!a) return;
      const eyeX = f.x + f.facing * 18, eyeY = f.y - 150;
      if ((a.move.id === 'laser' && a.t < 20) || (a.move.id === 'eyeoftiger' && a.t < 20)) {
        const k = a.t / 20;
        ctx.fillStyle = `rgba(255,40,40,${0.5 + 0.5 * k})`; ctx.shadowColor = '#ff2020'; ctx.shadowBlur = 20 * k;
        [[-8, 0], [8, 0]].forEach(([dx]) => { ctx.beginPath(); ctx.arc(eyeX + dx * f.facing, eyeY, 3 + k * 6, 0, TAU); ctx.fill(); });
        ctx.shadowBlur = 0;
      }
      if (a.move.id === 'tigerrush' || a.move.id === 'pounce' && a.t < 16) {
        ctx.save(); ctx.globalAlpha = 0.35 + 0.2 * Math.sin(g.frame * 0.6); ctx.strokeStyle = '#ff9a2a'; ctx.lineWidth = 8;
        for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(f.x, f.y - 90, 60 + i * 14 + (g.frame * 3 + i * 10) % 20, 0, TAU); ctx.stroke(); }
        ctx.restore();
      }
    },
    zoubir(ctx, f, g) {
      const a = f.atk; if (!a) return;
      if (a.move.id === 'triceps' && a.t < 22) {
        const k = Math.min(1, a.t / 14);
        // giant spectral flexed arms: shoulder → bulging upper arm → elbow → fist up
        ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.shadowColor = '#ff3b55'; ctx.shadowBlur = 24;
        [-1, 1].forEach(sd => {
          const sx = f.x + sd * 24, sy = f.y - 150, ex = f.x + sd * (95 + 30 * k), ey = f.y - 160 - 10 * k, hx = f.x + sd * (70 + 18 * k), hy = f.y - 230 - 30 * k;
          for (const [w, c] of [[44 + 16 * k, 'rgba(255,60,85,0.32)'], [26 + 10 * k, 'rgba(255,120,130,0.45)'], [5, 'rgba(255,235,235,0.9)']]) {
            ctx.strokeStyle = c; ctx.lineWidth = w;
            ctx.beginPath(); ctx.moveTo(sx, sy); ctx.quadraticCurveTo((sx + ex) / 2, sy + 34 * k, ex, ey); ctx.quadraticCurveTo(ex + sd * 14, (ey + hy) / 2, hx, hy); ctx.stroke();
          }
          ctx.fillStyle = 'rgba(255,200,205,0.85)'; ctx.beginPath(); ctx.arc(hx, hy, 14 + 6 * k, 0, TAU); ctx.fill(); // fist
        });
        ctx.restore();
      }
      if (a.move.id === 'cardtornado' && a.t < 30) {
        for (let i = 0; i < 6; i++) { const ang = g.frame * 0.4 + i * TAU / 6; drawCard(ctx, { x: f.x + Math.cos(ang) * 60, y: f.y - 90 + Math.sin(ang) * 22 - i * 8, rot: ang, suit: i, vx: 0, vy: 0 }); }
      }
    },
    rikky(ctx, f, g) {
      const a = f.atk; if (!a) return;
      const noseX = f.x + f.facing * 34, noseY = f.y - 140;
      if ((a.move.id === 'noseram' && a.t < a.move.startup) || (a.move.id === 'bigsniff' && a.t < 26)) {
        const k = a.move.id === 'noseram' ? a.t / a.move.startup : 1;
        ctx.fillStyle = `rgba(255,170,140,${0.35 + 0.4 * k})`; ctx.beginPath(); ctx.arc(noseX, noseY, 10 + 12 * k, 0, TAU); ctx.fill();
      }
      if (a.move.id === 'bigsniff' && a.t < 26) { // air streaming into the nose
        ctx.strokeStyle = 'rgba(220,240,255,0.7)'; ctx.lineWidth = 3;
        for (let i = 0; i < 8; i++) { const d = 60 + ((g.frame * 9 + i * 47) % 360); ctx.beginPath(); ctx.moveTo(noseX + f.facing * d, noseY + Math.sin(i * 2.3) * 60); ctx.lineTo(noseX + f.facing * (d - 34), noseY + Math.sin(i * 2.3) * 60 * 0.8); ctx.stroke(); }
      }
    },
    rouge() {}, // his sprite sheet already draws the vape and the smoke
    masteri(ctx, f, g) {
      if (f.atk && f.atk.move.id === 'whisky' && f.atk.t <= 22 && !(typeof ASSETS !== 'undefined' && (ASSETS.frames('masteri') || {}).whisky)) { // fallback only: the sheet draws the bottle // whisky bottle held by the neck and swung like a baseball bat
        const t = f.atk.t, k = t < 11 ? t / 11 : Math.min(1, (t - 11) / 4);
        const ang = t < 11 ? -1.6 - 1.1 * k : -2.7 + 2.9 * k; // wind back over the shoulder, then a flat swing through the front
        const hx = f.x + f.facing * (10 + 22 * Math.cos(ang)), hy = f.y - 130 + 22 * Math.sin(ang);
        ctx.save(); ctx.translate(hx, hy); ctx.scale(f.facing, 1); ctx.rotate(ang + Math.PI / 2);
        const bot = typeof ASSETS !== 'undefined' && ASSETS.img('fx/whisky');
        if (bot) { ctx.save(); ctx.scale(1, -1); ctx.drawImage(bot, -38, -6, 76, 102); ctx.restore(); } // upside down: cap in his fist, body outward
        else { ctx.fillStyle = '#b8661c'; ctx.strokeStyle = '#2a1408'; ctx.lineWidth = 3; ctx.beginPath(); ctx.rect(-16, -95, 32, 88); ctx.fill(); ctx.stroke(); }
        if (t >= 11 && t <= 15) { ctx.strokeStyle = 'rgba(255,230,180,0.5)'; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(0, -95); ctx.lineTo(-30, -60); ctx.stroke(); } // swing streak
        ctx.restore();
      }
      if (f.atk && (f.atk.move.id === 'yap' || f.atk.move.id === 'nightclub' && false)) { // mouth running
        const k = (g.frame % 8) < 4; ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.font = '22px "Bangers", Impact, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(k ? 'bla bla' : 'BLA BLA', f.x + f.facing * 50, f.y - 205);
      }
    },
    bishop() {}, // his sprite sheet draws the brick, sledgehammer and pitchfork
    eshiro(ctx, f, g) {
      const a = f.atk;
      if (a && (a.move.id === 'kiblast' || a.move.id === 'kamehaha') && a.t < a.move.startup) { // ki gathering in his hands
        const k = a.t / a.move.startup, x = f.x - f.facing * 20, y = f.y - 110;
        ctx.save(); ctx.shadowColor = '#3aa0ff'; ctx.shadowBlur = 25; ctx.fillStyle = `rgba(140,210,255,${0.5 + 0.5 * k})`;
        ctx.beginPath(); ctx.arc(x, y, 6 + k * (a.move.id === 'kamehaha' ? 26 : 14), 0, TAU); ctx.fill(); ctx.restore();
      }
      const on = f.powerUp > 0 || (a && a.move.id === 'ssj' && a.t >= 12);
      if (!on || f.dead) return;
      // small golden sparks rising around him while powered up (normal blending: no colour wash over him or the map)
      const fl = g.frame, sc = f.stats.size || 1;
      ctx.save(); ctx.fillStyle = '#ffd84a';
      for (let i = 0; i < 6; i++) { const t = (fl * 3 + i * 41) % 90; ctx.globalAlpha = 1 - t / 90; ctx.fillRect(f.x + Math.sin(i * 2.3 + fl * 0.1) * 70 * sc, f.y - t * 2.6 * sc, 3, 10); }
      ctx.restore();
      if (f.powerUp > 0) { // time left bar over his head
        ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(f.x - 40, f.y - 268 * sc, 80, 7);
        ctx.fillStyle = '#ffd84a'; ctx.fillRect(f.x - 40, f.y - 268 * sc, 80 * f.powerUp / 300, 7);
      }
    },
    razzor() {}, // sheet draws the dumbbell, barbell and plates in his hands
    buoya() {}, // (Lulu the cat removed)
    mayyoue(ctx, f, g) { // cursed purple aura on his fists while charging and tackling
      const a = f.atk; if (!a) return;
      const id = a.move.id;
      if (id !== 'cursedomain' && id !== 'cursequake') return;
      const fx = f.x + f.facing * 40, fy = f.y - 130;
      for (let i = 0; i < 5; i++) { const ang = g.frame * 0.3 + i * 1.26, r = 22 + (i % 2) * 10;
        ctx.fillStyle = i % 2 ? 'rgba(166,77,255,0.55)' : 'rgba(60,0,90,0.5)'; ctx.beginPath(); ctx.arc(fx + Math.cos(ang) * r, fy + Math.sin(ang) * r, 14, 0, TAU); ctx.fill(); }
    },
    hsina() {}, // sheet draws the controller, pillow, keyboard and headset
    jokafi(ctx, f, g) { // see-through while phasing
      if (f.atk && f.atk.move.id === 'phasedash' && f.atk.t >= 6 && f.atk.t <= 20) { ctx.fillStyle = 'rgba(127,216,255,0.25)'; ctx.beginPath(); ctx.ellipse(f.x, f.y - 90, 60, 100, 0, 0, TAU); ctx.fill(); }
    },
    kalimiro(ctx, f, g) {
      const a = f.atk, handX = f.x + f.facing * 34, handY = f.y - 95;
      if (!a) { // dribbling while idle or running on the ground
        if (f.grounded && (f.state === 'idle' || f.state === 'run') && g.phase === 'play') {
          const ph = (g.frame % 24) / 24, by = f.y - 8 - Math.abs(Math.sin(ph * Math.PI)) * 70;
          drawBall(ctx, f.x + f.facing * 36, by, 13, g.frame * 0.2);
        }
        return;
      }
      // the sprite sheet already holds the ball for his specials; only the MAX gets an extra fiery glow while charging
      if (a.move.id === 'buzzer' && a.t < 24) {
        const k = a.t / 24; ctx.save(); ctx.globalAlpha = 0.35 + 0.4 * k; ctx.fillStyle = '#ff8a1a'; ctx.shadowColor = '#ff8a1a'; ctx.shadowBlur = 30;
        ctx.beginPath(); ctx.arc(f.x + f.facing * 20, f.y - 30, 30 + 20 * k, 0, TAU); ctx.fill(); ctx.restore();
      }
    },
  };
  root.ROSTER_DRAW = DRAW;
  root.ROSTER_OVERLAY = OVERLAY;
  // drawn BEHIND the fighter sprite (trails, auras)
  root.ROSTER_UNDER = {
    hsina(ctx, f, g) { // rage trail streaming off his back while he charges, at the height of his lowered body
      const a = f.atk; if (!a || a.move.id !== 'ragedash' || a.t <= 8 || a.t > 42) return;
      const k = Math.min(1, (a.t - 8) / 5), fade = a.t > 36 ? (42 - a.t) / 6 : 1;
      const h = a.t <= 22 ? 0.62 : 0.5;                                    // sprint frame, then the near-horizontal charge
      fxArt(ctx, 'ragetrail', f.x + f.facing * 40, f.y - 190 * h, 360 * k * (0.9 + 0.1 * Math.sin(a.t)), { dir: f.facing, cx: 0.97, cy: 0.55, alpha: fade });
    },
  };
})(typeof window !== 'undefined' ? window : globalThis);
