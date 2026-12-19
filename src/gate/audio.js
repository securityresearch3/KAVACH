/**
 * Kavach · Sign-in soundscape (src/gate/audio.js)
 *
 * A calm ambient bed (low drone, slow pad swells, soft sonar pings) and a
 * three-note chime played on successful sign-in. Everything is synthesised
 * with the Web Audio API, so there are no audio files and no network calls.
 *
 * Browsers only allow sound after a user gesture, so nothing plays until the
 * first click or key press (see index.js).
 *
 * Signal chain:
 *   voices -> busMusic -> master -> compressor -> speakers
 *        \-> reverb send -> reverb -> master
 */

// ---- Shared audio graph -----------------------------------------------------
let actx = null; // The AudioContext (created lazily on first gesture).
let master = null; // Master volume.
let reverb = null; // Convolution reverb shared by all voices.
let busMusic = null; // Bus for the ambient bed, so it can be faded on its own.
let muted = false; // Current mute state.

// ---- Ambient engine state ---------------------------------------------------
let calmOn = false; // True once the ambient bed has started.
let calmTimer = 0; // Interval id for the ping/swell scheduler.
const drone = []; // Oscillators in the drone, kept so they are not garbage-collected.

/**
 * Build a synthetic reverb impulse response: decaying stereo noise.
 * @param {number} sec  Reverb length in seconds.
 * @param {number} decay  How quickly it fades (higher = faster).
 */
function makeImpulse(sec, decay) {
  const rate = actx.sampleRate; // Samples per second.
  const len = Math.floor(rate * sec); // Total samples.
  const buf = actx.createBuffer(2, len, rate); // Stereo buffer.
  for (let ch = 0; ch < 2; ch++) {
    // For left and right...
    const data = buf.getChannelData(ch); // ...get the sample array...
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay); // ...fill with fading noise.
    }
  }
  return buf; // The finished impulse.
}

/**
 * Create the audio graph the first time, and resume it if the browser paused it.
 * @returns {boolean} false if this browser has no Web Audio support.
 */
export function ensureAudio() {
  if (!actx) {
    const AC = window.AudioContext || window.webkitAudioContext; // Standard or old Safari name.
    if (!AC) return false; // No Web Audio: run silently.
    actx = new AC(); // Create the context.

    master = actx.createGain(); // Master volume node...
    master.gain.value = 0.85; // ...at 85%.

    const comp = actx.createDynamicsCompressor(); // Compressor to stop clipping.
    comp.threshold.value = -20; // Start compressing at -20 dB.
    comp.knee.value = 28; // Soft knee.
    comp.ratio.value = 3.2; // Gentle ratio.
    comp.attack.value = 0.004; // Fast attack.
    comp.release.value = 0.25; // Medium release.
    master.connect(comp); // master -> compressor...
    comp.connect(actx.destination); // ...-> speakers.

    reverb = actx.createConvolver(); // Reverb node...
    reverb.buffer = makeImpulse(2.2, 2.6); // ...with a 2.2 s tail.
    const reverbGain = actx.createGain(); // Reverb return level...
    reverbGain.gain.value = 0.9; // ...at 90%.
    reverb.connect(reverbGain); // reverb -> return...
    reverbGain.connect(master); // ...-> master.

    busMusic = actx.createGain(); // Music bus...
    busMusic.gain.value = 0; // ...starts silent (faded in by startCalm).
    busMusic.connect(master); // bus -> master.
  }
  if (actx.state === 'suspended') actx.resume(); // Wake the context if the browser suspended it.
  return true; // Audio is ready.
}

/** Send part of a node's signal to the shared reverb. */
function sendToReverb(node, amount) {
  const send = actx.createGain(); // Send level...
  send.gain.value = amount; // ...set to the requested amount.
  node.connect(send); // node -> send...
  send.connect(reverb); // ...-> reverb.
}

/** A soft sine note with a slow attack, used for the pad swells. */
function softNote(t, freq, dur, vol, rev) {
  const osc = actx.createOscillator(); // Tone generator.
  const gain = actx.createGain(); // Its envelope.
  osc.type = 'sine'; // Pure tone.
  osc.frequency.value = freq; // Pitch.
  gain.gain.setValueAtTime(0.0001, t); // Start silent...
  gain.gain.exponentialRampToValueAtTime(vol, t + 0.6); // ...swell up over 0.6 s...
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur); // ...then fade out.
  osc.connect(gain); // osc -> envelope...
  gain.connect(busMusic); // ...-> music bus.
  if (rev) sendToReverb(gain, rev); // Optional reverb.
  osc.start(t); // Play...
  osc.stop(t + dur + 0.1); // ...and stop after the fade.
}

