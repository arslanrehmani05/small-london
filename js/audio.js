// Small London - Pure Web Audio API Synthesizer (No external sound files required)
class LondonAudio {
  constructor() {
    this.ctx = null;
    this.isEnabled = false;
    this.masterGain = null;
    this.rainGain = null;
    this.pubGain = null;
    this.rainSource = null;
  }

  init() {
    if (this.ctx) return;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AudioContext();

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.setValueAtTime(0.5, this.ctx.currentTime);
    this.masterGain.connect(this.ctx.destination);

    this.initRainSynth();
  }

  toggle() {
    this.init();
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }

    this.isEnabled = !this.isEnabled;
    const target = this.isEnabled ? 0.35 : 0;
    this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.3);

    if (this.isEnabled) {
      // Play a distant Big Ben chime as a welcoming sound
      setTimeout(() => this.playBigBenChime(), 600);
    }
    return this.isEnabled;
  }

  // Synthesize realistic London rain with pink noise buffer & bandpass filter
  initRainSynth() {
    const bufferSize = this.ctx.sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);

    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      data[i] = (b0 + b1 + b2) * 0.04;
    }

    this.rainSource = this.ctx.createBufferSource();
    this.rainSource.buffer = buffer;
    this.rainSource.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(800, this.ctx.currentTime);

    this.rainGain = this.ctx.createGain();
    this.rainGain.gain.setValueAtTime(0.2, this.ctx.currentTime);

    this.rainSource.connect(filter);
    filter.connect(this.rainGain);
    this.rainGain.connect(this.masterGain);

    this.rainSource.start();
  }

  // Synthesize Big Ben's Westminster Chimes (E4, G#4, F#4, B3)
  playBigBenChime() {
    if (!this.ctx || !this.isEnabled) return;
    const notes = [330, 415.3, 370, 246.9]; // E4, G#4, F#4, B3
    const startTime = this.ctx.currentTime;

    notes.forEach((freq, idx) => {
      this.strikeBell(freq, startTime + idx * 0.75);
    });
  }

  strikeBell(freq, time) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    // Metallic chime harmonic
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, time);

    // Exponential bell decay envelope
    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(0.4, time + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 3.2);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(time);
    osc.stop(time + 3.3);
  }

  // Pub glass clink / celebration sound
  playGlassClink() {
    if (!this.ctx || !this.isEnabled) return;
    const time = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(2400, time);

    gain.gain.setValueAtTime(0.2, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.6);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(time);
    osc.stop(time + 0.6);
  }
}

window.LondonAudio = LondonAudio;

