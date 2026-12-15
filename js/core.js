/* Ragebait Arena — core simulation.
 * Pure logic, no DOM: runs in the browser and in Node (tests/sim-test.js).
 * Fixed step: 60 updates per second. Units: pixels and frames. +y is down.
 */
(function (root) {
  'use strict';

  // ---------------------------------------------------------------- stage
  // Every landing surface here is the single source of truth: the renderer
  // draws the terrace ledge and the awning tops exactly on these lines.
  const STAGE = {
    floor: { x1: -560, x2: 560, y: 0, bottom: 460 },
    platforms: [
      { id: 'awningL', x1: -440, x2: -190, y: -175 },
      { id: 'awningR', x1: 170, x2: 430, y: -295 },
    ],
    blast: { left: -1240, right: 1240, top: -980, bottom: 720 },
    spawns: [{ x: -300, y: 0 }, { x: 300, y: 0 }, { x: -140, y: 0 }, { x: 140, y: 0 }, { x: -450, y: 0 }, { x: 450, y: 0 }, { x: -40, y: 0 }, { x: 40, y: 0 }],
    respawn: [{ x: -110, y: -430 }, { x: 110, y: -430 }, { x: -260, y: -430 }, { x: 260, y: -430 }, { x: -380, y: -430 }, { x: 380, y: -430 }, { x: -30, y: -470 }, { x: 30, y: -470 }],
    teaTable: { x: 470, y: 0 },
    big: false,
  };
  // The arena: classic 1v1 terrace, or the BIG terrace used by 2v2 and battle royale.
  const ARENAS = {
    small: {
      floor: { x1: -560, x2: 560, y: 0, bottom: 460 },
      platforms: [{ id: 'awningL', x1: -440, x2: -190, y: -175 }, { id: 'awningR', x1: 170, x2: 430, y: -295 }],
      blast: { left: -1240, right: 1240, top: -980, bottom: 720 },
      spawns: STAGE.spawns.slice(), respawn: STAGE.respawn.slice(), teaTable: { x: 470, y: 0 },
    },
    big: {
      floor: { x1: -1040, x2: 1040, y: 0, bottom: 460 },
      platforms: [
        { id: 'awningL', x1: -440, x2: -190, y: -175 }, { id: 'awningR', x1: 170, x2: 430, y: -295 },
        { id: 'ledgeL', x1: -900, x2: -660, y: -230 }, { id: 'ledgeR', x1: 660, x2: 900, y: -230 },
        { id: 'roof', x1: -140, x2: 140, y: -450 },
      ],
      blast: { left: -1780, right: 1780, top: -1180, bottom: 760 },
      spawns: [-720, 720, -240, 240, -940, 940, -480, 480].map(x => ({ x, y: 0 })),
      respawn: [-260, 260, -620, 620, -820, 820, -60, 60].map(x => ({ x, y: -470 })),
      teaTable: { x: 960, y: 0 },
    },
  };
  // Extra maps. grounds = solid blocks (walk on top, cling to the sides); platforms = one-way ledges.
  // small maps: 2-4 fighters (1v1, 2v2) · big maps: 4-8 fighters (royale)
  const sp = (xs, y) => xs.map(x => ({ x, y }));
  const MAPS = {
    tanger: { size: 'small', // two stone pillars with a gap in the middle
      grounds: [{ x1: -540, x2: -95, y: 0, bottom: 460 }, { x1: 95, x2: 540, y: 0, bottom: 460 }],
      platforms: [{ id: 'p0', x1: -135, x2: 135, y: -215 }, { id: 'p1', x1: -440, x2: -240, y: -340 }, { id: 'p2', x1: 240, x2: 440, y: -340 }],
      blast: { left: -1240, right: 1240, top: -1000, bottom: 720 },
      spawns: sp([-320, 320, -180, 180, -460, 460, -250, 250], 0), respawn: sp([-110, 110, -300, 300, -40, 40, -200, 200], -470) },
    meknes: { size: 'small', // one long imperial wall, three stepped ledges
      grounds: [{ x1: -600, x2: 600, y: 0, bottom: 460 }],
      platforms: [{ id: 'p0', x1: -450, x2: -220, y: -190 }, { id: 'p1', x1: -115, x2: 115, y: -340 }, { id: 'p2', x1: 220, x2: 450, y: -190 }],
      blast: { left: -1260, right: 1260, top: -1000, bottom: 720 },
      spawns: sp([-300, 300, -140, 140, -450, 450, -40, 40], 0), respawn: sp([-110, 110, -260, 260, -380, 380, -30, 30], -470) },
    ifrane: { size: 'small', // floating snowy island with two little side islands
      grounds: [{ x1: -430, x2: 430, y: 0, bottom: 300 }, { x1: -820, x2: -590, y: 90, bottom: 175 }, { x1: 590, x2: 820, y: 90, bottom: 175 }],
      platforms: [{ id: 'p0', x1: -150, x2: 150, y: -250 }],
      blast: { left: -1420, right: 1420, top: -1000, bottom: 720 },
      spawns: sp([-260, 260, -120, 120, -380, 380, -40, 40], 0), respawn: sp([-110, 110, -260, 260, -330, 330, -30, 30], -470) },
    chaouen: { size: 'big', // two long blue terraces with a gap, stacked balconies
      grounds: [{ x1: -1000, x2: -120, y: 0, bottom: 460 }, { x1: 120, x2: 1000, y: 0, bottom: 460 }],
      platforms: [{ id: 'p0', x1: -150, x2: 150, y: -220 }, { id: 'p1', x1: -780, x2: -540, y: -230 }, { id: 'p2', x1: 540, x2: 780, y: -230 },
        { id: 'p3', x1: -440, x2: -200, y: -430 }, { id: 'p4', x1: 200, x2: 440, y: -430 }],
      blast: { left: -1780, right: 1780, top: -1180, bottom: 760 },
      spawns: sp([-720, 720, -300, 300, -900, 900, -500, 500], 0), respawn: sp([-260, 260, -620, 620, -820, 820, -60, 60], -480) },
    fes: { size: 'big', // one huge medina wall, five ledges
      grounds: [{ x1: -1040, x2: 1040, y: 0, bottom: 460 }],
      platforms: [{ id: 'p0', x1: -880, x2: -640, y: -200 }, { id: 'p1', x1: 640, x2: 880, y: -200 }, { id: 'p2', x1: -440, x2: -200, y: -310 },
        { id: 'p3', x1: 200, x2: 440, y: -310 }, { id: 'p4', x1: -125, x2: 125, y: -490 }],
      blast: { left: -1780, right: 1780, top: -1180, bottom: 760 },
      spawns: sp([-720, 720, -240, 240, -940, 940, -480, 480], 0), respawn: sp([-260, 260, -620, 620, -820, 820, -60, 60], -480) },
    sahara: { size: 'big', // kasbah wall in the middle, two dune rocks on the sides
      grounds: [{ x1: -720, x2: 720, y: 0, bottom: 460 }, { x1: -1180, x2: -900, y: 110, bottom: 200 }, { x1: 900, x2: 1180, y: 110, bottom: 200 }],
      platforms: [{ id: 'p0', x1: -150, x2: 150, y: -270 }, { id: 'p1', x1: -560, x2: -320, y: -210 }, { id: 'p2', x1: 320, x2: 560, y: -210 }],
      blast: { left: -1900, right: 1900, top: -1180, bottom: 780 },
      spawns: sp([-560, 560, -200, 200, -1040, 1040, -380, 380], 0), respawn: sp([-260, 260, -560, 560, -760, 760, -60, 60], -480) },
  };
  function setArena(big, map) {
    const m = map && MAPS[map];
    const a = m || (big ? ARENAS.big : ARENAS.small);
    STAGE.map = m ? map : 'rooftop';
    STAGE.big = m ? m.size === 'big' : !!big;
    const grounds = a.grounds || [a.floor];
    STAGE.grounds = grounds.map((gr, i) => Object.assign({ id: i ? 'floor' + i : 'floor' }, gr));
    STAGE.floor = { x1: Math.min(...grounds.map(gr => gr.x1)), x2: Math.max(...grounds.map(gr => gr.x2)), y: 0, bottom: grounds[0].bottom };
    STAGE.blast = Object.assign({}, a.blast);
    STAGE.platforms.length = 0; a.platforms.forEach(p => STAGE.platforms.push(Object.assign({}, p)));
    STAGE.spawns = a.spawns; STAGE.respawn = a.respawn; STAGE.teaTable = Object.assign({}, a.teaTable || { x: 470, y: 0 });
  }
  function groundAt(x) { return STAGE.grounds.find(gr => x >= gr.x1 && x <= gr.x2) || null; }
  function standX() { const gr = groundAt(0); return gr ? 0 : (STAGE.grounds[0].x1 + STAGE.grounds[0].x2) / 2; }
  setArena(false);

  const PHYS = {
    grav: 0.86, maxFall: 13.5, fastFall: 22,
    friction: 1.7, coyote: 6, jumpBuf: 6, atkBuf: 5,
    airJumps: 2,                 // Brawlhalla: ground jump + 2 air jumps
    dashSpeed: 13.5, dashFrames: 9, dashTap: 11, dashRun: 1.12,
    specialCD: 15, groundDodgeCD: 60, airDodgeCD: 150, airDodgeLandCD: 70, chaseInv: 14,
    wallSlide: 2.2, wallJumpX: 8.5, wallJumpY: 16.5,
    hurtW: 58, hurtH: 168, colW: 40,
    launchDrag: 0.988, launchGrav: 0.55,
  };

  const CHARS = {
    ramo: {
      name: 'RAMO', title: 'THE CROCODILE', accent: '#3fbf5a',
      runSpeed: 8.9, groundAccel: 2.0, airSpeed: 7.6, airAccel: 1.05,
      jump: 18.5, djump: 16,
    },
  };

  const deg = Math.PI / 180;

  // -------------------------------------------------------------- helpers
  function overlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }
  // box in front of a fighter. ox = distance from feet to near edge (facing-aware)
  function frontBox(f, ox, oy, w, h) {
    return { x: f.facing > 0 ? f.x + ox : f.x - ox - w, y: f.y + oy, w, h };
  }
  function hurtbox(f) {
    const size = (f.stats && f.stats.size) || 1; // short fighters are a smaller target
    const H = PHYS.hurtH * size, W = PHYS.hurtW * (0.8 + 0.2 * size);
    const h = f.state === 'dodge' && f.dodge && f.dodge.kind === 'spot' ? H * 0.8 : H;
    return { x: f.x - W / 2, y: f.y - h, w: W, h };
  }
  function emit(g, type, data) { g.events.push(Object.assign({ type, frame: g.frame }, data || {})); }
  // Team-aware foe lookup. In 1v1 this is simply the other fighter. With more fighters it is the
  // nearest living enemy, locked for the length of the current move so grabs/supers keep their target.
  function enemies(g, f) { return g.fighters.filter(o => o !== f && o.team !== f.team); }
  function nearestEnemy(g, f) {
    let best = null, bd = 1e9;
    for (const o of g.fighters) {
      if (o === f || o.team === f.team || o.out) continue;
      const d = Math.abs(o.x - f.x) + Math.abs(o.y - f.y) * 0.7 + (o.dead ? 1e6 : 0);
      if (d < bd) { bd = d; best = o; }
    }
    return best || g.fighters.find(o => o.team !== f.team) || g.fighters[1 - f.idx] || f;
  }
  function other(g, f) {
    if (g.fighters.length === 2) return g.fighters[1 - f.idx];
    if (f.atk) {
      if (f.atk.foe == null || g.fighters[f.atk.foe].out) f.atk.foe = nearestEnemy(g, f).idx;
      return g.fighters[f.atk.foe];
    }
    return nearestEnemy(g, f);
  }
  function sign(v) { return v > 0 ? 1 : v < 0 ? -1 : 0; }

  // ------------------------------------------------------------- fighters
  function makeFighter(idx, charId, team) {
    const s = STAGE.spawns[idx % STAGE.spawns.length];
    const f = {
      idx, char: charId, stats: CHARS[charId], team: team == null ? idx : team, out: false, lastHitBy: -1, lastHitT: 0,
      x: s.x, y: groundAt(s.x) ? groundAt(s.x).y : s.y, vx: 0, vy: 0, facing: s.x < 0 ? 1 : -1,
      grounded: true, surface: (groundAt(s.x) || STAGE.grounds[0]).id, coyote: 0, dropTimer: 0,
      jumpsLeft: 2, recoveryUsed: false, airDodgeUsed: false, dodgeCooldown: 0, airDodgeCD: 0, chase: 0, chaseT: 0, dash: 0, dashDir: 0, tapL: 99, tapR: 99, wall: 0, gc: false,
      jumpBuf: 0, atkBuf: null, jumpCut: false,
      state: 'idle', stateT: 0, landT: 0, turnT: 0, djumpT: 0,
      atk: null, dodge: null, hitstun: 0, launchSpeed: 0, lastHitDir: 1,
      damage: 0, stocks: 3, invuln: 0, dead: false, respawnTimer: 0,
      hurtT: 0, meter: 0, comboHits: 0, comboDmg: 0, glassesCrooked: 0, lastRecoveryLand: 0, toothCheck: 0,
      stats_: { hits: 0, ringouts: 0 },
      held: { l: 0, r: 0, u: 0, d: 0, light: 0, heavy: 0, dodge: 0 },
    };
    return f;
  }
  function newGame(opts) {
    opts = opts || {};
    const chars = (opts.chars && opts.chars.length >= 2 ? opts.chars : ['ramo', 'abdo']).slice(0, 8);
    const teams = opts.teams && opts.teams.length === chars.length ? opts.teams.slice() : chars.map((c, i) => i);
    const mode = opts.mode || (chars.length === 2 ? 'duel' : 'br');
    setArena(opts.big != null ? opts.big : mode !== 'duel', opts.map);
    const g = {
      frame: 0, phase: 'play', phaseT: 0, mode, teams, big: STAGE.big, map: STAGE.map === 'rooftop' ? null : STAGE.map,
      fighters: chars.map((c, i) => makeFighter(i, c, teams[i])),
      chars, winTeam: -1, place: [],
      entities: [], events: [], hitQueue: [],
      hitstop: 0, freeze: 0, superFlash: 0, superWho: -1, banner: null, winner: -1, loser: -1,
      stocks: opts.stocks || 3, matchT: 0,
      shortHit: !!opts.shortHit, // online matches: hits freeze the game only briefly (see hitFreeze)
    };
    g.fighters.forEach(f => { f.stocks = g.stocks; });
    emit(g, 'matchStart');
    return g;
  }

  // ---------------------------------------------------------------- moves
  // Each move: total frames, tick(g,f,a) called every frame with a.t (1-based).
  // Body hitboxes are queued with queueHit and resolved after all fighters move.
  const MOVES = {
    ramo: {
      light: { // Tooth Tap
        id: 'tooth', name: 'Tooth Tap', total: 20, startup: 5,
        tick(g, f, a) {
          if (a.t === 6) {
            if (f.grounded) f.vx += f.facing * 3.2;
            emit(g, 'sfx', { name: 'ting', who: f.idx });
            emit(g, 'toothSparkle', { who: f.idx });
          }
          if (a.t >= 6 && a.t <= 9) queueHit(g, f, frontBox(f, 18, -122, 72, 50), {
            dmg: 8, base: 4.5, growth: 12.5, angle: 34, hitstop: 4, key: 'tooth',
          });
        },
      },
      heavy: { // Croc Chomp: long readable startup, jaws close on frame 23
        id: 'chomp', name: 'Croc Chomp', total: 999, startup: 22,
        tick(g, f, a) {
          if (a.t === 1) emit(g, 'sfx', { name: 'jawOpen', who: f.idx });
          if (a.t === 22 && f.grounded) f.vx += f.facing * 4;
          if (a.t === 23) { emit(g, 'sfx', { name: 'clack', who: f.idx }); emit(g, 'jawClose', { who: f.idx }); }
          if (a.t >= 23 && a.t <= 27) queueHit(g, f, frontBox(f, -10, -165, 140, 150), {
            dmg: 17, base: 8.5, growth: 16, angle: 42, hitstop: 11, heavy: true, key: 'chomp',
          });
          if (a.t === 28) {
            if (a.hit) a.endAt = 46;
            else if (f.grounded) {
              a.stuck = true; a.endAt = 88;
              emit(g, 'sfx', { name: 'toothStuck', who: f.idx });
              emit(g, 'toothStuck', { who: f.idx, x: f.x + f.facing * 70, y: f.y });
            } else a.endAt = 52;
          }
          if (a.stuck && a.t === 80) emit(g, 'sfx', { name: 'toothPop', who: f.idx });
          if (a.endAt && a.t >= a.endAt) return 'end';
        },
      },
      recover: { // Death Roll
        id: 'roll', name: 'Death Roll', total: 40, startup: 4, recovery: true,
        tick(g, f, a) {
          if (a.t === 1) { emit(g, 'sfx', { name: 'rollStart', who: f.idx }); f.vy = Math.min(f.vy, 0) * 0.3 - 2; }
          if (a.t >= 5 && a.t <= 30) {
            f.vy = -14.6 + (a.t - 5) * 0.12;
            const dir = (f.held.r ? 1 : 0) - (f.held.l ? 1 : 0);
            const want = f.facing * 6 + dir * 1.5;
            f.vx += (want - f.vx) * 0.35;
            if (a.t % 7 === 6 && a.t < 27) queueHit(g, f, { x: f.x - 50, y: f.y - 140, w: 100, h: 150 }, {
              dmg: 3, base: 3.5, growth: 1.5, angle: 70, hitstop: 2, key: 'roll' + a.t, multi: true,
            });
            if (a.t === 27) queueHit(g, f, { x: f.x - 55, y: f.y - 150, w: 110, h: 160 }, {
              dmg: 4, base: 7, growth: 8, angle: 60, hitstop: 6, key: 'rollEnd',
            });
          }
        },
        gravity(a) { return a.t > 30; },
      },
    },
  };

  // ---------------------------------------------------------- normals (KOF-style)
  // a: active frames, box: [ox, oy, w, h] in front of the feet, next: chain targets on hit, cancel: may cancel into specials
  function normal(spec) {
    return Object.assign({
      kind: 'normal', startup: spec.a[0] - 1,
      tick(g, f, a) {
        if (a.t === spec.a[0]) {
          emit(g, 'sfx', { name: spec.kick ? 'kickSwing' : 'punchSwing', who: f.idx, big: spec.dmg >= 7 });
          if (spec.lunge && f.grounded) f.vx += f.facing * spec.lunge;
          if (spec.hop && f.grounded) { f.vy = -spec.hop; f.grounded = false; }
          if (spec.dive && !f.grounded) { f.vy = spec.dive; f.vx = f.facing * 4; }
        }
        if (a.t >= spec.a[0] && a.t <= spec.a[1]) queueHit(g, f, frontBox(f, spec.box[0], spec.box[1], spec.box[2], spec.box[3]), {
          dmg: spec.dmg + Math.round((a.charge || 0) / 10), base: spec.base + (a.charge || 0) * 0.07, growth: spec.growth, angle: spec.angle, hitstop: spec.hitstop || (spec.dmg >= 7 ? 6 : 3),
          key: spec.id, punch: !spec.kick, kick: !!spec.kick, heavy: !!spec.heavy,
        });
      },
    }, spec);
  }
  const NORMALS = {
    ramo: { // the crocodile: fast jabs, hooks, knees, all up close
      p1: normal({ id: 'r_p1', name: 'Jab', a: [4, 6], total: 13, box: [8, -116, 56, 32], dmg: 3, base: 2.5, growth: 1.5, angle: 18, lunge: 2.5, next: { lp: 'p2', hp: 'p3', lk: 'k1', hk: 'k2' }, cancel: true }),
      p2: normal({ id: 'r_p2', name: 'Hook', a: [5, 7], total: 17, box: [6, -120, 60, 36], dmg: 5, base: 3, growth: 2.5, angle: 22, lunge: 3, next: { hp: 'p3', lk: 'k1', hk: 'k2' }, cancel: true }),
      p3: normal({ id: 'r_p3', name: 'Croc Uppercut', a: [6, 10], total: 26, box: [-4, -180, 66, 120], dmg: 8, base: 6.5, growth: 9, angle: 80, lunge: 3, hop: 3, cancel: true }),
      k1: normal({ id: 'r_k1', name: 'Knee', kick: true, a: [4, 7], total: 16, box: [6, -86, 54, 44], dmg: 5, base: 3, growth: 2, angle: 26, lunge: 3, next: { lk: 'k1', hk: 'k2', lp: 'p2', hp: 'p3' }, cancel: true }),
      k2: normal({ id: 'r_k2', name: 'Tail Whip Roundhouse', kick: true, a: [8, 12], total: 28, box: [0, -122, 84, 48], dmg: 9, base: 7.5, growth: 12, angle: 36, lunge: 2.5, cancel: true }),
      up: normal({ id: 'r_up', name: 'Croc Uppercut', a: [6, 10], total: 26, box: [-4, -190, 66, 130], dmg: 8, base: 6.5, growth: 9, angle: 80, hop: 3, cancel: true }),
      sweep: normal({ id: 'r_sweep', name: 'Gator Sweep', kick: true, a: [7, 11], total: 26, box: [8, -32, 90, 32], dmg: 7, base: 5, growth: 5, angle: 76, cancel: true }),
      ap: normal({ id: 'r_ap', name: 'Hammer Fist', a: [6, 10], total: 22, box: [0, -110, 66, 64], dmg: 6, base: 4.5, growth: 7, angle: -35, next: { lk: 'ak', hk: 'ak' }, cancel: true }),
      ak: normal({ id: 'r_ak', name: 'Flying Knee', kick: true, a: [4, 12], total: 22, box: [4, -100, 58, 48], dmg: 7, base: 5, growth: 9, angle: 40, cancel: true }),
      stomp: normal({ id: 'r_stomp', name: 'Croc Stomp', kick: true, a: [7, 16], total: 26, box: [-30, -36, 64, 44], dmg: 8, base: 6, growth: 8, angle: -72, dive: 10, cancel: false }),
    },
  };

  // Share a drawn strike pose while giving each new move its own timing and hitbox.
  function variant(pose, spec) {
    const { tick, startup, next, ...base } = pose;
    return normal({ ...base, art: pose.id, ...spec });
  }
  for (const [ch, n] of Object.entries(NORMALS)) {
    const prefix = 'r_';
    n.dair = variant(n.stomp, { id: prefix + 'dair', name: 'Claw Rake', a: [5, 9], total: 19, box: [-18, -20, 60, 54], dive: 0, dmg: 5, base: 4, growth: 5, angle: -65 });
    n.pound = variant(n.stomp, { id: prefix + 'pound', name: 'Croc Stomp', dive: 13, heavy: true, groundPound: true });
    n.nsig = variant(n.up, { id: prefix + 'nsig', name: 'Croc Launcher', a: [12, 17], total: 38, dmg: 10, base: 8, growth: 13, angle: 79, heavy: true });
    n.ssig = variant(n.k2, { id: prefix + 'ssig', name: 'Gator Roundhouse', a: [14, 19], total: 41, box: [4, -138, 115, 86], dmg: 12, base: 9, growth: 15, angle: 33, lunge: 12, heavy: true });
    n.dsig = variant(n.sweep, { id: prefix + 'dsig', name: 'Crocodile Sweep', a: [13, 18], total: 40, box: [-35, -52, 144, 60], dmg: 11, base: 8, growth: 13, angle: 55, heavy: true });
  }

  // -------------------------------------------------------------- abilities (super meter)
  const SUPERS = {
    ramo: { // FEEDING FRENZY — dash, grab, three chomps, death-roll throw
      id: 'frenzy', name: 'FEEDING FRENZY', total: 999, startup: 10,
      tick(g, f, a) {
        const foe = other(g, f);
        if (a.t === 1) { f.vx = 0; emit(g, 'sfx', { name: 'jawOpen', who: f.idx }); }
        if (!a.grab && a.t >= 11 && a.t <= 34) {
          f.vx = f.facing * 16.5; f.vy = 0;
          if (a.t === 11) emit(g, 'sfx', { name: 'rollStart', who: f.idx });
          const box = frontBox(f, -10, -150, 120, 150);
          const dodging = foe.state === 'dodge' && foe.dodge && foe.dodge.t >= foe.dodge.inv[0] && foe.dodge.t <= foe.dodge.inv[1];
          if (!foe.dead && foe.invuln <= 0 && !dodging && overlap(box, hurtbox(foe))) {
            a.grab = true; a.gt = 0; f.vx = 0;
            foe.atk = null; foe.dodge = null; foe.vx = foe.vy = 0; foe.comboHits = 0; foe.comboDmg = 0;
            setState(foe, 'held');
            f.invuln = Math.max(f.invuln, 70);
            emit(g, 'grab', { who: f.idx }); emit(g, 'sfx', { name: 'clack', who: f.idx });
          }
        }
        if (a.grab) {
          a.gt++; f.vx = 0; f.vy = 0;
          if (foe.state === 'held') { foe.x = f.x + f.facing * 78; foe.y = f.y; foe.vx = foe.vy = 0; }
          if (a.gt === 10 || a.gt === 22 || a.gt === 34) {
            foe.comboHits++; foe.comboDmg += 5; foe.damage += 5; foe.hurtT = 12; foe.meter = Math.min(200, foe.meter + 3);
            hitFreeze(g, 5, false, false);
            emit(g, 'hit', { by: f.idx, who: foe.idx, x: foe.x, y: foe.y - 80, dirX: f.facing, angle: 0, kb: 6, heavy: false, move: 'frenzy', damage: foe.damage });
            if (foe.comboHits >= 2) emit(g, 'combo', { by: f.idx, who: foe.idx, hits: foe.comboHits, dmg: foe.comboDmg });
            emit(g, 'sfx', { name: 'clack', who: f.idx }); emit(g, 'jawClose', { who: f.idx });
          }
          if (a.gt === 48) {
            emit(g, 'sfx', { name: 'rollStart', who: f.idx });
            if (foe.state === 'held') setState(foe, 'hitstun');
            applyHit(g, f, foe, { dmg: 10, base: 10, growth: 13, angle: 42, hitstop: 12, heavy: true, key: 'frenzyThrow', isSuper: true }, f.facing, foe.x, foe.y - 80);
          }
          if (a.gt >= 62) return 'end';
        } else if (a.t > 34) {
          f.vx *= 0.8;
          if (a.t >= 62) return 'end';
        }
      },
      gravity(a) { return !a.grab && (a.t < 11 || a.t > 34); },
    },
  };

  // -------------------------------------------------------------- MAX power abilities (2 bars)
  const MAXES = {
    ramo: { // APEX PREDATOR — a giant croc erupts from the floor under the opponent (a ripple warns first)
      id: 'apex', name: 'MAX: APEX PREDATOR', total: 76, startup: 14,
      tick(g, f, a) {
        const foe = other(g, f);
        if (a.t === 1) emit(g, 'sfx', { name: 'jawOpen', who: f.idx });
        if (a.t === 14) {
          const tx = Math.max(f.x - 650, Math.min(f.x + 650, foe.dead ? f.x + f.facing * 250 : foe.x));
          const ty = foe.dead ? f.y : (foe.grounded ? foe.y : Math.min(0, foe.y + 120));
          g.entities.push({ kind: 'eruption', owner: f.idx, x: tx, y: ty, t: 0, life: 52, dir: sign(tx - f.x) || f.facing });
          emit(g, 'sfx', { name: 'toothStuck', who: f.idx }); emit(g, 'eruption', { who: f.idx, x: tx, y: ty });
        }
      },
    },
  };
  function entityHit(g, e, box, props) {
    const owner = g.fighters[e.owner];
    const list = g.fighters.length === 2 ? [other(g, owner)] : enemies(g, owner);
    let any = false;
    for (const def of list) {
      const dodging = def.state === 'dodge' && def.dodge && def.dodge.t >= def.dodge.inv[0] && def.dodge.t <= def.dodge.inv[1];
      if (def.dead || def.invuln > 0 || dodging || !overlap(box, hurtbox(def))) continue;
      applyHit(g, owner, def, props, e.dir, box.x + box.w / 2, Math.max(box.y, def.y - 90));
      any = true;
    }
    return any;
  }

  function queueHit(g, f, box, props) { g.hitQueue.push({ f, box, props }); }


  MOVES.ramo.normals = NORMALS.ramo;
  MOVES.ramo.super = SUPERS.ramo;
  MOVES.ramo.max = MAXES.ramo;

  // ---------------------------------------------------------------- input
  function readInput(g, f, raw) {
    const h = f.held, n = raw || {};
    const press = k => n.pressed ? !!n.pressed[k] : !!n[k] && !h[k];
    const p = {
      l: !!n.l, r: !!n.r, u: !!n.u, d: !!n.d,
      upP: press('u'), downP: press('d'), lP: press('l'), rP: press('r'),
      lightP: press('light'), heavyP: press('heavy'), heavy: !!n.heavy, hpHeld: !!n.hp, hkHeld: !!n.hk,
      lpP: press('lp') || press('punch'), hpP: press('hp'), lkP: press('lk') || press('kick'), hkP: press('hk'),
      specialP: press('a1') || press('special'), dodgeP: press('dodge'), abilityP: press('a2') || press('ability'),
    };
    ['l', 'r', 'u', 'd', 'light', 'heavy', 'lp', 'hp', 'lk', 'hk', 'a1', 'a2', 'punch', 'kick', 'special', 'dodge', 'ability'].forEach(k => { h[k] = !!n[k]; });
    if (p.upP) f.jumpBuf = PHYS.jumpBuf;
    const side = p.l || p.r;
    // KOF-style: Special + direction picks the special move; Punch/Kick + direction picks the normal
    if (p.abilityP) f.atkBuf = { type: p.d ? 'super2' : 'super', t: PHYS.atkBuf + 4 };       // Ability 2: POWER (↓ = MAX)
    else if (p.specialP) f.atkBuf = { type: p.u ? 'recover' : side ? 'light' : 'heavy', t: PHYS.atkBuf }; // Ability 1: specials
    else if (p.heavyP || p.lightP) {
      f.atkBuf = { type: 'directional', heavy: p.heavyP, down: p.d, dir: Number(p.r) - Number(p.l), t: 9 };
    }
    else if (p.hpP) f.atkBuf = { type: 'hp', up: p.u, down: p.d, t: PHYS.atkBuf };
    else if (p.hkP) f.atkBuf = { type: 'hk', up: p.u, down: p.d, t: PHYS.atkBuf };
    else if (p.lpP) f.atkBuf = { type: 'lp', up: p.u, down: p.d, t: PHYS.atkBuf };
    else if (p.lkP) f.atkBuf = { type: 'lk', up: p.u, down: p.d, t: PHYS.atkBuf };
    if (p.dodgeP) f.dodgeBuf = PHYS.atkBuf;
    if (p.downP) f.downBuf = 4;
    return p;
  }

  // ------------------------------------------------------------- per-fighter
  function setState(f, s) { if (f.state !== s) { f.state = s; f.stateT = 0; } }

  function canAct(f) {
    return !f.dead && (f.state === 'idle' || f.state === 'run' || f.state === 'air' || f.state === 'land' || f.state === 'respawn');
  }

  // light (F) combo strings: neutral = jab → hook → uppercut launcher, side = kick → roundhouse ender
  const LIGHT_STRING = { p1: 'p2', p2: 'p3', k1: 'k2', sweep: 'p3' };
  const AIR_STRING = { ap: 'ak', ak: 'ap' };
  function pickNormal(f, buf) {
    const N = MOVES[f.char].normals;
    const t = buf.type;
    if (f.grounded || f.gc) {
      if (t === 'lp') return N.p1;
      if (t === 'hp') return buf.up ? N.up : N.p3;
      if (t === 'lk') return buf.down ? N.sweep : N.k1;
      return buf.down ? N.sweep : N.k2;                       // hk
    }
    if (t === 'lp' || t === 'hp') return N.ap;
    if (t === 'hk' && buf.down) return N.stomp;
    return N.ak;
  }
  function startNormal(g, f, mv, inp) {
    const dir = (inp.r ? 1 : 0) - (inp.l ? 1 : 0);
    if (dir && (!f.atk || f.atk.move.kind !== 'normal')) f.facing = dir;
    const chain = f.atk && f.atk.move.kind === 'normal' ? (f.atk.chain || 1) + 1 : 1;
    f.atk = { move: mv, type: 'normal', t: 0, hit: false, hitSet: {}, air: !f.grounded, chain };
    setState(f, 'attack'); f.stateT = 0;
    emit(g, 'attackStart', { who: f.idx, move: mv.id });
    return true;
  }
  function startSuper(g, f, inp, max) {
    const cost = max ? 200 : 100;
    if (f.meter < cost) { emit(g, 'sfx', { name: 'denied', who: f.idx }); return false; }
    const mv = max ? MOVES[f.char].max : MOVES[f.char].super;
    const dir = (inp.r ? 1 : 0) - (inp.l ? 1 : 0);
    if (dir) f.facing = dir;
    f.meter -= cost;
    f.atk = { move: mv, type: 'super', t: 0, hit: false, hitSet: {}, air: !f.grounded, max: !!max };
    f.invuln = Math.max(f.invuln, 46);
    setState(f, 'attack'); f.stateT = 0;
    const crowd = g.fighters.length >= 4; // 4+ players: no time stop and no cut-in, the fight keeps going
    if (!crowd) { g.superFlash = 46; g.superWho = f.idx; }
    emit(g, 'super', { who: f.idx, name: mv.name, max: !!max, quiet: crowd });
    emit(g, 'sfx', { name: 'superFlash', who: f.idx });
    return true;
  }
  function startFromBuf(g, f, buf, inp) {
    if (buf.type === 'directional') {
      const ground = f.grounded || f.gc, n = NORMALS[f.char];
      const aim = { l: buf.dir < 0, r: buf.dir > 0 };
      if (!ground && buf.heavy && !buf.down) return startAttack(g, f, 'recover', aim);
      let move;
      if (buf.heavy) move = ground ? (buf.down ? n.dsig : buf.dir ? n.ssig : n.nsig) : n.pound;
      else if (ground) move = buf.down ? n.sweep : buf.dir ? n.k1 : n.p1;
      else move = buf.down ? n.dair : buf.dir ? n.ak : n.ap;
      startNormal(g, f, move, aim);
      if (ground && buf.heavy) f.atk.charge = 0;
      return true;
    }
    if (buf.type === 'super' || buf.type === 'super2') return startSuper(g, f, inp, buf.type === 'super2');
    if (buf.type === 'lp' || buf.type === 'hp' || buf.type === 'lk' || buf.type === 'hk') {
      const ok = startNormal(g, f, pickNormal(f, buf), inp);
      if ((buf.type === 'hp' || buf.type === 'hk') && (f.grounded || f.gc) && f.atk) { f.atk.charge = 0; f.atk.chargeKey = buf.type; } // heavy punch / kick charge too
      return ok;
    }
    return startAttack(g, f, buf.type, inp);
  }

  function startAttack(g, f, type, inp) {
    const set = MOVES[f.char];
    const mv = set[type];
    if (type === 'recover' && f.recoveryUsed) return false;
    if (mv.canStart && !mv.canStart(g, f)) { emit(g, 'sfx', { name: 'denied', who: f.idx }); return false; }
    // tiny anti-spam cooldown: the same special can't be used again until 0.25s after it finishes
    if (type === 'light' || type === 'heavy') {
      f.cd = f.cd || { light: 0, heavy: 0 };
      if (f.cd[type] > 0) return false;
      f.cd[type] = (mv.total < 200 ? mv.total : 40) + PHYS.specialCD;
    }
    const dir = (inp.r ? 1 : 0) - (inp.l ? 1 : 0);
    if (dir) f.facing = dir;
    f.atk = { move: mv, type, t: 0, hit: false, hitSet: {}, air: !f.grounded };
    emit(g, 'special', { who: f.idx, name: mv.name, type }); // presentation only (fighter's shout)
    if (type === 'recover') { f.recoveryUsed = true; f.jumpBuf = 0; f.grounded = false; }
    setState(f, 'attack');
    emit(g, 'attackStart', { who: f.idx, move: mv.id });
    return true;
  }

  function startDodge(g, f, inp) {
    const dx = (inp.r ? 1 : 0) - (inp.l ? 1 : 0), dy = (inp.d ? 1 : 0) - (inp.u ? 1 : 0);
    // chase dodge: landing a hit lets you dodge again right away, ignoring cooldowns (quicker, shorter)
    const chase = f.chase > 0 && f.chaseT > 0 && (f.grounded ? f.dodgeCooldown > 0 : (f.airDodgeUsed || f.airDodgeCD > 0));
    if (f.grounded) {
      if (f.dodgeCooldown > 0 && !chase) return false;
      if (dx) { f.dodge = { kind: 'roll', dir: dx, t: 0, total: chase ? 16 : 22, inv: [1, chase ? PHYS.chaseInv : 16] }; f.facing = dx; }
      else f.dodge = { kind: 'spot', dir: 0, t: 0, total: 18, inv: [1, 14] };
      if (!chase) f.dodgeCooldown = PHYS.groundDodgeCD;
    } else {
      if ((f.airDodgeUsed || f.airDodgeCD > 0) && !chase) return false;
      const len = Math.hypot(dx, dy) || 1;
      f.dodge = { kind: 'air', dx: dx / len, dy: dy / len, neutral: !dx && !dy, t: 0, total: chase ? 16 : 20, inv: [1, chase ? PHYS.chaseInv : 14], chase };
      if (!chase) { f.airDodgeUsed = true; f.airDodgeCD = PHYS.airDodgeCD; }
      if (dx) f.facing = dx;
    }
    if (chase) { f.chase--; emit(g, 'chaseDodge', { who: f.idx }); }
    setState(f, 'dodge');
    emit(g, 'sfx', { name: 'dodge', who: f.idx });
    emit(g, 'dodge', { who: f.idx, kind: f.dodge.kind });
    return true;
  }

  function doJump(g, f) {
    if (f.grounded || f.coyote > 0) {
      f.vy = -f.stats.jump; f.grounded = false; f.coyote = 0; f.jumpBuf = 0; f.jumpCut = false;
      setState(f, 'air'); emit(g, 'sfx', { name: 'jump', who: f.idx }); emit(g, 'jump', { who: f.idx, x: f.x, y: f.y });
      return true;
    }
    if (f.wall) {
      const toward = f.wall > 0 ? f.held.r : f.held.l;
      if (toward) { // CLIMB JUMP: hop straight up the wall (chain them to climb)
        f.vx = -f.wall * 2.2; f.vy = -PHYS.wallJumpY * 0.92;
      } else {      // KICK-OFF: launch away from the wall
        f.vx = -f.wall * PHYS.wallJumpX; f.vy = -PHYS.wallJumpY; f.facing = -f.wall;
      }
      emit(g, 'wallJump', { who: f.idx, x: f.x, y: f.y, climb: !!toward, side: f.wall });
      f.wallLock = toward ? 5 : 14;
      f.wall = 0; f.jumpBuf = 0; f.jumpCut = false;
      setState(f, 'air'); emit(g, 'sfx', { name: 'djump', who: f.idx });
      return true;
    }
    if (f.jumpsLeft > 0) {
      f.vy = -f.stats.djump; f.jumpsLeft--; f.jumpBuf = 0; f.djumpT = 22; f.jumpCut = false;
      setState(f, 'air'); emit(g, 'sfx', { name: 'djump', who: f.idx }); emit(g, 'djump', { who: f.idx, x: f.x, y: f.y });
      return true;
    }
    return false;
  }

  function startDash(g, f, dir) {
    if (f.state === 'attack' || f.state === 'dodge') return;
    f.dash = PHYS.dashFrames; f.dashDir = dir; f.facing = dir;
    emit(g, 'dash', { who: f.idx, x: f.x, y: f.y, dir }); emit(g, 'sfx', { name: 'dodge', who: f.idx });
  }
  function wallCheck(g, f, inp) {
    const hw = PHYS.colW / 2;
    if (f.wallLock > 0) { f.wallLock--; f.wall = 0; return; }
    if (f.grounded) { f.wall = 0; return; }
    let side = 0;
    // touching a wall side grabs it automatically unless you hold AWAY from it
    for (const fl of STAGE.grounds) {
      if (f.y <= fl.y + 4 || f.y - PHYS.hurtH > fl.bottom) continue;
      if (Math.abs(f.x - (fl.x1 - hw)) < 3 && !inp.l) side = 1;       // left wall of a block
      if (Math.abs(f.x - (fl.x2 + hw)) < 3 && !inp.r) side = -1;      // right wall of a block
    }
    if (side && !f.wall) { emit(g, 'wallCling', { who: f.idx, x: f.x, y: f.y }); emit(g, 'sfx', { name: 'land', who: f.idx, impact: 4 }); }
    f.wall = side;
    if (side) {
      f.jumpsLeft = PHYS.airJumps; f.recoveryUsed = false;          // Brawlhalla jump reset on walls
      f.airDodgeUsed = false;
      const slide = inp.d ? PHYS.wallSlide * 2.6 : PHYS.wallSlide;  // hold ↓ to slide down faster
      if (f.vy > slide) f.vy = slide;
      f.vx = side * 0.5;                                              // stay pressed against it
      f.facing = -side;
    }
  }
  function moveControl(f, inp, accelMul) {
    const st = f.stats;
    const dir = (inp.r ? 1 : 0) - (inp.l ? 1 : 0);
    if (f.grounded) {
      if (dir) {
        if (dir !== f.facing && f.state !== 'attack') { f.facing = dir; f.turnT = 7; }
        const target = dir * st.runSpeed;
        f.vx += sign(target - f.vx) * Math.min(Math.abs(target - f.vx), st.groundAccel * accelMul * (sign(f.vx) !== dir ? 1.8 : 1));
      } else {
        f.vx -= sign(f.vx) * Math.min(Math.abs(f.vx), PHYS.friction);
      }
    } else {
      if (dir) {
        const target = dir * st.airSpeed;
        if (Math.abs(f.vx) < st.airSpeed || sign(f.vx) !== dir)
          f.vx += sign(target - f.vx) * Math.min(Math.abs(target - f.vx), st.airAccel * accelMul);
      } else f.vx *= 0.97;
    }
  }

  function applyGravity(f, inp, mul) {
    let maxF = PHYS.maxFall;
    if (inp && inp.d && f.vy > -2 && f.state !== 'hitstun') { maxF = PHYS.fastFall; f.vy += 0.6; }
    f.vy = Math.min(maxF, f.vy + PHYS.grav * (mul || 1));
  }

  function updateFighter(g, f, inp) {
    f.stateT++;
    if (f.invuln > 0) f.invuln--;
    if (f.dodgeCooldown > 0) f.dodgeCooldown--;
    if (f.coyote > 0) f.coyote--;
    if (f.dropTimer > 0) f.dropTimer--;
    // Carry a queued jump through touchdown to the first actionable frame.
    if (f.jumpBuf > 0 && f.state !== 'land') f.jumpBuf--;
    if (f.atkBuf && --f.atkBuf.t <= 0) f.atkBuf = null;
    if (f.dodgeBuf > 0) f.dodgeBuf--;
    if (f.downBuf > 0) f.downBuf--;
    if (f.turnT > 0) f.turnT--;
    if (f.djumpT > 0) f.djumpT--;
    if (f.hurtT > 0) f.hurtT--;
    if (f.glassesCrooked > 0) f.glassesCrooked--;
    if (f.toothCheck > 0) f.toothCheck--;
    if (f.airDodgeCD > 0) f.airDodgeCD--;
    if (f.cd) { if (f.cd.light > 0) f.cd.light--; if (f.cd.heavy > 0) f.cd.heavy--; }
    if (f.chaseT > 0 && --f.chaseT === 0) f.chase = 0;
    if (f.dash > 0) f.dash--;
    f.tapL++; f.tapR++;

    if (f.dead) {
      if (!f.out && --f.respawnTimer <= 0) respawn(g, f);
      return;
    }
    if (f.state === 'held') {
      const held = g.fighters.some(h => h !== f && h.team !== f.team && !h.dead && h.atk && h.atk.grab);
      if (!held) { setState(f, 'air'); f.grounded = false; }
      return;
    }

    // ---- hitstun: launched, no control
    if (f.state === 'hitstun') {
      f.hitstun--;
      // directional influence: a little steering while launched
      f.vx += ((inp.r ? 1 : 0) - (inp.l ? 1 : 0)) * 0.12; f.vy += ((inp.d ? 1 : 0) - (inp.u ? 1 : 0)) * 0.08;
      f.vx *= PHYS.launchDrag;
      if (f.vy < 0) f.vy *= PHYS.launchDrag;
      f.vy = Math.min(PHYS.maxFall + 4, f.vy + PHYS.launchGrav);
      integrate(g, f);
      if (f.grounded) f.vx -= sign(f.vx) * Math.min(Math.abs(f.vx), PHYS.friction * 0.6);
      if (f.hitstun <= 0) {
        setState(f, f.grounded ? 'idle' : 'air');
        if (f.char === 'ramo') f.toothCheck = 50; // he checks the tooth survived
      }
      return;
    }

    // ---- respawn hover
    if (f.state === 'respawn') {
      f.vx = 0; f.vy = 0;
      const any = inp.l || inp.r || inp.u || inp.d || inp.lightP || inp.heavyP || inp.dodgeP;
      if (f.stateT > 100 || (any && f.stateT > 8)) setState(f, 'air');
      else return;
    }

    // ---- dodge
    if (f.state === 'dodge') {
      const d = f.dodge; d.t++;
      if (d.kind === 'roll') { f.vx = d.dir * (d.t < 16 ? 9.5 - d.t * 0.35 : 1); f.vy = 0; applyGravity(f); }
      else if (d.kind === 'spot') { f.vx *= 0.7; applyGravity(f); }
      else {
        if (d.neutral) {
          // GRAVITY CANCEL: a neutral air dodge floats you and lets you throw a GROUND attack mid-air
          f.vy = Math.min(f.vy * 0.8 + 0.25, 3); moveControl(f, inp, 0.6);
          if (f.atkBuf && /^(directional|lp|hp|lk|hk)$/.test(f.atkBuf.type) && d.t >= 2) {
            const b = f.atkBuf; f.atkBuf = null; f.dodge = null;
            f.gc = true; startFromBuf(g, f, b, inp); f.gc = false;
            f.atk.gc = true; f.jumpBuf = 0; emit(g, 'gravityCancel', { who: f.idx });
            return;
          }
        } else if (d.t <= 11) {
          const sp = (d.chase ? 13 : 12) * (1 - d.t / 15);
          f.vx = d.dx * sp; f.vy = d.dy * sp;
        } else { moveControl(f, inp, 0.6); applyGravity(f, inp); }
      }
      integrate(g, f);
      if (d.kind === 'air' && f.grounded) { f.dodge = null; setState(f, 'land'); f.landT = 4; return; }
      if (d.t >= d.total) { f.dodge = null; setState(f, f.grounded ? 'idle' : 'air'); }
      return;
    }

    // ---- attacks
    if (f.state === 'attack') {
      // chain / cancel: a normal that connected rolls into the next normal, a special, or the ability
      const c = f.atk;
      // F-mash combo string: tap light again and each fighter rolls into their own next attack (hit or whiff)
      if (c.move.kind === 'normal' && f.atkBuf && f.atkBuf.type === 'directional' && !f.atkBuf.heavy && (c.chain || 1) < 4
        && ((c.hit && c.t >= c.move.a[0]) || c.t > c.move.a[1])) {
        const N = MOVES[f.char].normals, cur = Object.keys(N).find(k => N[k] === c.move);
        const nxk = (f.grounded || f.gc) ? LIGHT_STRING[cur] : AIR_STRING[cur];
        if (nxk && N[nxk]) { const ch = (c.chain || 1) + 1; f.atkBuf = null; startNormal(g, f, N[nxk], inp); f.atk.chain = ch; f.atk.finisher = !((f.grounded || f.gc) ? LIGHT_STRING[nxk] : AIR_STRING[nxk]) || ch >= 4; if (f.grounded) f.vx += f.facing * 4.5; /* step in so the string connects */ emit(g, 'chain', { who: f.idx }); }
      }
      if (f.atk && f.atk.move.kind === 'normal' && f.atk === c && c.hit && c.t >= c.move.a[0] && f.atkBuf) {
        const b = f.atkBuf, nx = c.move.next && c.move.next[b.type];
        if (nx && (c.chain || 1) < 5) { f.atkBuf = null; startNormal(g, f, MOVES[f.char].normals[nx], inp); emit(g, 'chain', { who: f.idx }); }
        else if ((b.type === 'super' && f.meter >= 100) || (b.type === 'super2' && f.meter >= 200)) { f.atkBuf = null; startSuper(g, f, inp, b.type === 'super2'); return; }
        else if ((b.type === 'light' || b.type === 'heavy' || b.type === 'recover') && c.move.cancel) {
          const prev = f.atk; f.atkBuf = null; f.atk = null;
          if (!startAttack(g, f, b.type, inp)) { f.atk = prev; setState(f, 'attack'); } else emit(g, 'cancel', { who: f.idx });
        }
      }
      const a = f.atk;
      const chargeHeld = a.chargeKey === 'hp' ? inp.hpHeld : a.chargeKey === 'hk' ? inp.hkHeld : inp.heavy;
      if (a.charge !== undefined && a.t === a.move.startup && chargeHeld && a.charge < 40) {
        a.charge++;
        if (a.charge === 40) emit(g, 'chargeFull', { who: f.idx });
        f.vx *= 0.8;
        if (a.gc) f.vy = 0;
        integrate(g, f);
        return;
      }
      if (a.move.groundPound && a.t === a.move.a[1] && !f.grounded && inp.heavy && (a.diveTicks || 0) < 30) {
        a.diveTicks = (a.diveTicks || 0) + 1;
      } else a.t++;
      let r = a.move.tick(g, f, a);
      // powered up: attacks run 50% faster (an extra frame every other tick)
      if (f.powerUp > 0 && g.frame % 2 === 0 && r !== 'end' && a.t < a.move.total && f.atk === a && !a.move.recovery) { a.t++; r = a.move.tick(g, f, a); }
      if (!f.grounded) moveControl(f, inp, a.move.recovery ? 0 : 0.5);
      else f.vx -= sign(f.vx) * Math.min(Math.abs(f.vx), PHYS.friction * 0.7);
      const gravOn = a.move.gravity ? a.move.gravity(a) : true;
      if (gravOn) applyGravity(f, a.move.recovery ? null : inp);
      const wasAir = !f.grounded;
      integrate(g, f);
      if (r === 'end' || a.t >= a.move.total) { f.atk = null; setState(f, f.grounded ? 'idle' : 'air'); }
      else if (wasAir && f.grounded && a.air && a.move.id !== 'chomp' && a.type !== 'super' && !(a.move.recovery && a.t < 8)) {
        // landing cancels aerials with a short lag
        f.atk = null; setState(f, 'land'); f.landT = 7;
      }
      return;
    }

    // ---- landing lag
    if (f.state === 'land') {
      if (--f.landT <= 0) setState(f, 'idle');
    }

    // ---- free control
    if (f.state !== 'land') {
      if (f.dodgeBuf > 0 && startDodge(g, f, inp)) { f.dodgeBuf = 0; return; }
      // recovery, ability and grounded up-punch take priority over the jump that W/up also buffers
      if (f.atkBuf && (f.atkBuf.type === 'directional' || f.atkBuf.type === 'recover' || f.atkBuf.type === 'super' || f.atkBuf.type === 'super2' || (f.atkBuf.up && f.grounded && f.atkBuf.type === 'hp'))) {
        const b = f.atkBuf; f.atkBuf = null;
        if (startFromBuf(g, f, b, inp)) { f.jumpBuf = 0; return; }
      }
      if (f.jumpBuf > 0) doJump(g, f);
      if (f.atkBuf) {
        const b = f.atkBuf; f.atkBuf = null;
        if (startFromBuf(g, f, b, inp)) return;
      }
      // drop through awnings
      if (f.grounded && !/^floor/.test(f.surface || '') && f.downBuf > 0) {
        f.grounded = false; f.dropTimer = 10; f.y += 2; f.downBuf = 0; setState(f, 'air');
        emit(g, 'drop', { who: f.idx });
      }
    }

    // DASH: double-tap a direction on the ground for a burst, then keep running faster while held
    if (inp.lP !== undefined) {
      if (inp.lP) { if (f.tapL < PHYS.dashTap && f.grounded) startDash(g, f, -1); f.tapL = 0; }
      if (inp.rP) { if (f.tapR < PHYS.dashTap && f.grounded) startDash(g, f, 1); f.tapR = 0; }
    }
    if (f.dashDir && !(f.dashDir > 0 ? inp.r : inp.l)) {
      f.dashDir = 0;
      f.dash = 0;
    }
    moveControl(f, inp, f.state === 'land' ? 0.3 : 1);
    if (f.dash > 0 && f.grounded) f.vx = f.dashDir * PHYS.dashSpeed * (0.7 + 0.3 * f.dash / PHYS.dashFrames);
    else if (f.dashDir && f.grounded) f.vx = Math.sign(f.vx || f.dashDir) * Math.max(Math.abs(f.vx), f.stats.runSpeed * PHYS.dashRun);
    // variable jump height
    if (!f.grounded && f.vy < -5 && !inp.u && !f.jumpCut) { f.vy *= 0.55; f.jumpCut = true; }
    applyGravity(f, inp);
    // WALL CLING: airborne against the terrace side, holding toward it → slide; jumps and recovery refresh
    wallCheck(g, f, inp);
    integrate(g, f);
    if (f.state !== 'land') setState(f, f.grounded ? (Math.abs(f.vx) > 0.6 ? 'run' : 'idle') : 'air');
  }

  function surfaces(f) {
    const list = STAGE.grounds.map(gr => ({ id: gr.id, x1: gr.x1 - 6, x2: gr.x2 + 6, y: gr.y }));
    if (f.dropTimer <= 0) STAGE.platforms.forEach(p => list.push(p));
    return list;
  }

  function integrate(g, f) {
    const prevY = f.y, prevX = f.x;
    const hw = PHYS.colW / 2;
    f.x += f.vx; f.y += f.vy;

    // walls of every solid block
    for (const fl of STAGE.grounds) {
      if (f.y > fl.y + 1 && f.y - PHYS.hurtH < fl.bottom && f.x + hw > fl.x1 && f.x - hw < fl.x2) {
        if (prevY > fl.y + 1 || f.y > fl.y + 30) {
          if (prevX <= (fl.x1 + fl.x2) / 2) f.x = Math.min(f.x, fl.x1 - hw); else f.x = Math.max(f.x, fl.x2 + hw);
          if (f.state === 'hitstun') f.vx = -f.vx * 0.35; else f.vx = 0;
        }
      }
    }

    if (f.grounded && f.vy < 0) { f.grounded = false; f.surface = null; }
    if (f.grounded) {
      const s = surfaces(f).find(s => s.id === f.surface);
      if (!s || f.x < s.x1 || f.x > s.x2) {
        f.grounded = false; f.coyote = PHYS.coyote; f.surface = null;
      } else { f.y = s.y; f.vy = 0; return; }
    }

    if (f.vy >= 0) {
      for (const s of surfaces(f)) {
        if (prevY <= s.y + 0.01 && f.y >= s.y && f.x >= s.x1 && f.x <= s.x2) {
          if (f.state === 'hitstun' && f.vy > 9) { // bounce off the tiles
            f.y = s.y; f.vy = -f.vy * 0.42; emit(g, 'bounce', { who: f.idx, x: f.x, y: s.y });
            emit(g, 'sfx', { name: 'land', who: f.idx, heavy: true });
            return;
          }
          land(g, f, s);
          return;
        }
      }
    }
  }

  function land(g, f, s) {
    const impact = f.vy;
    f.y = s.y; f.vy = 0; f.grounded = true; f.surface = s.id;
    f.jumpsLeft = PHYS.airJumps; f.coyote = 0; f.gc = false;
    if (f.airDodgeUsed) { f.airDodgeUsed = false; f.airDodgeCD = Math.min(f.airDodgeCD, PHYS.airDodgeLandCD); }
    if (f.recoveryUsed) { f.recoveryUsed = false; f.lastRecoveryLand = g.frame; if (f.char === 'ramo') f.glassesCrooked = 75; }
    if (f.state === 'air') { setState(f, 'land'); f.landT = impact > 10 ? 6 : 4; }
    emit(g, 'land', { who: f.idx, x: f.x, y: s.y, impact });
    if (impact > 3) emit(g, 'sfx', { name: 'land', who: f.idx, impact });
  }

  // --------------------------------------------------------------- hits
  // Balance pass: power = damage/launch dealt, tough = how hard this fighter is to launch (higher = heavier).
  // Tuned with tools/balance.js (CPU round-robin): every fighter lands between ~44% and ~55% wins.
  const BALANCE = {
    ramo: { power: 0.93, tough: 0.97 },
    abdo: { power: 1.01, tough: 1.01 },
    zoubir: { power: 1.05, tough: 1.02 },
    rikky: { power: 0.935, tough: 0.98, ability: 1.25 },
    kalimiro: { power: 1.145, tough: 1.025 },
    rouge: { power: 1.07, tough: 1.06 },
    masteri: { power: 1.02, tough: 1.02 },
    bishop: { power: 1.02, tough: 1.04, ability: 1.1 },
    razzor: { power: 1.06, tough: 1.045 },
    jokafi: { power: 1.01, tough: 1.03 },
    eshiro: { power: 1.135, tough: 1.105 },
    hsina: { power: 1.09, tough: 1.08 },
    buoya: { power: 1.01, tough: 1.01 },
    mayyoue: { power: 1.035, tough: 1.045 },
  };
  // Hit freeze (hitstop): the whole fight pauses a few frames so a hit lands with weight. Online it read as lag
  // (a heavy hit stopped both screens for up to 0.3 s), so online matches cap it: 3 frames for normal hits,
  // 5 for heavy ones, 8 for POWER / MAX moves.
  function hitFreeze(g, n, heavy, isSuper) {
    if (g.shortHit) n = Math.min(n, isSuper ? 8 : heavy ? 5 : 3);
    g.hitstop = Math.max(g.hitstop, n);
  }
  function applyHit(g, att, def, p, dirX, hx, hy) {
    if (!isFinite(dirX) || !dirX) dirX = sign(def.x - att.x) || att.facing || 1; // never launch with an undefined direction
    const B = BALANCE[att.char], D = BALANCE[def.char];
    if (att.powerUp > 0) { // Super Saiyan: +50% damage, a little more knockback (only on the values the hit really has)
      const q = Object.assign({}, p);
      if (typeof q.dmg === 'number') q.dmg = Math.round(q.dmg * 1.35);
      
      
      p = q;
    }
    if (B || D) { // ability = extra punch on POWER and MAX moves only
      const pw = (B ? B.power : 1) * (p.isSuper && B && B.ability ? B.ability : 1), tg = D ? D.tough : 1;
      p = Object.assign({}, p, { dmg: Math.max(1, Math.round(p.dmg * pw)), base: p.base * pw / tg, growth: p.growth * pw / tg });
    }
    const inCombo = def.state === 'hitstun' || def.state === 'held';
    def.comboHits = inCombo ? def.comboHits + 1 : 1;
    def.comboDmg = inCombo ? def.comboDmg + p.dmg : p.dmg;
    def.damage = Math.min(999, def.damage + p.dmg);
    def.lastHitBy = att.idx; def.lastHitT = g.frame;
    // last hit of an F combo string shoves the opponent away so the string can't be looped
    if (att.atk && att.atk.finisher && !p.isSuper) p = Object.assign({}, p, { base: p.base + 5, growth: p.growth + 2, angle: Math.max(28, Math.min(42, p.angle)) });
    if (!p.isSuper) att.meter = Math.min(200, att.meter + p.dmg * 1.4);
    def.meter = Math.min(200, def.meter + p.dmg * 0.7);
    const kb = (p.base + p.growth * def.damage / 100) * ((def.stats && def.stats.knockback) || 1); // light fighters fly further
    const a = p.angle * deg;
    def.vx = Math.cos(a) * kb * dirX;
    def.vy = -Math.sin(a) * kb;
    if (def.grounded && p.angle < 35 && p.angle >= 0 && kb < 6.5) def.vy = 0;          // jabs stagger, they don't launch
    if (def.grounded && def.vy > 0) def.vy = -Math.abs(def.vy) * 0.6;                  // spikes bounce off the tiles
    if (def.vy < 0) { def.grounded = false; def.surface = null; }
    def.hitstun = Math.round(8 + kb * 2.3);
    def.launchSpeed = kb; def.lastHitDir = dirX;
    def.atk = null; def.dodge = null;
    setState(def, 'hitstun');
    def.jumpsLeft = PHYS.airJumps; def.hurtT = 16; def.dash = 0; def.wall = 0;
    if (p.dmg >= 3 && !p.isSuper) { att.chase = Math.min(2, att.chase + (att.grounded ? 2 : 1)); att.chaseT = 50; } // chase dodges
    if (att.atk) att.atk.hit = true;
    att.stats_.hits++;
    hitFreeze(g, p.hitstop + (kb > 16 ? 3 : 0), p.heavy || kb > 16, p.isSuper);
    g.lastHit = { by: att.idx, move: p.key, frame: g.frame };
    if (def.comboHits >= 2) emit(g, 'combo', { by: att.idx, who: def.idx, hits: def.comboHits, dmg: def.comboDmg });
    emit(g, 'hit', {
      by: att.idx, who: def.idx, x: hx, y: hy, dirX, angle: p.angle, kb, heavy: !!p.heavy, move: p.key, damage: def.damage,
      finisher: !!(att.atk && att.atk.finisher), chain: att.atk ? att.atk.chain || 1 : 0,
    });
    emit(g, 'sfx', { name: p.heavy ? 'hitHeavy' : p.kick ? 'kickHit' : p.punch ? 'punchHit' : 'hit', kb, by: att.idx });
    if (p.heavy || kb > 14) emit(g, 'teaJump', { strength: Math.min(1.6, kb / 14) });
    if (p.heavy || kb > 16) emit(g, 'shake', { amount: Math.min(18, 5 + kb * 0.5) });
  }

  function resolveHits(g) {
    const duel = g.fighters.length === 2;
    for (const h of g.hitQueue) {
      const att = h.f;
      for (const def of duel ? [other(g, att)] : enemies(g, att)) {
        if (att.state !== 'attack' || !att.atk) break;
        if (def.dead || def.invuln > 0) continue;
        if (def.state === 'dodge' && def.dodge && def.dodge.t >= def.dodge.inv[0] && def.dodge.t <= def.dodge.inv[1]) continue;
        const sfx = duel ? '' : '@' + def.idx; // each enemy can be hit once per swing
        if (att.atk.hitSet[h.props.key + sfx]) continue;
        if (!h.props.multi && att.atk.hitSet['__main' + sfx]) continue;
        if (!overlap(h.box, hurtbox(def))) continue;
        att.atk.hitSet[h.props.key + sfx] = true;
        if (!h.props.multi) att.atk.hitSet['__main' + sfx] = true;
        const dirX = h.props.angle > 75 ? sign(def.x - att.x) || att.facing : att.facing;
        applyHit(g, att, def, h.props, dirX, (h.box.x + h.box.w / 2 + def.x) / 2, def.y - 70);
      }
    }
    g.hitQueue.length = 0;
  }

  function updateEntities(g) {
    for (const e of g.entities) {
      if (e.update) { e.t = (e.t || 0) + 1; e.update(g, e, KIT); if (e.life && e.t >= e.life) e.dead = true; continue; }
      if (e.kind === 'eruption') {
        e.t++;
        if (e.t === 21) { emit(g, 'sfx', { name: 'clack' }); emit(g, 'shake', { amount: 16 });
          entityHit(g, e, { x: e.x - 255, y: e.y - 720, w: 510, h: 730 }, { dmg: 30, base: 12, growth: 15, angle: 86, hitstop: 14, heavy: true, key: 'apex', isSuper: true }); }
        if (e.t >= e.life) e.dead = true;
        continue;
      }
    }
    g.entities = g.entities.filter(e => !e.dead);
  }

  // ------------------------------------------------------------- stocks
  function checkBlast(g) {
    const B = STAGE.blast;
    for (const f of g.fighters) {
      if (f.dead) continue;
      if (f.x < B.left || f.x > B.right || f.y > B.bottom || f.y < B.top) ringOut(g, f);
    }
  }

  function ringOut(g, f) {
    const B = STAGE.blast;
    if (f.powerUp) { f.powerUp = 0; f.stats = CHARS[f.char]; }
    f.dead = true; f.stocks--; f.atk = null; f.dodge = null; f.respawnTimer = 70; f.comboHits = 0;
    const foe = g.fighters.length === 2 ? other(g, f)
      : (f.lastHitBy >= 0 && g.frame - f.lastHitT < 600 && g.fighters[f.lastHitBy].team !== f.team ? g.fighters[f.lastHitBy] : nearestEnemy(g, f));
    foe.stats_.ringouts++;
    const ex = Math.max(B.left, Math.min(B.right, f.x)), ey = Math.max(B.top, Math.min(B.bottom, f.y));
    const side = f.x < B.left ? 'left' : f.x > B.right ? 'right' : f.y > B.bottom ? 'bottom' : 'top';
    g.entities = g.entities.filter(e => e.owner !== f.idx);
    emit(g, 'ringout', { who: f.idx, by: foe.idx, x: ex, y: ey, side, final: f.stocks <= 0 });
    emit(g, 'sfx', { name: 'ringout' });
    if (f.stocks <= 0) { f.out = true; g.place.unshift(f.idx); }
    const alive = g.fighters.filter(o => !o.out), teamsLeft = new Set(alive.map(o => o.team));
    if (f.stocks <= 0 && teamsLeft.size <= 1) {
      const champ = alive.length ? alive.slice().sort((a, b) => b.stocks - a.stocks || a.damage - b.damage)[0] : foe;
      g.winTeam = champ.team; g.place = alive.map(o => o.idx).concat(g.place);
      g.phase = 'finalKO'; g.phaseT = 0; g.winner = champ.idx; g.loser = f.idx;
      g.banner = { text: 'RAGEBAIT SUCCESSFUL', x: ex, y: ey, side, who: f.idx, final: true, t: 0 };
      emit(g, 'teaTip'); emit(g, 'finalKO', { winner: g.winner, loser: f.idx });
    } else {
      g.freeze = g.fighters.length > 2 ? 30 : 52;
      if (f.stocks <= 0) emit(g, 'eliminated', { who: f.idx, by: foe.idx });
      g.banner = { text: 'RAGEBAIT SUCCESSFUL', x: ex, y: ey, side, who: f.idx, final: false, t: 0 };
    }
  }

  function respawn(g, f) {
    const r = STAGE.respawn[f.idx % STAGE.respawn.length];
    f.dead = false; f.x = r.x; f.y = r.y; f.vx = 0; f.vy = 0; f.damage = 0;
    f.grounded = false; f.surface = null; f.jumpsLeft = PHYS.airJumps; f.recoveryUsed = false; f.airDodgeUsed = false; f.airDodgeCD = 0;
    f.invuln = 130; f.hitstun = 0; f.atk = null; f.dodge = null; f.facing = r.x < 0 ? 1 : -1;
    setState(f, 'respawn');
    emit(g, 'respawn', { who: f.idx, x: f.x, y: f.y });
    emit(g, 'sfx', { name: 'respawn' });
  }

  function setupVictory(g) {
    g.phase = 'victory'; g.phaseT = 0;
    const w = g.fighters[g.winner];
    const vx = standX(), vg = groundAt(vx) || STAGE.grounds[0];
    w.dead = false; w.x = vx; w.y = vg.y; w.vx = w.vy = 0; w.grounded = true; w.surface = vg.id;
    w.state = 'victory'; w.stateT = 0; w.atk = null; w.dodge = null; w.facing = 1; w.invuln = 0;
    g.entities = [];
    emit(g, 'victory', { winner: g.winner });
  }

  // ---------------------------------------------------------------- step
  function step(g, rawInputs) {
    g.frame++;
    const inps = g.fighters.map((f, i) => readInput(g, f, rawInputs && rawInputs[i]));
    if (g.banner) g.banner.t++;
    if (g.phase === 'finalKO') { if (++g.phaseT >= 170) setupVictory(g); return; }
    if (g.phase === 'victory') { g.phaseT++; g.fighters[g.winner].stateT++; return; }
    if (g.phase !== 'play') return;
    if (g.freeze > 0) { if (--g.freeze === 0) g.banner = null; return; }
    if (g.superFlash > 0) { g.superFlash--; return; }
    if (g.hitstop > 0) { g.hitstop--; return; }
    g.matchT++;
    g.fighters.forEach((f, i) => {
      if (f.powerUp > 0 && --f.powerUp === 0) { f.stats = CHARS[f.char]; emit(g, 'powerDown', { who: f.idx }); }
      updateFighter(g, f, inps[i]);
    });
    resolveHits(g);
    updateEntities(g);
    checkBlast(g);
  }

  function rematch(g) {
    const n = newGame({ stocks: g.stocks, chars: g.chars, teams: g.teams, mode: g.mode, map: g.map, shortHit: g.shortHit });
    Object.keys(g).forEach(k => delete g[k]);
    Object.assign(g, n);
    return g;
  }

  function cpuInput(g, idx) {
    const f = g.fighters[idx], input = {};
    if (g.phase !== 'play' || f.dead || g.freeze || g.hitstop || g.superFlash) return { ...f.held };
    const foe = other(g, f);
    const t = g.matchT + idx * 7, dx = foe.x - f.x, gap = Math.abs(dx);
    const edge = STAGE.floor.x2;
    const over = STAGE.grounds.find(gr => f.x >= gr.x1 - 10 && f.x <= gr.x2 + 10);
    if (!f.grounded && (Math.abs(f.x) > edge || (over ? f.y > over.y + 10 : f.y > -40))) {
      // steer back to the nearest solid block
      let best = null, bd = 1e9;
      for (const gr of STAGE.grounds) { const cx = Math.max(gr.x1 + 30, Math.min(gr.x2 - 30, f.x)), d = Math.abs(cx - f.x) + Math.max(0, f.y - gr.y) * 0.5; if (d < bd) { bd = d; best = cx; } }
      input[best < f.x ? 'l' : 'r'] = true;
      if (f.wall && STAGE.grounds.length > 1) { // clinging inside a gap: climb with the recovery move, not wall-jumps
        delete input.l; delete input.r; input[f.wall > 0 ? 'r' : 'l'] = true;
        if (!f.recoveryUsed && t % 5 === 0) { input.heavy = true; input.u = false; }
        else if (t % 9 === 0) input.u = true;
        return input;
      }
      if (f.vy > 0 && t % 7 === 0) {
        if (f.jumpsLeft || f.wall) input.u = true;
        else input.heavy = true;
      }
      return input;
    }
    if (foe.dead) return input;
    const toward = dx > 0 ? 'r' : 'l';
    if (gap > 58 || f.facing !== Math.sign(dx)) input[toward] = true;
    if (Math.abs(f.x) > edge - 18 && Math.sign(dx) === Math.sign(f.x)) delete input[toward];
    // gaps between blocks: jump across instead of walking off
    if (f.grounded && input[toward] && STAGE.grounds.length > 1) {
      const ahead = f.x + Math.sign(dx) * 50;
      if (!groundAt(ahead) && Math.abs(ahead) < edge) input.u = true;
    }
    if (foe.y < f.y - 80 && t % 43 < 9) input.u = true;
    if (foe.y > f.y + 85) input.d = !f.grounded || t % 15 < 8;
    if (gap < 110 && Math.abs(foe.y - f.y) < 145) {
      if (foe.atk && t % 53 === 0) input.dodge = true;
      else if (f.meter >= 100 && t % 47 === 0) { input.a2 = true; input.d = f.meter >= 200; }
      else if (t % 37 === 0) { input.heavy = true; input[toward] = true; }
      else if (t % 13 === 0) { input.light = true; input.d = t % 3 === 0; }
      else if (t % 89 === 0) input.a1 = true;
    }
    return input;
  }
  // ---------------------------------------------------------------- roster registry
  // Extra fighters (js/roster.js) register their stats, normals, specials, Power and MAX here.
  function registerFighter(id, def) {
    CHARS[id] = def.stats;
    NORMALS[id] = def.normals;
    MOVES[id] = { light: def.light, heavy: def.heavy, recover: def.recover, normals: def.normals, super: def.super, max: def.max };
  }
  const KIT = { normal, variant, emit, frontBox, queueHit, applyHit, hitFreeze, entityHit, other, sign, overlap, hurtbox, setState, PHYS, STAGE, deg };
  const api = { BALANCE, STAGE, PHYS, CHARS, MOVES, NORMALS, MAPS, setArena, enemies, newGame, step, rematch, hurtbox, cpuInput, registerFighter, KIT };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.RB = api;
})(typeof window !== 'undefined' ? window : globalThis);