/** A short "sonar ping" with a long reverb tail. */
function ping(t, freq, vol) {
  const osc = actx.createOscillator();
  const gain = actx.createGain();
  osc.type = 'sine';
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.0001, t); // Silent...
  gain.gain.exponentialRampToValueAtTime(vol, t + 0.02); // ...sharp attack...
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.8); // ...long decay.
  osc.connect(gain);
  gain.connect(busMusic);
  sendToReverb(gain, 0.6); // Lots of reverb for the "underwater" feel.
  osc.start(t);
  osc.stop(t + 2.0);
}

/** Three rising notes (C5, E5, G5) played on successful sign-in. */
export function chime() {
  if (!ensureAudio() || muted) return; // No audio or muted: skip.
  const t = actx.currentTime + 0.04; // Start just ahead of "now".
  [523.25, 659.25, 783.99].forEach((freq, i) => {
    const osc = actx.createOscillator();
    const gain = actx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    const s = t + i * 0.12; // Stagger each note by 120 ms.
    gain.gain.setValueAtTime(0.0001, s);
    gain.gain.exponentialRampToValueAtTime(0.13, s + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, s + 1.6);
    osc.connect(gain);
    sendToReverb(gain, 0.6);
    gain.connect(master); // Straight to master so it plays even while the bus is fading.
    osc.start(s);
    osc.stop(s + 1.7);
  });
}

/** Start the calm ambient bed: drone + pad swells + random pings. Runs once. */
export function startCalm() {
  if (!ensureAudio() || calmOn) return; // No audio, or already running.
  calmOn = true; // Mark as running.

  busMusic.gain.setValueAtTime(0.0001, actx.currentTime); // Start from silence...
  busMusic.gain.linearRampToValueAtTime(muted ? 0 : 0.5, actx.currentTime + 4); // ...fade in over 4 s.

  // Three-note drone (D2, A2, D3), each with a slow vibrato.
  [
    { f: 73.42, v: 0.12, t: 'sine' },
    { f: 110.0, v: 0.075, t: 'sine' },
    { f: 146.83, v: 0.05, t: 'triangle' },
  ].forEach((d) => {
    const osc = actx.createOscillator(); // Drone tone.
    const lp = actx.createBiquadFilter(); // Low-pass to keep it dark.
    const gain = actx.createGain(); // Its level.
    const lfo = actx.createOscillator(); // Very slow wobble...
    const lfoGain = actx.createGain(); // ...and how deep the wobble is.
    osc.type = d.t;
    osc.frequency.value = d.f;
    lp.type = 'lowpass';
    lp.frequency.value = 320;
    gain.gain.value = d.v;
    lfo.frequency.value = 0.07; // One wobble every ~14 s.
    lfoGain.gain.value = d.f * 0.004; // 0.4% pitch drift.
    lfo.connect(lfoGain); // lfo -> depth...
    lfoGain.connect(osc.frequency); // ...-> pitch.
    osc.connect(lp); // osc -> filter...
    lp.connect(gain); // ...-> level...
    gain.connect(busMusic); // ...-> music bus.
    sendToReverb(gain, 0.3);
    osc.start(); // Run forever.
    lfo.start();
    drone.push(osc, lfo); // Keep references.
  });

  const padChord = [146.83, 174.61, 220.0, 261.63]; // D minor 7 pad.
  const swell = () => {
    if (!actx || !calmOn) return;
    const t = actx.currentTime + 0.05;
    padChord.forEach((f) => softNote(t, f, 7, 0.03, 0.4)); // 7-second swell of the chord.
  };
  swell(); // First swell right away.

  const scale = [293.66, 349.23, 440.0, 523.25, 587.33]; // Notes the pings choose from.
  let i = 0; // Tick counter.
  calmTimer = window.setInterval(() => {
    if (!actx) return;
    const t = actx.currentTime + 0.05;
    if (i % 4 === 0) swell(); // A pad swell every 4th tick (~13 s).
    if (Math.random() < 0.7)
      ping(t, scale[Math.floor(Math.random() * scale.length)], 0.045); // 70% chance of a ping.
    i++;
  }, 3200); // Tick every 3.2 s.
}

/**
 * Flip mute on or off.
 * @returns {boolean} The new mute state.
 */
export function toggleMute() {
  muted = !muted; // Flip the flag.
  if (!muted) {
    ensureAudio(); // Unmuting counts as a gesture: make sure audio exists...
    startCalm(); // ...and the ambient bed is running.
  }
  if (master)
    master.gain.setTargetAtTime(muted ? 0 : 0.85, actx.currentTime, 0.03); // Quick fade to the new level.
  return muted;
}

/** Fade all sound out over about a second (used once the gate closes). */
export function fadeOut() {
  try {
    if (master) master.gain.setTargetAtTime(0, actx.currentTime, 0.5); // Smooth fade to silence.
  } catch {
    // Ignore: audio may already be closed. Sound must never block sign-in.
  }
}

/** For tests / debugging only: is the ambient bed running? */
export function isCalmRunning() {
  return calmOn && calmTimer !== 0;
}
