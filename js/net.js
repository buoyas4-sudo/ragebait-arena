/* Ragebait Arena — online play.
 *
 * Peer-to-peer over WebRTC (PeerJS). The public PeerJS server only introduces the browsers using a short room code;
 * after that the match data flows directly between the players.
 *
 * Rooms: the host picks a mode. 1 VS 1 rooms hold 2 players; 2 VS 2 rooms up to 4; BATTLE ROYALE rooms up to 6.
 * Every guest connects to the host only (star). The host passes each player's buttons on to everybody else.
 * Empty fighter slots are CPUs: the CPU brain (RB.cpuInput) only reads the game state, so every computer computes the
 * exact same CPU buttons by itself and nothing has to be sent for them.
 *
 * Netcode: delay-based LOCKSTEP. The simulation (js/core.js) is fully deterministic — it only depends on the players'
 * inputs — so every computer runs the exact same fight. Every frame each player sends their own buttons, tagged with
 * the frame they are meant for, a few frames in the future (the input delay). A frame is simulated only once every
 * human's input for it has arrived, so the games can never drift apart. The delay is picked from the measured ping
 * when the match starts, which hides normal internet lag.
 */
(function (root) {
  'use strict';
  const VERSION = 8;                       // bump when gameplay or the protocol changes: mismatched copies refuse to connect
  const PREFIX = 'ragebait-arena-room-';   // room code → PeerJS id
  // Each library is tried from several CDNs in turn: some internet providers block one CDN (e.g. cdn.jsdelivr.net),
  // so a single blocked site must never break online play.
  const PEERJS_URLS = ['https://cdnjs.cloudflare.com/ajax/libs/peerjs/1.5.4/peerjs.min.js', 'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js',
    'https://gcore.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js', 'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js'];
  // Backup route when a direct WebRTC link can't be made (strict home routers / mobile data): the tiny input messages
  // are passed through a free public MQTT message server instead. Slower than direct, but it always gets through.
  const MQTT_URLS = ['https://cdnjs.cloudflare.com/ajax/libs/mqtt/5.10.1/mqtt.min.js', 'https://unpkg.com/mqtt@5.10.1/dist/mqtt.min.js',
    'https://gcore.jsdelivr.net/npm/mqtt@5.10.1/dist/mqtt.min.js', 'https://cdn.jsdelivr.net/npm/mqtt@5.10.1/dist/mqtt.min.js'];
  const BROKERS = ['wss://broker.hivemq.com:8884/mqtt', 'wss://broker.emqx.io:8084/mqtt', 'wss://test.mosquitto.org:8081/mqtt'];
  const TOPIC = 'ragebait-arena/v5/';
  const DIRECT_WAIT = 8000; // ms the joiner waits for a direct link before using the backup route
  const KEYS = ['l', 'r', 'u', 'd', 'light', 'heavy', 'a1', 'a2', 'dodge'];
  const ALPH = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no 0/O or 1/I confusion
  const ROOM_SIZE = { duel: 2, '2v2': 4, br: 6 };
  const RELAYED = { in: 1, sel: 1, rematch: 1, toselect: 1 }; // guest messages the host passes on to the other guests

  // ---------------------------------------------------------------- input packing (9 held bits + 9 pressed bits)
  function encode(inp) {
    let b = 0;
    KEYS.forEach((k, i) => { if (inp[k]) b |= 1 << i; if (inp.pressed && inp.pressed[k]) b |= 1 << (i + 9); });
    return b;
  }
  function decode(b) {
    const o = { pressed: {} };
    KEYS.forEach((k, i) => { if (b & (1 << i)) o[k] = true; if (b & (1 << (i + 9))) o.pressed[k] = true; });
    return o;
  }
  function makeCode() { let s = ''; for (let i = 0; i < 5; i++) s += ALPH[Math.floor(Math.random() * ALPH.length)]; return s; }
  function cleanCode(s) { return String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5); }

  // ---------------------------------------------------------------- connection
  const NET = {
    status: 'off',          // off | connecting | waiting (host, nobody joined yet) | connected | error
    role: null, me: 0,      // host is slot 0; guests get slots 1, 2, … in joining order
    mode: 'duel', players: [0], started: false, cpu: true, // cpu: fill empty slots with CPUs (host's choice)
    code: '', msg: '', ping: 0, desync: false,
    peer: null, conn: null, guests: [], handlers: {},
    on(type, fn) { this.handlers[type] = fn; },
    connected() { return this.status === 'connected'; },
    roomSize() { return ROOM_SIZE[this.mode] || 2; },
    // host: to every guest (except `skip`); guest: to the host
    send(m, skip) {
      if (NET.role === 'host' && NET.guests.length) { NET.guests.forEach(g => { if (g.slot !== skip) safeSend(g.conn, m); }); return; }
      safeSend(NET.conn, m);
    },
    encode, decode, cleanCode,
  };
  function safeSend(c, m) { if (c && c.open) { try { c.send(m); } catch (e) { /* closing */ } } }
  const fire = (type, m) => { const h = NET.handlers[type]; if (h) h(m); };
  let pingTimer = null, connectTimer = null;
  // Extra STUN + TURN relays. STUN finds a direct route; TURN relays the traffic when home routers / mobile networks
  // block direct links (the usual reason a join hangs on "Joining room…").
  const ICE = { iceServers: [
    { urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302', 'stun:stun2.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] },
    { urls: ['turn:eu-0.turn.peerjs.com:3478', 'turn:us-0.turn.peerjs.com:3478'], username: 'peerjs', credential: 'peerjsp' },
    { urls: ['turn:openrelay.metered.ca:80', 'turn:openrelay.metered.ca:443', 'turn:openrelay.metered.ca:443?transport=tcp'], username: 'openrelayproject', credential: 'openrelayproject' },
  ], sdpSemantics: 'unified-plan' };

  // Try each URL in turn (8 s each); calls cb once the global exists, err only when every source failed.
  function loadScript(urls, global, cb, err) {
    if (root[global]) return cb();
    let i = 0;
    const next = () => {
      if (root[global]) return cb();
      if (i >= urls.length) return err && err();
      const s = document.createElement('script'); let done = false;
      const settle = ok => { if (done) return; done = true; clearTimeout(timer); if (ok && root[global]) cb(); else { s.remove(); next(); } };
      const timer = setTimeout(() => settle(false), 8000);
      s.src = urls[i++]; s.async = true;
      s.onload = () => settle(true); s.onerror = () => settle(false);
      document.head.appendChild(s);
    };
    next();
  }
  const loadPeerJS = cb => loadScript(PEERJS_URLS, 'Peer', cb, () => fail('Could not load the online module. Check your internet connection.'));

  // Backup route. The host listens on <room>/host; each guest has its own <room>/g/<id> topic. Every guest gets a
  // connection object that looks like a PeerJS DataConnection (open / send / close / on), so the rest of the code
  // doesn't care which route a player uses.
  function mqttClient(onConnect, onMessage, onFail) {
    let client = null, bi = 0, dead = false;
    const start = () => {
      if (dead) return;
      client = root.mqtt.connect(BROKERS[bi], { clean: true, connectTimeout: 6000, reconnectPeriod: 2000, keepalive: 20, clientId: 'rba_' + Math.random().toString(36).slice(2, 12) });
      client.on('connect', () => onConnect(client));
      client.on('message', (tp, buf) => { let m; try { m = JSON.parse(buf.toString()); } catch (e) { return; } onMessage(m); });
      client.on('error', () => { if (bi < BROKERS.length - 1) { try { client.end(true); } catch (e) { /* gone */ } bi++; start(); } });
    };
    loadScript(MQTT_URLS, 'mqtt', start, onFail);
    return { publish: (t, m) => client && client.publish(t, JSON.stringify(m)), end() { dead = true; try { client && client.end(true); } catch (e) { /* gone */ } } };
  }
  function relayGuest(code) {
    const gid = Math.random().toString(36).slice(2, 10), handlers = {};
    const c = { open: false, relay: true, on(ev, fn) { handlers[ev] = fn; return c; },
      send(m) { cl.publish(TOPIC + code + '/host', Object.assign({ __g: gid }, m)); },
      close() { cl.end(); } };
    const cl = mqttClient(client => { client.subscribe(TOPIC + code + '/g/' + gid, { qos: 0 }); c.send({ t: '__knock' }); },
      m => { if (m.t === '__welcome') { if (!c.open) { c.open = true; handlers.open && handlers.open(); } return; } if (c.open && handlers.data) handlers.data(m); },
      () => handlers.error && handlers.error());
    return c;
  }
  function relayHost(code, onGuest) {
    const conns = {};
    const cl = mqttClient(client => client.subscribe(TOPIC + code + '/host', { qos: 0 }), m => {
      const gid = m.__g; if (!gid) return;
      if (m.t === '__knock') {
        if (conns[gid]) return;
        const handlers = {};
        const vc = conns[gid] = { open: true, relay: true, on(ev, fn) { handlers[ev] = fn; return vc; },
          send(x) { cl.publish(TOPIC + code + '/g/' + gid, x); }, close() { delete conns[gid]; handlers.close && handlers.close(); }, handlers };
        vc.send({ t: '__welcome' }); onGuest(vc); handlers.open && handlers.open();
        return;
      }
      const vc = conns[gid]; if (vc && vc.handlers.data) { delete m.__g; vc.handlers.data(m); }
    }, () => { /* backup route unavailable: direct links still work */ });
    return { close() { cl.end(); } };
  }
  function errText(e) {
    const t = e && e.type;
    if (t === 'peer-unavailable') return `No room with code ${NET.code}. Check the code with your friend.`;
    if (t === 'network' || t === 'server-error' || t === 'socket-error' || t === 'socket-closed') return 'Could not reach the matchmaking server. Check your internet connection.';
    if (t === 'browser-incompatible') return 'This browser does not support online play. Use Chrome, Edge, Brave or Firefox.';
    return 'Connection problem' + (t ? ` (${t})` : '') + '. Try again.';
  }
  function fail(text) {
    cleanup();
    NET.status = 'error'; NET.msg = text;
    fire('error', text);
  }
  function cleanup() {
    clearInterval(pingTimer); pingTimer = null; clearTimeout(connectTimer); connectTimer = null;
    stopLockstep();
    if (NET.conn) { try { NET.conn.close(); } catch (e) { /* already closed */ } }
    NET.guests.forEach(g => { try { g.conn.close(); } catch (e) { /* already closed */ } });
    if (NET.relayL) { try { NET.relayL.close(); } catch (e) { /* already closed */ } NET.relayL = null; }
    if (NET.peer) { try { NET.peer.destroy(); } catch (e) { /* already gone */ } }
    unannounce();
    NET.conn = null; NET.guests = []; NET.peer = null; NET.ping = 0; NET.desync = false; NET.started = false; NET.players = [0];
  }

  // ---------------------------------------------------------------- host
  NET.host = function (mode, opts) {
    cleanup();
    opts = opts || NET.roomOpts || {}; NET.roomOpts = opts;
    NET.roomName = String(opts.name || '').slice(0, 20) || 'ROOM'; NET.roomPw = String(opts.pw || '').slice(0, 12);
    NET.role = 'host'; NET.me = 0; NET.code = makeCode(); NET.mode = ROOM_SIZE[mode] ? mode : 'duel';
    NET.status = 'connecting'; NET.msg = 'Creating your room…';
    loadPeerJS(() => {
      if (NET.role !== 'host' || NET.status !== 'connecting') return;
      const peer = new root.Peer(PREFIX + NET.code, { debug: 0, config: ICE });
      NET.peer = peer;
      peer.on('open', () => {
        NET.status = 'waiting'; NET.msg = 'Waiting for your friends to join…';
        NET.relayL = relayHost(NET.code, vc => pendGuest(vc));
        announce();
      });
      peer.on('connection', c => c.on('open', () => pendGuest(c)));
      peer.on('disconnected', () => { if (!NET.started) { try { peer.reconnect(); } catch (e) { /* retry later */ } } });
      peer.on('error', e => {
        if (e.type === 'unavailable-id') { NET.host(NET.mode); return; } // code clash: pick another code
        if (NET.guests.length && e.type !== 'peer-unavailable') return; // the direct links may still be alive
        if (e.type === 'peer-unavailable') return;
        fail(errText(e));
      });
    });
  };
  // a new connection must say hello (right version + password) before it gets a slot
  function pendGuest(c) {
    let done = false;
    c.on('data', m => {
      if (done || !m || m.t !== 'hello') return; done = true;
      if (m.v !== VERSION) { safeSend(c, { t: 'oldversion' }); return kick(c); }
      if (NET.roomPw && String(m.pw || '') !== NET.roomPw) { safeSend(c, { t: 'badpw' }); return kick(c); }
      addGuest(c);
    });
    setTimeout(() => { if (!done) { done = true; kick(c); } }, 15000);
  }
  function kick(c) { setTimeout(() => { try { c.close(); } catch (e) { /* gone */ } }, 300); }
  function addGuest(c) {
    if (NET.started || NET.players.length >= NET.roomSize()) { safeSend(c, { t: 'full' }); setTimeout(() => { try { c.close(); } catch (e) { /* gone */ } }, 300); return; }
    let slot = 1; while (NET.players.includes(slot)) slot++;
    const g = { conn: c, slot, ping: 0 };
    NET.guests.push(g); NET.players.push(slot); NET.players.sort((a, b) => a - b);
    c.on('data', m => onGuestData(g, m));
    c.on('close', () => dropGuest(g));
    c.on('error', () => dropGuest(g));
    safeSend(c, { t: 'welcome', v: VERSION, s: slot, mode: NET.mode, code: NET.code });
    NET.status = 'connected'; NET.msg = 'Connected!';
    if (!pingTimer) pingTimer = setInterval(() => NET.send({ t: 'ping', ts: performance.now() }), 1000);
    safeSend(c, { t: 'ping', ts: performance.now() });
    rosterChanged();
    if (NET.mode === 'duel') { NET.started = true; fire('connected'); }
    announce();
  }
  function dropGuest(g) {
    if (!NET.guests.includes(g)) return;
    NET.guests = NET.guests.filter(x => x !== g); NET.players = NET.players.filter(s => s !== g.slot);
    if (NET.started) { NET.send({ t: 'bye' }); lost('A player left the game.'); return; }
    if (!NET.guests.length) { NET.status = 'waiting'; NET.msg = 'Waiting for your friends to join…'; }
    rosterChanged();
  }
  function rosterChanged() { NET.send({ t: 'room', players: NET.players, mode: NET.mode, cpu: NET.cpu }); fire('room'); announce(); }
  // host presses START in a 2v2 / royale lobby: lock the room, everyone goes to fighter select
  NET.setCpu = function (on) { if (NET.role !== 'host') return; NET.cpu = !!on; rosterChanged(); };
  NET.startRoom = function () {
    if (NET.role !== 'host' || NET.started || NET.players.length < 2) return false;
    NET.started = true; announce();
    // renumber guests 1..n-1 so slots have no gaps (someone may have left the lobby)
    NET.guests.sort((x, y) => x.slot - y.slot).forEach((g, k) => { g.slot = k + 1; });
    NET.players = NET.players.map((_, k) => k);
    NET.guests.forEach(g => safeSend(g.conn, { t: 'go', players: NET.players, mode: NET.mode, you: g.slot }));
    fire('go', { players: NET.players, mode: NET.mode });
    return true;
  };
  function onGuestData(g, m) {
    if (!m || typeof m !== 'object') return;
    if (m.t === 'pong') { const rtt = performance.now() - m.ts; g.ping = g.ping ? g.ping * 0.7 + rtt * 0.3 : rtt; NET.ping = Math.max(...NET.guests.map(x => x.ping || 0)); return; }
    if (m.t === 'bye') { dropGuest(g); return; }
    if (m.t === 'hello') return;
    m.s = g.slot; // a guest can only speak for its own slot
    if (RELAYED[m.t]) NET.send(m, g.slot);
    onData(m);
  }

  // ---------------------------------------------------------------- guest
  NET.join = function (code, pw) {
    cleanup();
    NET.joinPw = String(pw || '');
    NET.role = 'guest'; NET.me = 1; NET.code = cleanCode(code);
    if (NET.code.length < 5) { fail('Room codes have 5 letters/numbers.'); return; }
    NET.status = 'connecting'; NET.msg = `Joining room ${NET.code}…`;
    loadPeerJS(() => {
      if (NET.role !== 'guest' || NET.status !== 'connecting') return;
      const peer = new root.Peer({ debug: 0, config: ICE });
      NET.peer = peer;
      const forceRelay = NET.forceRelay || /relay/.test(root.location ? root.location.search : ''); // ?relay tests the backup route
      if (!forceRelay) peer.on('open', () => setupConn(peer.connect(PREFIX + NET.code, { reliable: true, serialization: 'json' })));
      peer.on('error', e => { if (NET.status === 'connected' || (NET.conn && NET.conn.relay)) return; if (e.type === 'peer-unavailable' || e.type === 'browser-incompatible') fail(errText(e)); });
      connectTimer = setTimeout(() => {
        if (NET.status !== 'connecting') return;
        // direct link didn't open: switch to the backup route
        if (NET.conn) { try { NET.conn.close(); } catch (e) { /* stale */ } NET.conn = null; }
        NET.msg = `Joining room ${NET.code} (backup route)…`;
        setupConn(relayGuest(NET.code));
        connectTimer = setTimeout(() => { if (NET.status === 'connecting') fail(`Could not connect to room ${NET.code}. Make sure your friend still has the room code on screen and both of you have the newest version, then try again.`); }, 15000);
      }, forceRelay ? 50 : DIRECT_WAIT);
    });
  };
  function setupConn(c) {
    NET.conn = c;
    c.on('open', () => { clearTimeout(connectTimer); NET.send({ t: 'hello', v: VERSION, pw: NET.joinPw }); });
    c.on('data', onData);
    c.on('close', () => lost('The host left the game.'));
    c.on('error', () => lost('The connection to the host was lost.'));
  }

  NET.leave = function () {
    NET.send({ t: 'bye' });
    setTimeout(cleanup, 50);
    NET.status = 'off'; NET.role = null; NET.msg = '';
  };
  function lost(text) {
    if (NET.status !== 'connected') return;
    cleanup();
    NET.status = 'error'; NET.msg = text;
    fire('lost', text);
  }

  function onData(m) {
    if (!m || typeof m !== 'object') return;
    const from = m.s !== undefined ? m.s : 1 - NET.me; // 1v1 messages without a slot come from "the other player"
    switch (m.t) {
      case 'in': { if (m.m !== LS.match || !LS.running) break; const q = LS.remote.get(from); if (!q) break;
        for (let k = 0; k < m.b.length; k++) { const f = m.f + k; if (f >= LS.frame && !q.has(f)) q.set(f, m.b[k]); } break; }
      case 'welcome': // guest: the host accepted us
        if (m.v !== VERSION) { fail('You and your friend have different versions of the game. Both use the same copy.'); break; }
        NET.me = m.s; NET.mode = m.mode; NET.status = 'connected'; NET.msg = 'Connected!';
        pingTimer = setInterval(() => NET.send({ t: 'ping', ts: performance.now() }), 1000);
        if (NET.mode === 'duel') { NET.started = true; NET.players = [0, 1]; fire('connected'); } else fire('room');
        break;
      case 'room': NET.players = m.players; NET.mode = m.mode; NET.cpu = m.cpu !== false; fire('room'); break;
      case 'go': NET.started = true; NET.players = m.players; if (m.you != null) NET.me = m.you; fire('go', m); break;
      case 'ping': NET.send({ t: 'pong', ts: m.ts }); break;
      case 'pong': { const rtt = performance.now() - m.ts; NET.ping = NET.ping ? NET.ping * 0.7 + rtt * 0.3 : rtt; break; }
      case 'oldversion': fail('You and your friend have different versions of the game. Both use the same copy.'); break;
      case 'badpw': fail('Wrong password for that room.'); break;
      case 'full': fail('That room is full or the match already started.'); break;
      case 'bye': lost('A player left the game.'); break;
      case 'sum': checkSum(m.f, m.v, from); break;
      case 'desync': NET.desync = true; fire('desync'); break;
      default: fire(m.t, Object.assign({ from }, m));
    }
  }

  // ---------------------------------------------------------------- public room list
  // Open rooms are posted as retained messages on the MQTT server (rooms/<code>), refreshed every 5 s and wiped when
  // the host leaves (or by the broker's last-will if the tab is closed). Players browsing the list subscribe to rooms/+.
  let annCl = null, annTimer = null;
  const ROOMS_T = TOPIC + 'rooms/';
  function roomInfo() { return { c: NET.code, n: NET.roomName, m: NET.mode, l: !!NET.roomPw, p: NET.players.length, x: NET.roomSize(), ts: Date.now() }; }
  function announce() {
    if (NET.role !== 'host' || !NET.code || !root.document) return;
    const open = !NET.started && NET.players.length < NET.roomSize() && (NET.status === 'waiting' || NET.status === 'connected');
    const topic = ROOMS_T + NET.code;
    if (!annCl) {
      if (!open) return;
      const code = NET.code; let client = null;
      annCl = { code, pub() { if (!client) return; const o = NET.role === 'host' && NET.code === code && !NET.started && NET.players.length < NET.roomSize();
        client.publish(ROOMS_T + code, o ? JSON.stringify(roomInfo()) : '', { retain: true, qos: 0 }); },
        end() { try { client && client.publish(ROOMS_T + code, '', { retain: true, qos: 0 }, () => client.end(true)); setTimeout(() => { try { client && client.end(true); } catch (e) { /* gone */ } }, 1500); } catch (e) { /* gone */ } } };
      loadScript(MQTT_URLS, 'mqtt', () => {
        if (!annCl || annCl.code !== code) return;
        client = root.mqtt.connect(BROKERS[0], { clean: true, connectTimeout: 6000, reconnectPeriod: 3000, keepalive: 20, clientId: 'rbr_' + Math.random().toString(36).slice(2, 12),
          will: { topic, payload: '', retain: true, qos: 0 } });
        client.on('connect', () => annCl && annCl.pub());
      }, () => { /* no list: the code still works */ });
      annTimer = setInterval(() => annCl && annCl.pub(), 5000);
      return;
    }
    annCl.pub();
  }
  function unannounce() { clearInterval(annTimer); annTimer = null; if (annCl) { annCl.end(); annCl = null; } }
  NET.rooms = {}; let browseCl = null;
  NET.browse = function (on) {
    if (!on) { if (browseCl) { try { browseCl.end(true); } catch (e) { /* gone */ } browseCl = null; } return; }
    if (browseCl) return;
    NET.rooms = {}; NET.browseState = 'loading';
    browseCl = { end() {} };
    loadScript(MQTT_URLS, 'mqtt', () => {
      if (!browseCl || browseCl.real) return;
      const cl = root.mqtt.connect(BROKERS[0], { clean: true, connectTimeout: 6000, reconnectPeriod: 3000, keepalive: 20, clientId: 'rbb_' + Math.random().toString(36).slice(2, 12) });
      browseCl = cl; cl.real = true;
      cl.on('connect', () => { NET.browseState = 'ok'; cl.subscribe(ROOMS_T + '+', { qos: 0 }); });
      cl.on('error', () => { NET.browseState = 'error'; });
      cl.on('message', (tp, buf) => {
        const code = tp.slice(ROOMS_T.length), txt = buf.toString();
        if (!txt) { delete NET.rooms[code]; return; }
        let r; try { r = JSON.parse(txt); } catch (e) { return; }
        if (!r || r.c !== code || !ROOM_SIZE[r.m]) return;
        r.n = String(r.n || 'ROOM').slice(0, 20); r.seen = Date.now(); NET.rooms[code] = r;
      });
    }, () => { NET.browseState = 'error'; });
  };
  // rooms still alive: heard from in the last 15 s (retained copies count once) and posted within the last minute
  NET.roomList = () => Object.values(NET.rooms).filter(r => Date.now() - r.seen < 15000 && Math.abs(Date.now() - r.ts) < 60000 && r.p < r.x)
    .sort((a, b) => (a.l - b.l) || (b.p - a.p) || a.n.localeCompare(b.n));

  NET._recv = onData;            // test hooks (tests/net-test.js feeds messages straight in)
  NET._addGuest = addGuest;

  // ---------------------------------------------------------------- lockstep
  const LS = { match: 0, running: false, frame: 0, delay: 4, next: 0, humans: 2, local: new Map(), remote: new Map(), sent: [], press: 0, stall: 0, sums: new Map() };
  // relayed rooms (3+ players) send guest-to-guest input through the host: plan for the full round trip
  NET.pickDelay = () => Math.max(2, Math.min(12, Math.ceil((NET.ping || 60) / (NET.players.length > 2 ? 1 : 2) / (1000 / 60)) + 2));
  NET.startLockstep = function (delay, match, humans) {
    stopLockstep();
    LS.match = match; LS.running = true; LS.frame = 0; LS.delay = delay; LS.next = delay; LS.press = 0; LS.stall = 0; LS.humans = humans || 2; NET.desync = false;
    for (let s = 0; s < LS.humans; s++) if (s !== NET.me) LS.remote.set(s, new Map());
    for (let f = 0; f < delay; f++) { LS.local.set(f, 0); LS.remote.forEach(q => q.set(f, 0)); }
  };
  function stopLockstep() { LS.running = false; LS.local.clear(); LS.remote.clear(); LS.sums.clear(); LS.sent = []; }
  NET.stopLockstep = stopLockstep;
  NET.lockstep = () => ({ running: LS.running, frame: LS.frame, delay: LS.delay, stall: LS.stall, humans: LS.humans });

  // Called once per 60 Hz tick with this player's raw input. Returns the frames to simulate now (0, 1 or 2); each one
  // is the list of every human's input in slot order (CPU slots are added by the caller).
  NET.pump = function (localRaw) {
    if (!LS.running) return [];
    const bits = encode(localRaw);
    LS.press |= bits & ~0x1ff; // taps made while waiting are kept, not lost
    if (LS.next <= LS.frame + LS.delay) {
      const b = (bits & 0x1ff) | LS.press; LS.press = 0;
      LS.local.set(LS.next, b);
      // resend the last few frames too, so one slow packet never stalls the match
      LS.sent.push(b); if (LS.sent.length > 4) LS.sent.shift();
      NET.send({ t: 'in', m: LS.match, s: NET.me, f: LS.next - LS.sent.length + 1, b: LS.sent.slice() });
      LS.next++;
    }
    const out = [];
    const has = f => { if (!LS.local.has(f)) return false; for (const q of LS.remote.values()) if (!q.has(f)) return false; return true; };
    if (!has(LS.frame)) { LS.stall++; return out; }
    LS.stall = 0;
    do {
      const row = [];
      for (let s = 0; s < LS.humans; s++) {
        if (s === NET.me) { row.push(decode(LS.local.get(LS.frame))); LS.local.delete(LS.frame); }
        else { const q = LS.remote.get(s); row.push(decode(q.get(LS.frame))); q.delete(LS.frame); }
      }
      out.push(row);
      LS.frame++;
    } while (out.length < 2 && has(LS.frame) && has(LS.frame + 2)); // catch up when we fell behind
    return out;
  };

  // desync guard: guests send a fingerprint of the game every 2 seconds; the host compares it with its own
  NET.fingerprint = function (g) {
    if (!LS.running || g.frame % 120 !== 0) return;
    let s = g.frame | 0;
    g.fighters.forEach(f => { s = (s * 31 + Math.round(f.x * 8)) | 0; s = (s * 31 + Math.round(f.y * 8)) | 0; s = (s * 31 + Math.round(f.damage * 8)) | 0; s = (s * 31 + f.stocks) | 0; });
    if (NET.role === 'host') checkSum(g.frame, s, 0); else NET.send({ t: 'sum', f: g.frame, v: s });
  };
  function checkSum(f, v, from) {
    const mine = from === NET.me, key = f + ':' + from;
    if (mine) {
      LS.sums.set('own' + f, v);
      for (const [k, gv] of LS.sums) if (k.startsWith(f + ':')) { LS.sums.delete(k); if (gv !== v) flagDesync(); }
    } else if (LS.sums.has('own' + f)) { if (LS.sums.get('own' + f) !== v) flagDesync(); }
    else LS.sums.set(key, v);
    if (LS.sums.size > 64) LS.sums.clear();
  }
  function flagDesync() { NET.desync = true; NET.send({ t: 'desync' }); fire('desync'); }

  root.NET = NET;
})(typeof window !== 'undefined' ? window : globalThis);
