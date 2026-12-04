/* BloomDecks pure Web Audio procedural looping kalimba soundscape (no external audio files) */
const BPM = 64;
const BEAT_SEC = 60 / BPM;
const LOOP_BEATS = 64; // 16 bars of gentle 4/4 time (~60s loop)

const NOTES = {
  E3: 164.81, F3s: 185.00, G3: 196.00, A3: 220.00, B3: 246.94,
  C4: 261.63, D4: 293.66, E4: 329.63, F4s: 369.99, G4: 392.00, A4: 440.00, B4: 493.88,
  C5: 523.25, D5: 587.33, E5: 659.25, F5s: 739.99, G5: 783.99, A5: 880.00, B5: 987.77
};

// [beatOffset, noteKey, velocity (0..1), pan (-0.28..0.28)]
const MELODY = [
  // Bars 1-2: Gmaj7 sunlit opening
  [0.0,  'G3', 0.72, -0.08], [0.5,  'D4', 0.56,  0.10], [1.0,  'B4', 0.78, -0.18], [2.0,  'G5', 0.70,  0.22], [3.0,  'D5', 0.62,  0.14],
  [4.0,  'G3', 0.65, -0.08], [4.5,  'F4s',0.54,  0.16], [5.5,  'A4', 0.68, -0.12], [6.5,  'B4', 0.74, -0.18],
  // Bars 3-4: Em9 gentle sway
  [8.0,  'E3', 0.74,  0.08], [8.5,  'B3', 0.54, -0.10], [9.0,  'G4', 0.76,  0.14], [10.0, 'E5', 0.68, -0.22], [11.0, 'B4', 0.60, -0.16],
  [12.0, 'E3', 0.62,  0.08], [13.0, 'F4s',0.58,  0.18], [14.0, 'G4', 0.70,  0.12], [15.0, 'D5', 0.64,  0.20],
  // Bars 5-6: Cmaj9 warm suspension
  [16.0, 'C4', 0.74, -0.14], [16.5, 'G4', 0.56,  0.12], [17.0, 'E5', 0.78, -0.24], [18.0, 'D5', 0.70,  0.18], [19.0, 'B4', 0.60, -0.16],
  [20.0, 'C4', 0.64, -0.14], [21.0, 'G4', 0.58,  0.14], [22.0, 'A4', 0.72, -0.12], [23.0, 'B4', 0.66, -0.18],
  // Bars 7-8: D6/9 breathing rest
  [24.0, 'D4', 0.72,  0.12], [24.5, 'A4', 0.58, -0.14], [25.0, 'F4s',0.74,  0.20], [26.0, 'E5', 0.66, -0.22],
  [28.0, 'D4', 0.64,  0.12], [29.0, 'A4', 0.58, -0.12], [30.5, 'G4', 0.68,  0.15],
  // Bars 9-10: Gmaj9 canopy rise
  [32.0, 'G3', 0.74, -0.06], [32.5, 'D4', 0.56,  0.10], [33.0, 'B4', 0.76, -0.18], [34.0, 'A5', 0.68, -0.26], [35.0, 'G5', 0.64,  0.24],
  [36.0, 'D4', 0.62,  0.10], [36.5, 'E5', 0.72, -0.22], [37.5, 'D5', 0.66,  0.18], [38.5, 'B4', 0.60, -0.16],
  // Bars 11-12: Bm7 quiet reflection
  [40.0, 'B3', 0.72, -0.12], [40.5, 'F4s',0.58,  0.16], [41.0, 'D5', 0.75,  0.20], [42.0, 'A4', 0.68, -0.14], [43.0, 'F4s',0.58,  0.16],
  [44.0, 'B3', 0.62, -0.12], [45.0, 'D5', 0.66,  0.20], [46.0, 'E5', 0.70, -0.22], [47.0, 'D5', 0.58,  0.16],
  // Bars 13-14: Cmaj7 soft glow
  [48.0, 'C4', 0.74, -0.14], [48.5, 'G4', 0.56,  0.12], [49.0, 'B4', 0.76, -0.18], [50.0, 'G5', 0.70,  0.22], [51.0, 'E5', 0.62, -0.22],
  [52.0, 'C4', 0.62, -0.14], [53.0, 'D5', 0.68,  0.18], [54.0, 'B4', 0.64, -0.16], [55.0, 'A4', 0.58, -0.12],
  // Bars 15-16: Dsus4 -> D serene resolution
  [56.0, 'D4', 0.72,  0.12], [56.5, 'G4', 0.58,  0.14], [57.0, 'A4', 0.72, -0.12], [58.0, 'D5', 0.68,  0.18],
  [60.0, 'D4', 0.64,  0.12], [61.0, 'F4s',0.60,  0.18], [62.0, 'A4', 0.64, -0.12], [63.0, 'B4', 0.58, -0.16]
];

