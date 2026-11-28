// audio.js — every sound in Gobble Run is synthesised with WebAudio; there
// are no audio files. One-shot effects (gobble, squawk, chimes, stings) are
// built from short oscillator envelopes, and the background tune is a tiny
// two-voice step sequencer the game loop pumps with update(dt).

function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// A bouncy little two-bar loop in C major: melody on top, oom-pah bass
// underneath. -1 means "rest" for that step.
const TUNE_STEPS = 32;
const TUNE_STEP_SECONDS = 60 / 138 / 2; // 138 bpm, eighth notes
const MELODY = [
  72, -1, 76, -1, 79, -1, 76, -1,
  77, -1, 81, -1, 79, -1, 76, -1,
  74, -1, 76, -1, 79, -1, 84, -1,
  79, -1, 76, -1, 74, -1, -1, -1,
];
const BASS = [
  48, -1, 55, -1, 48, -1, 55, -1,
  53, -1, 60, -1, 53, -1, 60, -1,
  50, -1, 57, -1, 50, -1, 57, -1,
  48, -1, 55, -1, 43, -1, 47, -1,
];

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.musicOn = false;
    this.step = 0;
    this.stepTimer = 0;
  }

  // The context can only start after a user gesture; the game calls this
  // from its Start / first-key handlers.
  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return;
    this.ctx = new AudioCtor();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master) this.master.gain.value = muted ? 0 : 0.5;
  }

  toggleMuted() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  // One enveloped oscillator blip. `slideTo` bends the pitch over the note.
  blip({ freq, endFreq = null, dur = 0.15, type = 'sine', vol = 0.3, delay = 0 }) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), t0 + dur);
    }
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  gobble() {
    // A turkey gobble: a fast warbling burst that drops in pitch.
    for (let i = 0; i < 5; i++) {
      this.blip({
        freq: 620 - i * 55,
        endFreq: 300 - i * 30,
        dur: 0.07,
        type: 'square',
        vol: 0.16,
        delay: i * 0.055,
      });
    }
  }

  squawk() {
    this.blip({ freq: 340, endFreq: 980, dur: 0.1, type: 'sawtooth', vol: 0.22 });
    this.blip({ freq: 880, endFreq: 240, dur: 0.18, type: 'sawtooth', vol: 0.2, delay: 0.09 });
  }

  jumpSound() {
    this.blip({ freq: 280, endFreq: 660, dur: 0.16, type: 'sine', vol: 0.22 });
  }

  landThud() {
    this.blip({ freq: 120, endFreq: 55, dur: 0.09, type: 'triangle', vol: 0.18 });
  }

  pickupChime() {
    this.blip({ freq: midiToFreq(88), dur: 0.09, type: 'sine', vol: 0.2 });
    this.blip({ freq: midiToFreq(95), dur: 0.14, type: 'sine', vol: 0.2, delay: 0.07 });
  }

  knifeWhistle() {
    this.blip({ freq: 1500, endFreq: 500, dur: 0.28, type: 'sine', vol: 0.07 });
  }

  flameWhoosh() {
    this.blip({ freq: 180, endFreq: 420, dur: 0.3, type: 'sawtooth', vol: 0.06 });
    this.blip({ freq: 90, endFreq: 200, dur: 0.3, type: 'square', vol: 0.05, delay: 0.03 });
  }

  hiddenChime() {
    // Soft "you slipped away" two-note sigh when the farmer loses the trail.
    this.blip({ freq: midiToFreq(79), dur: 0.12, type: 'triangle', vol: 0.14 });
    this.blip({ freq: midiToFreq(74), dur: 0.2, type: 'triangle', vol: 0.14, delay: 0.1 });
  }

  alarmSting() {
    for (let i = 0; i < 3; i++) {
      this.blip({
        freq: midiToFreq(64 - i * 3),
        endFreq: midiToFreq(58 - i * 3),
        dur: 0.22,
        type: 'sawtooth',
        vol: 0.24,
        delay: i * 0.19,
      });
    }
  }

  escapeArpeggio() {
    const notes = [72, 76, 79, 84, 88, 91];
    notes.forEach((midi, i) => {
      this.blip({ freq: midiToFreq(midi), dur: 0.24, type: 'triangle', vol: 0.22, delay: i * 0.11 });
    });
  }

  startMusic() {
    this.musicOn = true;
    this.step = 0;
    this.stepTimer = 0;
  }

  stopMusic() {
    this.musicOn = false;
  }

  // Pump the sequencer; called once per frame by the game loop.
  update(dt) {
    if (!this.musicOn || !this.ctx || this.muted) return;
    this.stepTimer -= dt;
    while (this.stepTimer <= 0) {
      this.stepTimer += TUNE_STEP_SECONDS;
      const melodyNote = MELODY[this.step % TUNE_STEPS];
      const bassNote = BASS[this.step % TUNE_STEPS];
      if (melodyNote > 0) {
        this.blip({ freq: midiToFreq(melodyNote), dur: 0.16, type: 'triangle', vol: 0.1 });
      }
      if (bassNote > 0) {
        this.blip({ freq: midiToFreq(bassNote), dur: 0.2, type: 'sine', vol: 0.13 });
      }
      this.step++;
    }
  }
}
