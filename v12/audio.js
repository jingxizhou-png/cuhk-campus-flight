// Small synthesized percussion, movement, interface and distance cues.
export class AudioBus {
  constructor() {
    this.muted = false;
  }
  begin() {
    try {
      if (!this.ctx) {
        const c = (this.ctx = new (window.AudioContext || window.webkitAudioContext)());
        this.master = c.createGain();
        this.master.gain.value = this.muted ? 0 : 0.56;
        const limiter = c.createDynamicsCompressor();
        limiter.threshold.value = -12;
        limiter.ratio.value = 8;
        this.master.connect(limiter);
        limiter.connect(c.destination);
        this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
        const data = this.noise.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      }
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    } catch {}
  }
  toggle() {
    this.muted = !this.muted;
    this.begin();
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.56;
    this.ui();
  }
  play(type, f, to, gain, duration, delay = 0, pan = 0) {
    const c = this.ctx;
    if (!c || this.muted || !this.master) return;
    const t = c.currentTime + delay,
      n = type === 'noise';
    const osc = n ? c.createBufferSource() : c.createOscillator(),
      vol = c.createGain();
    if (n) {
      osc.buffer = this.noise;
      const b = c.createBiquadFilter();
      b.type = 'bandpass';
      b.frequency.value = f;
      b.Q.value = 0.69;
      b.frequency.exponentialRampToValueAtTime(to, t + duration);
      osc.connect(b);
      b.connect(vol);
    } else {
      osc.type = type;
      osc.frequency.setValueAtTime(f, t);
      osc.frequency.exponentialRampToValueAtTime(to, t + duration);
      osc.connect(vol);
    }
    vol.gain.setValueAtTime(0.0001, t);
    vol.gain.exponentialRampToValueAtTime(Math.max(gain, 0.00015), t + 0.003);
    vol.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    if (pan && c.createStereoPanner) {
      const p = c.createStereoPanner();
      p.pan.value = Math.max(-1, Math.min(1, pan));
      vol.connect(p);
      p.connect(this.master);
    } else vol.connect(this.master);
    if (n) osc.start(t, Math.random());
    else osc.start(t);
    osc.stop(t + duration + 0.005);
  }
  birds() {
    const pan = Math.random() * 1.6 - 0.8,
      hz = 2100 + Math.random() * 950;
    for (const [start, end, delay, volume] of [
      [1, 1.22, 0, 0.021],
      [1.23, 0.84, 0.119, 0.017],
      [1.08, 1.19, 0.34, 0.015],
      [1.17, 0.87, 0.407, 0.009],
    ]) {
      this.play('sine', start * hz, end * hz, volume, 0.145, delay, pan);
    }
  }
  ui() {
    this.begin();
    this.play('sine', 990, 655, 0.12, 0.09);
    this.play('noise', 4600, 2500, 0.075, 0.055);
  }
  enter() {
    this.begin();
    this.play('triangle', 270, 60, 0.33, 0.42);
    this.play('noise', 200, 3500, 0.24, 0.2);
    this.play('sine', 730, 1110, 0.095, 0.22, 0.08);
  }
  shot(personal, d, pan) {
    const v = personal ? 1 : 0.5 / (1 + d * 0.105),
      f = personal ? 1 : 0.76 + Math.random() * 0.22;
    this.play('noise', 3300 * f, 330, 0.66 * v, 0.17, 0, pan);
    this.play('triangle', 240 * f, 38, 0.58 * v, 0.22, 0.001, pan);
    this.play('sine', 1150 * f, 153, 0.15 * v, 0.146, 0, pan);
    this.play('noise', 720, 164, 0.27 * v, 0.35, 0.053, -pan * 0.4);
  }
  hit(kill) {
    this.play('noise', 6400, 2950, 0.35, 0.07);
    this.play('sine', 1490, 1030, 0.14, 0.055);
    if (kill) {
      this.play('sine', 900, 520, 0.24, 0.2, 0.04);
      this.play('triangle', 625, 490, 0.19, 0.31, 0.1);
    }
  }
  thud() {
    this.play('noise', 520, 93, 0.65, 0.21);
    this.play('triangle', 142, 41, 0.43, 0.26);
  }
  impact(d, pan) {
    this.play('noise', 2130, 760, 0.21 / (1 + d * 0.14), 0.12, 0.02, pan);
  }
  step(run) {
    this.play('noise', 506 + 182 * Math.random(), 140, run ? 0.33 : 0.19, 0.19);
    this.play('sine', 108, 48, 0.14, 0.125);
  }
  reload(stage) {
    this.play('noise', stage ? 3500 : 1600, 720, 0.36, 0.14);
    this.play('square', 245, 110, 0.07, 0.074, 0.045);
    this.play('noise', 2000, 1200, 0.23, 0.13, 0.104);
    if (stage) this.play('sine', 590, 1050, 0.07, 0.17, 0.15);
  }
  end(won) {
    (won ? [330, 415, 495, 660] : [330, 295, 247, 165]).forEach((f, i) => {
      this.play('triangle', f, f, 0.22, 0.72, i * 0.14);
      this.play('sine', f / 2, f / 2, 0.25, 0.71, i * 0.14);
    });
  }
}
