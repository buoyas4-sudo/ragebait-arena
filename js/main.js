/* Ragebait Arena — main loop, input, camera, HUD, screens. */
(function () {
  'use strict';
  const { STAGE, CHARS, newGame, step, rematch } = window.RB;
  const RIG = window.RIG, FX = window.FX, AUDIO = window.AUDIO, ASSETS = window.ASSETS, SA = window.STAGEART;
  const INK = '#1d1220', TAU = Math.PI * 2;
  const VW = 1280, VH = 720;
  const FONT = '"Bangers", Impact, "Arial Black", sans-serif';
  const UI = '"Barlow Condensed", "Arial Narrow", Arial, sans-serif';

  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  let scale = 1, offX = 0, offY = 0;
  const store = (k, v) => { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch (e) { /* no storage */ } };
  const stored = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const SPEED = { last: 0, n: 0, sum: 0, manual: stored('rba_fx_manual') === '1', lowRes: stored('rba_res') === 'low' };

  // ------------------------------------------------------------------ state
  const S = {
    screen: 'loading', // loading | title | howto | keys | select | online | play
    paused: false, reducedShake: false, showHitboxes: false,
    game: newGame(),
    cam: { x: 0, y: -120, zoom: 0.8, shake: 0, punch: 0 },
    sec: [RIG.makeSecondary(), RIG.makeSecondary()],
    hud: [{ shake: 0, last: 0 }, { shake: 0, last: 0 }],
    combo: [null, null], cutin: null,
    t: 0, light: 0, flash: 0, buttons: [], mouse: { x: 0, y: 0 },
    vicSfx: {},
    online: null,                 // set while playing online: { want, theirs, match, leaveAsk }
    onl: { view: 'menu', code: '', name: '', pw: '', jpw: '', focus: null, scroll: 0 }, // online menu screen state
  };
  const NET = window.NET;
  window.__rb = S; // exposed for automated play-testing

  // ------------------------------------------------------------------ input
  const KEYMAP = {
    KeyA: [0, 'l'], KeyD: [0, 'r'], KeyW: [0, 'u'], KeyS: [0, 'd'],
    KeyF: [0, 'light'], KeyG: [0, 'heavy'], KeyV: [0, 'light'], KeyB: [0, 'heavy'], KeyH: [0, 'a1'], KeyN: [0, 'a2'],
    ShiftLeft: [0, 'dodge'], KeyQ: [0, 'dodge'],
    ArrowLeft: [1, 'l'], ArrowRight: [1, 'r'], ArrowUp: [1, 'u'], ArrowDown: [1, 'd'],
    KeyK: [1, 'light'], KeyL: [1, 'heavy'], Comma: [1, 'light'], Period: [1, 'heavy'], Semicolon: [1, 'a1'], Slash: [1, 'a2'], ShiftRight: [1, 'dodge'],
    Numpad4: [1, 'light'], Numpad5: [1, 'heavy'], Numpad1: [1, 'light'], Numpad2: [1, 'heavy'], Numpad6: [1, 'a1'], Numpad3: [1, 'a2'], Numpad0: [1, 'dodge'],
  };
  // ---- player key bindings (rebindable on the KEYS screen, saved in localStorage)
  const ACTIONS = [['l', 'Left'], ['r', 'Right'], ['u', 'Up / Jump'], ['d', 'Down'], ['light', 'Light attack'], ['heavy', 'Heavy attack'], ['a1', 'Special'], ['a2', 'Power / MAX'], ['dodge', 'Dodge']];
  const DEFAULT_KEYMAP = Object.assign({}, KEYMAP);
  const DEFAULT_BINDS = [
    { l: 'KeyA', r: 'KeyD', u: 'KeyW', d: 'KeyS', light: 'KeyF', heavy: 'KeyG', a1: 'KeyH', a2: 'KeyN', dodge: 'ShiftLeft' },
    { l: 'ArrowLeft', r: 'ArrowRight', u: 'ArrowUp', d: 'ArrowDown', light: 'KeyK', heavy: 'KeyL', a1: 'Semicolon', a2: 'Slash', dodge: 'ShiftRight' }];
  let BINDS = DEFAULT_BINDS.map(b => Object.assign({}, b));
  try { const sv = JSON.parse(localStorage.getItem('rba_keys') || 'null'); if (sv && sv.length === 2) BINDS = DEFAULT_BINDS.map((d, p) => Object.assign({}, d, sv[p])); } catch (e) { /* no storage */ }
  function applyBinds() {
    for (const k in KEYMAP) delete KEYMAP[k];
    const custom = new Set(); BINDS.forEach(b => Object.values(b).forEach(c => custom.add(c)));
    // keep the spare default keys (V/B/Q, numpad…) unless that key is now used for something else
    for (const k in DEFAULT_KEYMAP) if (!custom.has(k)) KEYMAP[k] = DEFAULT_KEYMAP[k];
    BINDS.forEach((b, p) => { for (const act in b) KEYMAP[b[act]] = [p, act]; });
  }
  applyBinds();
  function saveBinds() { try { localStorage.setItem('rba_keys', JSON.stringify(BINDS)); } catch (e) { /* no storage */ } applyBinds(); }
  const keyName = c => !c ? '?' : /^Mouse/.test(c) ? ({ Mouse0: 'L-Click', Mouse1: 'M-Click', Mouse2: 'R-Click', Mouse3: 'Mouse 4', Mouse4: 'Mouse 5' }[c] || c) : c.replace(/^Key/, '').replace(/^Digit/, '').replace(/^Arrow(.*)/, (m, d) => ({ Left: '←', Right: '→', Up: '↑', Down: '↓' }[d])).replace(/^Numpad/, 'Num ')
    .replace('ShiftLeft', 'L-Shift').replace('ShiftRight', 'R-Shift').replace('ControlLeft', 'L-Ctrl').replace('ControlRight', 'R-Ctrl').replace('AltLeft', 'L-Alt').replace('Semicolon', ';').replace('Slash', '/').replace('Comma', ',').replace('Period', '.').replace('Space', 'Space');
  // menus read the default keys: a rebound key acts like the default key it replaced
  const SEL_ALIAS = [{ l: 'KeyA', r: 'KeyD', light: 'KeyF', heavy: 'KeyG' }, { l: 'ArrowLeft', r: 'ArrowRight', light: 'KeyK', heavy: 'KeyL' }];
  const held = [{}, {}], tapped = [{}, {}];
  function pressCode(code, repeat) {
    const m = KEYMAP[code]; if (!m) return false;
    if (!repeat && !held[m[0]][m[1]]) tapped[m[0]][m[1]] = true;
    downCodes.add(code); held[m[0]][m[1]] = true; return true;
  }
  function releaseCode(code) {
    const m = KEYMAP[code]; if (!m) { downCodes.delete(code); return false; }
    downCodes.delete(code);
    held[m[0]][m[1]] = [...downCodes].some(c => KEYMAP[c] && KEYMAP[c][0] === m[0] && KEYMAP[c][1] === m[1]);
    return true;
  }
  // P1 control presets: keyboard only, or keyboard + mouse (left click light, right click heavy)
  const P1_KEYBOARD = DEFAULT_BINDS[0];
  const P1_MOUSE = { l: 'KeyA', r: 'KeyD', u: 'KeyW', d: 'KeyS', light: 'Mouse0', heavy: 'Mouse2', a1: 'KeyE', a2: 'KeyQ', dodge: 'ShiftLeft' };
  const usesMouse = () => Object.values(BINDS[0]).concat(Object.values(BINDS[1])).some(c => /^Mouse/.test(c));
  function setControls(mouse) { BINDS[0] = Object.assign({}, mouse ? P1_MOUSE : P1_KEYBOARD); saveBinds(); S.rebind = null; clearKeys(); }
  const downCodes = new Set();
  function clearKeys() {
    downCodes.clear();
    held[0] = {}; held[1] = {}; tapped[0] = {}; tapped[1] = {};
  }
  window.addEventListener('keydown', e => {
    if (S.screen === 'loading') return;
    if ((S.screen === 'keys' || (S.screen === 'play' && S.paused && S.keysOpen)) && S.rebind) { // waiting for the new key
      e.preventDefault(); if (e.repeat) return;
      if (e.code !== 'Escape') { const [p, act] = S.rebind;
        BINDS.forEach(b => { for (const a2 in b) if (b[a2] === e.code) b[a2] = BINDS[p][act]; }); // swap if the key was taken
        BINDS[p][act] = e.code; saveBinds(); AUDIO.play('select'); }
      S.rebind = null; return;
    }
    if (S.screen === 'keys' || S.screen === 'howto') { if (!e.repeat && (e.code === 'Escape' || e.code === 'Backspace' || (S.screen === 'howto' && (e.code === 'Enter' || e.code === 'KeyI')))) { S.screen = 'title'; AUDIO.play('select'); } return; }
    if (pressCode(e.code, e.repeat)) e.preventDefault();
    if (e.repeat) return;
    AUDIO.init();
    if (S.screen === 'online') { onlineKey(e); return; }
    if (S.screen === 'select') { if (e.code === 'Tab') e.preventDefault(); const km = KEYMAP[e.code], sc = (km && SEL_ALIAS[km[0]][km[1]]) || e.code; if (S.online) selectKeyOnline(sc); else selectKey(sc); return; }
    if (e.code === 'KeyM') toggleMute();
    else if (e.code === 'KeyR' && (S.screen === 'title' || S.paused)) toggleShake();
    else if (e.code === 'KeyV' && (S.screen === 'title' || S.paused)) toggleFx();
    else if (e.code === 'Digit1' && S.screen === 'title') startMatch(true);
    else if (e.code === 'Digit2' && S.screen === 'title') startMatch(true, '2v2');
    else if (e.code === 'Digit3' && S.screen === 'title') startMatch(true, 'br');
    else if (e.code === 'KeyO' && S.screen === 'title') openOnline();
    else if (e.code === 'KeyI' && S.screen === 'title') { S.screen = 'howto'; AUDIO.play('select'); }
    else if (e.code === 'KeyC' && S.screen === 'title') { setControls(!usesMouse()); AUDIO.play('select'); }
    else if (e.code === 'KeyK' && S.screen === 'title') { S.screen = 'keys'; S.rebind = null; AUDIO.play('select'); }
    else if (e.code === 'Enter' || e.code === 'NumpadEnter') onConfirm();
    else if (e.code === 'Escape' || e.code === 'KeyP') onBack(e.code);
    else if (e.code === 'Backquote') S.showHitboxes = !S.showHitboxes;
    if (e.code === 'Space' && S.screen === 'title') { onConfirm(); e.preventDefault(); }
  });
  window.addEventListener('keyup', e => {
    if (releaseCode(e.code)) e.preventDefault();
  });
  // ---- mouse buttons act like keys (codes Mouse0 = left, Mouse1 = middle, Mouse2 = right, Mouse3/4 = side buttons)
  window.addEventListener('mouseup', e => { releaseCode('Mouse' + e.button); });
  canvas.addEventListener('contextmenu', e => e.preventDefault()); // right click is an attack, not a menu
  window.addEventListener('blur', () => { clearKeys(); });
  window.addEventListener('paste', e => { if (S.screen === 'online' && S.onl.view === 'join' && NET.status !== 'connecting') { S.onl.code = NET.cleanCode((e.clipboardData || window.clipboardData).getData('text')); e.preventDefault(); } });
  function rawInputs() {
    const r = [0, 1].map(i => {
      const o = { pressed: tapped[i] };
      for (const k of Object.keys(held[i])) o[k] = !!(held[i][k] || tapped[i][k]);
      return o;
    });
    tapped[0] = {}; tapped[1] = {};
    return r;
  }

  canvas.addEventListener('mousemove', e => { const p = toLogical(e); S.mouse = p; });
  canvas.addEventListener('mousedown', e => {
    AUDIO.init();
    if ((S.screen === 'keys' || (S.screen === 'play' && S.paused && S.keysOpen)) && S.rebind) { // a mouse button can be bound too
      e.preventDefault(); const [p, act] = S.rebind, code = 'Mouse' + e.button;
      BINDS.forEach(b => { for (const a2 in b) if (b[a2] === code) b[a2] = BINDS[p][act]; });
      BINDS[p][act] = code; saveBinds(); S.rebind = null; AUDIO.play('select'); return;
    }
    const p = toLogical(e);
    for (const b of S.buttons) if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) { b.action(); AUDIO.play('select'); return; }
    if (S.screen === 'play' && !S.paused && pressCode('Mouse' + e.button, false)) e.preventDefault();
  });
  canvas.addEventListener('auxclick', e => e.preventDefault());
  function toLogical(e) {
    const r = canvas.getBoundingClientRect(), dpr = canvas.width / r.width;
    return { x: ((e.clientX - r.left) * dpr - offX) / scale, y: ((e.clientY - r.top) * dpr - offY) / scale };
  }

  function toggleMute() { AUDIO.toggleMute(); }
  function toggleShake() { S.reducedShake = !S.reducedShake; }
  function toggleFx() {
    SA.setFxLevel(SA.fxLevel() === 'high' ? 'low' : 'high');
    SPEED.manual = true; store('rba_fx_manual', '1');                                   // the player chose: no auto changes
    if (SA.fxLevel() === 'high' && SPEED.lowRes) { SPEED.lowRes = false; store('rba_res', ''); resize(); }
    S.notice = null;
  }
  function onConfirm() {
    if (S.screen === 'title') startMatch(false);
    else if (S.game.phase === 'victory' && S.game.phaseT > 40) { if (S.online) requestRematch(); else doRematch(); }
    else if (S.paused) S.paused = false;
  }
  function onBack(code) {
    if (S.screen !== 'play') return;
    if (S.game.phase === 'victory') { if (code === 'Escape') { if (S.online) onlineToSelect(true); else startMatch(S.cpu, S.mode); } return; }
    if (S.paused && S.keysOpen) { S.keysOpen = false; S.rebind = null; return; } // keys panel → back to the menu
    // ESC menu: the fight keeps running behind it (no pause)
    S.paused = !S.paused; S.keysOpen = false;
  }
  // title → CHARACTER SELECT → fight
  function startMatch(cpu, mode) {
    S.cpu = !!cpu; S.mode = mode || 'duel'; if (!S.brN) S.brN = 6;
    AUDIO.init(); AUDIO.startMusic(); AUDIO.play('select');
    const R = window.RB.ROSTER;
    const prev = S.game.chars || ['ramo', 'abdo'];
    S.sel = [{ i: Math.max(0, R.indexOf(prev[0])), ok: false }, { i: Math.max(0, R.indexOf(prev[1])), ok: false }];
    S.screen = 'select';
  }
  // ---- maps: small ones for 2-4 fighters (1v1, 2v2), big ones for 4-8 (royale)
  const MAPLIST = {
    small: [['rooftop', 'MARRAKECH ROOFTOP'], ['tanger', 'TANGER'], ['meknes', 'MEKNES'], ['ifrane', 'IFRANE']],
    big: [['rooftop', 'MARRAKECH ROOFTOP'], ['chaouen', 'CHEFCHAOUEN'], ['fes', 'FES'], ['sahara', 'MERZOUGA']],
  };
  S.mapPick = { small: 0, big: 0 };
  const mapKind = () => S.mode === 'br' ? 'big' : 'small';
  function curMapEntry() { const k = mapKind(), L = MAPLIST[k]; return L[S.mapPick[k] % L.length]; }
  function stepMap(d) { const k = mapKind(), n = MAPLIST[k].length; S.mapPick[k] = (S.mapPick[k] + d + n) % n; AUDIO.play('select'); }
  // online: only the host picks the map; everyone else just sees it change
  function setMapById(id) { const k = mapKind(), i = MAPLIST[k].findIndex(e => e[0] === id); if (i >= 0 && S.mapPick[k] !== i) { S.mapPick[k] = i; AUDIO.play('select'); } }
  function sendMap() { if (S.online && NET.role === 'host') NET.send({ t: 'map', s: NET.me, id: curMapEntry()[0] }); }
  function hostStepMap(d) { if (!S.online || NET.role !== 'host') return; stepMap(d); sendMap(); }
  function selectKey(code) {
    const R = window.RB.ROSTER, n = R.length;
    const move = (pl, d) => { if (!S.sel[pl].ok) { S.sel[pl].i = (S.sel[pl].i + d + n) % n; AUDIO.play('select'); } };
    const ok = pl => { S.sel[pl].ok = true; AUDIO.play('start'); };
    if (code === 'KeyA') move(0, -1); else if (code === 'KeyD') move(0, 1);
    else if (code === 'KeyF' || code === 'KeyV') ok(0); else if (code === 'KeyG' || code === 'KeyB') S.sel[0].ok = false;
    else if (!S.cpu && code === 'ArrowLeft') move(1, -1); else if (!S.cpu && code === 'ArrowRight') move(1, 1);
    else if (!S.cpu && (code === 'KeyK' || code === 'Comma' || code === 'Numpad4')) ok(1); else if (!S.cpu && (code === 'KeyL' || code === 'Period')) S.sel[1].ok = false;
    else if (code === 'Enter' || code === 'NumpadEnter' || code === 'Space') { ok(0); if (!S.cpu) ok(1); }
    else if (code === 'Escape') { S.screen = 'title'; return; }
    else if (code === 'KeyQ') stepMap(-1); else if (code === 'KeyE') stepMap(1);
    else if (code === 'Tab' && S.mode !== 'duel') { S.cpu = !S.cpu; S.sel[1].ok = false; AUDIO.play('select'); }
    else if (S.mode === 'br' && (code === 'KeyW' || code === 'ArrowUp')) { S.brN = Math.min(8, S.brN + 1); AUDIO.play('select'); }
    else if (S.mode === 'br' && (code === 'KeyS' || code === 'ArrowDown')) { S.brN = Math.max(S.cpu ? 2 : 3, S.brN - 1); AUDIO.play('select'); }
    if (S.cpu && S.sel[0].ok && !S.sel[1].ok) { // CPU picks someone else at random
      let r; do { r = Math.floor(Math.random() * n); } while (r === S.sel[0].i && n > 1);
      S.sel[1] = { i: r, ok: true };
    }
    if (S.sel[0].ok && S.sel[1].ok) beginFight();
  }
  function beginFight() {
    const R = window.RB.ROSTER, rnd = () => R[Math.floor(Math.random() * R.length)];
    const p1 = R[S.sel[0].i], p2 = R[S.sel[1].i];
    S.humans = S.cpu ? 1 : 2;
    if (S.mode === '2v2') { // P1 + partner (P2 or a CPU) vs two CPUs
      S.game.chars = [p1, p2, rnd(), rnd()]; S.game.teams = [0, 0, 1, 1];
    } else if (S.mode === 'br') { // everyone for themselves, 2 to 8 fighters
      const n = Math.max(S.humans, S.brN || 6);
      S.game.chars = [p1, p2].slice(0, Math.min(n, 2)); while (S.game.chars.length < n) S.game.chars.push(rnd());
      S.game.teams = S.game.chars.map((c, i) => i);
    } else { S.game.chars = [p1, p2]; S.game.teams = [0, 1]; }
    S.game.mode = S.mode === 'br' && S.game.chars.length === 2 ? 'duelbig' : S.mode;
    S.game.shortHit = false; // local play keeps the full hit freeze
    const mp = curMapEntry()[0]; S.game.map = mp === 'rooftop' ? null : mp;
    S.screen = 'play'; S.paused = false; doRematch(true); AUDIO.play('start');
  }
  function doRematch(quiet) {
    rematch(S.game); FX.clear(); SA.reset(); S.light = 0; S.flash = 0; S.vicSfx = {}; S.cutin = null;
    const N = S.game.fighters.length;
    S.combo = S.game.fighters.map(() => null);
    S.sec = S.game.fighters.map(() => RIG.makeSecondary());
    S.hud = S.game.fighters.map(() => ({ shake: 0, last: 0 }));
    if (N === 2 && !S.online) S.humans = S.cpu ? 1 : 2;
    S.cam.x = 0; S.cam.y = -120; S.cam.zoom = 0.8; S.paused = false;
    clearKeys();
    if (!quiet) AUDIO.play('start');
  }
  function toTitle() { S.screen = 'title'; S.paused = false; doRematch(true); }

  // ------------------------------------------------------------------ online
  // Host = P1 (left), guest = P2 (right). Each player picks their own fighter; the host starts every match and
  // rematch and sends the fighters + input delay, then both run the same lockstep simulation (js/net.js).
  function openOnline() {
    AUDIO.init(); AUDIO.startMusic(); AUDIO.play('select');
    if (NET.status === 'error') NET.status = 'off';
    S.screen = 'online'; S.onl = { view: 'menu', code: '', name: S.onl.name || '', pw: S.onl.pw || '', jpw: '', focus: null, scroll: 0 };
  }
  function onlineKey(e) {
    const code = e.code, busy = NET.status === 'connecting' || NET.status === 'waiting';
    if (code === 'Escape' && !inLobby()) {
      if (busy || NET.status === 'error') { NET.leave(); S.onl.view = S.onl.view === 'join' ? 'join' : 'menu'; return; }
      if (S.onl.focus) { S.onl.focus = null; return; }
      if (S.onl.view === 'join' || S.onl.view === 'pw') { S.onl.view = 'menu'; return; }
      NET.browse(false);
      S.screen = 'title'; return;
    }
    if (NET.status === 'error') { if (code === 'Enter' || code === 'NumpadEnter') NET.status = 'off'; return; }
    if (inLobby()) {
      if (code === 'Escape') { NET.leave(); S.onl.view = 'menu'; }
      else if ((code === 'Enter' || code === 'NumpadEnter') && NET.role === 'host') lobbyStart();
      else if (code === 'KeyC' && NET.role === 'host') NET.setCpu(!NET.cpu);
      return;
    }
    if (busy) return;
    if (S.onl.focus) { // typing into a text box (room name / password)
      const f = S.onl.focus, max = f === 'name' ? 20 : 12;
      if (code === 'Backspace') S.onl[f] = S.onl[f].slice(0, -1);
      else if (code === 'Tab') S.onl.focus = S.onl.view === 'menu' ? (f === 'name' ? 'pw' : 'name') : f;
      else if (code === 'Enter' || code === 'NumpadEnter') { S.onl.focus = null; if (S.onl.view === 'pw') joinRoom(S.onl.code, S.onl.jpw); else if (S.onl.view === 'join') joinOnline(); }
      else if (e.key && e.key.length === 1 && /[a-z0-9 _\-!?.]/i.test(e.key) && S.onl[f].length < max) S.onl[f] += f === 'name' ? e.key.toUpperCase() : e.key;
      e.preventDefault(); return;
    }
    if (S.onl.view === 'pw') { if (code === 'Enter' || code === 'NumpadEnter') joinRoom(S.onl.code, S.onl.jpw); else S.onl.focus = 'jpw'; return; }
    if (S.onl.view === 'menu') {
      if (code === 'KeyN') { S.onl.focus = 'name'; e.preventDefault(); return; }
      if (code === 'KeyP') { S.onl.focus = 'pw'; e.preventDefault(); return; }
      if (code === 'KeyH' || code === 'Digit1') hostOnline('duel');
      else if (code === 'KeyT' || code === 'Digit3') hostOnline('2v2');
      else if (code === 'KeyR' || code === 'Digit4') hostOnline('br');
      else if (code === 'KeyJ' || code === 'Digit2') S.onl.view = 'join';
      return;
    }
    if (code === 'Backspace') S.onl.code = S.onl.code.slice(0, -1);
    else if (code === 'Enter' || code === 'NumpadEnter') joinOnline();
    else if (e.key && e.key.length === 1 && /[a-z0-9]/i.test(e.key)) S.onl.code = NET.cleanCode(S.onl.code + e.key);
    e.preventDefault();
  }
  function hostOnline(mode) { AUDIO.play('select'); S.onl.focus = null; NET.browse(false); NET.host(mode || 'duel', { name: S.onl.name.trim() || 'ROOM ' + (((Math.random() * 900) | 0) + 100), pw: S.onl.pw }); }
  function joinOnline() { if (S.onl.code.length === 5) { AUDIO.play('select'); NET.browse(false); NET.join(S.onl.code, S.onl.jpw); } }
  function joinRoom(code, pw) { S.onl.code = code; S.onl.focus = null; AUDIO.play('select'); NET.browse(false); NET.join(code, pw); }
  // a text box drawn on the canvas; click it to type
  function textBox(label, key, x, y, w, ph, hide) {
    const on = S.onl.focus === key, v = S.onl[key];
    ctx.fillStyle = on ? 'rgba(244,181,46,0.18)' : 'rgba(255,255,255,0.08)'; ctx.fillRect(x, y, w, 40);
    ctx.strokeStyle = on ? '#f4b52e' : 'rgba(255,240,225,0.45)'; ctx.lineWidth = 2; ctx.strokeRect(x, y, w, 40);
    ctx.textAlign = 'left'; ctx.font = `700 13px ${UI}`; ctx.fillStyle = 'rgba(255,240,225,0.75)'; ctx.fillText(label, x + 2, y - 11);
    ctx.font = `700 19px ${UI}`; ctx.fillStyle = v ? '#fff3e6' : 'rgba(255,240,225,0.35)';
    ctx.fillText((v ? (hide ? '•'.repeat(v.length) : v) : ph) + (on && (S.t / 25 | 0) % 2 ? '|' : ''), x + 12, y + 21);
    ctx.textAlign = 'center';
    S.buttons.push({ x, y, w, h: 40, action: () => { S.onl.focus = key; } });
  }
  // 2v2 / royale rooms wait in a lobby until the host presses START
  const inLobby = () => S.screen === 'online' && NET.mode !== 'duel' && !NET.started && (NET.status === 'waiting' || NET.status === 'connected');
  function lobbyStart() { if (NET.players.length >= 2 && NET.startRoom()) AUDIO.play('start'); }
  const MODE_NAME = { duel: '1 VS 1', '2v2': '2 VS 2', br: 'BATTLE ROYALE' };
  // everyone's label in online HUDs: YOU / P2… for humans, CPU for the rest
  function onlineTag(i) { return i === NET.me ? 'YOU' : i < (S.humans || 2) ? 'P' + (i + 1) : 'CPU'; }
  function enterOnlineSelect(players) {
    AUDIO.play('start');
    const H = Math.max(2, players.length);
    S.online = { want: false, wants: new Set(), match: 0, leaveAsk: 0, cfg: null };
    startMatch(false, NET.mode);
    S.humans = H;
    S.sel = Array.from({ length: H }, (_, k) => ({ i: k % window.RB.ROSTER.length, ok: false }));
    sendSel(); sendMap();
  }
  NET.on('connected', () => enterOnlineSelect([0, 1]));
  NET.on('go', m => enterOnlineSelect(m.players));
  NET.on('room', () => { if (S.screen === 'online') AUDIO.play('select'); });
  NET.on('lost', () => { S.online = null; S.paused = false; S.screen = 'online'; S.onl.view = 'menu'; doRematch(true); });
  NET.on('error', () => { if (S.online) { S.online = null; S.screen = 'online'; doRematch(true); } });
  NET.on('sel', m => {
    if (!S.online || S.screen !== 'select' || !S.sel[m.from]) return;
    S.sel[m.from] = { i: m.i, ok: !!m.ok };
    if (m.ok) AUDIO.play('start');
    sendMap();
    maybeStartOnline();
  });
  NET.on('map', m => { if (S.online && NET.role !== 'host' && m.id) setMapById(m.id); });
  NET.on('start', m => startOnlineFight(m));
  NET.on('rematch', m => { if (!S.online) return; S.online.wants.add(m.from); hostMaybeRematch(); });
  NET.on('toselect', () => onlineToSelect(false));
  function sendSel() { const s = S.sel[NET.me]; NET.send({ t: 'sel', s: NET.me, i: s.i, ok: s.ok }); }
  function selectKeyOnline(code) {
    const R = window.RB.ROSTER, n = R.length, s = S.sel[NET.me];
    if (code === 'Escape') { leaveOnline(); return; }
    if (code === 'KeyQ' || code === 'KeyE') { hostStepMap(code === 'KeyQ' ? -1 : 1); return; }
    if (code === 'KeyA' || code === 'ArrowLeft') { if (!s.ok) { s.i = (s.i - 1 + n) % n; AUDIO.play('select'); } }
    else if (code === 'KeyD' || code === 'ArrowRight') { if (!s.ok) { s.i = (s.i + 1) % n; AUDIO.play('select'); } }
    else if (['KeyF', 'KeyV', 'KeyK', 'Comma', 'Enter', 'NumpadEnter', 'Space', 'Numpad4'].includes(code)) { if (!s.ok) { s.ok = true; AUDIO.play('start'); } }
    else if (['KeyG', 'KeyB', 'KeyL', 'Period', 'Backspace'].includes(code)) s.ok = false;
    else return;
    sendSel(); maybeStartOnline();
  }
  function maybeStartOnline() {
    if (NET.role !== 'host' || S.screen !== 'select' || !S.sel.every(x => x.ok)) return;
    const R = window.RB.ROSTER, rnd = () => R[Math.floor(Math.random() * R.length)], H = S.sel.length;
    const chars = S.sel.map(x => R[x.i]);
    let teams;
    const cpu = NET.cpu !== false;
    if (NET.mode === '2v2') { if (cpu) while (chars.length < 4) chars.push(rnd()); teams = [0, 0, 1, 1].slice(0, chars.length); if (chars.length === 2) teams = [0, 1]; } // P1+P2 vs P3+P4 (CPUs fill unless turned off)
    else if (NET.mode === 'br') { if (cpu) while (chars.length < Math.max(H, S.brN || 6)) chars.push(rnd()); teams = chars.map((c, i) => i); }
    else teams = [0, 1];
    const mode = NET.mode !== 'duel' && chars.length === 2 ? 'duelbig' : NET.mode;
    const mp = curMapEntry()[0];
    hostStart({ chars, teams, mode, humans: H, map: mp === 'rooftop' ? null : mp });
  }
  function hostStart(cfg) {
    const match = (S.online.match || 0) + 1, delay = NET.pickDelay();
    const m = Object.assign({ t: 'start', delay, match }, cfg);
    NET.send(m);
    startOnlineFight(m);
  }
  function startOnlineFight(m) {
    if (!S.online) return;
    S.online.want = false; S.online.wants = new Set(); S.online.match = m.match; S.online.leaveAsk = 0;
    S.online.cfg = { chars: m.chars.slice(), teams: m.teams.slice(), mode: m.mode, humans: m.humans, map: m.map || null };
    if (m.map) setMapById(m.map);
    S.game.chars = m.chars.slice(); S.game.map = m.map || null; S.game.mode = m.mode; S.game.teams = m.teams.slice(); S.humans = m.humans; S.mode = NET.mode;
    S.game.shortHit = true; // online: hits freeze the game only briefly (a long freeze reads as lag) — same on every computer
    S.screen = 'play'; S.paused = false; doRematch(true); AUDIO.play('start');
    NET.startLockstep(m.delay, m.match, m.humans);
  }
  function hostMaybeRematch() {
    if (NET.role !== 'host' || !S.online || !S.online.cfg || S.screen !== 'play') return;
    if (S.online.wants.size >= S.online.cfg.humans) hostStart(S.online.cfg);
  }
  function requestRematch() {
    if (!S.online || S.online.want) return;
    S.online.want = true; S.online.wants.add(NET.me); AUDIO.play('select');
    NET.send({ t: 'rematch', s: NET.me });
    hostMaybeRematch();
  }
  function onlineToSelect(tellFriend) {
    if (!S.online) return;
    if (tellFriend) NET.send({ t: 'toselect', s: NET.me });
    NET.stopLockstep();
    S.online.want = false; S.online.wants = new Set();
    const keep = S.sel.map(x => x.i);
    startMatch(false, NET.mode);
    S.sel = keep.map(i => ({ i, ok: false }));
    sendSel();
  }
  function leaveOnline() {
    NET.leave(); S.online = null; S.paused = false;
    S.screen = 'online'; S.onl = { view: 'menu', code: '', name: S.onl.name || '', pw: S.onl.pw || '', jpw: '', focus: null, scroll: 0 }; doRematch(true);
  }

  // ------------------------------------------------------------------ events
  // Ramo-style flavour for every fighter's punches/kicks: themed debris + a comic word per combo hit, a big one on the finisher
  const HITTHEME = {
    ramo: { shape: 'tooth', col: '#8dffa6', words: ['TING!', 'SNAP!', 'CHOMP!'] },
    abdo: { shape: 'claw', col: '#ff8a2a', words: ['SWIPE!', 'RAWR!', 'ROAR!!'] },
    zoubir: { shape: 'drop', col: '#7fd3ff', words: ['PUMP!', 'FLEX!', 'TRICEPS!!'] },
    rikky: { shape: 'steam', col: '#4aa8ff', words: ['SIZZLE!', 'CLANG!', 'BON APPÉTIT!'] },
    kalimiro: { shape: 'ball', col: '#ffc21a', words: ['SWISH!', 'CROSS!', 'POSTERIZED!'] },
    rouge: { shape: 'steam', col: '#b9a8e8', words: ['PUFF!', 'CLOUD!', 'VAPED!!'] },
    masteri: { shape: 'laugh', col: '#9b7bff', words: ['LOL!', 'BEEP!', 'TROLLED!'] },
    bishop: { shape: 'brick', col: '#c0582f', words: ['THUD!', 'CLONK!', 'BONK!!'] },
    eshiro: { shape: 'star', col: '#ffb020', words: ['HAAA!', 'ORA!', 'OVER 9000!!'] },
    razzor: { shape: 'brick', col: '#6b6b78', words: ['CLANK!', 'GAINZ!', 'LIGHTWEIGHT!!'] },
    jokafi: { shape: 'bubble', col: '#7fd8ff', words: ['BOO!', 'SPOOKY!', 'HAUNTED!!'] },
    hsina: { shape: 'laugh', col: '#b6ff5a', words: ['GG EZ!', 'L!', 'SKILL ISSUE!!'] },
    buoya: { shape: 'bubble', col: '#9dff3a', words: ['ZAP!', 'MEOW!', 'ABDUCTED!!'] },
    mayyoue: { shape: 'star', col: '#a64dff', words: ['CURSED!', 'EH?!', 'LEGENDARY!!'] },
  };
  function themedHit(ev) {
    const att = S.game.fighters[ev.by]; if (!att || !/^[a-z]{1,3}_(p1|p2|p3|k1|k2|ap|ak|up|sweep|stomp|dair)$/.test(ev.move || '')) return;
    const th = HITTHEME[att.char]; if (!th) return;
    const fin = ev.finisher, step = Math.min(2, Math.max(0, (ev.chain || 1) - 1));
    FX.chunks(ev.x, ev.y, ev.dirX, th.shape, th.col, fin ? 9 : 4, fin ? 1.5 : 1);
    if (fin) {
      FX.word(ev.x + ev.dirX * 30, ev.y - 90, th.words[2], th.col, 62);
      FX.add({ kind: 'ring', x: ev.x, y: ev.y, life: 20, r0: 20, r1: 170, color: th.col });
      FX.glint(ev.x, ev.y - 20, true, th.col);
    } else if (ev.chain >= 1) FX.word(ev.x + ev.dirX * 20, ev.y - 55, th.words[step === 2 ? 1 : step], th.col, 30 + step * 6);
  }
  const HITWORDS = {
    pounce: ['RAWR!', '#ffb347', 54], laserEnd: ['ZZAP!', '#ff5a5a'], eyeTigerEnd: ['EYE OF THE TIGER!', '#ff5a5a', 62], tigerrushFin: ['ROAR!!', '#ffb347', 64],
    card: ['SNAP!', '#ffffff', 34], royalace: ['ROYAL ACE!', '#ff5a6a', 60], allin: ['ALL IN!', '#ff5a6a'], tricepsSlam: ['FLEX!', '#ff5a6a', 56], fullhouseSlam: ['FULL HOUSE!', '#ff5a6a', 64],
    bottletoss: ['PUFF!', '#b9a8e8', 40], foamEnd: ['CLOUDED!', '#d8ccf5', 50], smokeLariat: ['LARIAT!', '#e8508f', 60], lastround: ['CLOUD NINE!', '#b9a8e8', 64],
    honk: ['BEEP BEEP!', '#9b7bff', 46], whisky: ['SMASH!', '#e0902a', 54], yap: ['BLA!', '#ffffff', 30], roadtrip: ['ROAD TRIP!', '#9b7bff', 62], trolled: ['TROLLED!', '#9b7bff', 70], nightclub: ['PARTY!', '#ff5ad2', 70],
    sledge: ['BONK!', '#8bc34a', 52], wall: ['BUILT!', '#8bc34a', 60], hayBig: ['HAY DAY!', '#e8c55a', 62],
    chestpass: ['BOUNCE PASS!', '#ffc21a', 40], crossover: ['ANKLES!', '#ffc21a', 52], slamdunk: ['SLAM DUNK!', '#ffc21a', 66], buzzerBoom: ['BUZZER BEATER!', '#ff8a1a', 66],
    noseram: ['BONK!', '#7cc4ff'], hotpan: ['SIZZLE!', '#ffb347'], pot: ['SOUP!', '#ffb347', 56], bigsneeze: ['BLESS YOU!', '#cfe8ff', 60],
  };
  function handleEvents() {
    const g = S.game;
    for (const ev of g.events) {
      const f = g.fighters[ev.who];
      switch (ev.type) {
        case 'sfx': { const src = g.fighters[ev.by != null ? ev.by : ev.who]; AUDIO.play(ev.name, src ? Object.assign({ ch: src.char }, ev) : ev); break; }
        case 'special': { const sf = g.fighters[ev.who]; if (sf) AUDIO.special(sf.char, ev.name, ev.type); break; }
        case 'hit': {
          if ((ev.heavy || ev.kb > 12) && g.fighters[ev.who]) AUDIO.voice(g.fighters[ev.who].char, 'hurt');
          const col = ev.by === 0 ? '#ffd65a' : '#8dffa6';
          FX.spark(ev.x, ev.y, ev.dirX, ev.angle, ev.heavy || ev.kb > 15, col);
          { const att = g.fighters[ev.by]; // Razzor's punches and kicks land with a big comic impact burst (bigger as the combo grows)
            if (att && att.char === 'razzor' && /^rz_/.test(ev.move || '')) FX.add({ kind: 'art', name: 'pump', x: ev.x + ev.dirX * 10, y: ev.y, life: 16, size: 150 + Math.min(90, (ev.chain || 1) * 18) + (ev.heavy ? 60 : 0), dir: ev.dirX }); }
          if (ev.move === 'whisky') { FX.chunks(ev.x, ev.y, ev.dirX, 'drop', '#c87a2a', 10, 1.3); AUDIO.play('ting'); } // glass + whisky splash
          if (ev.move === 'chomp') FX.word(ev.x, ev.y - 70, 'CLACK!', '#8dffa6', 52);
          else if (ev.move === 'tooth') FX.word(ev.x + ev.dirX * 20, ev.y - 50, 'TING!', '#e9fbff', 34);
          else if (ev.move === 'frenzyThrow') FX.word(ev.x, ev.y - 70, 'DEATH ROLL!', '#8dffa6', 56);
          else if (ev.move === 'apex') FX.word(ev.x, ev.y - 110, 'APEX PREDATOR!', '#8dffa6', 64);
          else if (HITWORDS[ev.move]) FX.word(ev.x, ev.y - 70, HITWORDS[ev.move][0], HITWORDS[ev.move][1], HITWORDS[ev.move][2] || 48);
          else themedHit(ev);
          S.hud[ev.who].shake = 18;
          if (ev.heavy && !S.reducedShake) S.cam.punch = 0.035;
          break;
        }
        case 'combo': S.combo[ev.by] = { hits: ev.hits, dmg: ev.dmg, t: 0 }; if (ev.hits >= 3) AUDIO.play('combo', ev);
          if (ev.hits === 5) AUDIO.voice('announcer', 'combo'); else if (ev.hits === 8) AUDIO.voice('announcer', 'unstoppable'); else if (ev.hits === 12) AUDIO.voice('announcer', 'insane');
          break;
        case 'super': { const keepMap = /SAIYAN/.test(ev.name || ''); // Eshiro's transform: no flash, no dimming of the map
          if (!ev.quiet) { S.cutin = { who: ev.who, name: ev.name, duration: g.superFlash, max: ev.max, keepMap }; S.flash = keepMap ? 0 : ev.max ? 0.8 : 0.5; } }
          { const sf = g.fighters[ev.who]; if (sf) AUDIO.special(sf.char, ev.name, 'super'); if (ev.max) AUDIO.voice('announcer', 'maximum', { delay: 0.5 }); } break;
        case 'eruption': FX.word(ev.x, ev.y - 40, '!!', '#8dffa6', 64, 0); break;
        case 'grab': { const ff = g.fighters[ev.who]; FX.word(ff.x + ff.facing * 80, ff.y - 170, ev.text || 'CHOMP!', ev.text ? '#ffb347' : '#8dffa6', 56); break; }
        case 'rosterHit': FX.glint(ev.x, ev.y, true, '#ffffff'); break;
        case 'rosterPop': FX.dust(ev.x, ev.y, 6, 30); break;
        case 'tricepsSlam': FX.word(ev.x, ev.y - 230, 'TRICEPS!!', '#ff5a6a', 72, -0.05); FX.dust(ev.x, ev.y, 14, 120); break;
        case 'noseRam': { const ff = g.fighters[ev.who]; FX.word(ff.x + ff.facing * 70, ff.y - 210, 'HONK!', '#7cc4ff', 44); break; }
        case 'smokeCloud': FX.dust(ev.x, ev.y, 10, 120); break;
        case 'kegBurst': FX.dust(ev.x, ev.y, 16, 120); FX.add({ kind: 'ring', x: ev.x, y: ev.y, life: 16, r0: 30, r1: 150, color: '#c9b8f0' }); break;
        case 'vapePuff': FX.dust(ev.x, ev.y, 10, 70); FX.add({ kind: 'art', name: 'vapeball', x: ev.x, y: ev.y, life: 22, size: 110, dir: ev.dir }); break;
      case 'domain': FX.word(ev.x, ev.y - 560, 'DOMAIN EXPANSION!', '#c24bff', 90); for (let i = 0; i < 3; i++) FX.add({ kind: 'ring', x: ev.x, y: ev.y - 100, life: 16 + i * 5, r0: 60, r1: 500 + i * 160, color: i % 2 ? '#ffffff' : '#b040ff' }); FX.dust(ev.x, ev.y, 20, 300); break;
      case 'spiritBlast': FX.word(ev.x, ev.y - 480, 'SPIRIT INFERNO!', '#7fe8ff', 100); for (let i = 0; i < 4; i++) FX.add({ kind: 'ring', x: ev.x, y: ev.y - 120, life: 14 + i * 4, r0: 80, r1: 440 + i * 140, color: i % 2 ? '#ffb030' : '#7fe8ff' }); FX.dust(ev.x, ev.y, 24, 400); break;
        case 'bonk': FX.word(ev.x, ev.y - 150, 'BONK!', '#ffd84a', 64); FX.dust(ev.x, ev.y, 10, 60); FX.add({ kind: 'ring', x: ev.x, y: ev.y - 4, life: 12, r0: 20, r1: 110, color: '#f2e0b0' }); break;
        case 'honk': { const ff = g.fighters[ev.who]; FX.add({ kind: 'ring', x: ff.x + ff.facing * 40, y: ff.y - 130, life: 10, r0: 10, r1: 60, color: '#9b7bff' }); break; }
        case 'wallUp': FX.dust(ev.x, ev.y, 12, 70); break;
        case 'crossover': { const ff = g.fighters[ev.who]; FX.dust(ff.x, ff.y, 6, 30); break; }
        case 'alleyToss': { const ff = g.fighters[ev.who]; FX.word(ff.x, ff.y - 260, 'ALLEY…', '#ffc21a', 40); break; }
        case 'dunk': FX.word(ev.x, ev.y - 250, '…OOP!', '#ffc21a', 60, -0.05); FX.dust(ev.x, ev.y, 14, 110); FX.add({ kind: 'ring', x: ev.x, y: ev.y - 20, life: 16, r0: 30, r1: 160, color: '#ffc21a' }); break;
        case 'buzzerBoom': FX.dust(ev.x, ev.y, 16, 140); FX.add({ kind: 'ring', x: ev.x, y: ev.y - 40, life: 18, r0: 40, r1: 200, color: '#ff8a1a' }); break;
        case 'sneeze': FX.word(ev.x, ev.y + 10, 'ACHOO!', '#cfe8ff', 40); FX.add({ kind: 'ring', x: ev.x, y: ev.y, life: 14, r0: 20, r1: 90, color: '#d8ffe0' }); break;
        case 'bigSneeze': { const ff = g.fighters[ev.who]; FX.word(ff.x + ff.facing * 300, ff.y - 380, 'AAACHOOO!!', '#cfe8ff', 110); for (let i = 0; i < 4; i++) FX.add({ kind: 'ring', x: ff.x + ff.facing * (120 + i * 140), y: ff.y - 230, life: 16 + i * 3, r0: 60, r1: 240 + i * 60, color: '#d8ffe0' }); break; }
        case 'dash': FX.dust(ev.x - ev.dir * 20, ev.y, 7, 40); FX.add({ kind: 'ring', x: ev.x - ev.dir * 30, y: ev.y - 60, life: 8, r0: 10, r1: 50, color: '#ffffff' }); break;
        case 'chaseDodge': { const ff = g.fighters[ev.who]; FX.add({ kind: 'ring', x: ff.x, y: ff.y - 80, life: 10, r0: 20, r1: 80, color: ev.who === 0 ? '#ffd65a' : '#8dffa6' }); break; }
        case 'gravityCancel': { const ff = g.fighters[ev.who]; FX.add({ kind: 'ring', x: ff.x, y: ff.y - 70, life: 12, r0: 50, r1: 10, color: '#c9b8ff' }); break; }
        case 'wallCling': FX.dust(ev.x, ev.y - 40, 5, 10); break;
        case 'wallJump': FX.dust(ev.x + (ev.side || 0) * 20, ev.y - 30, 8, 20); FX.add({ kind: 'ring', x: ev.x, y: ev.y - 60, life: 10, r0: 10, r1: 60, color: '#ffffff' }); if (!ev.climb) FX.word(ev.x - (ev.side || 0) * 40, ev.y - 150, 'KICK!', '#ffffff', 30); break;
        case 'chargeFull': { const ff = g.fighters[ev.who]; FX.add({ kind: 'ring', x: ff.x, y: ff.y - 90, life: 14, r0: 30, r1: 120, color: '#ffffff' }); FX.add({ kind: 'ring', x: ff.x, y: ff.y - 90, life: 18, r0: 20, r1: 160, color: '#ffd65a' }); AUDIO.play && AUDIO.play('ting'); break; }
        case 'cancel': { const ff = g.fighters[ev.who]; FX.add({ kind: 'ring', x: ff.x, y: ff.y - 70, life: 10, r0: 20, r1: 70, color: '#ffffff' }); break; }
        case 'shake': S.cam.shake = Math.max(S.cam.shake, ev.amount * (S.reducedShake ? 0.2 : 1)); break;
        case 'teaJump': SA.teaJump(ev.strength); break;
        case 'teaTip': SA.teaTip(); break;
        case 'land':
          if (ev.impact > 6) FX.dust(ev.x, ev.y, ev.impact > 11 ? 12 : 6);
          if (ev.impact > 11) FX.add({ kind: 'landing', x: ev.x, y: ev.y, life: 12, width: Math.min(85, ev.impact * 3.8), color: ev.who === 0 ? '#ffd65a' : '#8dffa6' });
          break;
        case 'bounce': FX.dust(ev.x, ev.y, 10, 50); break;
        case 'jump': FX.dust(ev.x, ev.y, 4); break;
        case 'djump': FX.add({ kind: 'ring', x: ev.x, y: ev.y, life: 12, r0: 8, r1: 46, color: ev.who === 0 ? '#ffd65a' : '#8dffa6' }); break;
        case 'toothSparkle': { const ff = g.fighters[ev.who]; FX.glint(ff.x + ff.facing * 62, ff.y - 112, false, '#ffffff'); break; }
        case 'toothStuck': FX.crack(ev.x, ev.y); FX.word(ev.x, ev.y - 60, 'THUNK.', '#ffffff', 34, 0.1); FX.dust(ev.x, ev.y, 8); break;
        case 'jawClose': { const ff = g.fighters[ev.who]; FX.add({ kind: 'ring', x: ff.x + ff.facing * 90, y: ff.y - 100, life: 12, r0: 30, r1: 120, color: '#8dffa6' }); break; }
        case 'dodge': break;
        case 'ringout': {
          { const lost = g.fighters[ev.who], alive = g.fighters.filter(x => x.stocks > 0).length;
            if (lost) AUDIO.voice(lost.char, 'ko', { force: true });
            if (lost && lost.stocks === 1 && alive > 1) AUDIO.voice('announcer', 'laststock', { delay: 0.6 });
            else if (lost && lost.stocks > 1) AUDIO.voice('announcer', 'ringout', { delay: 0.6 }); }
          const col = ev.by === 0 ? '#ffd65a' : '#8dffa6';
          FX.burst(ev.x, ev.y, col);
          S.cam.shake = Math.max(S.cam.shake, S.reducedShake ? 3 : 22);
          S.flash = 1;
          break;
        }
        case 'respawn': FX.glint(ev.x, ev.y - 60, true, '#ffffff'); break;
        case 'victory': { AUDIO.play('fanfare'); S.cutin = null; S.combo = [null, null];
          const wf = g.fighters[g.winner];
          AUDIO.voice('announcer', 'game');
          if (wf) { setTimeout(() => AUDIO.voice('announcer', 'win_' + wf.char) || AUDIO.voice('announcer', 'winner'), 1200); setTimeout(() => AUDIO.voice(wf.char, 'win', { force: true }), 2600); }
          break; }
        case 'finalKO': S.cutin = null; break;
      }
    }
    g.events.length = 0;
  }

  // ------------------------------------------------------------------ loop
  let acc = 0, last = performance.now();
  const renderHistory = new WeakMap();
  let renderAlpha = 1;
  function rememberPosition(object) {
    renderHistory.set(object, { x: object.x, y: object.y, dead: object.dead });
  }
  function renderPosition(object) {
    const old = renderHistory.get(object);
    if (!old || old.dead !== object.dead || Math.hypot(object.x - old.x, object.y - old.y) > 100) return object;
    return { ...object, x: old.x + (object.x - old.x) * renderAlpha, y: old.y + (object.y - old.y) * renderAlpha };
  }
  function advance(now) {
    let dt = Math.min(0.1, (now - last) / 1000); last = now;
    acc += dt;
    let steps = 0;
    while (acc >= 1 / 60 && steps < 5) { tick(); acc -= 1 / 60; steps++; }
    if (steps === 5) acc = 0;
  }
  // Smooth play on slow machines (online too: there one slow computer makes BOTH players wait). During a match, every ~4 s of play: below ~40 fps the effects go LOW, and if a
  // match still runs below ~30 fps on LOW the canvas drops to 720p. A player who picks the level (pause or title
  // menu) keeps it; picking HIGH also brings the full resolution back.
  function watchSpeed(now) {
    const dt = now - SPEED.last; SPEED.last = now;
    const g = S.game;
    if (S.screen !== 'play' || S.paused || !g || g.phase !== 'play' || g.frame < 180 || document.visibilityState !== 'visible' || dt > 120 || !fightersReady()) { SPEED.n = SPEED.sum = 0; return; }
    SPEED.n++; SPEED.sum += dt;
    if (SPEED.sum < 4000) return;
    const avg = SPEED.sum / SPEED.n; SPEED.n = SPEED.sum = 0;
    if (avg > 25 && SA.fxLevel() === 'high' && !SPEED.manual) {
      SA.setFxLevel('low'); S.notice = { text: 'EFFECTS SET TO LOW FOR SMOOTHER PLAY  •  CHANGE IT IN PAUSE (P)', t: 300 };
    } else if (avg > 34 && SA.fxLevel() === 'low' && !SPEED.lowRes) {
      SPEED.lowRes = true; store('rba_res', 'low'); resize(); S.notice = { text: 'LOWER RESOLUTION FOR SMOOTHER PLAY  •  EFFECTS HIGH IN PAUSE (P) UNDOES IT', t: 300 };
    }
  }
  function frame(now) {
    watchSpeed(now);
    advance(performance.now());
    renderAlpha = S.paused || S.debugFreeze ? 1 : Math.min(1, acc * 60);
    render();
    requestAnimationFrame(frame);
  }
  // Online matches must keep running when a player's window is in the background (alt-tab, other window on top):
  // browsers pause requestAnimationFrame there, which would freeze the match for BOTH players. A tiny Web Worker
  // heartbeat (not throttled like page timers) keeps the simulation ticking; drawing still happens on rAF.
  (function onlineHeartbeat() {
    let w = null;
    try {
      const src = 'setInterval(function(){postMessage(0)},8)';
      w = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })));
    } catch (e) { return; } // no workers (very old browser): online still works while the window is visible
    w.onmessage = () => { if (S.online) advance(performance.now()); };
  })();
  // a fight waits until its fighters' sprite sheets are in (they stream in the background after the title), then
  // until the map's pictures and the fighters' poses are prepared for drawing (warmStep, a few ms per frame on the
  // GET READY screen): made mid-fight they caused 10-200 ms hitches. At most 8 s, then the fight starts anyway.
  const WARM = { game: null, done: false, mapDone: false, t1: 0, k: 0 };
  function fightersReady() {
    if (WARM.game !== S.game) { WARM.game = S.game; WARM.done = false; WARM.mapDone = false; WARM.t1 = 0; WARM.k = 0; }
    const chars = S.game.fighters.map(f => f.char);
    if (!chars.every(c => ASSETS.charReady(c))) { ASSETS.need(chars); return false; }
    chars.forEach(c => ASSETS.victory(c));
    if (document.hidden) WARM.done = true;   // nothing is drawn while hidden (online keeps ticking): no reason to wait
    return WARM.done;
  }
  function warmStep() {   // the map first (already while the fighters download), then the fighters' poses
    if (S.screen !== 'play' || !S.game || WARM.done || WARM.game !== S.game) return;
    const a = WARM.mapDone ? 1 : SA.warm ? SA.warm(ASSETS, { w: VW, h: VH }, 6, ctx) : 1;
    WARM.mapDone = a >= 1;
    const chars = S.game.fighters.map(f => f.char);
    if (!chars.every(c => ASSETS.charReady(c))) return;
    if (!WARM.t1) WARM.t1 = performance.now();
    const b = RIG.warm ? RIG.warm(ASSETS, chars, scale, STAGE.big ? [0.42, 0.82, 1.08] : [0.52, 0.82, 1.08], WARM.mapDone ? 8 : 2, ctx) : 1;
    WARM.k = 0.5 * a + 0.5 * b;
    if ((a >= 1 && b >= 1) || performance.now() - WARM.t1 > 8000) WARM.done = true;
  }
  function drawFighterLoading() {
    const chars = S.game.fighters.map(f => f.char), loaded = chars.every(c => ASSETS.charReady(c));
    const k = loaded ? WARM.k : ASSETS.progress(chars), cx = VW / 2;
    ctx.fillStyle = 'rgba(12,5,15,0.92)'; ctx.fillRect(0, 0, VW, VH);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    outlinedText('GET READY', cx, 300, 64, '#fff3e0', INK, 10);
    ctx.fillStyle = 'rgba(255,255,255,0.1)'; ctx.fillRect(cx - 250, 360, 500, 24);
    ctx.fillStyle = '#f4b52e'; ctx.fillRect(cx - 250, 360, 500 * k, 24);
    ctx.strokeStyle = '#fff3e0'; ctx.lineWidth = 3; ctx.strokeRect(cx - 250, 360, 500, 24);
    ctx.font = `600 18px ${UI}`; ctx.fillStyle = 'rgba(255,240,225,0.8)'; ctx.fillText((loaded ? 'Preparing the arena… ' : 'Loading fighters… ') + Math.round(k * 100) + '%', cx, 412);
  }
  function tick() {
    S.t++;
    // soundtrack follows the game: menus / fight / last-stock tension
    if (S.screen === 'play' && S.game.phase !== 'victory') {
      const alive = S.game.fighters.filter(f => f.stocks > 0);
      AUDIO.setMusic(alive.some(f => f.stocks === 1) ? 'final' : 'fight');
      if (S.game.frame < (S._pf || 0)) S._fightSaid = false; S._pf = S.game.frame;
      if (S.game.frame >= 2 && !S._fightSaid) { S._fightSaid = true; AUDIO.voice('announcer', 'fight'); }
    } else AUDIO.setMusic('title');
    if (S.screen === 'play' && !fightersReady()) return;
    if (S.screen === 'play' && S.online) {
      // online: this player may use either key set; the netcode hands back the frames both players have sent
      const r = rawInputs(), mine = { pressed: {} };
      for (const k of ['l', 'r', 'u', 'd', 'light', 'heavy', 'a1', 'a2', 'dodge']) {
        if (r[0][k] || r[1][k]) mine[k] = true;
        if (r[0].pressed[k] || r[1].pressed[k]) mine.pressed[k] = true;
      }
      NET.pump(mine).forEach(row => { for (let i = row.length; i < S.game.fighters.length; i++) row[i] = window.RB.cpuInput(S.game, i); simTick(row); NET.fingerprint(S.game); });
    }
    else if (S.screen === 'play' && !S.debugFreeze) {
      const inputs = rawInputs(), H = S.humans || (S.cpu ? 1 : 2);
      for (let i = H; i < S.game.fighters.length; i++) inputs[i] = window.RB.cpuInput(S.game, i);
      simTick(inputs);
    }
    else { rawInputs(); SA.update(); }
    S.hud.forEach(h => { if (h.shake > 0) h.shake--; });
    S.combo.forEach((c, i) => { if (c && ++c.t > 100) S.combo[i] = null; });
    if (!S.game.superFlash) S.cutin = null;
    if (S.flash > 0) S.flash = Math.max(0, S.flash - 0.04);
    if (S.notice && --S.notice.t <= 0) S.notice = null;
    updateCamera();
  }
  // play-test hook: S.debugStep(n, i => [p1, p2]) advances the real game path n frames
  S.debugStep = (n, fn) => { for (let i = 0; i < n; i++) simTick(fn ? fn(i) : [{}, {}]); };
  S.debugRender = () => render(); // play-test hook: draw one frame now (profiling)
  S.debugReady = () => (S.game ? fightersReady() : false) && { k: WARM.k }; // play-test hook: fight ready?
  S.debugSpeed = (now, reset) => { if (reset) Object.assign(SPEED, reset); else watchSpeed(now); return { ...SPEED }; }; // play-test hook: the speed watcher
  S.keyStep = n => { for (let i = 0; i < n; i++) simTick(rawInputs()); }; // advance using the live keyboard state
  function simTick(inputs) {
    {
      const g = S.game;
      const previousMatchTick = g.matchT;
      g.fighters.forEach(rememberPosition);
      g.entities.forEach(rememberPosition);
      step(g, inputs);
      handleEvents();
      if (g.matchT !== previousMatchTick) g.fighters.forEach((f, i) => RIG.updateSecondary(S.sec[i], f));
      // dust scraping off the wall while clinging / sliding
      g.fighters.forEach(f => { if (f.wall && !f.dead && S.t % (f.vy > 3 ? 3 : 7) === 0) FX.dust(f.x + f.wall * 22, f.y - 20, 2, 6); });
      if (g.phase === 'play' && g.freeze === 0 && g.hitstop === 0) { FX.update(); SA.update(); }
      else { SA.update(); if (g.phase !== 'play' || g.freeze > 0) FX.update(); }
      S.light = Math.min(1, g.matchT / (60 * 75));
      victorySfx(g);
    }
  }
  function victorySfx(g) {
    if (g.phase !== 'victory') return;
    const t = g.phaseT, w = g.winner, wc = g.fighters[w].char, once = (k, fn) => { if (!S.vicSfx[k]) { S.vicSfx[k] = 1; fn(); } };
    if (wc !== 'ramo') { if (t >= 40) once('cheer', () => AUDIO.play(wc === 'abdo' ? 'roar' : wc === 'zoubir' ? 'flex' : wc === 'kalimiro' ? 'swish' : wc === 'rouge' ? 'exhale' : wc === 'masteri' ? 'laugh' : wc === 'bishop' ? 'whoosh' : wc === 'razzor' ? 'flex' : wc === 'jokafi' ? 'laugh' : wc === 'hsina' ? 'laugh' : wc === 'buoya' ? 'laugh' : wc === 'mayyoue' ? 'roar' : wc === 'eshiro' ? 'roar' : 'sizzle')); return; }
    {
      if (t >= 40) once('polish', () => AUDIO.play('ting'));
      if (t >= 95) once('snap', () => { AUDIO.play('shutter'); S.flash = 0.9; FX.glint(g.fighters[w].x + 22, g.fighters[w].y - 112, true, '#ffffff'); });
    }
  }

  // ------------------------------------------------------------------ camera
  function updateCamera() {
    const c = S.cam, g = S.game;
    let tx = 0, ty = -120, tz = 0.82;
    if (S.screen === 'play') {
      if (g.phase === 'victory') {
        const w = g.fighters[g.winner];
        tx = w.x + 40; ty = w.y - 110; tz = 1.55;
      } else {
        const live = g.fighters.filter(f => !f.dead);
        if (live.length) {
          const B = STAGE.blast;
          const pts = live.map(f => ({ x: Math.max(B.left + 300, Math.min(B.right - 300, f.x)), y: Math.max(B.top + 250, Math.min(B.bottom - 150, f.y - 70)) }));
          const minX = Math.min(...pts.map(p => p.x)), maxX = Math.max(...pts.map(p => p.x));
          const minY = Math.min(...pts.map(p => p.y)), maxY = Math.max(...pts.map(p => p.y));
          tx = (minX + maxX) / 2; ty = (minY + maxY) / 2 - 20;
          tz = Math.min(VW / (maxX - minX + 620), VH / (maxY - minY + 460));
          tz = Math.max(STAGE.big ? 0.4 : 0.5, Math.min(1.08, tz));
          const lim = Math.max(STAGE.big ? 1150 : 640, STAGE.floor.x2 - 120); tx = Math.max(-lim, Math.min(lim, tx)); ty = Math.max(-420, Math.min(120, ty));
          // keep the terrace grounded in frame
          ty = Math.min(ty, 360 / tz - 330);
        }
      }
    }
    if (S.camOverride) { tx = S.camOverride.x; ty = S.camOverride.y; tz = S.camOverride.zoom; }
    const k = g.phase === 'victory' ? 0.05 : 0.14;   // snappy Brawlhalla-style camera
    c.x += (tx - c.x) * k; c.y += (ty - c.y) * k; c.zoom += (tz - c.zoom) * 0.08;
    c.shake *= 0.86; if (c.shake < 0.3) c.shake = 0;
    c.punch *= 0.85;
  }

  // ------------------------------------------------------------------ render
  function resize() {
    // Bound fill cost on 4K / Retina displays while retaining crisp 1080p output.
    const pixelBudget = SPEED.lowRes ? 1280 * 720 : 1920 * 1080;   // slow machine (see watchSpeed): 720p canvas
    const dpr = Math.min(2, window.devicePixelRatio || 1, Math.sqrt(pixelBudget / (window.innerWidth * window.innerHeight)));
    canvas.width = Math.floor(window.innerWidth * dpr); canvas.height = Math.floor(window.innerHeight * dpr);
    canvas.style.width = window.innerWidth + 'px'; canvas.style.height = window.innerHeight + 'px';
    scale = Math.min(canvas.width / VW, canvas.height / VH);
    offX = (canvas.width - VW * scale) / 2; offY = (canvas.height - VH * scale) / 2;
  }
  window.addEventListener('resize', resize); resize();

  function render() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#120a16'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(scale, 0, 0, scale, offX, offY);
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, VW, VH); ctx.clip();
    S.buttons = [];
    if (S.screen === 'play' && !WARM.done) { fightersReady(); warmStep(); }
    if (S.screen === 'play' && !WARM.done && !WARM.mapDone) { ctx.fillStyle = '#120a16'; ctx.fillRect(0, 0, VW, VH); } // map being prepared: under GET READY
    else drawWorld();
    if (S.screen === 'loading') drawLoading();
    else if (S.screen === 'title') drawTitle();
    else if (S.screen === 'howto') drawHowTo();
    else if (S.screen === 'keys') drawKeys();
    else if (S.screen === 'select') drawSelect();
    else if (S.screen === 'online') drawOnline();
    else {
      if (S.game.phase !== 'victory') { drawHUD(); drawCombos(); }
      if (S.notice) drawNotice();
      if (S.cutin) drawCutin();
      drawBanners();
      if (S.game.phase === 'victory') drawVictory();
      if (S.paused) { if (S.keysOpen) drawKeys(); else drawPause(); }
      if (!fightersReady()) drawFighterLoading();
      if (S.online) drawOnlineOverlay();
    }
    if (S.online && S.screen === 'select') drawOnlineOverlay();
    if (S.flash > 0) { ctx.fillStyle = `rgba(255,250,235,${S.flash * 0.6})`; ctx.fillRect(0, 0, VW, VH); }
    ctx.restore();
  }

  function drawNotice() {
    const n = S.notice, a = Math.min(1, n.t / 30);
    ctx.save(); ctx.globalAlpha = a; ctx.font = `700 20px ${UI}`;
    const w = ctx.measureText(n.text).width + 36;
    ctx.fillStyle = 'rgba(18,8,22,0.82)'; ctx.fillRect(VW / 2 - w / 2, 18, w, 34);
    ctx.strokeStyle = 'rgba(244,181,46,0.9)'; ctx.lineWidth = 2; ctx.strokeRect(VW / 2 - w / 2, 18, w, 34);
    ctx.fillStyle = '#fff3e0'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(n.text, VW / 2, 36);
    ctx.restore();
  }
  function camState() {
    const c = S.cam;
    const sh = c.shake ? { x: (Math.random() - 0.5) * c.shake, y: (Math.random() - 0.5) * c.shake } : { x: 0, y: 0 };
    return { x: c.x - sh.x, y: c.y - sh.y, zoom: c.zoom * (1 + c.punch), shake: c.shake };
  }

  function drawWorld() {
    const g = S.game, cam = camState(), view = { w: VW, h: VH };
    SA.drawBack(ctx, cam, view, S.t, S.screen === 'title' ? 0.6 : S.light, ASSETS);
    ctx.save();
    ctx.translate(VW / 2, VH / 2); ctx.scale(cam.zoom, cam.zoom); ctx.translate(-cam.x, -cam.y);
    SA.drawWorldBack(ctx, S.t, S.screen === 'title' ? 0.6 : S.light, ASSETS, STAGE);
    SA.drawFloor(ctx, S.t, S.light, ASSETS, STAGE);
    if (S.screen === 'play') {
      // draw the attacking fighter on top
      const order = g.fighters.slice().sort((a, b) => (a.state === 'attack') - (b.state === 'attack'));
      const RD = window.ROSTER_DRAW || {};
      g.entities.forEach(e => { if (RD[e.kind + 'Back']) RD[e.kind + 'Back'](ctx, renderPosition(e), g); }); // backdrops behind fighters
      order.forEach(f => drawFighterWorld(renderPosition(f), g));
      g.entities.forEach(entity => {
        const e = renderPosition(entity);
        if (e.kind === 'eruption') drawEruption(e);
        else if (RD[e.kind]) RD[e.kind](ctx, e, g);
      });
      FX.draw(ctx, g.hitstop || g.superFlash || S.paused ? 1 : renderAlpha);
      if (S.showHitboxes) drawDebug(g);
    }
    ctx.restore();
    SA.drawForeground(ctx, cam, view, S.t, S.light, ASSETS);
    SA.drawGrade(ctx, view, S.t);
    if (S.screen === 'play' && g.phase === 'play') drawOffscreen(cam);
  }

  function drawFighterWorld(f, g) {
    if (f.dead && !(g.phase === 'victory' && f.idx === g.winner)) return;
    if (g.phase === 'victory' && f.idx !== g.winner) return;
    ctx.save();
    // ground shadow
    if (f.y > -400) {
      const sy = f.grounded ? f.y : groundBelow(f);
      if (sy !== null) {
        const d = Math.min(1, Math.abs(sy - f.y) / 300);
        ctx.fillStyle = `rgba(40,10,30,${0.35 * (1 - d)})`; ctx.beginPath(); ctx.ellipse(f.x, sy + 2, 34 * (1 - d * 0.5), 7, 0, 0, TAU); ctx.fill();
      }
    }
    { const un = window.ROSTER_UNDER && window.ROSTER_UNDER[f.char]; if (un) { ctx.save(); un(ctx, f, g); ctx.restore(); } }
    if (f.state === 'respawn') {
      ctx.fillStyle = f.idx === 0 ? 'rgba(255,214,90,0.5)' : 'rgba(141,255,166,0.5)';
      ctx.beginPath(); ctx.ellipse(f.x, f.y + 4, 46, 10, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.stroke();
    }
    if (f.invuln > 0 && g.phase === 'play') ctx.globalAlpha = 0.55 + 0.35 * Math.sin(S.t * 0.6);
    if (f.state === 'dodge') ctx.globalAlpha = 0.6;
    if (f.atk && f.atk.charge > 0 && f.atk.t === f.atk.move.startup) { // charging a heavy: glow grows, flashes white when full
      const full = f.atk.charge >= 40;
      ctx.shadowColor = full && (S.t >> 2) % 2 ? '#ffffff' : (f.idx === 0 ? '#ffd65a' : f.idx === 1 ? '#8dffa6' : '#ff8a3d');
      ctx.shadowBlur = 8 + f.atk.charge * 0.6;
      if (!full) { ctx.translate((Math.random() - 0.5) * f.atk.charge * 0.08, 0); } // shakes while powering up
    }
    if (f.hurtT > 10) { ctx.filter = 'brightness(1.8) saturate(0.6)'; RIG.setRim(null, scale); }
    else RIG.setRim(SA.rimLight(), scale);   // edge light from the map's sun + soft shadow (baked into the sprite frames)
    if (g.hitstop > 0 && f.state === 'hitstun' && f.hurtT > 0) ctx.translate((S.t & 1 ? 1 : -1) * Math.min(5, 1.5 + g.hitstop * 0.4), 0); // the one hit shakes during the hit freeze
    RIG.drawFighter(ctx, f, g, S.sec[f.idx], ASSETS, { calm: S.reducedShake });
    const ov = window.ROSTER_OVERLAY && window.ROSTER_OVERLAY[f.char];
    if (ov) { ctx.filter = 'none'; ctx.globalAlpha = 1; ov(ctx, f, g); }
    ctx.filter = 'none';
    ctx.restore();
  }
  function groundBelow(f) {
    let best = null;
    const list = (STAGE.grounds || [STAGE.floor]).concat(STAGE.platforms);
    for (const s of list) if (f.x >= s.x1 && f.x <= s.x2 && s.y >= f.y - 1 && (best === null || s.y < best)) best = s.y;
    return best;
  }

  function drawEruption(e) { // drawn 3x bigger, anchored on the ground point
    ctx.save(); ctx.translate(e.x, e.y); ctx.scale(3, 3); ctx.translate(-e.x, -e.y); drawEruption1(e); ctx.restore();
  }
  function drawEruption1(e) {
    const t = e.t;
    if (t < 18) { // warning ripple on the ground: dodge or move!
      const k = t / 18;
      ctx.save(); ctx.strokeStyle = 'rgba(141,255,166,' + (0.4 + 0.5 * Math.sin(t * 0.8) ** 2) + ')'; ctx.lineWidth = 6;
      for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.ellipse(e.x, e.y + 2, 40 + i * 26 + k * 20, 9 + i * 5, 0, 0, TAU); ctx.stroke(); }
      ctx.fillStyle = 'rgba(30,120,60,' + (0.25 * k) + ')'; ctx.beginPath(); ctx.ellipse(e.x, e.y + 2, 90, 18, 0, 0, TAU); ctx.fill();
      ctx.restore(); return;
    }
    // giant croc head bursting straight up, jaws snapping shut at the top
    const rise = Math.min(1, (t - 18) / 4), fade = t > e.life - 12 ? (e.life - t) / 12 : 1;
    const open = t < 21 ? 1 : Math.max(0, 1 - (t - 21) / 2);
    ctx.save(); ctx.globalAlpha = fade;
    ctx.beginPath(); ctx.rect(e.x - 320, e.y - 700, 640, 704); ctx.clip();          // bursts out of the tiles
    ctx.translate(e.x - 22, e.y + 260 * (1 - rise) + 10); ctx.rotate(-Math.PI / 2); ctx.scale(1.5, 1.5);
    RIG.drawCrocJaw(ctx, open, 0.95, S.t);
    ctx.restore();
    if (t < 26) { ctx.fillStyle = 'rgba(60,30,20,0.7)'; for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI, d = (t - 18) * 9; ctx.fillRect(e.x + Math.cos(a) * (40 + d), e.y - Math.sin(a) * d * 1.5, 9, 7); } } // tile shards
  }
  function drawOffscreen(cam) {
    const g = S.game, multi = g.fighters.length > 2 || g.big;
    S.game.fighters.forEach(f => {
      if (f.dead) return;
      const sx = VW / 2 + (f.x - cam.x) * cam.zoom, sy = VH / 2 + (f.y - 70 - cam.y) * cam.zoom;
      if (sx > 0 && sx < VW && sy > 0 && sy < VH) {
        if (multi && g.phase === 'play') { // who-is-who tag over each head
          const ty = VH / 2 + (f.y - 250 - cam.y) * cam.zoom, tag = whoTag(g, f.idx);
          const tc = g.mode === '2v2' ? TEAMCOL[f.team] : tag === 'P1' ? '#ffd65a' : tag === 'P2' ? '#8dffa6' : CHARS[f.char].accent;
          ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `16px ${FONT}`; ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.strokeText(tag, sx, ty); ctx.fillStyle = tc; ctx.fillText(tag, sx, ty);
          ctx.beginPath(); ctx.moveTo(sx - 7, ty + 11); ctx.lineTo(sx + 7, ty + 11); ctx.lineTo(sx, ty + 19); ctx.closePath(); ctx.fill(); ctx.restore();
        }
        return;
      }
      const cx = Math.max(50, Math.min(VW - 50, sx)), cy = Math.max(50, Math.min(VH - 150, sy));
      const col = CHARS[f.char].accent;
      ctx.save(); ctx.translate(cx, cy);
      const a = Math.atan2(sy - cy, sx - cx);
      ctx.rotate(a); ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(46, 0); ctx.lineTo(28, -14); ctx.lineTo(28, 14); ctx.closePath(); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
      ctx.restore();
      ctx.beginPath(); ctx.arc(cx, cy, 30, 0, TAU); ctx.fillStyle = 'rgba(20,10,24,0.85)'; ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = 4; ctx.stroke();
      ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, 27, 0, TAU); ctx.clip();
      portrait(f.char, cx, cy + 6, 62);
      ctx.restore();
    });
  }

  // Performance: heads are ~1000 px but drawn 40-200 px: draw a cached copy at ~2x the size on screen.
  const smallCopies = new WeakMap();
  function smallCopy(img, size) {
    const m = ctx.getTransform(), want = Math.max(32, Math.ceil(size * Math.hypot(m.a, m.b) * 2 / 64) * 64);
    if (want >= Math.max(img.width, img.height)) return img;
    let byW = smallCopies.get(img); if (!byW) smallCopies.set(img, byW = {});
    if (byW[want]) return byW[want];
    const k = want / Math.max(img.width, img.height), c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(img.width * k)); c.height = Math.max(1, Math.round(img.height * k));
    const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, c.width, c.height);
    return (byW[want] = c);
  }
  function portrait(ch, x, y, size, opts) {
    const pp = ASSETS.parts(ch);
    const img = ASSETS.img('portraits/' + ch) || ASSETS.head(ch) || (pp && pp.head);
    if (img) { const s = size * 1.05 / Math.max(img.width, img.height); ctx.drawImage(smallCopy(img, size), x - img.width * s / 2, y - img.height * s / 2 - size * 0.05, img.width * s, img.height * s); return; }
    RIG.drawPortrait(ctx, ch, x, y, size, opts);
  }

  // ------------------------------------------------------------------ HUD
  function drawHUD() {
    const g = S.game;
    const hudArt = UIIMG('hud');
    if (g.fighters.length > 2) { g.fighters.forEach((f, i) => drawMiniPlate(g, f, i)); return; }
    g.fighters.forEach((f, i) => {
      const left = i === 0;
      if (hudArt) { drawHudPlate(g, f, i, hudArt); return; }
      const W = 300, H = 92, x = left ? 24 : VW - 24 - W, y = VH - H - 18;
      const col = CHARS[f.char].accent;
      const sh = S.hud[i].shake, jx = sh ? (Math.random() - 0.5) * sh * 0.6 : 0, jy = sh ? (Math.random() - 0.5) * sh * 0.6 : 0;
      ctx.save(); ctx.translate(x + jx, y + jy);
      // plate
      ctx.fillStyle = 'rgba(22,12,26,0.82)';
      skew(ctx, 0, 0, W, H, left ? 14 : -14); ctx.fill();
      ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.stroke();
      // portrait medallion
      const px = left ? 50 : W - 50;
      ctx.beginPath(); ctx.arc(px, H / 2, 40, 0, TAU); ctx.fillStyle = '#2a1830'; ctx.fill();
      ctx.save(); ctx.clip();
      const pg = ctx.createRadialGradient(px, H / 2, 5, px, H / 2, 40); pg.addColorStop(0, col); pg.addColorStop(1, '#3a1d3a');
      ctx.fillStyle = pg; ctx.fillRect(px - 40, 0, 80, H);
      portrait(f.char, px, H / 2 + 12, 92, { flip: left ? 1 : -1, browL: f.hurtT > 0 && i === 0 ? 0.4 : 0, brow: f.hurtT > 0 && i === 1 ? 1 : 0, mouth: f.hurtT > 0 && i === 1 ? 1 : 0 });
      ctx.restore();
      ctx.beginPath(); ctx.arc(px, H / 2, 40, 0, TAU); ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.stroke(); ctx.strokeStyle = col; ctx.lineWidth = 2.5; ctx.stroke();
      // name
      const tx = left ? 100 : W - 100;
      ctx.textAlign = left ? 'left' : 'right'; ctx.textBaseline = 'alphabetic';
      ctx.font = `22px ${FONT}`; ctx.fillStyle = col; ctx.fillText(CHARS[f.char].name, tx, 26);
      ctx.font = `600 12px ${UI}`; ctx.fillStyle = 'rgba(255,240,225,0.7)'; ctx.fillText(S.online ? onlineTag(i) : i === 0 ? 'P1 · F / G' : S.cpu ? 'CPU' : 'P2 · K / L', tx + (left ? 66 : -60), 25);
      // damage %
      const dmg = Math.round(f.damage);
      const heat = Math.min(1, dmg / 160);
      const dcol = `rgb(255,${Math.round(250 - heat * 190)},${Math.round(235 - heat * 220)})`;
      const pop = 1 + (sh / 18) * 0.35;
      ctx.save(); ctx.translate(tx + (left ? 0 : 0), 76); ctx.scale(pop, pop);
      ctx.font = `56px ${FONT}`; ctx.lineJoin = 'round'; ctx.strokeStyle = INK; ctx.lineWidth = 8;
      const txt = f.dead ? '—' : dmg + '%';
      ctx.strokeText(txt, 0, 0); ctx.fillStyle = dcol; ctx.fillText(txt, 0, 0);
      ctx.restore();
      // ability meter
      const mw = 150, mx = left ? 100 : W - 100 - mw, my = 84, segW = mw / 2 - 2;
      for (let k = 0; k < 2; k++) {
        const sx = left ? mx + k * (segW + 4) : mx + mw - (k + 1) * (segW + 4) + 4;
        const fill = Math.max(0, Math.min(1, (f.meter - k * 100) / 100));
        ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(sx, my, segW, 8);
        ctx.fillStyle = fill >= 1 ? (S.t % 16 < 8 ? '#ffffff' : (k ? '#ff5a3c' : col)) : col;
        ctx.fillRect(left ? sx : sx + segW * (1 - fill), my, segW * fill, 8);
        ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.strokeRect(sx, my, segW, 8);
      }
      if (f.meter >= 100) {
        ctx.font = '13px ' + FONT; ctx.fillStyle = f.meter >= 200 ? '#ff9a7a' : '#fff'; ctx.textAlign = left ? 'left' : 'right';
        const key = i === 0 ? 'N' : '/';
        ctx.fillText(f.meter >= 200 ? 'MAX READY  S+' + key : 'POWER READY  ' + key, left ? mx + mw + 6 : mx - 6, my + 9);
      }
      // stocks
      for (let s = 0; s < g.stocks; s++) {
        const sx = left ? W - 30 - s * 30 : 30 + s * 30, sy = 64;
        const alive = s < f.stocks;
        if (f.char !== 'ramo') { // accent tokens with the fighter's initial
          ctx.beginPath(); ctx.arc(sx, sy, 10, 0, TAU); ctx.fillStyle = alive ? col : 'rgba(255,255,255,0.12)'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
          if (alive) { ctx.fillStyle = INK; ctx.font = '13px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(CHARS[f.char].name[0], sx, sy + 1); ctx.textBaseline = 'alphabetic'; }
        } else { // teeth
          ctx.beginPath(); ctx.moveTo(sx - 8, sy - 10); ctx.lineTo(sx + 8, sy - 10); ctx.lineTo(sx + 7, sy + 6); ctx.quadraticCurveTo(sx, sy + 13, sx - 7, sy + 6); ctx.closePath();
          ctx.fillStyle = alive ? '#fffdf4' : 'rgba(255,255,255,0.12)'; ctx.fill(); ctx.strokeStyle = alive ? INK : 'rgba(0,0,0,0.4)'; ctx.lineWidth = 3; ctx.stroke();
        }
      }
      ctx.restore();
    });
    // top hints
    ctx.font = `600 13px ${UI}`; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(255,240,225,0.55)';
    ctx.fillText('ESC menu · M mute', VW / 2, 22);
    if (AUDIO.isMuted()) { ctx.fillStyle = '#ff9a7a'; ctx.fillText('MUTED', VW / 2, 40); }
  }
  // HUD nameplate with painted art: brass medallion on the outer end, damage in the dark panel, meter under it
  const TEAMCOL = ['#ffd65a', '#ff5a5a'];
  function whoTag(g, i) {
    if (i === 0) return 'P1';
    if (i === 1 && (S.humans || 1) > 1) return 'P2';
    return g.mode === '2v2' && g.fighters[i].team === 0 ? 'ALLY' : 'CPU';
  }
  function drawMiniPlate(g, f, i) {
    const n = g.fighters.length, W = Math.min(220, (VW - 40) / n - 8), H = 74;
    const x = 20 + i * ((VW - 40) / n) + ((VW - 40) / n - W) / 2, y = VH - H - 14, col = CHARS[f.char].accent;
    const tcol = g.mode === '2v2' ? TEAMCOL[f.team] : col;
    const sh = S.hud[i] ? S.hud[i].shake : 0, jx = sh ? (Math.random() - 0.5) * sh * 0.5 : 0;
    ctx.save(); ctx.translate(x + jx, y); ctx.globalAlpha = f.out ? 0.4 : 1;
    ctx.fillStyle = 'rgba(22,12,26,0.85)'; skew(ctx, 0, 0, W, H, 10); ctx.fill(); ctx.strokeStyle = tcol; ctx.lineWidth = 3; ctx.stroke();
    ctx.save(); ctx.beginPath(); ctx.arc(34, H / 2, 26, 0, TAU); ctx.fillStyle = '#2a1830'; ctx.fill(); ctx.clip(); portrait(f.char, 34, H / 2 + 8, 60); ctx.restore();
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.font = `15px ${FONT}`; ctx.fillStyle = col; ctx.fillText(CHARS[f.char].name, 66, 20);
    ctx.font = `600 11px ${UI}`; ctx.fillStyle = tcol; ctx.fillText(whoTag(g, i), W - 34, 18);
    const dmg = Math.round(f.damage), heat = Math.min(1, dmg / 160);
    ctx.font = `30px ${FONT}`; ctx.strokeStyle = INK; ctx.lineWidth = 6; const txt = f.out ? 'OUT' : f.dead ? '—' : dmg + '%';
    ctx.strokeText(txt, 66, 52); ctx.fillStyle = f.out ? '#888' : `rgb(255,${Math.round(250 - heat * 190)},${Math.round(235 - heat * 220)})`; ctx.fillText(txt, 66, 52);
    for (let s = 0; s < g.stocks; s++) { ctx.beginPath(); ctx.arc(W - 16 - s * 16, 44, 6, 0, TAU); ctx.fillStyle = s < f.stocks ? col : 'rgba(255,255,255,0.12)'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke(); }
    const fill = Math.min(1, f.meter / 200); ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(66, 60, W - 80, 6); ctx.fillStyle = f.meter >= 100 ? '#fff' : col; ctx.fillRect(66, 60, (W - 80) * fill, 6);
    ctx.restore();
  }
  function drawHudPlate(g, f, i, art) {
    const left = i === 0, W = 372, H = W * art.height / art.width, col = CHARS[f.char].accent;
    const x = left ? 18 : VW - 18 - W, y = VH - H - 30;
    const sh = S.hud[i].shake, jx = sh ? (Math.random() - 0.5) * sh * 0.6 : 0, jy = sh ? (Math.random() - 0.5) * sh * 0.6 : 0;
    ctx.save(); ctx.translate(x + jx, y + jy);
    ctx.save(); if (!left) { ctx.translate(W, 0); ctx.scale(-1, 1); } ctx.drawImage(art, 0, 0, W, H); ctx.restore();
    const px = left ? W * 0.165 : W * 0.835, py = H * 0.497, pr = W * 0.086;
    ctx.save(); ctx.beginPath(); ctx.arc(px, py, pr, 0, TAU); ctx.clip();
    const pg = ctx.createRadialGradient(px, py, 4, px, py, pr); pg.addColorStop(0, col); pg.addColorStop(1, '#3a1d3a'); ctx.fillStyle = pg; ctx.fillRect(px - pr, py - pr, pr * 2, pr * 2);
    portrait(f.char, px, py + pr * 0.3, pr * 2.3, { flip: left ? 1 : -1, browL: f.hurtT > 0 && i === 0 ? 0.4 : 0, brow: f.hurtT > 0 && i === 1 ? 1 : 0, mouth: f.hurtT > 0 && i === 1 ? 1 : 0 });
    ctx.restore();
    // name + who, on a ribbon above the plate
    const tx = left ? W * 0.31 : W * 0.69;
    ctx.textAlign = left ? 'left' : 'right'; ctx.textBaseline = 'alphabetic';
    ctx.font = `24px ${FONT}`; ctx.lineJoin = 'round'; ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.strokeText(CHARS[f.char].name, tx, 4); ctx.fillStyle = col; ctx.fillText(CHARS[f.char].name, tx, 4);
    const who = S.online ? onlineTag(i) : i === 0 ? 'P1' : S.cpu ? 'CPU' : 'P2';
    ctx.font = `16px ${FONT}`; const nw = ctx.measureText(CHARS[f.char].name).width; ctx.font = `600 13px ${UI}`; ctx.fillStyle = 'rgba(255,240,225,0.85)'; ctx.fillText(who, tx + (left ? nw * 1.5 + 10 : -nw * 1.5 - 10), 3);
    // damage %
    const dmg = Math.round(f.damage), heat = Math.min(1, dmg / 160);
    const dcol = `rgb(255,${Math.round(250 - heat * 190)},${Math.round(235 - heat * 220)})`, pop = 1 + (sh / 18) * 0.35;
    ctx.save(); ctx.translate(tx, H * 0.69); ctx.scale(pop, pop);
    ctx.font = `46px ${FONT}`; ctx.strokeStyle = INK; ctx.lineWidth = 8; const txt = f.dead ? '—' : dmg + '%';
    ctx.strokeText(txt, 0, 0); ctx.fillStyle = dcol; ctx.fillText(txt, 0, 0); ctx.restore();
    // stocks, right side of the panel
    for (let s = 0; s < g.stocks; s++) {
      const sx = left ? W * 0.83 - s * 24 : W * 0.17 + s * 24, sy = H * 0.5, alive = s < f.stocks;
      ctx.beginPath(); ctx.arc(sx, sy, 9, 0, TAU); ctx.fillStyle = alive ? col : 'rgba(255,255,255,0.12)'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
      if (alive) { ctx.fillStyle = INK; ctx.font = '12px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(CHARS[f.char].name[0], sx, sy + 1); ctx.textBaseline = 'alphabetic'; }
    }
    // ability meter under the plate
    const mw = 180, mx = left ? W * 0.3 : W * 0.7 - mw, my = H + 3, segW = mw / 2 - 2;
    for (let k = 0; k < 2; k++) {
      const sx = left ? mx + k * (segW + 4) : mx + mw - (k + 1) * (segW + 4) + 4, fill = Math.max(0, Math.min(1, (f.meter - k * 100) / 100));
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(sx, my, segW, 9);
      ctx.fillStyle = fill >= 1 ? (S.t % 16 < 8 ? '#ffffff' : (k ? '#ff5a3c' : col)) : col;
      ctx.fillRect(left ? sx : sx + segW * (1 - fill), my, segW * fill, 9); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.strokeRect(sx, my, segW, 9);
    }
    if (f.meter >= 100) { ctx.font = '13px ' + FONT; ctx.fillStyle = f.meter >= 200 ? '#ff9a7a' : '#fff'; ctx.textAlign = left ? 'left' : 'right'; const key = i === 0 ? 'N' : '/';
      ctx.strokeStyle = INK; ctx.lineWidth = 4; const tt = f.meter >= 200 ? 'MAX READY  S+' + key : 'POWER READY  ' + key; ctx.strokeText(tt, left ? mx + mw + 8 : mx - 8, my + 10); ctx.fillText(tt, left ? mx + mw + 8 : mx - 8, my + 10); }
    ctx.restore();
  }
  function drawCombos() {
    S.combo.forEach((c, i) => {
      if (!c || c.hits < 2) return;
      const left = i === 0, col = i === 0 ? '#f4b52e' : '#3fbf5a';
      const pop = c.t < 6 ? 1.4 - c.t / 6 * 0.4 : 1, a = c.t > 80 ? (100 - c.t) / 20 : 1;
      ctx.save(); ctx.globalAlpha = a; ctx.translate(left ? 70 : VW - 70, 210); ctx.rotate(left ? -0.06 : 0.06); ctx.scale(pop, pop);
      ctx.textAlign = left ? 'left' : 'right'; ctx.textBaseline = 'middle';
      const badge = ASSETS.img('fx/combo'); // painted comic burst behind the counter, grows with the combo
      if (badge) { const bw = 300 + Math.min(10, c.hits) * 8, bh = bw * badge.height / badge.width; ctx.drawImage(badge, (left ? 120 : -120) - bw / 2, 22 - bh / 2, bw, bh); }
      outlinedText(c.hits + ' HITS', 0, 0, 58, badge ? '#ffffff' : col, INK, 10);
      if (badge) { outlinedText(c.hits >= 5 ? 'RAGE COMBO!' : 'COMBO', 0, 38, 22, col, INK, 5); outlinedText(Math.round(c.dmg) + '% damage', 0, 60, 16, '#ffffff', INK, 4); }
      else { ctx.font = '20px ' + FONT; ctx.fillStyle = '#fff3e0'; ctx.fillText(c.hits >= 5 ? 'RAGE COMBO!' : 'COMBO', 0, 38);
      ctx.font = '600 15px ' + UI; ctx.fillText(Math.round(c.dmg) + '% damage', 0, 60); }
      ctx.restore();
    });
  }
  function drawCutin() {
    const c = S.cutin, remaining = S.game.superFlash, t = c.duration - remaining, left = c.who === 0, col = c.max ? '#ff5a3c' : (left ? '#f4b52e' : '#3fbf5a');
    const ch = S.game.fighters[c.who].char;
    const k = Math.min(1, (t + 1) / 8, remaining / 10);
    ctx.save();
    if (!c.keepMap) { ctx.fillStyle = 'rgba(10,4,14,' + (0.55 * k) + ')'; ctx.fillRect(0, 0, VW, VH); }
    const bandY = 250, slide = (1 - k) * (left ? -VW : VW);
    ctx.translate(slide, 0);
    ctx.fillStyle = col; skew(ctx, -40, bandY, VW + 80, 170, left ? 60 : -60); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    for (let i = 0; i < 12; i++) ctx.fillRect(((i * 140 + t * 40) % (VW + 200)) - 100, bandY + 10 + (i % 3) * 50, 90, 6);
    ctx.save(); ctx.beginPath(); ctx.rect(0, bandY, VW, 170); ctx.clip();
    portrait(ch, left ? 260 : VW - 260, bandY + 120, 300, { flip: left ? 1 : -1, browL: left ? 0.4 : 0, brow: left ? 0 : 1, mouth: left ? 0 : 1 });
    ctx.restore();
    ctx.textAlign = left ? 'left' : 'right'; ctx.textBaseline = 'middle';
    outlinedText(c.max ? 'MAX POWER' : 'POWER', left ? 470 : VW - 470, bandY + 50, 34, '#fff', INK, 7);
    outlinedText(c.name, left ? 470 : VW - 470, bandY + 105, c.name.length > 16 ? 50 : 66, '#fff', INK, 10);
    ctx.restore();
  }
  function skew(c, x, y, w, h, k) { c.beginPath(); c.moveTo(x + Math.max(0, k), y); c.lineTo(x + w + Math.min(0, k), y); c.lineTo(x + w - Math.max(0, k), y + h); c.lineTo(x - Math.min(0, k), y + h); c.closePath(); }

  // ------------------------------------------------------------------ banners
  function outlinedText(text, x, y, size, fill, stroke, lw) {
    ctx.font = `${size}px ${FONT}`; ctx.lineJoin = 'round';
    ctx.strokeStyle = stroke || INK; ctx.lineWidth = lw || size * 0.16; ctx.strokeText(text, x, y);
    ctx.fillStyle = fill; ctx.fillText(text, x, y);
  }
  function drawBanners() {
    const g = S.game, b = g.banner;
    if (!b) return;
    const cam = S.cam;
    const byCol = b.who === 1 ? '#ffd65a' : '#8dffa6';
    if (!b.final) {
      // near the exit point, clamped on screen
      let sx = VW / 2 + (b.x - cam.x) * cam.zoom, sy = VH / 2 + (b.y - cam.y) * cam.zoom;
      sx = Math.max(250, Math.min(VW - 250, sx)); sy = Math.max(90, Math.min(VH - 190, sy));
      const t = b.t, pop = t < 8 ? 0.4 + t / 8 * 0.8 : 1.2 - Math.min(0.2, (t - 8) * 0.03);
      ctx.save(); ctx.translate(sx, sy); ctx.rotate(b.side === 'left' ? -0.08 : b.side === 'right' ? 0.08 : -0.04); ctx.scale(pop, pop);
      ctx.fillStyle = 'rgba(20,8,24,0.75)'; skew(ctx, -250, -46, 500, 76, 18); ctx.fill(); ctx.strokeStyle = byCol; ctx.lineWidth = 4; ctx.stroke();
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      outlinedText('RAGEBAIT SUCCESSFUL', 0, -6, 50, byCol);
      ctx.restore();
      return;
    }
    // final: the words take over the screen
    if (g.phase !== 'finalKO') return;
    const t = g.phaseT;
    const a = Math.min(1, t / 12);
    ctx.fillStyle = `rgba(14,6,18,${0.72 * a})`; ctx.fillRect(0, 0, VW, VH);
    // speed lines
    ctx.save(); ctx.translate(VW / 2, VH / 2);
    for (let i = 0; i < 48; i++) { const an = i / 48 * TAU + t * 0.004; ctx.strokeStyle = i % 2 ? 'rgba(255,214,90,0.18)' : 'rgba(255,255,255,0.08)'; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(Math.cos(an) * 200, Math.sin(an) * 200); ctx.lineTo(Math.cos(an) * 900, Math.sin(an) * 900); ctx.stroke(); }
    const pop = t < 10 ? 2.4 - t / 10 * 1.4 : 1 + Math.sin(t * 0.08) * 0.015;
    const jit = t < 40 && !S.reducedShake ? 4 : 0;
    ctx.translate((Math.random() - 0.5) * jit, (Math.random() - 0.5) * jit);
    ctx.rotate(-0.05); ctx.scale(pop, pop);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    outlinedText('RAGEBAIT', 0, -80, 168, byCol, INK, 22);
    outlinedText('SUCCESSFUL', 0, 60, 132, '#ffffff', INK, 20);
    ctx.restore();
    if (t > 30) {
      const loser = CHARS[g.fighters[g.loser].char].name;
      const k = Math.min(1, (t - 30) / 12);
      ctx.save(); ctx.globalAlpha = k; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = g.loser === 0 ? '#f4b52e' : '#3fbf5a'; skew(ctx, VW / 2 - 300, VH - 170, 600, 64, 20); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.stroke();
      outlinedText(`${loser} GOT RAGEBAITED`, VW / 2, VH - 136, 46, '#fff', INK, 8);
      ctx.restore();
    }
  }

  const UIIMG = n => { const im = window.ASSETS && ASSETS.img('ui/' + n); return im && im.width ? im : null; };
  // painted panel, 9-slice so the tile border keeps its shape at any size
  function drawPanel(x, y, w, h, c) {
    const im = UIIMG('panel'); if (!im) return false;
    const sc = 110, iw = im.width, ih = im.height; c = Math.min(c || 48, w / 2, h / 2);
    const sx = [0, sc, iw - sc, iw], sy = [0, sc, ih - sc, ih], dx = [x, x + c, x + w - c, x + w], dy = [y, y + c, y + h - c, y + h];
    for (let r = 0; r < 3; r++) for (let q = 0; q < 3; q++) ctx.drawImage(im, sx[q], sy[r], sx[q + 1] - sx[q], sy[r + 1] - sy[r], dx[q], dy[r], dx[q + 1] - dx[q], dy[r + 1] - dy[r]);
    return true;
  }
  function ribbonText(text, cx, cy, w, size, col) {
    const im = UIIMG('ribbon'); if (!im) return false;
    const h = w * im.height / im.width; ctx.drawImage(im, cx - w / 2, cy - h * 0.55, w, h);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; outlinedText(text, cx, cy, size, col || '#fff3e0', INK, Math.max(6, size / 7));
    return true;
  }
  function button(label, x, y, w, h, action, opts) {
    opts = opts || {};
    const hov = S.mouse.x >= x && S.mouse.x <= x + w && S.mouse.y >= y && S.mouse.y <= y + h;
    const art = UIIMG(opts.primary ? 'btn_gold' : 'btn_dark');
    if (art) {
      ctx.save(); if (hov) ctx.filter = 'brightness(1.18)';
      const pad = h * 0.16; ctx.drawImage(art, x - pad, y - pad * 0.8, w + pad * 2, h + pad * 1.6); ctx.filter = 'none';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      if (opts.primary) { ctx.font = `${opts.size || 34}px ${FONT}`; ctx.fillStyle = INK; ctx.fillText(label, x + w / 2, y + h / 2 + 2); }
      else { ctx.font = `600 ${opts.size || 18}px ${UI}`; ctx.fillStyle = '#fff3e6'; ctx.fillText(label, x + w / 2, y + h / 2 + 1); }
      ctx.restore(); S.buttons.push({ x, y, w, h, action }); return;
    }
    ctx.save();
    ctx.fillStyle = opts.primary ? (hov ? '#ffe08a' : '#f4b52e') : (hov ? 'rgba(255,255,255,0.22)' : 'rgba(20,10,24,0.78)');
    skew(ctx, x, y, w, h, 12); ctx.fill(); ctx.strokeStyle = opts.primary ? INK : 'rgba(255,240,225,0.6)'; ctx.lineWidth = 3; ctx.stroke();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (opts.primary) { ctx.font = `${opts.size || 34}px ${FONT}`; ctx.fillStyle = INK; ctx.fillText(label, x + w / 2, y + h / 2 + 2); }
    else { ctx.font = `600 ${opts.size || 18}px ${UI}`; ctx.fillStyle = '#fff3e6'; ctx.fillText(label, x + w / 2, y + h / 2 + 1); }
    ctx.restore();
    S.buttons.push({ x, y, w, h, action });
  }

  // ------------------------------------------------------------------ title / versus
  function drawTitle() {
    const t = S.t;
    const tbg = UIIMG('title_bg.jpg');
    if (tbg) { const z = 1.03 + Math.sin(t * 0.004) * 0.015; ctx.drawImage(tbg, VW / 2 - VW * z / 2, VH / 2 - VH * z / 2, VW * z, VH * z);
      const vg = ctx.createRadialGradient(VW / 2, VH / 2, 200, VW / 2, VH / 2, VW * 0.7); vg.addColorStop(0, 'rgba(10,4,14,0.05)'); vg.addColorStop(1, 'rgba(10,4,14,0.6)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, VW, VH); }
    else ctx.fillStyle = 'rgba(16,6,20,0.45)', ctx.fillRect(0, 0, VW, VH);
    // diagonal split panels
    if (!tbg) {
    ctx.save();
    ctx.globalAlpha = 0.82;
    let gr = ctx.createLinearGradient(0, 0, VW / 2, VH); gr.addColorStop(0, '#5a3a0e'); gr.addColorStop(1, '#2a1608');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(VW / 2 + 90, 0); ctx.lineTo(VW / 2 - 90, VH); ctx.lineTo(0, VH); ctx.closePath(); ctx.fill();
    gr = ctx.createLinearGradient(VW, 0, VW / 2, VH); gr.addColorStop(0, '#0f4a26'); gr.addColorStop(1, '#08200f');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(VW, 0); ctx.lineTo(VW / 2 + 90, 0); ctx.lineTo(VW / 2 - 90, VH); ctx.lineTo(VW, VH); ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = '#fff3e0'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(VW / 2 + 90, 0); ctx.lineTo(VW / 2 - 90, VH); ctx.stroke();
    }

    // portraits (only on the old plain title; the painted home page shows just the logo)
    if (!tbg) {
    const bob = Math.sin(t * 0.04) * 4;
    ctx.save(); ctx.translate(0, bob);
    portrait('rikky', 280, 345, 340, {});
    ctx.restore();
    ctx.save(); ctx.translate(0, -bob);
    portrait('ramo', 1000, 345, 340, { flip: -1, mouth: (t % 260) > 210 ? 1 : 0.2, brow: (t % 260) > 210 ? 1 : 0 });
    ctx.restore();
    // tooth gleam on the versus portrait
    if ((t % 260) > 200 && (t % 260) < 215) { FX_glintScreen(1010, 395, (t % 260 - 200) / 15); }
    }

    // title
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const logo = UIIMG('logo');
    if (logo) { const lw = 330, lh = lw * logo.height / logo.width, lb = 1 + Math.sin(t * 0.06) * 0.015;
      ctx.save(); ctx.translate(VW / 2, 18 + lh / 2); ctx.scale(lb, lb); ctx.drawImage(logo, -lw / 2, -lh / 2, lw, lh); ctx.restore(); }
    else {
    ctx.save(); ctx.translate(VW / 2, 70); ctx.rotate(-0.03);
    outlinedText('RAGEBAIT ARENA', 0, 0, 78, '#fff3e0', INK, 14);
    ctx.font = `600 16px ${UI}`; ctx.fillStyle = 'rgba(255,230,200,0.85)'; ctx.fillText('LAST TABLE ROOFTOP  ·  A GROUP-CHAT ARGUMENT, SETTLED', 0, 46);
    ctx.restore();
    }
    // VS
    const vsi = UIIMG('vs');
    ctx.save(); ctx.translate(VW / 2, 330); ctx.rotate(-0.08 + Math.sin(t * 0.05) * 0.03);
    if (vsi) { const s2 = 1 + Math.max(0, Math.sin(t * 0.09)) * 0.06; ctx.scale(s2, s2); ctx.drawImage(vsi, -95, -98, 190, 190 * vsi.height / vsi.width); }
    else outlinedText('VS', 0, 0, 120, '#ff5a3c', INK, 18);
    ctx.restore();
    // names
    if (!tbg) {
    ctx.save(); ctx.translate(250, 545); ctx.rotate(-0.04);
    outlinedText(CHARS.rikky.name, 0, 0, 64, CHARS.rikky.accent); ctx.font = `20px ${FONT}`; ctx.fillStyle = '#fff3e0'; ctx.fillText(CHARS.rikky.title, 0, 40);
    ctx.restore();
    ctx.save(); ctx.translate(1030, 545); ctx.rotate(-0.04);
    outlinedText('RAMO', 0, 0, 64, '#3fbf5a'); ctx.font = `20px ${FONT}`; ctx.fillStyle = '#fff3e0'; ctx.fillText('THE CROCODILE', 0, 40);
    ctx.restore();
    }
    // controls
    [0, 1].forEach(p => { const b = BINDS[p], K = a => keyName(b[a]);
      controlsCard(p ? VW - 40 - 470 : 40, 610, 'P' + (p + 1), [K('u') + K('l') + K('d') + K('r') + ' move · ' + K('light') + ' light · ' + K('heavy') + ' heavy · ' + K('dodge') + ' dodge',
        'Hold ' + K('heavy') + ' on the ground to charge a signature', K('a1') + ' special · ' + K('a2') + ' power · ' + K('d') + '+' + K('a2') + ' MAX'], p ? '#3fbf5a' : '#f4b52e'); });;
    // start + toggles
    const pulse = 1 + Math.sin(t * 0.12) * 0.03;
    ctx.save(); ctx.translate(VW / 2, 470); ctx.scale(pulse, pulse); ctx.translate(-VW / 2, -470);
    button('SOLO  [1]', VW / 2 - 250, 440, 160, 62, () => startMatch(true), { primary: true, size: 28 });
    button('LOCAL  [ENTER]', VW / 2 - 80, 440, 160, 62, () => startMatch(false), { size: 22 });
    button('ONLINE  [O]', VW / 2 + 90, 440, 160, 62, openOnline, { primary: true, size: 28 });
    ctx.restore();
    button('2 VS 2  [2]', VW / 2 - 420, 448, 150, 48, () => startMatch(true, '2v2'), { size: 22 });
    button('ROYALE  [3]', VW / 2 + 270, 448, 150, 48, () => startMatch(true, 'br'), { size: 19 });
    button(`SOUND: ${AUDIO.isMuted() ? 'OFF' : 'ON'}  [M]`, VW / 2 - 120, 516, 115, 36, toggleMute, { size: 14 });
    button(`SHAKE: ${S.reducedShake ? 'LOW' : 'FULL'}  [R]`, VW / 2 + 5, 516, 115, 36, toggleShake, { size: 14 });
    button('HOW TO PLAY  [I]', VW / 2 - 245, 516, 120, 36, () => { S.screen = 'howto'; }, { size: 13 });
    button(usesMouse() ? 'CONTROLS: KEYBOARD + MOUSE  [C]' : 'CONTROLS: KEYBOARD  [C]', VW / 2 - 150, 556, 300, 30, () => setControls(!usesMouse()), { primary: usesMouse(), size: 14 });
    button(`EFFECTS: ${SA.fxLevel() === 'high' ? 'HIGH' : 'LOW'}  [V]`, VW / 2 + 160, 556, 115, 30, toggleFx, { size: 13 });
    button('KEYS  [K]', VW / 2 + 130, 516, 115, 36, () => { S.screen = 'keys'; S.rebind = null; }, { size: 14 });
    ctx.font = `600 13px ${UI}`; ctx.fillStyle = 'rgba(255,240,225,0.75)'; ctx.textAlign = 'center';
    ctx.fillText('3 stocks · launch your opponent off the rooftop', VW / 2, 598);
  }
  // ------------------------------------------------------------------ character select
  const MOVELIST = {
    ramo: ['Croc Chomp · Tooth Tap · Death Roll', 'POWER: Feeding Frenzy', 'MAX: Apex Predator'],
    abdo: ['Tiger Pounce · Tiger Dash · Tiger Leap', 'POWER: Tiger Rush', 'MAX: Eye of the Tiger'],
    zoubir: ['Poker Card · All-In Elbow · Ace Up My Sleeve', 'POWER: Royal Ace', 'MAX: Full House'],
    rikky: ['Nose Ram · Hot Pan · Sneeze Rocket', 'POWER: Chef’s Special', 'MAX: The Big Sniff'],
    kalimiro: ['Chest Pass · Crossover · Rim Rocket', 'POWER: Alley-Oop', 'MAX: Buzzer Beater'],
    rouge: ['Cloud Ball · Vape Blast · Vape Rocket', 'POWER: Smoke Screen', 'MAX: Cloud Nine'],
    masteri: ['Whisky Smash · Yap Yap · Handbrake Hop', 'POWER: Road Trip', 'MAX: Nightclub'],
    bishop: ['Brick Toss · Sledgehammer · Pitchfork Vault', 'POWER: Wrecking Ball', 'MAX: Hay Drop'],
    eshiro: ['Ki Blast · Afterimage Elbow · Flying Knee', 'POWER: Kame-HAHA Wave', 'MAX: Super Saiyan (5s +50% speed & dmg)'],
    razzor: ['Dumbbell Toss · Pre-Workout Rush · Pull-Up Pop', 'POWER: Deadlift Slam', 'MAX: Plate Storm'],
    jokafi: ['Ecto Orb · Phase Dash · Haunt Rise', 'POWER: Spirit Swarm', 'MAX: Spirit Inferno'],
    hsina: ['Controller Toss · Rage Dash · Pillow Pop', 'POWER: Keyboard Smash', 'MAX: Rage Quit Scream'],
    buoya: ['Ray Gun · Probe Grab · Tractor Beam Lift', 'POWER: UFO Abduction', 'MAX: Cosmic Telekinesis'],
    mayyoue: ['Buster Hyena · Rising Curse · Maple Uppercut', 'POWER: Curse Quake', "MAX: Domain Expansion"],
  };
  function drawSelect() {
    if (ASSETS.need) ASSETS.need(S.sel.map(x => window.RB.ROSTER[x.i])); // start streaming the hovered fighters
    const t = S.t, R = window.RB.ROSTER;
    const sbg = UIIMG('title_bg.jpg'); if (sbg) ctx.drawImage(sbg, 0, 0, VW, VH);
    ctx.fillStyle = sbg ? 'rgba(14,6,18,0.6)' : 'rgba(14,6,18,0.72)'; ctx.fillRect(0, 0, VW, VH);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    outlinedText(S.mode === '2v2' ? '2 VS 2 — CHOOSE YOUR FIGHTER' : S.mode === 'br' ? 'BATTLE ROYALE' : 'CHOOSE YOUR FIGHTER', VW / 2, 56, 58, '#fff3e0', INK, 10);
    if (S.mode !== 'duel' && !S.online) {
      const partner = S.mode === '2v2' ? (S.cpu ? 'PARTNER: CPU' : 'PARTNER: P2') : (S.cpu ? 'P2: CPU' : 'P2: HUMAN');
      button(partner + '  [TAB]', VW / 2 - 110, 150, 220, 44, () => selectKey('Tab'), { size: 17 });
      if (S.mode === 'br') {
        outlinedText(`${S.brN} FIGHTERS`, VW / 2, 250, 44, '#ffd65a', INK, 8);
        button('−', VW / 2 - 150, 228, 44, 44, () => selectKey('KeyS'), { size: 28 });
        button('+', VW / 2 + 106, 228, 44, 44, () => selectKey('KeyW'), { size: 28 });
        ctx.font = `600 13px ${UI}`; ctx.fillStyle = 'rgba(255,240,225,0.8)'; ctx.fillText('W/S or ↑/↓ · free-for-all, last one standing wins', VW / 2, 290);
      } else {
        ctx.font = `600 14px ${UI}`; ctx.fillStyle = 'rgba(255,240,225,0.85)';
        ctx.fillText('You + partner  VS  2 CPU fighters (random)', VW / 2, 230);
        ctx.fillText('Big terrace · no friendly fire', VW / 2, 252);
      }
    }
    // big previews of each side's current pick
    const SELCOL = ['#ffd65a', '#8dffa6', '#7ec8ff', '#ff8ad8', '#ffa45a', '#c9a6ff'];
    const pair = S.online ? [NET.me, NET.me === 0 ? 1 : 0] : [0, 1];
    pair.forEach((pl, side) => {
      const ch = R[S.sel[pl].i], c = CHARS[ch], left = side === 0, cx = left ? 230 : VW - 230;
      const pcol = SELCOL[pl];
      ctx.save();
      if (UIIMG('frame')) { ctx.fillStyle = 'rgba(20,10,24,0.8)'; ctx.fillRect(cx - 190, 125, 380, 330); ctx.beginPath(); ctx.rect(cx - 190, 125, 380, 330); ctx.clip(); }
      else {
      ctx.fillStyle = 'rgba(20,10,24,0.75)'; skew(ctx, cx - 200, 110, 400, 330, left ? 20 : -20); ctx.fill();
      ctx.strokeStyle = S.sel[pl].ok ? pcol : 'rgba(255,240,225,0.35)'; ctx.lineWidth = S.sel[pl].ok ? 5 : 2; ctx.stroke();
      ctx.beginPath(); ctx.rect(cx - 195, 112, 390, 326); ctx.clip(); }
      const bob = Math.sin(t * 0.05 + side) * 4;
      portrait(ch, cx, 270 + bob, 300, { flip: left ? 1 : -1, t });
      ctx.restore();
      const fr = UIIMG('frame'); if (fr) { ctx.save(); if (S.sel[pl].ok) { ctx.shadowColor = pcol; ctx.shadowBlur = 24; } ctx.drawImage(fr, cx - 226, 96, 452, 452 * fr.height / fr.width); ctx.restore(); }
      outlinedText(c.name, cx, 470, 54, c.accent, INK, 9);
      ctx.font = `20px ${FONT}`; ctx.fillStyle = '#fff3e0'; ctx.fillText(c.title, cx, 505);
      ctx.font = `600 14px ${UI}`; ctx.fillStyle = 'rgba(255,240,225,0.85)';
      (MOVELIST[ch] || []).forEach((l, i) => ctx.fillText(l, cx, 532 + i * 19));
      const tag = S.online ? onlineTag(pl) : pl === 1 && S.cpu ? (S.mode === 'br' ? 'CPUs' : 'CPU') : 'P' + (pl + 1);
      outlinedText(S.sel[pl].ok ? tag + ' READY!' : tag, cx, 128, 28, pcol, INK, 6);
    });
    // roster grid: two rows under the previews
    const n = R.length, perRow = Math.ceil(n / 2), gap = 8, tw = 124, th = 60;
    R.forEach((ch, i) => {
      const row = i < perRow ? 0 : 1, col = row ? i - perRow : i, inRow = row ? n - perRow : perRow;
      const x = VW / 2 - (inRow * tw + (inRow - 1) * gap) / 2 + col * (tw + gap), y0 = 584 + row * (th + gap), c = CHARS[ch];
      ctx.save();
      ctx.fillStyle = 'rgba(20,10,24,0.85)'; ctx.fillRect(x, y0, tw, th);
      ctx.beginPath(); ctx.rect(x, y0, tw, th); ctx.clip();
      const g2 = ctx.createLinearGradient(x, y0, x + tw, y0); g2.addColorStop(0, c.accent); g2.addColorStop(1, '#1a0d1e');
      ctx.globalAlpha = 0.45; ctx.fillStyle = g2; ctx.fillRect(x, y0, tw, th); ctx.globalAlpha = 1;
      portrait(ch, x + 32, y0 + 36, 76);
      ctx.restore();
      ctx.textAlign = 'left'; ctx.font = `15px ${FONT}`; ctx.fillStyle = '#fff'; ctx.fillText(c.name, x + 62, y0 + th / 2, tw - 66); ctx.textAlign = 'center';
      let stack = 0;
      S.sel.forEach((sl, pl) => {
        if (sl.i !== i) return;
        const pcol = SELCOL[pl], o = Math.min(stack++, 2) * 4;
        ctx.strokeStyle = pcol; ctx.lineWidth = 4 + (sl.ok ? 2 : Math.abs(Math.sin(t * 0.15)) * 2);
        ctx.strokeRect(x - 2 - o, y0 - 2 - o, tw + 4 + o * 2, th + 4 + o * 2);
        const tag = S.online ? onlineTag(pl) : pl === 1 && S.cpu ? 'CPU' : 'P' + (pl + 1);
        ctx.font = `13px ${FONT}`; const tw2 = ctx.measureText(tag).width + 8, tx = pl % 2 ? x + tw - tw2 - 2 : x + 2;
        ctx.fillStyle = pcol; ctx.fillRect(tx, y0 + 2, tw2, 16); ctx.fillStyle = INK; ctx.fillText(tag, tx + tw2 / 2, y0 + 11 + (pl >> 1) * 0);
      });
      S.buttons.push({ x, y: y0, w: tw, h: th, action: () => { if (S.online) { const s = S.sel[NET.me]; if (!s.ok) { s.i = i; sendSel(); } return; } if (!S.sel[0].ok) { S.sel[0].i = i; } else if (!S.cpu && !S.sel[1].ok) { S.sel[1].i = i; } } });
    });
    ctx.font = `600 14px ${UI}`; ctx.fillStyle = 'rgba(255,240,225,0.75)';
    ctx.fillText(S.online ? 'ONLINE · A/D or ←/→ choose · F, K or ENTER confirm · G or L back · ESC leave'
      : S.cpu ? 'P1: A/D choose · F confirm · G back   |   CPU picks at random   |   ESC title'
      : 'P1: A/D choose · F confirm · G back   |   P2: ←/→ choose · K confirm · L back   |   ENTER: both ready', VW / 2, 96);
    if (S.online && S.sel.length > 2) {
      ctx.font = `700 15px ${UI}`;
      S.sel.forEach((sl, pl) => { ctx.fillStyle = sl.ok ? SELCOL[pl] : 'rgba(255,240,225,0.6)'; ctx.fillText(onlineTag(pl) + ' · ' + CHARS[R[sl.i]].name + (sl.ok ? ' ✔' : ' …'), VW / 2, 300 + pl * 24); });
    }
    if (S.online) { drawMapPicker(NET.role !== 'host'); const s = S.sel[NET.me]; button(s.ok ? 'READY!' : 'READY  [ENTER]', VW / 2 - 110, 470, 220, 56, () => { s.ok = !s.ok; sendSel(); maybeStartOnline(); }, { primary: !s.ok, size: 30 }); return; }
    drawMapPicker();
    button('FIGHT!  [ENTER]', VW / 2 - 110, 470, 220, 56, () => { S.sel[0].ok = true; if (S.cpu) selectKey('none'); else S.sel[1].ok = true; if (S.sel[0].ok && S.sel[1].ok) beginFight(); }, { primary: true, size: 30 });
  }

  function drawMapPicker(readOnly) {
    const [id, name] = curMapEntry(), cx = VW / 2, y0 = S.mode === 'duel' ? 300 : 318, w = 250, h = 84;
    const pano = id === 'rooftop' ? ASSETS.img('stage/panorama') : ASSETS.lazy('stage/maps/' + id + '_panorama.jpg');
    if (id !== 'rooftop') { ASSETS.lazy('stage/maps/' + id + '_floor'); ASSETS.lazy('stage/maps/' + id + '_plat'); } // warm up the map art
    ctx.save();
    ctx.fillStyle = 'rgba(20,10,24,0.85)'; ctx.fillRect(cx - w / 2 - 4, y0 - 4, w + 8, h + 8);
    if (pano) { const sw = pano.height * w / h; ctx.drawImage(pano, (pano.width - sw) / 2, 0, sw, pano.height, cx - w / 2, y0, w, h); }
    ctx.strokeStyle = '#f4b52e'; ctx.lineWidth = 3; ctx.strokeRect(cx - w / 2 - 4, y0 - 4, w + 8, h + 8);
    ctx.restore();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = `600 12px ${UI}`; ctx.fillStyle = 'rgba(255,240,225,0.8)'; ctx.fillText(mapKind() === 'big' ? 'MAP · 4 to 8 fighters' : 'MAP · 2 to 4 fighters', cx, y0 - 16);
    outlinedText(name, cx, y0 + h + 22, 26, '#ffd65a', INK, 6);
    ctx.font = `600 12px ${UI}`; ctx.fillStyle = 'rgba(255,240,225,0.7)';
    if (readOnly) { ctx.fillText('The host picks the map', cx, y0 + h + 44); return; }
    const step = d => S.online ? hostStepMap(d) : stepMap(d);
    button('◀', cx - w / 2 - 54, y0 + h / 2 - 22, 44, 44, () => step(-1), { size: 22 });
    button('▶', cx + w / 2 + 10, y0 + h / 2 - 22, 44, 44, () => step(1), { size: 22 });
    ctx.font = `600 12px ${UI}`; ctx.fillStyle = 'rgba(255,240,225,0.7)'; ctx.fillText('Q / E change map', cx, y0 + h + 44);
  }
  function FX_glintScreen(x, y, k) {
    const s = 26 * Math.sin(k * Math.PI);
    ctx.save(); ctx.translate(x, y); ctx.rotate(k); ctx.fillStyle = '#fff'; ctx.beginPath();
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i % 2 ? s * 0.2 : s; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    ctx.closePath(); ctx.fill(); ctx.restore();
  }
  function drawLoading() {
    ctx.fillStyle = '#120a16'; ctx.fillRect(0, 0, VW, VH);
    const k = ASSETS.total ? ASSETS.count / ASSETS.total : 0, cx = VW / 2, t = S.t;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.save(); ctx.translate(cx, 250); ctx.rotate(-0.03 + Math.sin(t * 0.05) * 0.01); outlinedText('RAGEBAIT ARENA', 0, 0, 86, '#fff3e0', INK, 14); ctx.restore();
    ctx.font = `600 20px ${UI}`; ctx.fillStyle = 'rgba(255,240,225,0.8)';
    ctx.fillText('Loading the fighters' + '.'.repeat(1 + ((t / 20) | 0) % 3), cx, 360);
    ctx.fillStyle = 'rgba(255,255,255,0.1)'; ctx.fillRect(cx - 300, 400, 600, 30);
    const gr = ctx.createLinearGradient(cx - 300, 0, cx + 300, 0); gr.addColorStop(0, '#f4b52e'); gr.addColorStop(1, '#ff5a3c');
    ctx.fillStyle = gr; ctx.fillRect(cx - 300, 400, 600 * k, 30);
    ctx.strokeStyle = '#fff3e0'; ctx.lineWidth = 3; ctx.strokeRect(cx - 300, 400, 600, 30);
    outlinedText(Math.round(k * 100) + '%', cx, 470, 34, '#f4b52e', INK, 6);
    ctx.font = `600 14px ${UI}`; ctx.fillStyle = 'rgba(255,240,225,0.55)';
    ctx.fillText('First load downloads the art (~30 MB) · next time it starts instantly', cx, 520);
  }
  function drawHowTo() {
    ctx.fillStyle = 'rgba(14,6,18,0.86)'; ctx.fillRect(0, 0, VW, VH);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (!ribbonText('HOW TO PLAY', VW / 2, 70, 480, 54)) outlinedText('HOW TO PLAY', VW / 2, 70, 64, '#fff3e0', INK, 12);
    const L = (txt, x, y, col, sz) => { ctx.font = `600 ${sz || 17}px ${UI}`; ctx.fillStyle = col || '#fff3e6'; ctx.fillText(txt, x, y); };
    const H = (txt, x, y) => outlinedText(txt, x, y, 28, '#f4b52e', INK, 6);
    H('GOAL', VW / 2, 135);
    L('Every hit raises the target\'s damage %. The higher it is, the farther they fly.', VW / 2, 168);
    L('Knock them off the rooftop to take a stock. 3 stocks each: last one standing wins.', VW / 2, 192);
    const b = BINDS[0], K = a => keyName(b[a]);
    H('ATTACKS', 330, 245);
    [['Light (' + K('light') + ')', 'fast jabs · press again to combo'], ['Heavy (' + K('heavy') + ')', 'strong hits · hold to charge'], ['Up / Side / Down + attack', 'different moves for each'],
     ['In the air', 'aerials · Down + Heavy = ground pound'], ['Heavy in the air', 'recovery move to get back']].forEach(([a, d], i) => { L(a, 330, 278 + i * 34, '#ffd65a'); L(d, 330, 296 + i * 34, 'rgba(255,240,225,0.75)', 13); });
    H('SPECIALS & METER', 950, 245);
    [['Special (' + K('a1') + ')', 'your fighter\'s signature tricks'], ['Fill the meter', 'by landing and taking hits'], ['Power (' + K('a2') + ')', 'POWER super, costs 1 bar'],
     ['Down + Power', 'MAX ultimate, needs full meter'], ['Dodge (' + K('dodge') + ')', 'dodge roll / air dodge']].forEach(([a, d], i) => { L(a, 950, 278 + i * 34, '#8dffa6'); L(d, 950, 296 + i * 34, 'rgba(255,240,225,0.75)', 13); });
    H('MODES', VW / 2, 460);
    L('SOLO vs CPU · LOCAL 2 players on one keyboard · 2 VS 2 teams · ROYALE free-for-all · ONLINE with a room code', VW / 2, 492);
    L('Jump against a wall to cling and wall-jump · press the jump key again in the air for a double jump', VW / 2, 522, 'rgba(255,240,225,0.8)', 15);
    L('Player 2 keys and your own keys: see KEYS on the title screen', VW / 2, 546, 'rgba(255,240,225,0.8)', 15);
    button('BACK  [ESC]', VW / 2 - 100, 600, 200, 48, () => { S.screen = 'title'; }, { primary: true, size: 24 });
  }
  function drawKeys() {
    ctx.fillStyle = 'rgba(14,6,18,0.86)'; ctx.fillRect(0, 0, VW, VH);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (!ribbonText('KEYS', VW / 2, 70, 360, 54)) outlinedText('KEYS', VW / 2, 70, 64, '#fff3e0', INK, 12);
    ctx.font = `600 16px ${UI}`; ctx.fillStyle = 'rgba(255,240,225,0.8)';
    ctx.fillText(S.rebind ? 'Press the new key for ' + ACTIONS.find(a => a[0] === S.rebind[1])[1].toUpperCase() + ' (P' + (S.rebind[0] + 1) + ') · ESC to cancel' : 'Click a key, then press a key or a MOUSE BUTTON · saved on this computer', VW / 2, 128);
    [0, 1].forEach(p => {
      const x0 = p ? VW / 2 + 40 : VW / 2 - 460, col = p ? '#3fbf5a' : '#f4b52e';
      outlinedText('PLAYER ' + (p + 1), x0 + 210, 172, 30, col, INK, 6);
      ACTIONS.forEach(([act, label], i) => {
        const y = 200 + i * 40, waiting = S.rebind && S.rebind[0] === p && S.rebind[1] === act;
        ctx.textAlign = 'left'; ctx.font = `600 18px ${UI}`; ctx.fillStyle = '#fff3e6'; ctx.fillText(label, x0, y + 18); ctx.textAlign = 'center';
        button(waiting ? '…' : keyName(BINDS[p][act]), x0 + 250, y, 170, 36, () => { S.rebind = [p, act]; }, { primary: waiting, size: 18 });
      });
    });
    ctx.font = `700 15px ${UI}`; ctx.fillStyle = '#f4b52e'; ctx.fillText('PLAYER 1 PLAYS WITH:', VW / 2 - 250, 592);
    button('KEYBOARD', VW / 2 - 140, 574, 160, 36, () => setControls(false), { primary: !usesMouse(), size: 16 });
    button('KEYBOARD + MOUSE', VW / 2 + 30, 574, 220, 36, () => setControls(true), { primary: usesMouse(), size: 16 });
    button('RESET TO DEFAULT', VW / 2 - 230, 625, 210, 46, () => { BINDS = DEFAULT_BINDS.map(b => Object.assign({}, b)); saveBinds(); S.rebind = null; }, { size: 18 });
    button('BACK  [ESC]', VW / 2 + 20, 625, 210, 46, () => { if (S.screen === 'play') S.keysOpen = false; else S.screen = 'title'; S.rebind = null; }, { primary: true, size: 22 });
  }
  function controlsCard(x, y, who, lines, col) {
    ctx.save();
    if (!drawPanel(x - 8, y - 8, 486, 108, 34)) { ctx.fillStyle = 'rgba(16,8,20,0.8)'; skew(ctx, x, y, 470, 92, 10); ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = 2.5; ctx.stroke(); }
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.font = `26px ${FONT}`; ctx.fillStyle = col; ctx.fillText(who, x + 20, y + 46);
    ctx.font = `600 15px ${UI}`; ctx.fillStyle = '#fff3e6';
    lines.forEach((l, i) => ctx.fillText(l, x + 62, y + 22 + i * 24));
    ctx.restore();
  }

  // ------------------------------------------------------------------ victory / pause
  function drawVictory() {
    const g = S.game, t = g.phaseT, w = g.winner;
    const team = g.mode === '2v2', mates = g.fighters.filter(o => o.team === g.fighters[w].team);
    const name = team ? mates.map(o => CHARS[o.char].name).join(' & ') : CHARS[g.fighters[w].char].name;
    const loser = g.fighters.length > 2 ? (team ? 'THE OTHER TEAM' : `${g.fighters.length - 1} FIGHTERS`) : CHARS[g.fighters[g.loser].char].name;
    const wch = g.fighters[w].char, col = CHARS[wch].accent;
    // letterbox bars
    const k = Math.min(1, t / 20);
    ctx.fillStyle = 'rgba(12,5,15,0.9)'; ctx.fillRect(0, 0, VW, 70 * k); ctx.fillRect(0, VH - 120 * k, VW, 120 * k);
    const vimg = ASSETS.victory(g.fighters[w].char);
    if (vimg && t > 30) {
      const tfr = UIIMG('tallframe'), a = Math.min(1, (t - 30) / 20); let h = tfr ? 330 : 420, ww = h * vimg.width / vimg.height;
      if (tfr && ww > 470) { ww = 470; h = ww * vimg.height / vimg.width; }
      const m = tfr ? ww * 0.2 + 30 : 40;
      ctx.save(); ctx.globalAlpha = a; const x = w === 0 ? VW - ww - m : m;
      ctx.translate(x + ww / 2, tfr ? 330 : 290); ctx.rotate(w === 0 ? 0.03 : -0.03);
      const tf = UIIMG('tallframe');
      if (tf) { ctx.drawImage(vimg, -ww / 2, -h / 2, ww, h); const fw = ww / 0.746, fh = h / 0.69; ctx.drawImage(tf, -ww / 2 - fw * 0.127, -h / 2 - fh * 0.2, fw, fh); }
      else { ctx.fillStyle = '#fff'; ctx.fillRect(-ww / 2 - 10, -h / 2 - 10, ww + 20, h + 20); ctx.drawImage(vimg, -ww / 2, -h / 2, ww, h); }
      ctx.restore();
    }
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const pop = t < 12 ? 0.5 + t / 12 * 0.5 : 1;
    ctx.save(); ctx.translate(w === 0 ? 330 : VW - 330, 140); ctx.rotate(-0.05); ctx.scale(pop, pop);
    const wt = team ? `${name} WIN` : `${name} WINS`;
    if (!ribbonText(wt, 0, 0, 560, team ? 44 : 58, col)) outlinedText(wt, 0, 0, team ? 54 : 84, col, INK, 14);
    ctx.font = `22px ${FONT}`; ctx.fillStyle = '#fff3e0'; ctx.fillText(`${loser} GOT RAGEBAITED`, 0, 56);
    const RDEF = window.RB.ROSTER_DEFS || {};
    const caption = wch === 'ramo' ? (t < 95 ? 'Polishing the evidence…' : '*sparkle*') : (RDEF[wch] ? RDEF[wch].victoryCaption(t) : '');
    ctx.font = `italic 600 18px ${UI}`; ctx.fillStyle = 'rgba(255,240,225,0.85)'; ctx.fillText(caption, 0, 88);
    ctx.restore();
    if (t > 40) {
      if (S.online) {
        const lbl = S.online.want ? 'WAITING ' + S.online.wants.size + '/' + (S.humans || 2) + '…' : S.online.wants.size ? 'REMATCH!  [ENTER]  · ' + S.online.wants.size + ' ready' : 'REMATCH  [ENTER]';
        button(lbl, VW / 2 - 250, VH - 92, 260, 58, requestRematch, { primary: !S.online.want, size: S.online.wants.size && !S.online.want ? 20 : 26 });
        button('CHARACTER SELECT  [ESC]', VW / 2 + 30, VH - 86, 240, 46, () => onlineToSelect(true), { size: 17 });
      } else {
        button('REMATCH  [ENTER]', VW / 2 - 250, VH - 92, 260, 58, doRematch, { primary: true, size: 30 });
        button('CHARACTER SELECT  [ESC]', VW / 2 + 30, VH - 86, 240, 46, () => startMatch(S.cpu, S.mode), { size: 17 });
      }
    }
    const st = g.fighters.map(f => f.stats_);
    ctx.font = `600 14px ${UI}`; ctx.fillStyle = 'rgba(255,240,225,0.6)';
    ctx.fillText('Hits landed — ' + g.fighters.map((f, i) => `${CHARS[f.char].name} ${st[i].hits}`).join(' · '), VW / 2, 40);
  }
  function drawOnline() {
    ctx.fillStyle = 'rgba(14,6,18,0.78)'; ctx.fillRect(0, 0, VW, VH);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (!ribbonText('PLAY ONLINE', VW / 2, 88, 520, 56)) outlinedText('PLAY ONLINE', VW / 2, 90, 72, '#fff3e0', INK, 12);
    ctx.font = `600 17px ${UI}`; ctx.fillStyle = 'rgba(255,240,225,0.8)';
    ctx.fillText('Create a room (with or without a password) or join one from the list', VW / 2, 172);
    const st = NET.status, cx = VW / 2;
    if (UIIMG('title_bg.jpg')) { ctx.globalAlpha = 0.35; ctx.drawImage(UIIMG('title_bg.jpg'), 0, 0, VW, VH); ctx.globalAlpha = 1; }
    const panel = (y, h) => { if (drawPanel(cx - 350, y - 14, 700, h + 28, 56)) return; ctx.fillStyle = 'rgba(20,10,24,0.85)'; skew(ctx, cx - 330, y, 660, h, 16); ctx.fill(); ctx.strokeStyle = 'rgba(255,240,225,0.35)'; ctx.lineWidth = 2; ctx.stroke(); };
    if (st === 'error') {
      panel(200, 230);
      outlinedText('UH OH', cx, 250, 46, '#ff5a5a', INK, 8);
      ctx.font = `600 20px ${UI}`; ctx.fillStyle = '#fff3e6'; wrapText(NET.msg, cx, 310, 600, 26);
      button('OK  [ENTER]', cx - 100, 370, 200, 50, () => { NET.status = 'off'; }, { primary: true, size: 26 });
    } else if (inLobby()) {
      panel(180, 380);
      ctx.font = `600 18px ${UI}`; ctx.fillStyle = 'rgba(255,240,225,0.85)'; ctx.fillText((NET.roomPw ? '🔒 ' : '') + (NET.role === 'host' ? NET.roomName + '  ·  ' : '') + MODE_NAME[NET.mode] + '  ·  CODE', cx, 214);
      outlinedText(NET.code.split('').join(' '), cx, 262, 64, '#f4b52e', INK, 10);
      const size = NET.roomSize();
      for (let k = 0; k < size; k++) {
        const bx = cx - (size * 100) / 2 + k * 100 + 6, here = NET.players.includes(k);
        ctx.fillStyle = here ? (k === NET.me ? 'rgba(244,181,46,0.35)' : 'rgba(255,255,255,0.15)') : 'rgba(255,255,255,0.05)'; ctx.fillRect(bx, 302, 88, 64);
        ctx.strokeStyle = here ? '#f4b52e' : 'rgba(255,240,225,0.3)'; ctx.lineWidth = 2; ctx.strokeRect(bx, 302, 88, 64);
        ctx.font = `800 18px ${UI}`; ctx.fillStyle = here ? '#fff3e6' : 'rgba(255,240,225,0.4)';
        ctx.fillText(here ? (k === NET.me ? 'YOU' : 'P' + (k + 1)) : NET.cpu ? 'CPU' : 'EMPTY', bx + 44, 326);
        ctx.font = `600 12px ${UI}`; ctx.fillText(NET.mode === '2v2' ? (k < 2 ? 'TEAM A' : 'TEAM B') : 'SLOT ' + (k + 1), bx + 44, 350);
      }
      ctx.font = `600 16px ${UI}`; ctx.fillStyle = 'rgba(255,240,225,0.8)';
      ctx.fillText(NET.players.length + '/' + size + ' players · ' + (NET.cpu ? 'empty slots become CPUs' : 'no CPUs: only real players fight'), cx, 392);
      if (NET.role === 'host') button('CPUs: ' + (NET.cpu ? 'ON' : 'OFF') + '  [C]', cx + 120, 490, 170, 36, () => NET.setCpu(!NET.cpu), { size: 15 });
      if (NET.role === 'host') {
        button(NET.players.length >= 2 ? 'START  [ENTER]' : 'WAITING…', cx - 210, 420, 200, 54, lobbyStart, { primary: NET.players.length >= 2, size: 26 });
        button(S.copied && S.t - S.copied < 90 ? 'COPIED!' : 'COPY CODE', cx + 10, 427, 200, 40, () => { try { navigator.clipboard.writeText(NET.code); S.copied = S.t; } catch (e) { /* clipboard blocked */ } }, { size: 17 });
      } else {
        ctx.fillStyle = 'rgba(255,240,225,0.7)'; ctx.fillText('Waiting for the host to start' + '.'.repeat(1 + ((S.t / 20) | 0) % 3), cx, 440);
      }
      button('LEAVE  [ESC]', cx - 100, 490, 200, 36, () => { NET.leave(); S.onl.view = 'menu'; }, { size: 16 });
    } else if (st === 'waiting' || (st === 'connecting' && NET.role === 'host')) {
      panel(190, 330);
      ctx.font = `600 20px ${UI}`; ctx.fillStyle = 'rgba(255,240,225,0.85)'; ctx.fillText((NET.roomPw ? '🔒 ' : '') + (NET.roomName || '') + '  ·  ROOM CODE', cx, 230);
      if (st === 'waiting') {
        outlinedText(NET.code.split('').join(' '), cx, 300, 96, '#f4b52e', INK, 14);
        ctx.font = `600 19px ${UI}`; ctx.fillStyle = '#fff3e6';
        ctx.fillText(NET.roomPw ? 'Your room is in the ROOM LIST. Friends need the password (or code + password).' : 'Your room is in the ROOM LIST, or send this code to a friend.', cx, 370);
        const dots = '.'.repeat(1 + ((S.t / 20) | 0) % 3);
        ctx.fillStyle = 'rgba(255,240,225,0.7)'; ctx.fillText('Waiting for your friend to join' + dots, cx, 402);
        button(S.copied && S.t - S.copied < 90 ? 'COPIED!' : 'COPY CODE', cx - 210, 440, 200, 50, () => { try { navigator.clipboard.writeText(NET.code); S.copied = S.t; } catch (e) { /* clipboard blocked */ } }, { primary: true, size: 26 });
        button('CANCEL  [ESC]', cx + 10, 446, 200, 40, () => { NET.leave(); }, { size: 17 });
      } else {
        ctx.font = `600 22px ${UI}`; ctx.fillStyle = '#fff3e6'; ctx.fillText(NET.msg, cx, 320);
        button('CANCEL  [ESC]', cx - 100, 440, 200, 40, () => { NET.leave(); }, { size: 17 });
      }
    } else if (st === 'connecting') {
      panel(200, 200);
      ctx.font = `600 24px ${UI}`; ctx.fillStyle = '#fff3e6'; ctx.fillText(NET.msg + '.'.repeat(1 + ((S.t / 20) | 0) % 3), cx, 270);
      button('CANCEL  [ESC]', cx - 100, 330, 200, 40, () => { NET.leave(); }, { size: 17 });
    } else if (S.onl.view === 'join') {
      panel(190, 320);
      ctx.font = `600 20px ${UI}`; ctx.fillStyle = 'rgba(255,240,225,0.85)'; ctx.fillText("TYPE YOUR FRIEND'S ROOM CODE", cx, 232);
      for (let k = 0; k < 5; k++) {
        const bx = cx - 225 + k * 92, ch = S.onl.code[k] || '';
        ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fillRect(bx, 262, 78, 96);
        ctx.strokeStyle = k === S.onl.code.length && (S.t / 25 | 0) % 2 ? '#f4b52e' : 'rgba(255,240,225,0.45)'; ctx.lineWidth = 3; ctx.strokeRect(bx, 262, 78, 96);
        if (ch) outlinedText(ch, bx + 39, 312, 64, '#f4b52e', INK, 10);
      }
      ctx.font = `600 15px ${UI}`; ctx.fillStyle = 'rgba(255,240,225,0.7)'; ctx.fillText('Type or paste (Ctrl+V) the 5-character code', cx, 376);
      textBox('PASSWORD (if the room has one)', 'jpw', cx + 240, 300, 180, 'none', true);
      button('JOIN  [ENTER]', cx - 210, 420, 200, 54, joinOnline, { primary: S.onl.code.length === 5, size: 28 });
      button('BACK  [ESC]', cx + 10, 427, 200, 40, () => { S.onl.view = 'menu'; }, { size: 17 });
    } else if (S.onl.view === 'pw') {
      panel(200, 260);
      const r = NET.rooms[S.onl.code];
      ctx.font = `700 22px ${UI}`; ctx.fillStyle = '#fff3e6'; ctx.fillText('🔒 ' + (r ? r.n : S.onl.code), cx, 240);
      ctx.font = `600 16px ${UI}`; ctx.fillStyle = 'rgba(255,240,225,0.75)'; ctx.fillText('This room has a password', cx, 272);
      textBox('PASSWORD', 'jpw', cx - 150, 312, 300, 'type the password', true);
      button('JOIN  [ENTER]', cx - 210, 390, 200, 54, () => joinRoom(S.onl.code, S.onl.jpw), { primary: true, size: 28 });
      button('BACK  [ESC]', cx + 10, 397, 200, 40, () => { S.onl.view = 'menu'; S.onl.focus = null; }, { size: 17 });
    } else {
      NET.browse(true);
      const L = 70, T = 196;
      ctx.fillStyle = 'rgba(20,10,24,0.85)'; skew(ctx, L, T, 470, 440, 16); ctx.fill(); ctx.strokeStyle = 'rgba(255,240,225,0.35)'; ctx.lineWidth = 2; ctx.stroke();
      ctx.font = `800 22px ${UI}`; ctx.fillStyle = '#f4b52e'; ctx.fillText('CREATE A ROOM', L + 235, T + 30);
      textBox('ROOM NAME  [N]', 'name', L + 40, T + 80, 390, 'MY ROOM');
      textBox('PASSWORD  [P]  (leave empty = open room)', 'pw', L + 40, T + 160, 390, 'no password', false);
      ctx.font = `700 14px ${UI}`; ctx.fillStyle = 'rgba(255,240,225,0.75)'; ctx.fillText('PICK A MODE TO OPEN THE ROOM', L + 235, T + 236);
      button('1 VS 1  [H]', L + 40, T + 256, 186, 48, () => hostOnline('duel'), { primary: true, size: 22 });
      button('2 VS 2  [T]', L + 244, T + 256, 186, 48, () => hostOnline('2v2'), { primary: true, size: 22 });
      button('ROYALE (6)  [R]', L + 40, T + 318, 390, 44, () => hostOnline('br'), { primary: true, size: 21 });
      ctx.font = `600 14px ${UI}`; ctx.fillStyle = 'rgba(255,240,225,0.7)';
      ctx.fillText(S.onl.pw ? '🔒 Only players with the password can join.' : 'Anyone can join from the room list.', L + 235, T + 392);
      ctx.fillText('Both players need the same version of the game.', L + 235, T + 416);
      const R = 580, W = 630;
      ctx.fillStyle = 'rgba(20,10,24,0.85)'; skew(ctx, R, T, W, 440, 16); ctx.fill(); ctx.strokeStyle = 'rgba(255,240,225,0.35)'; ctx.lineWidth = 2; ctx.stroke();
      ctx.font = `800 22px ${UI}`; ctx.fillStyle = '#f4b52e'; ctx.fillText('ROOM LIST', R + W / 2, T + 30);
      const list = NET.roomList(), per = 6, maxS = Math.max(0, list.length - per);
      S.onl.scroll = Math.max(0, Math.min(maxS, S.onl.scroll));
      if (!list.length) {
        ctx.font = `600 17px ${UI}`; ctx.fillStyle = 'rgba(255,240,225,0.7)';
        ctx.fillText(NET.browseState === 'error' ? 'Could not load the room list. You can still join with a code.' : NET.browseState === 'ok' ? 'No open rooms right now. Create one!' : 'Looking for rooms' + '.'.repeat(1 + ((S.t / 20) | 0) % 3), R + W / 2, T + 190);
      }
      list.slice(S.onl.scroll, S.onl.scroll + per).forEach((r, i) => {
        const y = T + 58 + i * 50;
        ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.04)' : 'rgba(255,255,255,0.09)'; ctx.fillRect(R + 24, y, W - 48, 44);
        ctx.textAlign = 'left'; ctx.font = `800 18px ${UI}`; ctx.fillStyle = '#fff3e6'; ctx.fillText((r.l ? '🔒 ' : '') + r.n, R + 38, y + 22);
        ctx.font = `600 14px ${UI}`; ctx.fillStyle = 'rgba(255,240,225,0.75)'; ctx.fillText(MODE_NAME[r.m] + '   ·   ' + r.p + '/' + r.x + ' players', R + 290, y + 22);
        ctx.textAlign = 'center';
        button('JOIN', R + W - 132, y + 5, 96, 34, () => { if (r.l) { S.onl.code = r.c; S.onl.jpw = ''; S.onl.view = 'pw'; S.onl.focus = 'jpw'; } else joinRoom(r.c, ''); }, { primary: true, size: 20 });
      });
      if (list.length > per) {
        button('▲', R + W - 70, T + 14, 40, 30, () => { S.onl.scroll--; }, { size: 16 });
        button('▼', R + W - 116, T + 14, 40, 30, () => { S.onl.scroll++; }, { size: 16 });
      }
      button('JOIN WITH A CODE  [J]', R + 40, T + 372, 300, 46, () => { S.onl.view = 'join'; S.onl.focus = null; NET.browse(false); }, { primary: true, size: 22 });
      button('BACK  [ESC]', R + 380, T + 375, 200, 40, () => { NET.browse(false); S.screen = 'title'; }, { size: 17 });
    }
  }
  function wrapText(text, x, y, maxW, lh) {
    const words = String(text).split(' '); let line = '', yy = y;
    words.forEach(w => { const test = line ? line + ' ' + w : w; if (ctx.measureText(test).width > maxW && line) { ctx.fillText(line, x, yy); line = w; yy += lh; } else line = test; });
    if (line) ctx.fillText(line, x, yy);
  }
  function drawOnlineOverlay() {
    const L = NET.lockstep();
    ctx.save(); ctx.textAlign = 'right'; ctx.textBaseline = 'top';
    ctx.font = `600 13px ${UI}`;
    const ping = Math.round(NET.ping);
    ctx.fillStyle = ping < 90 ? 'rgba(141,255,166,0.85)' : ping < 160 ? 'rgba(255,214,90,0.9)' : 'rgba(255,110,90,0.95)';
    ctx.fillText(`ONLINE · ${ping} ms` + (L.running ? ` · delay ${L.delay}` : ''), VW - 14, 10);
    ctx.textAlign = 'center';
    if (S.screen === 'play' && L.running && L.stall > 20) {
      ctx.fillStyle = 'rgba(14,6,18,0.7)'; ctx.fillRect(VW / 2 - 220, VH / 2 - 40, 440, 80);
      ctx.font = `600 24px ${UI}`; ctx.fillStyle = '#fff3e6'; ctx.textBaseline = 'middle';
      ctx.fillText('Waiting for your friend' + '.'.repeat(1 + ((S.t / 20) | 0) % 3), VW / 2, VH / 2);
    }
    if (NET.desync) { ctx.font = `600 14px ${UI}`; ctx.fillStyle = '#ff6a5a'; ctx.fillText('Games went out of sync — press ESC on the win screen and start a new match', VW / 2, 12); }
    if (S.online && S.online.leaveAsk && S.t - S.online.leaveAsk < 150) {
      ctx.font = `600 20px ${UI}`; ctx.fillStyle = '#fff3e6'; ctx.textBaseline = 'middle'; ctx.fillText('Press ESC again to leave the online match', VW / 2, 120);
    }
    ctx.restore();
  }
  function drawPause() {
    // the fight keeps going behind this menu — it does not pause
    ctx.fillStyle = 'rgba(12,5,15,0.35)'; ctx.fillRect(0, 0, VW, VH);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    drawPanel(VW / 2 - 200, 250, 400, 394, 56);
    if (!ribbonText('MENU', VW / 2, 190, 480, 64)) outlinedText('MENU', VW / 2, 200, 96, '#fff3e0', INK, 14);
    button('BACK TO FIGHT  [ESC]', VW / 2 - 150, 290, 300, 54, () => { S.paused = false; }, { primary: true, size: 26 });
    button('CHANGE KEYS', VW / 2 - 150, 360, 300, 44, () => { S.keysOpen = true; S.rebind = null; });
    button(`SOUND: ${AUDIO.isMuted() ? 'OFF' : 'ON'}  [M]`, VW / 2 - 150, 414, 300, 44, toggleMute);
    button(`SCREEN SHAKE: ${S.reducedShake ? 'REDUCED' : 'FULL'}  [R]`, VW / 2 - 150, 468, 300, 44, toggleShake);
    button(`EFFECTS: ${SA.fxLevel() === 'high' ? 'HIGH' : 'LOW'}  [V]`, VW / 2 - 150, 522, 300, 44, toggleFx);
    button(S.online ? 'QUIT ONLINE MATCH' : 'QUIT MATCH', VW / 2 - 150, 576, 300, 44, () => { S.paused = false; S.keysOpen = false; if (S.online) leaveOnline(); else toTitle(); });
  }

  function drawDebug(g) {
    ctx.lineWidth = 2;
    g.fighters.forEach(f => { const h = window.RB.hurtbox(f); ctx.strokeStyle = 'cyan'; ctx.strokeRect(h.x, h.y, h.w, h.h); });
    ctx.strokeStyle = 'red';
    (STAGE.grounds || [STAGE.floor]).concat(STAGE.platforms).forEach(s => { ctx.beginPath(); ctx.moveTo(s.x1, s.y); ctx.lineTo(s.x2, s.y); ctx.stroke(); });
  }

  // ------------------------------------------------------------------ boot
  setTimeout(() => { if (S.screen === 'loading') S.screen = 'title'; }, 40000);
  ASSETS.load(list => { if (S.screen === 'loading') S.screen = 'title'; S.assetsLoaded = list; if (list.length) console.log('[Ragebait] illustrated assets:', list.join(', ')); });
  requestAnimationFrame(frame);
})();
