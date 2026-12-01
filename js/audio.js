// Small London — Pure Web Audio London Soundscape (Westminster Quarters, Rain & River Breeze)
class LondonAudio {
  constructor() {
    this.ctx = null;
    this.enabled = false;
    this.master = null;
    this.rainGain = null;
  }

  init() {
    if (this.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AC();

    this.master = this.ctx.createGain();
    this.master.gain.setValueAtTime(0, this.ctx.currentTime);
    this.master.connect(this.ctx.destination);

    // Pink-noise gentle rain & Thames river ambiance
    const len = this.ctx.sampleRate * 3;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const ch = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + w * 0.0555179;
      b1 = 0.99332 * b1 + w * 0.0750759;
      b2 = 0.96900 * b2 + w * 0.1538520;
      ch[i] = (b0 + b1 + b2) * 0.032;
    }

    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(680, this.ctx.currentTime);
    filter.Q.setValueAtTime(0.65, this.ctx.currentTime);

    this.rainGain = this.ctx.createGain();
    this.rainGain.gain.setValueAtTime(0.35, this.ctx.currentTime);

    src.connect(filter);
    filter.connect(this.rainGain);
    this.rainGain.connect(this.master);
    src.start();
  }

  toggle() {
    this.init();
    if (this.ctx.state === 'suspended') this.ctx.resume();
    this.enabled = !this.enabled;
    this.master.gain.setTargetAtTime(this.enabled ? 0.45 : 0, this.ctx.currentTime, 0.25);
    if (this.enabled) {
      setTimeout(() => this.playWestminsterChime(), 350);
    }
    return this.enabled;
  }

  setRainLevel(isRaining) {
    if (!this.ctx || !this.rainGain) return;
    this.rainGain.gain.setTargetAtTime(isRaining ? 0.65 : 0.18, this.ctx.currentTime, 0.5);
  }

  // Authentic Big Ben Westminster Quarters (G#4, F#4, E4, B3)
  playWestminsterChime() {
    if (!this.ctx || !this.enabled) return;
    const notes = [415.30, 369.99, 329.63, 246.94];
    const t0 = this.ctx.currentTime + 0.05;
    notes.forEach((freq, i) => this.strikeBell(freq, t0 + i * 0.72, 0.3));
  }

  strikeBell(freq, t, amp = 0.28) {
    [1, 2.0, 2.756].forEach((harmonic, idx) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq * harmonic, t);
      const peak = amp / (idx + 1);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(peak, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + (idx === 0 ? 3.2 : 1.4));
      osc.connect(g);
      g.connect(this.master);
      osc.start(t);
      osc.stop(t + 3.4);
    });
  }

  playSoftTick() {
    if (!this.ctx || !this.enabled) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1760, t);
    g.gain.setValueAtTime(0.12, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t);
    osc.stop(t + 0.3);
  }
}

window.LondonAudio = LondonAudio;