let ctx = null;
let masterLP = null;
let dryGain = null;
let wetGain = null;
let masterGain = null;
let noiseBuf = null;

let playing = false;
let timerId = null;
let loopOrigin = 0;
let eventCursor = 0;
let currentCycle = 0;
let stopSuspendTimer = null;

function createReverbImpulse(audioCtx, seconds = 2.4, decay = 2.8) {
  const rate = audioCtx.sampleRate;
  const len = Math.floor(rate * seconds);
  const impulse = audioCtx.createBuffer(2, len, rate);
  for (let ch = 0; ch < 2; ch++) {
    const data = impulse.getChannelData(ch);
    let prev = 0;
    for (let i = 0; i < len; i++) {
      const env = Math.pow(1 - i / len, decay);
      // One-pole low-pass on noise so the hall tail feels wooden and warm, never hissy
      const white = Math.random() * 2 - 1;
      prev = prev * 0.72 + white * 0.28;
      data[i] = prev * env;
    }
  }
  return impulse;
}

function getPluckNoiseBuffer(audioCtx) {
  if (noiseBuf) return noiseBuf;
  const len = Math.max(1, Math.floor(audioCtx.sampleRate * 0.016));
  const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  }
  noiseBuf = buf;
  return buf;
}

function ensureGraph() {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  if (ctx) return ctx;

  ctx = new AudioCtx();
  masterLP = ctx.createBiquadFilter();
  masterLP.type = 'lowpass';
  masterLP.frequency.value = 2400;
  masterLP.Q.value = 0.5;

  dryGain = ctx.createGain();
  dryGain.gain.value = 0.78;

  masterGain = ctx.createGain();
  masterGain.gain.value = 0.0001;

  masterLP.connect(dryGain);
  dryGain.connect(masterGain);

  if (typeof ctx.createConvolver === 'function') {
    const convolver = ctx.createConvolver();
    convolver.buffer = createReverbImpulse(ctx, 2.4, 2.8);
    wetGain = ctx.createGain();
    wetGain.gain.value = 0.26;
    masterLP.connect(convolver);
    convolver.connect(wetGain);
    wetGain.connect(masterGain);
  }

  masterGain.connect(ctx.destination);
  return ctx;
}

