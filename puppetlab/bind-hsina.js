/* Puppet lab (ours): where Hsina's skeleton sits on each of his drawings (the bent-drawing test).
 * Each joint is placed by eye on the real body point of the drawing (not fitted to the puppet's bone lengths), read off
 * the lab's trace grid: world px, origin between the feet on the floor, +x = the way he faces, -y = up.
 * L = the lead side (on the right of the picture), R = the rear side. wri = the wrist (the hand hangs past it).
 * frame: where the drawing is in his packed sheet (assets/fighters/hsina/packed_sheet_<sheet>.png): src rect, the
 * anchor (ax, ay, sheet px) and the scale (world px per sheet px), copied from ASSETS.frames('hsina') on 16 Dec 2026.
 * The lab checks these against the game's own numbers when it loads; node puppetlab/test.js checks every bone lies on
 * the painted body.
 * bend: false = the bones cannot be placed cleanly (a limb points at the camera, the body is folded): the drawing is
 * shown as it is, as a plain key pose, never bent.
 */
(function (root) {
  'use strict';
  const BIND = {
    idle0: { // the lead forearm points at the camera (elbow and wrist almost on one spot): the fist can turn, not swing
      sheet: 'idle', i: 0, frame: { src: [0, 0, 117, 248], ax: 56, ay: 248, scale: 0.7661290322580645 },
      bend: true, front: { L: 1, R: 1, K: 0 },
      J: {
        headC: [10, -146.5], neckB: [5.5, -120.7], waist: [3.9, -77], pel: [2.4, -61.6],
        shoL: [25, -116.2], elbL: [35.5, -90.4], wriL: [31.8, -90.4], shoR: [-21.8, -116.2], elbR: [-33.9, -90.4], wriR: [-6.7, -90.4],
        hipL: [13, -60], kneL: [29.7, -37.4], ankL: [22, -17.7], toeL: [43.3, -7],
        hipR: [-6.7, -61.6], kneR: [-24.8, -37.4], ankR: [-29.4, -17.7], toeR: [-41.5, -7],
      },
    },
    combo0: {
      sheet: 'combo', i: 0, frame: { src: [0, 0, 134, 233], ax: 63, ay: 233, scale: 0.8131004366812227 },
      bend: true, front: { L: 1, R: 1, K: 0 },
      J: {
        headC: [6.4, -145], neckB: [5.5, -120.7], waist: [2.4, -79.8], pel: [4, -64.7],
        shoL: [26.7, -114.7], elbL: [32.7, -90.4], wriL: [28, -101], shoR: [-18.8, -116], elbR: [-30.9, -93.5], wriR: [-5, -102.5],
        hipL: [16, -64.7], kneL: [32.7, -40.4], ankL: [29.7, -16.2], toeL: [55, -4.7],
        hipR: [-9.7, -64.7], kneR: [-27.9, -37.4], ankR: [-32.4, -16.2], toeR: [-49, -4.7],
      },
    },
    combo1: { // the lead shoulder is hidden behind his head: placed just past the chin, on the sleeve
      sheet: 'combo', i: 1, frame: { src: [142, 0, 169, 228], ax: 63, ay: 228, scale: 0.8131004366812227 },
      bend: true, front: { L: 1, R: 1, K: 0 },
      J: {
        headC: [5, -143], neckB: [5, -118], waist: [1.7, -78], pel: [0, -61.3],
        shoL: [27, -119], elbL: [46.7, -122], wriL: [65, -121.3], shoR: [-20, -116.3], elbR: [-31.7, -94.7], wriR: [-6.7, -103],
        hipL: [13.3, -59.7], kneL: [30, -38], ankL: [35, -16.3], toeL: [63.3, -4.7],
        hipR: [-11.7, -61.3], kneR: [-28.3, -36.3], ankR: [-36.7, -16.3], toeR: [-48.3, -4.7],
      },
    },
    hurt0: {
      sheet: 'hurt', i: 0, frame: { src: [0, 0, 163, 214], ax: 84, ay: 214, scale: 0.7916666666666666 },
      bend: true, front: { L: 0, R: 1, K: 0 },
      J: {
        headC: [-26.6, -143], neckB: [-14, -118.75], waist: [-7.8, -79], pel: [-3, -63.4],
        shoL: [4.7, -115], elbL: [26.6, -102.5], wriL: [39, -105.6], shoR: [-34.4, -110.3], elbR: [-46.9, -86.9], wriR: [-33.1, -84],
        hipL: [6.25, -62], kneL: [32.8, -40], ankL: [36, -16.6], toeL: [57.8, -7.2],
        hipR: [-12.5, -58.75], kneR: [-32.8, -33.75], ankR: [-45.3, -16.6], toeR: [-57.8, -5.6],
      },
    },
    hurt1: {
      sheet: 'hurt', i: 1, frame: { src: [171, 0, 228, 172], ax: 138, ay: 172, scale: 0.7916666666666666 },
      bend: true, front: { L: 0, R: 1, K: 0 },
      J: {
        headC: [-73.3, -110], neckB: [-55, -95], waist: [-33.3, -73.3], pel: [-16.7, -63.3],
        shoL: [-38.3, -101.7], elbL: [-23.3, -105], wriL: [-15, -111.7], shoR: [-66.7, -86.7], elbR: [-58.3, -63.3], wriR: [-41.7, -78.3],
        hipL: [-11.7, -68.3], kneL: [30, -81.7], ankL: [46.7, -51.7], toeL: [68.3, -58.3],
        hipR: [-20, -58.3], kneR: [1.7, -40], ankR: [15, -21.7], toeR: [33.3, -20],
      },
    },
    jump5: {
      // folded crouch: the lead thigh hides behind the arm and points at the camera, the rear thigh is cut short by the
      // view, the lower chest is hidden: the bones cannot sit cleanly on the body, so this drawing is never bent
      sheet: 'jump', i: 5, frame: { src: [875, 0, 188, 188], ax: 107, ay: 188, scale: 0.7883817427385892 },
      bend: false, front: { L: 1, R: 0, K: 0 },
      J: {
        headC: [36.9, -113.75], neckB: [22.8, -88.75], waist: [-16.25, -60.6], pel: [-6.9, -41.9],
        shoL: [8.75, -82.5], elbL: [-3.75, -51.25], wriL: [-10, -20], shoR: [-25.6, -95], elbR: [-47.5, -88.75], wriR: [-61.6, -81],
        hipL: [5.6, -45], kneL: [49.4, -57.5], ankL: [40, -16.9], toeL: [60.3, -6],
        hipR: [-19.4, -45], kneR: [-35, -40.3], ankR: [-39.7, -15.3], toeR: [-52, -6],
      },
    },
    jump3: { // falling, knees tucked to the chest (thighs at the camera): never bent. Only head and neck are marked (for head B)
      sheet: 'jump', i: 3, frame: { src: [473, 0, 165, 168], ax: 69, ay: 168, scale: 0.7883817427385892 },
      bend: false, front: { L: 1, R: 1, K: 0 },
      J: { headC: [14.6, -100], neckB: [8.3, -70.8] },
    },
  };
  // the bones of a drawing: [name, from, to]. The pelvis, the spine and the head, then each arm and leg.
  const BONES = [
    ['hip', 'pel', 'waist'], ['chest', 'waist', 'neckB'], ['head', 'neckB', 'headC'],
    ['uaL', 'shoL', 'elbL'], ['faL', 'elbL', 'wriL'], ['uaR', 'shoR', 'elbR'], ['faR', 'elbR', 'wriR'],
    ['thL', 'hipL', 'kneL'], ['shL', 'kneL', 'ankL'], ['ftL', 'ankL', 'toeL'],
    ['thR', 'hipR', 'kneR'], ['shR', 'kneR', 'ankR'], ['ftR', 'ankR', 'toeR'],
  ];
  root.PUPPET_BIND = { hsina: BIND, BONES };
})(typeof window !== 'undefined' ? window : globalThis);
