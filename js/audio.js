/* Ragebait Arena — original arcade audio, synthesized live with WebAudio (no sound files).
 * Music: Moroccan-flavoured tracks in the Hijaz scale (darbuka, oud pluck, ney flute, saw bass), scheduled ahead on
 * the audio clock so the groove never drifts. Tracks: 'title' (menus), 'fight', 'final' (someone is on the last stock).
 * Voice: an announcer using the browser's speech synthesis.
 */
(function (root) {
  'use strict';
  let ac = null, master = null, sfxBus = null, musicBus = null, verbBus = null, noiseBuf = null;
  let muted = false, musicOn = true, timer = null;

  function init() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    const AC = root.AudioContext || root.webkitAudioContext; if (!AC) return;
    ac = new AC();
    master = ac.createGain(); master.gain.value = muted ? 0 : 0.85; master.connect(ac.destination);
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -12; comp.knee.value = 8; comp.ratio.value = 5; comp.attack.value = 0.003; comp.release.value = 0.15; comp.connect(master);
    sfxBus = ac.createGain(); sfxBus.gain.value = 0.95; sfxBus.connect(comp);
    musicBus = ac.createGain(); musicBus.gain.value = 0.3; musicBus.connect(comp);
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // small rooftop reverb (generated impulse) shared by music and big hits
    const len = (ac.sampleRate * 1.6) | 0, ir = ac.createBuffer(2, len, ac.sampleRate);
    for (let c = 0; c < 2; c++) { const ch = ir.getChannelData(c); for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2); }
    const conv = ac.createConvolver(); conv.buffer = ir;
    verbBus = ac.createGain(); verbBus.gain.value = 0.28; verbBus.connect(conv); conv.connect(comp);
    setTimeout(loadVoices, 0);
  }

  function env(g, t, a, peak, dec, end) {
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + a);
    g.gain.exponentialRampToValueAtTime(end || 0.0001, t + a + dec);
  }
  // opts: at (absolute time), delay, attack, filter/ff/ff1/q, bus, verb (reverb send), detune, vib (vibrato Hz)
  function tone(type, f0, f1, dur, vol, opts) {
    if (!ac) return; opts = opts || {};
    const t = opts.at || ac.currentTime + (opts.delay || 0), a = opts.attack || 0.004;
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t);
    if (opts.detune) o.detune.value = opts.detune;
    if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    if (opts.vib) { const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = opts.vib; lg.gain.value = f0 * 0.012; l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + a + dur + 0.1); }
    env(g, t, a, vol, dur);
    let node = o;
    if (opts.filter) {
      const fl = ac.createBiquadFilter(); fl.type = opts.filter; fl.frequency.setValueAtTime(opts.ff || 1200, t);
      if (opts.ff1) fl.frequency.exponentialRampToValueAtTime(opts.ff1, t + a + dur);
      fl.Q.value = opts.q || 1; o.connect(fl); node = fl;
    }
    node.connect(g); g.connect(opts.bus || sfxBus);
    if (opts.verb && verbBus) { const vg = ac.createGain(); vg.gain.value = opts.verb; g.connect(vg); vg.connect(verbBus); }
    o.start(t); o.stop(t + a + dur + 0.1);
  }
  function noise(dur, vol, type, freq, opts) {
    if (!ac) return; opts = opts || {};
    const t = opts.at || ac.currentTime + (opts.delay || 0), a = opts.attack || 0.003;
    const s = ac.createBufferSource(); s.buffer = noiseBuf;
    const fl = ac.createBiquadFilter(); fl.type = type || 'bandpass'; fl.frequency.setValueAtTime(freq || 1000, t); fl.Q.value = opts.q || 1;
    if (opts.f1) fl.frequency.exponentialRampToValueAtTime(opts.f1, t + a + dur);
    const g = ac.createGain(); env(g, t, a, vol, dur);
    s.connect(fl); fl.connect(g); g.connect(opts.bus || sfxBus);
    if (opts.verb && verbBus) { const vg = ac.createGain(); vg.gain.value = opts.verb; g.connect(vg); vg.connect(verbBus); }
    s.start(t, Math.random() * 0.5); s.stop(t + a + dur + 0.1);
  }
  function midi(n) { return 440 * Math.pow(2, (n - 69) / 12); }

  // ------------------------------------------------------------------ sound effects
  const SFX = {
    // movement
    jump() { tone('square', 260, 520, 0.08, 0.05, { filter: 'lowpass', ff: 2000 }); noise(0.08, 0.05, 'bandpass', 2400, { f1: 4000 }); },
    djump() { tone('triangle', 420, 880, 0.12, 0.08); noise(0.14, 0.08, 'highpass', 3500, { f1: 7000 }); },
    land(d) { const k = Math.min(1, ((d && d.impact) || 6) / 14); noise(0.09, 0.1 + k * 0.18, 'lowpass', 600, { f1: 200 }); tone('sine', 120, 45, 0.1, 0.1 + k * 0.2); },
    dodge() { noise(0.2, 0.14, 'bandpass', 1400, { f1: 6000, q: 1.2 }); tone('sine', 900, 1800, 0.1, 0.03); },
    whiff() { noise(0.18, 0.13, 'bandpass', 600, { f1: 2800, q: 1.4 }); },
    punchSwing() { noise(0.09, 0.09, 'bandpass', 1500, { f1: 4200, q: 1.6 }); },
    kickSwing() { noise(0.14, 0.12, 'bandpass', 700, { f1: 3200, q: 1.2 }); },
    // impacts: transient click + body thump + crack, scaled by knockback
    hit(d) {
      const k = Math.min(1, ((d && d.kb) || 8) / 20);
      noise(0.025, 0.5, 'highpass', 3000);
      noise(0.09, 0.4 + k * 0.25, 'bandpass', 1300 - k * 400, { q: 0.9 });
      tone('sine', 190 - k * 50, 55, 0.12 + k * 0.08, 0.35 + k * 0.25);
      tone('square', 240 - k * 70, 90, 0.08, 0.12, { filter: 'lowpass', ff: 1500 });
    },
    hitHeavy() {
      noise(0.03, 0.7, 'highpass', 2500);
      noise(0.22, 0.75, 'lowpass', 2800, { f1: 400, verb: 0.5 });
      tone('sine', 140, 32, 0.45, 0.85, { verb: 0.3 });
      tone('sawtooth', 300, 60, 0.22, 0.2, { filter: 'lowpass', ff: 1100 });
      noise(0.5, 0.12, 'bandpass', 5000, { f1: 1500, delay: 0.03 }); // debris hiss
    },
    punchHit() { noise(0.02, 0.45, 'highpass', 3500); noise(0.06, 0.4, 'bandpass', 1700, { q: 1 }); tone('sine', 200, 70, 0.09, 0.3); },
    kickHit() { noise(0.02, 0.4, 'highpass', 2500); noise(0.1, 0.5, 'lowpass', 1500); tone('sine', 160, 50, 0.16, 0.45); },
    combo(d) { const n = Math.min(10, (d && d.hits) || 3); tone('square', 520 + n * 70, 0, 0.05, 0.06, { filter: 'lowpass', ff: 3500 }); tone('sine', 1040 + n * 140, 0, 0.12, 0.05, { delay: 0.04, verb: 0.3 }); },
    superFlash() {
      tone('sawtooth', 90, 1200, 0.6, 0.2, { filter: 'lowpass', ff: 600, ff1: 6000, verb: 0.4 });
      tone('sawtooth', 92, 1210, 0.6, 0.12, { filter: 'lowpass', ff: 600, ff1: 6000, detune: 12 });
      noise(0.7, 0.3, 'bandpass', 500, { f1: 6000, q: 0.7, verb: 0.4 });
      tone('sine', 1760, 0, 0.7, 0.09, { delay: 0.45, verb: 0.6 }); tone('sine', 2637, 0, 0.6, 0.06, { delay: 0.5, verb: 0.6 });
    },
    ringout() { // stadium BOOM + rising sting + crowd
      noise(1.1, 0.8, 'lowpass', 2200, { f1: 90, verb: 0.6 }); tone('sine', 75, 28, 1.1, 0.9);
      tone('sawtooth', 200, 900, 0.5, 0.14, { filter: 'lowpass', ff: 3200, delay: 0.05 });
      tone('square', 660, 0, 0.12, 0.08, { delay: 0.45, verb: 0.4 }); tone('square', 990, 0, 0.3, 0.08, { delay: 0.58, verb: 0.5 });
      SFX.crowd(0.9);
    },
    crowd(k) { // cheering crowd: band-passed noise swells + random whoops
      k = typeof k === 'number' ? k : 0.6;
      noise(1.6, 0.16 * k, 'bandpass', 900, { attack: 0.15, q: 0.6, verb: 0.5 });
      noise(1.4, 0.1 * k, 'bandpass', 2200, { attack: 0.2, q: 0.8, delay: 0.05 });
      for (let i = 0; i < 6; i++) { const f = 500 + Math.random() * 500; tone('sawtooth', f, f * (1.3 + Math.random() * 0.5), 0.25, 0.025 * k, { delay: 0.1 + Math.random() * 0.8, filter: 'bandpass', ff: 1400, q: 2, attack: 0.05 }); }
    },
    respawn() { tone('sine', 523, 1046, 0.25, 0.1, { verb: 0.4 }); tone('sine', 784, 1568, 0.25, 0.07, { delay: 0.08, verb: 0.4 }); },
    select() { tone('square', 700, 0, 0.05, 0.07, { filter: 'lowpass', ff: 3000 }); tone('square', 1050, 0, 0.07, 0.07, { delay: 0.05, filter: 'lowpass', ff: 3000 }); },
    start() { [62, 66, 69, 74].forEach((n, i) => tone('sawtooth', midi(n), 0, 0.16, 0.08, { delay: i * 0.06, filter: 'lowpass', ff: 3200, verb: 0.3 })); noise(0.3, 0.12, 'highpass', 5000, { delay: 0.2 }); },
    fanfare() { // victory jingle (Hijaz flavour) + drums + crowd
      const n = [62, 63, 66, 67, 69, 70, 72, 74], t0 = ac.currentTime;
      [[0, 0], [2, 0.12], [4, 0.24], [7, 0.36], [6, 0.62], [7, 0.74]].forEach(([d, t], i) => {
        tone('sawtooth', midi(n[d]), 0, i === 5 ? 0.9 : 0.22, 0.09, { delay: t, filter: 'lowpass', ff: 3000, verb: 0.5, vib: i === 5 ? 6 : 0 });
        tone('square', midi(n[d] - 12), 0, 0.2, 0.05, { delay: t, filter: 'lowpass', ff: 1500 });
      });
      [0, 0.36, 0.74].forEach(t => { drumKick(t0 + t, 0.8, sfxBus); drumCrash(t0 + t, 0.5, sfxBus); });
      SFX.crowd(1);
    },
    // ---- fighter-specific sounds
    pounce() { // big-cat "rrrah!" + whoosh (Abdo's Tiger Pounce)
      tone('sawtooth', 520, 900, 0.09, 0.16, { filter: 'bandpass', ff: 1400, q: 3 });
      tone('sawtooth', 900, 620, 0.12, 0.14, { filter: 'bandpass', ff: 1700, q: 3, delay: 0.08 });
      noise(0.28, 0.2, 'bandpass', 900, { f1: 3500, q: 0.8 });
    },
    ting() { tone('sine', 4186, 0, 0.35, 0.18); tone('sine', 6272, 0, 0.18, 0.08); tone('square', 8372, 0, 0.04, 0.02); },
    jawOpen() { tone('sawtooth', 70, 140, 0.4, 0.14, { filter: 'lowpass', ff: 600 }); noise(0.4, 0.06, 'bandpass', 300, { f1: 900 }); },
    clack() { // heavy wooden CLACK
      noise(0.05, 0.6, 'bandpass', 1800, { q: 1.5 }); tone('square', 180, 60, 0.18, 0.4, { filter: 'lowpass', ff: 1200 });
      tone('sine', 90, 40, 0.3, 0.5); tone('triangle', 1200, 700, 0.06, 0.2);
    },
    toothStuck() { tone('square', 160, 90, 0.12, 0.2, { filter: 'lowpass', ff: 800 }); tone('sine', 1500, 1400, 0.4, 0.06, { delay: 0.02 }); },
    toothPop() { tone('sine', 400, 1600, 0.08, 0.18); },
    rollStart() { noise(0.5, 0.18, 'bandpass', 400, { f1: 2400, q: 1.2 }); tone('sawtooth', 110, 220, 0.4, 0.08, { filter: 'lowpass', ff: 700 }); },
    roar() { tone('sawtooth', 160, 70, 0.5, 0.22, { filter: 'lowpass', ff: 900 }); noise(0.5, 0.2, 'bandpass', 380, { f1: 200, q: 0.8 }); },
    laserCharge() { tone('sine', 300, 1800, 0.25, 0.08); },
    laser() { tone('sawtooth', 1400, 900, 0.32, 0.12, { filter: 'bandpass', ff: 1600, q: 3 }); tone('square', 2800, 2200, 0.25, 0.05); },
    cardShuffle() { for (let i = 0; i < 6; i++) noise(0.025, 0.08, 'highpass', 4200, { delay: i * 0.035 }); },
    cardThrow() { noise(0.12, 0.12, 'bandpass', 2600, { f1: 6000, q: 1.5 }); },
    flex() { tone('sawtooth', 90, 140, 0.35, 0.16, { filter: 'lowpass', ff: 600 }); noise(0.3, 0.1, 'bandpass', 500, { f1: 1200 }); },
    fizz() { noise(0.3, 0.1, 'highpass', 5000, { q: 0.5 }); },
    spray() { noise(0.4, 0.22, 'bandpass', 2600, { f1: 1200, q: 0.7 }); },
    inhale() { noise(0.45, 0.09, 'bandpass', 900, { f1: 2600, q: 1.5, attack: 0.15 }); for (let i = 0; i < 5; i++) noise(0.012, 0.05, 'highpass', 6000, { delay: 0.05 + i * 0.07 }); }, // vape crackle
    exhale() { noise(0.55, 0.2, 'lowpass', 1600, { f1: 300, attack: 0.03, verb: 0.3 }); noise(0.4, 0.08, 'bandpass', 2400, { f1: 800, q: 0.8 }); },
    smoke() { noise(0.7, 0.16, 'lowpass', 700, { f1: 300 }); },
    honk() { tone('square', 415, 0, 0.16, 0.12, { filter: 'lowpass', ff: 1800 }); tone('square', 523, 0, 0.16, 0.1, { filter: 'lowpass', ff: 1800 }); tone('square', 415, 0, 0.2, 0.12, { filter: 'lowpass', ff: 1800, delay: 0.2 }); tone('square', 523, 0, 0.2, 0.1, { filter: 'lowpass', ff: 1800, delay: 0.2 }); },
    blabla() { for (let i = 0; i < 5; i++) tone('square', 300 + (i % 2) * 140, 0, 0.05, 0.05, { delay: i * 0.06, filter: 'lowpass', ff: 1500 }); },
    engine() { tone('sawtooth', 70, 160, 0.8, 0.12, { filter: 'lowpass', ff: 600 }); noise(0.8, 0.06, 'lowpass', 400); },
    laugh() { for (let i = 0; i < 6; i++) tone('triangle', 520 - i * 25, 380 - i * 25, 0.08, 0.08, { delay: i * 0.1 }); },
    whoosh() { noise(0.2, 0.14, 'bandpass', 1200, { f1: 400, q: 0.8 }); },
    dribble() { tone('sine', 140, 70, 0.09, 0.22, { filter: 'lowpass', ff: 600 }); noise(0.03, 0.12, 'lowpass', 500); },
    swish() { noise(0.22, 0.16, 'bandpass', 3200, { f1: 6000, q: 1.2 }); tone('sine', 1200, 1800, 0.12, 0.04, { delay: 0.05 }); },
    buzzer() { tone('square', 220, 0, 0.7, 0.1, { filter: 'lowpass', ff: 1400 }); tone('square', 223, 0, 0.7, 0.08, { filter: 'lowpass', ff: 1400 }); },
    sizzle() { noise(0.45, 0.12, 'highpass', 3500, { q: 0.6 }); },
    pan() { tone('triangle', 520, 480, 0.4, 0.22); tone('sine', 1560, 1500, 0.3, 0.08); noise(0.05, 0.3, 'bandpass', 1800, { q: 1 }); },
    sniff() { noise(0.22, 0.1, 'bandpass', 1200, { f1: 2600, q: 2 }); },
    sneeze() { noise(0.08, 0.15, 'bandpass', 900, { q: 2 }); noise(0.35, 0.35, 'bandpass', 2400, { f1: 700, q: 0.9, delay: 0.1 }); tone('sawtooth', 300, 120, 0.25, 0.1, { filter: 'lowpass', ff: 1200, delay: 0.1 }); },
    glint() { tone('sine', 5274, 0, 0.12, 0.05); },
    thread() { tone('sine', 1046, 2093, 0.2, 0.1); },
    denied() { tone('triangle', 300, 250, 0.06, 0.05); },
    shutter() { noise(0.04, 0.3, 'highpass', 3000); noise(0.05, 0.2, 'highpass', 2000, { delay: 0.07 }); tone('sine', 6000, 0, 0.3, 0.08, { delay: 0.12 }); },
  };

  // ------------------------------------------------------------------ music
  const HIJAZ = [0, 1, 4, 5, 7, 8, 10];
  const deg = (base, d) => { const o = Math.floor(d / 7), i = ((d % 7) + 7) % 7; return base + HIJAZ[i] + 12 * o; };
  // instruments (t = absolute start time)
  function drumKick(t, v, bus) { tone('sine', 160, 42, 0.28, 0.9 * (v || 1), { at: t, bus: bus || musicBus }); noise(0.015, 0.25 * (v || 1), 'highpass', 3000, { at: t, bus: bus || musicBus }); }
  function drumSnare(t, v) { noise(0.16, 0.45 * (v || 1), 'bandpass', 1900, { at: t, q: 0.7, bus: musicBus, verb: 0.25 }); tone('triangle', 220, 160, 0.08, 0.25 * (v || 1), { at: t, bus: musicBus }); }
  function drumHat(t, v, open) { noise(open ? 0.18 : 0.04, 0.12 * (v || 1), 'highpass', 8000, { at: t, bus: musicBus }); }
  function drumCrash(t, v, bus) { noise(1.2, 0.2 * (v || 1), 'highpass', 5000, { at: t, f1: 3000, bus: bus || musicBus, verb: 0.4 }); }
  function doum(t, v) { tone('sine', 95, 60, 0.3, 0.7 * (v || 1), { at: t, bus: musicBus }); noise(0.03, 0.12, 'lowpass', 900, { at: t, bus: musicBus }); } // darbuka low
  function tek(t, v) { noise(0.035, 0.32 * (v || 1), 'bandpass', 4200, { at: t, q: 2.5, bus: musicBus }); tone('sine', 1100, 700, 0.03, 0.08 * (v || 1), { at: t, bus: musicBus }); } // darbuka rim
  function oud(t, n, v, len) { // plucked string: bright attack, quick decay, slight bend
    const f = midi(n); tone('sawtooth', f * 1.01, f, len || 0.35, 0.16 * (v || 1), { at: t, bus: musicBus, filter: 'lowpass', ff: 3400, ff1: 700, verb: 0.25 });
    tone('triangle', f * 2, f * 2, 0.15, 0.05 * (v || 1), { at: t, bus: musicBus });
  }
  function ney(t, n, len, v) { // breathy flute
    tone('sine', midi(n), 0, len, 0.13 * (v || 1), { at: t, bus: musicBus, attack: 0.06, vib: 5.5, verb: 0.5 });
    noise(len, 0.02 * (v || 1), 'bandpass', midi(n) * 2, { at: t, q: 6, attack: 0.08, bus: musicBus });
  }
  function lead(t, n, len, v) { // fight hook: two detuned saws with a filter pluck
    tone('sawtooth', midi(n), 0, len, 0.08 * (v || 1), { at: t, bus: musicBus, filter: 'lowpass', ff: 4200, ff1: 1500, q: 2, verb: 0.3, vib: len > 0.3 ? 6 : 0 });
    tone('sawtooth', midi(n), 0, len, 0.06 * (v || 1), { at: t, bus: musicBus, detune: 14, filter: 'lowpass', ff: 3000, ff1: 1200 });
  }
  function bass(t, n, len, v) { tone('sawtooth', midi(n), 0, len, 0.32 * (v || 1), { at: t, bus: musicBus, filter: 'lowpass', ff: 900, ff1: 180, q: 4 }); tone('sine', midi(n - 12), 0, len, 0.3 * (v || 1), { at: t, bus: musicBus }); }
  function stab(t, r, v) { [0, 7, 12].forEach((iv, i) => tone('sawtooth', midi(r + iv), 0, 0.12, 0.045 * (v || 1), { at: t, bus: musicBus, detune: i * 6 - 6, filter: 'lowpass', ff: 2600, ff1: 900 })); }
  function arp(t, n, v) { tone('square', midi(n), 0, 0.09, 0.05 * (v || 1), { at: t, bus: musicBus, filter: 'lowpass', ff: 3800, verb: 0.2 }); }

  // patterns: 16 steps per bar; numbers are scale degrees in D Hijaz (null = rest)
  const _ = null;
  const HOOK = [
    [4, _, 4, 3, 4, _, _, 2, 3, _, 2, 1, 2, _, _, _],
    [2, _, 1, 0, 1, _, _, -1, 0, _, _, _, _, _, _, _],
    [4, _, 4, 5, 6, _, 5, 4, 5, _, 4, 3, 4, _, _, _],
    [7, _, _, 6, 5, _, 4, _, 3, 2, 1, 2, 0, _, _, _]];
  const HOOK_B = [
    [7, _, 7, _, 8, 7, 6, _, 7, _, _, 5, 6, _, 4, _],
    [5, _, 4, 3, 4, _, _, _, 2, _, 3, _, 4, _, _, _],
    [7, _, 7, _, 8, 7, 6, _, 7, _, 8, _, 9, _, 8, 7],
    [8, _, 7, 6, 7, _, _, 4, 5, 4, 2, 1, 0, _, _, _]];
  const ROOTS = [0, 1, 3, 0, 5, 3, 1, 0]; // chord root (degree) for each of the 8 bars
  const TRACKS = { title: { bpm: 96 }, fight: { bpm: 138 }, final: { bpm: 150 } };
  let track = 'title', want = 'title', bar = 0, stepI = 0, nextT = 0;
  function scheduleStep(t, s, b, tr) {
    const sp = 60 / TRACKS[tr].bpm / 4, r = ROOTS[b % 8], fill = b % 8 === 7 && s >= 12;
    if (tr === 'title') { // maqsum darbuka groove, oud ostinato, ney melody every other 4 bars
      if (s === 0 || s === 8) doum(t, s === 0 ? 1 : 0.8);
      if (s === 3 || s === 6 || s === 12) tek(t, 0.9); else if (s % 2 === 1) tek(t, 0.25);
      if (s % 4 === 0) oud(t, deg(50, r + (s === 8 ? 4 : 0)), 0.9, 0.4);
      if (s === 6 || s === 14) oud(t, deg(50, r + 2), 0.6, 0.25);
      if (s === 0) bass(t, deg(38, r), sp * 6, 0.6);
      const ph = HOOK[b % 4][s];
      if (Math.floor(b / 4) % 2 === 1 && ph !== null && s % 2 === 0) ney(t, deg(62, ph), sp * 3.6, 0.9);
      return;
    }
    const hard = tr === 'final';
    // drums: kick/snare backbeat + darbuka teks, fills at the end of every 8 bars
    if (!fill) {
      if (s === 0 || s === 7 || s === 10 || (hard && s === 4)) drumKick(t, 1);
      if (s === 4 || s === 12) drumSnare(t, 1);
      if (s % 2 === 0) drumHat(t, s % 4 === 2 ? 1 : 0.6, s === 14 && !hard);
      if (s === 3 || s === 11 || s === 15) tek(t, 0.7); else if (hard && s % 2 === 1) tek(t, 0.3);
    } else { drumSnare(t, 0.5 + (s - 12) * 0.2); if (s % 2 === 0) drumKick(t, 0.8); }
    if (s === 0 && b % 4 === 0) drumCrash(t, b % 8 === 0 ? 1 : 0.6);
    if (s % 2 === 0) bass(t, deg(38, r) + (s === 6 || s === 14 ? 12 : 0), sp * 1.7, s === 0 ? 1 : 0.8); // driving 8ths
    if (s === 2 || s === 10) stab(t, deg(50, r), hard ? 1.2 : 1);                                    // off-beat stabs
    const sec = Math.floor(b / 8) % 2, hook = sec ? HOOK_B : HOOK, ph = hook[b % 4][s];
    if (ph !== null && (sec === 1 || Math.floor(b / 4) % 2 === 1)) {
      let len = 1; while (s + len < 16 && hook[b % 4][s + len] === null && len < 4) len++;
      lead(t, deg(62, ph), sp * len * 0.95, sec ? 1 : 0.85);
    }
    if (hard) arp(t, deg(74, r + [0, 2, 4, 7][s % 4]), 0.8);
  }
  function scheduler() {
    if (!ac || !musicOn) return;
    if (nextT < ac.currentTime) nextT = ac.currentTime + 0.05;
    while (nextT < ac.currentTime + 0.15) {
      if (stepI === 0 && want !== track) { track = want; bar = 0; } // switch tracks on the bar line
      scheduleStep(nextT, stepI, bar, track);
      nextT += 60 / TRACKS[track].bpm / 4;
      if (++stepI === 16) { stepI = 0; bar++; }
    }
  }

  // ------------------------------------------------------------------ recorded voices
  // Real voice clips: assets/voices/<id>/<line>_<n>.wav (id = fighter id or 'announcer'), listed in
  // assets/voices/voices.js (made by tools/voicelist.js). A missing line simply stays silent: no robot voice.
  const VOICE = {}, playingVoice = {};
  let voicesAsked = false;
  function loadVoices() {
    if (voicesAsked || !ac) return; voicesAsked = true;
    const M = root.RAGEBAIT_VOICES || {}, tag = (root.RAGEBAIT_VOICES_TAG || '1');
    Object.keys(M).forEach(id => Object.keys(M[id]).forEach(line => M[id][line].forEach(file => {
      fetch('assets/voices/' + id + '/' + file + '?v=' + tag).then(r => r.ok ? r.arrayBuffer() : null)
        .then(b => b && ac.decodeAudioData(b)).then(buf => { if (!buf) return; ((VOICE[id] = VOICE[id] || {})[line] = VOICE[id][line] || []).push(buf); })
        .catch(() => { /* skip bad clip */ });
    })));
  }
  function hasVoice(id, line) { return !!(VOICE[id] && VOICE[id][line] && VOICE[id][line].length); }
  // play a random take of that line; one clip at a time per speaker (a new one cuts the old one)
  function voice(id, line, o) {
    o = o || {};
    if (!ac || muted || !hasVoice(id, line)) return false;
    const takes = VOICE[id][line], buf = takes[(Math.random() * takes.length) | 0];
    const prev = playingVoice[id];
    if (prev) { if (!o.force && id !== 'announcer' && ac.currentTime - prev.t < 0.35) return false; try { prev.src.stop(); } catch (e) { /* done */ } }
    const src = ac.createBufferSource(); src.buffer = buf;
    if (id !== 'announcer') src.playbackRate.value = 0.97 + Math.random() * 0.06; // tiny variation so repeats don't sound copy-pasted
    const g = ac.createGain(); g.gain.value = o.vol || (id === 'announcer' ? 1.1 : 0.95);
    src.connect(g); g.connect(sfxBus);
    if (verbBus) { const vg = ac.createGain(); vg.gain.value = id === 'announcer' ? 0.25 : 0.1; g.connect(vg); vg.connect(verbBus); }
    src.start(ac.currentTime + (o.delay || 0)); playingVoice[id] = { src, t: ac.currentTime };
    return true;
  }
  function say() { /* robotic speech removed on purpose: recorded clips only */ }

  // ------------------------------------------------------------------ per-fighter attack sounds
  // grunt(): a short vocal "hah!/hyah!" made from a buzzy source through two formant filters
  const VOWELS = { a: [800, 1200], e: [500, 1800], o: [500, 900], u: [350, 700], i: [300, 2300] };
  function grunt(f0, len, vowel, vol, bend) {
    if (!ac) return;
    const t = ac.currentTime, fm = VOWELS[vowel] || VOWELS.a;
    const o = ac.createOscillator(); o.type = 'sawtooth';
    o.frequency.setValueAtTime(f0 * (bend || 1.25), t); o.frequency.exponentialRampToValueAtTime(f0 * 0.8, t + len);
    const g = ac.createGain(); env(g, t, 0.012, vol || 0.22, len);
    fm.forEach((f, i) => { const b = ac.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = 6; o.connect(b); b.connect(g); });
    const n = ac.createBufferSource(); n.buffer = noiseBuf; const nf = ac.createBiquadFilter(); nf.type = 'bandpass'; nf.frequency.value = fm[1]; nf.Q.value = 1.5;
    const ng = ac.createGain(); env(ng, t, 0.005, (vol || 0.22) * 0.35, len * 0.6); n.connect(nf); nf.connect(ng); ng.connect(sfxBus);
    g.connect(sfxBus); o.start(t); o.stop(t + len + 0.1); n.start(t, Math.random() * 0.5); n.stop(t + len + 0.1);
  }
  // each fighter: v = voice pitch (Hz), vw = vowels, say = speech pitch/rate for move-name shouts,
  // swing() extra layer on attacks, hit(k) extra layer when they land a hit (k 0..1), heavy() on big hits
  const KITS = {
    ramo: { v: 120, vw: 'ao', say: [0.5, 1], swing() { noise(0.12, 0.07, 'highpass', 3000, { f1: 6000 }); }, // croc hiss
      hit() { tone('square', 140, 60, 0.08, 0.18, { filter: 'lowpass', ff: 900 }); noise(0.03, 0.3, 'bandpass', 2200, { q: 2 }); }, // jaw snap
      heavy() { SFX.clack(); } },
    abdo: { v: 95, vw: 'ou', say: [0.3, 0.95], swing() { tone('sawtooth', 120, 80, 0.12, 0.08, { filter: 'lowpass', ff: 700 }); },
      hit(k) { tone('sawtooth', 150 - k * 40, 70, 0.14, 0.14, { filter: 'lowpass', ff: 800, q: 3 }); }, // growl
      heavy() { SFX.roar(); } },
    zoubir: { v: 110, vw: 'ae', say: [0.6, 1.1], swing() { noise(0.05, 0.08, 'highpass', 4500); },
      hit() { noise(0.03, 0.25, 'highpass', 5000); tone('triangle', 1800, 1200, 0.05, 0.06); }, // card snap
      heavy() { SFX.flex(); } },
    rikky: { v: 150, vw: 'ei', say: [1.1, 1.15], swing() { noise(0.1, 0.06, 'bandpass', 1200, { f1: 2600, q: 2 }); }, // sniff
      hit() { tone('triangle', 640, 600, 0.25, 0.12); tone('sine', 1920, 1880, 0.2, 0.04); }, // pan clang
      heavy() { SFX.pan(); } },
    kalimiro: { v: 140, vw: 'ai', say: [0.9, 1.2], swing() { tone('sine', 2600, 3400, 0.05, 0.05); }, // sneaker squeak
      hit() { tone('sine', 150, 80, 0.1, 0.3); noise(0.03, 0.12, 'lowpass', 600); }, // ball bounce
      heavy() { SFX.swish(); SFX.buzzer(); } },
    rouge: { v: 125, vw: 'oa', say: [0.7, 1], swing() { noise(0.1, 0.05, 'highpass', 6000); }, // soft puff
      hit() { tone('sine', 2400, 2350, 0.18, 0.08); tone('sine', 3600, 3500, 0.12, 0.04, { delay: 0.01 }); }, // glass clink
      heavy() { SFX.spray(); } },
    masteri: { v: 135, vw: 'ae', say: [0.9, 1.3], swing() { tone('square', 330 + Math.random() * 120, 0, 0.04, 0.03, { filter: 'lowpass', ff: 1500 }); }, // yap
      hit() { tone('square', 415, 0, 0.06, 0.06, { filter: 'lowpass', ff: 1800 }); }, // horn beep
      heavy() { SFX.honk(); } },
    bishop: { v: 105, vw: 'ou', say: [0.45, 0.95], swing() { noise(0.12, 0.08, 'bandpass', 500, { f1: 1500 }); },
      hit(k) { tone('square', 900 - k * 200, 880 - k * 200, 0.2, 0.06, { filter: 'bandpass', ff: 1800, q: 4 }); noise(0.02, 0.3, 'highpass', 3000); }, // hammer clank
      heavy() { tone('triangle', 260, 250, 0.6, 0.25, { verb: 0.4 }); tone('sine', 780, 770, 0.5, 0.1); } }, // anvil
    razzor: { v: 100, vw: 'ua', say: [0.4, 1], swing() { noise(0.1, 0.07, 'bandpass', 600, { f1: 1600 }); },
      hit() { tone('triangle', 420, 400, 0.3, 0.12, { verb: 0.2 }); tone('sine', 1260, 1250, 0.2, 0.04); }, // plate clang
      heavy() { tone('triangle', 200, 190, 0.8, 0.28, { verb: 0.5 }); noise(0.05, 0.4, 'lowpass', 1500); } }, // barbell drop
    jokafi: { v: 160, vw: 'ou', say: [1.3, 0.85], swing() { tone('sine', 700, 1100, 0.2, 0.05, { vib: 9 }); }, // theremin
      hit() { tone('sine', 1300, 900, 0.18, 0.06, { vib: 12, verb: 0.6 }); noise(0.2, 0.06, 'bandpass', 3000, { f1: 800, verb: 0.5 }); }, // spooky
      heavy() { tone('sawtooth', 200, 100, 0.6, 0.1, { filter: 'lowpass', ff: 900, vib: 6, verb: 0.7 }); } },
    hsina: { v: 170, vw: 'ia', say: [1.4, 1.35], swing() { noise(0.02, 0.12, 'highpass', 4000); noise(0.02, 0.1, 'highpass', 4000, { delay: 0.04 }); }, // keyboard clack
      hit(k) { [0, 1, 2].forEach(i => tone('square', 660 * Math.pow(1.5, i) * (1 + k * 0.3), 0, 0.04, 0.05, { delay: i * 0.035 })); }, // 8-bit blips
      heavy() { [523, 659, 784, 1046, 1318].forEach((f, i) => tone('square', f, 0, 0.06, 0.05, { delay: i * 0.04 })); } }, // level up
    buoya: { v: 130, vw: 'ae', say: [0.8, 1.05], swing() { tone('sine', 1800, 600, 0.08, 0.05); }, // pew
      hit() { tone('square', 1500, 300, 0.1, 0.06, { filter: 'lowpass', ff: 3000 }); }, // zap
      heavy() { tone('sawtooth', 700, 1000, 0.2, 0.06, { filter: 'bandpass', ff: 1500, q: 4 }); tone('sawtooth', 1000, 600, 0.3, 0.06, { filter: 'bandpass', ff: 1700, q: 4, delay: 0.18 }); } }, // meow
    mayyoue: { v: 85, vw: 'ou', say: [0.2, 0.9], swing() { noise(0.15, 0.06, 'bandpass', 400, { f1: 1200, verb: 0.3 }); },
      hit(k) { tone('sine', 110 - k * 30, 50, 0.35, 0.35, { verb: 0.5 }); tone('sine', 660, 650, 0.6, 0.04, { verb: 0.6 }); }, // cursed bell
      heavy() { tone('sawtooth', 55, 40, 0.9, 0.25, { filter: 'lowpass', ff: 400, verb: 0.7 }); noise(0.8, 0.2, 'lowpass', 900, { f1: 120, verb: 0.6 }); } },
  };
  let swingN = 0;
  function kitLayer(name, d) {
    const K = d && KITS[d.ch]; if (!K) return;
    if (name === 'punchSwing' || name === 'kickSwing') {
      K.swing();
      if (d.big || (swingN++ % 3 === 0)) voice(d.ch, 'attack');
    } else if (name === 'hit' || name === 'punchHit' || name === 'kickHit') K.hit(Math.min(1, ((d && d.kb) || 8) / 20));
    else if (name === 'hitHeavy') K.heavy();
  }
  // a fighter starts a special / super: their recorded battle cry
  function special(ch, moveName, type) {
    if (!ac || muted) return;
    if (type === 'super') { if (!voice(ch, 'super', { force: true })) voice(ch, 'special', { force: true }); }
    else if (type === 'heavy' || Math.random() < 0.6) voice(ch, 'special');
  }

  root.AUDIO = {
    init,
    play(name, data) { if (!ac || muted) return; const f = SFX[name]; if (f) f(data); kitLayer(name, data); },
    special, voice, hasVoice,
    // Voice Studio: add a freshly recorded clip / preview one
    addVoice(id, line, ab) { init(); if (!ac) return; ac.decodeAudioData(ab).then(buf => { const L = ((VOICE[id] = VOICE[id] || {})[line] = VOICE[id][line] || []); L.push(buf); if (L.length > 6) L.shift(); }); },
    playWav(ab) { init(); if (!ac) return; ac.decodeAudioData(ab).then(buf => { const s2 = ac.createBufferSource(); s2.buffer = buf; s2.connect(sfxBus); s2.start(); }); },
    say,
    toggleMute() { muted = !muted; if (master) master.gain.value = muted ? 0 : 0.85; if (muted && root.speechSynthesis) root.speechSynthesis.cancel(); return muted; },
    isMuted() { return muted; },
    setMusic(name) { if (TRACKS[name]) want = name; },
    music() { return want; },
    startMusic() { if (!ac) return; musicOn = true; if (!timer) timer = setInterval(scheduler, 25); },
    stopMusic() { musicOn = false; if (timer) { clearInterval(timer); timer = null; } },
  };
})(window);