function playTine(audioCtx, dest, freq, when, vel, pan = 0) {
  const t = Math.max(audioCtx.currentTime + 0.005, when);

  let voiceOut = dest;
  let panner = null;
  if (typeof audioCtx.createStereoPanner === 'function') {
    panner = audioCtx.createStereoPanner();
    panner.pan.setValueAtTime(Math.max(-1, Math.min(1, pan)), t);
    panner.connect(dest);
    voiceOut = panner;
  }

  // 1. Fundamental kalimba tine resonance
  const osc1 = audioCtx.createOscillator();
  const g1 = audioCtx.createGain();
  osc1.type = 'sine';
  osc1.frequency.setValueAtTime(freq, t);
  g1.gain.setValueAtTime(0.0001, t);
  g1.gain.linearRampToValueAtTime(vel * 0.24, t + 0.007);
  g1.gain.exponentialRampToValueAtTime(0.0005, t + 2.1);
  osc1.connect(g1);
  g1.connect(voiceOut);
  osc1.start(t);
  osc1.stop(t + 2.18);

  // 2. Warm octave partial
  const osc2 = audioCtx.createOscillator();
  const g2 = audioCtx.createGain();
  osc2.type = 'sine';
  osc2.frequency.setValueAtTime(freq * 2, t);
  g2.gain.setValueAtTime(0.0001, t);
  g2.gain.linearRampToValueAtTime(vel * 0.045, t + 0.006);
  g2.gain.exponentialRampToValueAtTime(0.0003, t + 0.48);
  osc2.connect(g2);
  g2.connect(voiceOut);
  osc2.start(t);
  osc2.stop(t + 0.52);

  // 3. Characteristic clamped metal-on-wood 2.93x overtone shimmer
  const osc3 = audioCtx.createOscillator();
  const g3 = audioCtx.createGain();
  osc3.type = 'sine';
  osc3.frequency.setValueAtTime(freq * 2.93, t);
  g3.gain.setValueAtTime(0.0001, t);
  g3.gain.linearRampToValueAtTime(vel * 0.018, t + 0.004);
  g3.gain.exponentialRampToValueAtTime(0.0002, t + 0.19);
  osc3.connect(g3);
  g3.connect(voiceOut);
  osc3.start(t);
  osc3.stop(t + 0.22);

  // 4. Delicate thumb-pluck wooden transient
  const pluck = audioCtx.createBufferSource();
  pluck.buffer = getPluckNoiseBuffer(audioCtx);
  const bp = audioCtx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.setValueAtTime(Math.min(2200, freq * 2.5), t);
  bp.Q.setValueAtTime(2.2, t);
  const gp = audioCtx.createGain();
  gp.gain.setValueAtTime(vel * 0.018, t);
  gp.gain.exponentialRampToValueAtTime(0.0001, t + 0.024);
  pluck.connect(bp);
  bp.connect(gp);
  gp.connect(voiceOut);
  pluck.start(t);
}

function scheduleAhead() {
  if (!playing || !ctx) return;
  const horizon = ctx.currentTime + 0.35;
  const cycleSec = LOOP_BEATS * BEAT_SEC;

  while (true) {
    const ev = MELODY[eventCursor];
    const baseTime = loopOrigin + currentCycle * cycleSec + ev[0] * BEAT_SEC;
    if (baseTime > horizon) break;

    const jitter = (Math.random() - 0.5) * 0.024;
    const freq = NOTES[ev[1]];
    if (freq) {
      playTine(ctx, masterLP, freq, baseTime + jitter, ev[2], ev[3]);
    }

    eventCursor++;
    if (eventCursor >= MELODY.length) {
      eventCursor = 0;
      currentCycle++;
    }
  }
}

function start() {
  const audioCtx = ensureGraph();
  if (!audioCtx) return false;

  if (stopSuspendTimer) {
    clearTimeout(stopSuspendTimer);
    stopSuspendTimer = null;
  }

  playing = true;
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }

  const now = audioCtx.currentTime;
  masterGain.gain.cancelScheduledValues(now);
  masterGain.gain.setValueAtTime(Math.max(0.0001, masterGain.gain.value), now);
  masterGain.gain.linearRampToValueAtTime(0.55, now + 0.85);

  loopOrigin = now + 0.06;
  eventCursor = 0;
  currentCycle = 0;
  scheduleAhead();

  if (!timerId) {
    timerId = setInterval(scheduleAhead, 120);
  }
  return true;
}

function stop() {
  playing = false;
  if (timerId) {
    clearInterval(timerId);
    timerId = null;
  }
  if (!ctx || !masterGain) return false;

  const now = ctx.currentTime;
  masterGain.gain.cancelScheduledValues(now);
  masterGain.gain.setValueAtTime(Math.max(0.0001, masterGain.gain.value), now);
  masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.45);

  if (stopSuspendTimer) clearTimeout(stopSuspendTimer);
  stopSuspendTimer = setTimeout(() => {
    stopSuspendTimer = null;
    if (!playing && ctx && ctx.state === 'running') {
      ctx.suspend().catch(() => {});
    }
  }, 500);
  return false;
}

function toggle() {
  return playing ? stop() : start();
}

const isPlaying = () => playing;

if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', () => {
    if (playing) stop();
  });
}

export const BloomAudio = { start, stop, toggle, isPlaying };
if (typeof window !== 'undefined') {
  window.BloomAudio = BloomAudio;
}
