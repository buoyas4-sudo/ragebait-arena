/* Puppet lab (ours): where each of Hsina's new frame sets comes from, and what it feeds in the game. sheets.js reads it.
 * A source is either a sheet of 6 ('hsina-dash': hsina-dash.png in ~/IPTVORE/backups/ragebait-arena/frames-hsina/)
 * or one row of a grid picture ('grid-02:3' = row 3 of hsina-grid-02.jpg or .png, 7 rows of 6, rows counted from 1).
 * Two rows make one 12-frame cycle: src: ['grid-02:1', 'grid-02:2'].
 * Options: only (keep one frame: its number, from 0), anchor ('feet' or 'body': the x the fighter stands on),
 * air (the run: feet may all leave the floor), step (px walked per frame, for walk and run cycles; the game's own
 * 6-frame cycles use 28), every (ticks per frame for timed sets), play (false: shown in the gallery only),
 * size (a hand correction of the set's size, e.g. 1.1 = 10 % bigger: a grid of mostly crouched or flying poses).
 * The full list of game states each coming row will feed: docs/FRAMES_MAP.md.
 */
(function (root) {
  'use strict';
  root.FRAMES_MAP = {
    stand: { src: ['hsina-idle-1'], only: 0, anchor: 'feet', state: 'idle: ONE drawing, breathing by js/rig.js' },
    warmup: { src: ['hsina-warmup'], anchor: 'feet', every: 8, state: 'idle fidget, one every 4-8 s (switched on in the lab)' },
    walk: { src: ['hsina-walk'], anchor: 'body', step: 28, state: 'run, speed under 4.6 (walk)' },
    run: { src: ['hsina-run'], anchor: 'body', step: 28, air: true, state: 'run, speed 4.6 and up; the run after a dash' },
    dash: { src: ['hsina-dash'], anchor: 'body', state: 'dash: burst 1-3, let go 4-6 (slide stop)' },
    turn: { src: ['hsina-turn'], anchor: 'body', state: 'turn round (turnT, 7 ticks)' },
    jab: { src: ['hsina-jab'], anchor: 'feet', state: 'attack hs_p1 (Ping Jab)' },
    // Coming as grid pictures (7 rows of 6). When one arrives, point the sets at its rows, for example:
    //   walk:   { src: ['grid-02:1', 'grid-02:2'], anchor: 'body', step: 14, state: 'run, speed under 4.6 (walk)' },
    //   run:    { src: ['grid-02:3', 'grid-02:4'], anchor: 'body', step: 14, air: true, state: 'run, 4.6 and up (sprint)' },
    // (12 frames for the same two steps as today's 6: step 14 px per frame; 28 if the 12 frames hold four steps)
    gridcheck: { src: ['grid-01:1', 'grid-01:2'], anchor: 'feet', play: false,
      state: 'none: proves a 12-frame cycle reads across two grid rows (rows 1-2 of the first Gemini grid)' },
  };
})(typeof window !== 'undefined' ? window : globalThis);
