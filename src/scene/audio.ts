/** Every sound is synthesised: guzheng, lion-dance drum, gong, cymbals, firecrackers, fireworks. */
export class Sound {
  private ctx?: AudioContext;
  private master!: GainNode;
  private hall!: ConvolverNode;
  private noise!: AudioBuffer;
  private strings = new Map<number, AudioBuffer>();
  private musicGain!: GainNode;
  private timer = 0;
  private when = 0;
  private bar = 0;
  on = false;

  private boot() {
    if (this.ctx) return this.ctx;
    const c = (this.ctx = new AudioContext());
    this.master = c.createGain(); this.master.gain.value = 0.8;
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5;
    this.master.connect(comp).connect(c.destination);
    this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const d = this.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const ir = c.createBuffer(2, c.sampleRate * 1.9, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const b = ir.getChannelData(ch); for (let i = 0; i < b.length; i++) b[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / b.length, 3.2); }
    this.hall = c.createConvolver(); this.hall.buffer = ir;
    const wet = c.createGain(); wet.gain.value = 0.2; this.hall.connect(wet).connect(this.master);
    this.musicGain = c.createGain(); this.musicGain.gain.value = 0.55; this.musicGain.connect(this.master); this.musicGain.connect(this.hall);
    return c;
  }
  async toggle(on = !this.on) {
    this.on = on;
    if (on) { const c = this.boot(); await c.resume(); this.play(); }
    else { clearInterval(this.timer); await this.ctx?.suspend(); }
    return on;
  }

  /** Karplus-Strong pluck, bright like a steel guzheng string. */
  private pluck(freq: number) {
    const hit = this.strings.get(freq); if (hit) return hit;
    const c = this.ctx!, sr = c.sampleRate, n = Math.round(sr * 2.6), buf = c.createBuffer(1, n, sr), o = buf.getChannelData(0), N = Math.round(sr / freq), ring = new Float32Array(N);
    let lp = 0; for (let i = 0; i < N; i++) { lp += ((Math.random() * 2 - 1) - lp) * 0.62; ring[i] = lp; }
    const mean = ring.reduce((a, b) => a + b, 0) / N; for (let i = 0; i < N; i++) ring[i] -= mean;
    const keep = Math.pow(0.001, 1 / (freq * (freq > 500 ? 2.2 : 3.4)));
    for (let i = 0; i < n; i++) { const k = i % N, v = ring[k]; o[i] = v * 0.9; ring[k] = (v * 0.52 + ring[(k + 1) % N] * 0.48) * keep; }
    this.strings.set(freq, buf);
    return buf;
  }
  private note(midi: number, t: number, vel: number, bend = 0) {
    const c = this.ctx!, s = c.createBufferSource(), g = c.createGain();
    s.buffer = this.pluck(440 * 2 ** ((midi - 69) / 12));
    if (bend) { s.playbackRate.setValueAtTime(2 ** (-bend / 12), t); s.playbackRate.setTargetAtTime(1, t + 0.05, 0.045); }
    g.gain.value = vel; s.connect(g).connect(this.musicGain); s.start(t);
  }
  /** An endless, never-repeating walk over the pentatonic scale. */
  private play() {
    const c = this.ctx!; clearInterval(this.timer);
    this.when = c.currentTime + 0.15;
    const scale = [62, 64, 66, 69, 71, 74, 76, 78, 81, 83, 86];
    let at = 5;
    const beat = 60 / 84;
    const motif = [[0, 1, 2.5, 3], [0, 0.5, 1, 2], [0, 1.5, 2, 3, 3.5], [0, 2], [0, 0.5, 1, 1.5, 2, 3]];
    const phrase = () => {
      const t = this.when, m = motif[Math.floor(Math.random() * motif.length)];
      if (this.bar % 8 === 0) for (let i = 0; i < 9; i++) this.note(scale[Math.min(10, i + 1)] + (i > 9 ? 12 : 0), t + i * 0.055, 0.14 + i * 0.012);
      const root = [50, 54, 47, 57][this.bar % 4];
      this.note(root, t, 0.32); this.note(root + 12, t + beat * 2, 0.2);
      for (const b of m) {
        at = Math.max(1, Math.min(10, at + [-2, -1, -1, 1, 1, 2, 0][Math.floor(Math.random() * 7)]));
        if (this.bar % 4 === 3 && b === m[m.length - 1]) at = 5;
        const when = t + b * beat + Math.random() * 0.012, v = 0.24 + Math.random() * 0.12;
        this.note(scale[at], when, v, Math.random() < 0.22 ? 2 : 0);
        if (Math.random() < 0.1) for (let k = 1; k < 5; k++) this.note(scale[at], when + k * 0.085, v * (0.7 - k * 0.09));
      }
      this.when += beat * 4; this.bar++;
    };
    phrase(); phrase();
    this.timer = window.setInterval(() => { if (c.state === 'running' && this.when - c.currentTime < 3) phrase(); }, 700);
  }
  /** Pulls the music down while the noise is on. */
  duck(seconds: number) {
    if (!this.on || !this.ctx) return;
    const g = this.musicGain.gain, t = this.ctx.currentTime;
    g.cancelScheduledValues(t); g.setTargetAtTime(0.1, t, 0.3); g.setTargetAtTime(0.55, t + seconds, 1.4);
  }

  private burst(t: number, type: BiquadFilterType, f: number, q: number, peak: number, decay: number, pan = 0, wet = false) {
    const c = this.ctx!, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(), p = c.createStereoPanner();
    s.buffer = this.noise; b.type = type; b.frequency.value = f; b.Q.value = q; p.pan.value = pan;
    g.gain.setValueAtTime(peak, t); g.gain.exponentialRampToValueAtTime(0.0008, t + decay);
    s.connect(b).connect(g).connect(p).connect(this.master); if (wet) p.connect(this.hall);
    s.start(t, Math.random() * 1.2, decay + 0.05);
  }
  private get live() { return this.on && this.ctx?.state === 'running'; }
  crack(pan = 0) {
    if (!this.live) return;
    const t = this.ctx!.currentTime + Math.random() * 0.02;
    this.burst(t, 'highpass', 900 + Math.random() * 1600, 0.6, 0.3 + Math.random() * 0.25, 0.05 + Math.random() * 0.05, pan, Math.random() < 0.35);
    this.burst(t, 'lowpass', 340, 0.8, 0.28, 0.07, pan);
  }
  whistle() {
    if (!this.live) return;
    const c = this.ctx!, t = c.currentTime, o = c.createOscillator(), g = c.createGain();
    o.frequency.setValueAtTime(700, t); o.frequency.exponentialRampToValueAtTime(2300, t + 0.85); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.022, t + 0.3); g.gain.linearRampToValueAtTime(0.0001, t + 0.9);
    o.connect(g).connect(this.hall); o.start(t); o.stop(t + 0.95);
  }
  boom(pan = 0) {
    if (!this.live) return;
    const t = this.ctx!.currentTime + 0.08;
    this.burst(t, 'lowpass', 190, 0.7, 0.95, 0.75, pan, true);
    for (let i = 0; i < 14; i++) this.burst(t + 0.25 + Math.random() * 0.9, 'highpass', 3000, 0.5, 0.03, 0.05, pan);
  }
  /** One beat of the lion-dance pattern. Returns seconds per beat. */
  drum(step: number) {
    const beat = 60 / 138;
    if (!this.live) return beat;
    const c = this.ctx!, t = c.currentTime + 0.01, bar = step % 8;
    const hit = (at: number, v: number, rimShot = false) => {
      const o = c.createOscillator(), g = c.createGain();
      o.frequency.setValueAtTime(rimShot ? 310 : 135, at); o.frequency.exponentialRampToValueAtTime(rimShot ? 240 : 58, at + 0.16);
      g.gain.setValueAtTime(v, at); g.gain.exponentialRampToValueAtTime(0.001, at + (rimShot ? 0.07 : 0.38)); o.connect(g).connect(this.master); g.connect(this.hall); o.start(at); o.stop(at + 0.45);
      this.burst(at, 'bandpass', rimShot ? 1700 : 420, 0.8, v * 0.35, 0.05);
    };
    hit(t, bar === 0 ? 0.95 : 0.6);
    if ([1, 3, 5, 6, 7].includes(bar)) hit(t + beat / 2, 0.42, bar !== 7);
    if (bar === 7) { hit(t + beat / 4, 0.4); hit(t + (3 * beat) / 4, 0.5); }
    if (bar % 2 === 0) { this.burst(t, 'highpass', 5200, 0.9, 0.16, 0.26, 0.25, true); this.burst(t, 'bandpass', 3400, 5, 0.12, 0.34, 0.25); }
    if (bar === 0) this.gong(t, 0.16);
    return beat;
  }
  gong(at?: number, v = 0.3) {
    if (!this.live) return;
    const c = this.ctx!, t = at ?? c.currentTime;
    for (const [r, a, d] of [[1, 1, 3.2], [1.48, 0.6, 2.4], [2.09, 0.45, 1.8], [2.76, 0.3, 1.2], [3.71, 0.2, 0.8]]) {
      const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(178 * r * 1.03, t); o.frequency.exponentialRampToValueAtTime(178 * r, t + 0.4);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v * a, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0006, t + d); o.connect(g).connect(this.master); g.connect(this.hall); o.start(t); o.stop(t + d + 0.1);
    }
  }
  /** Small bell for hanging an ornament. */
  chime(step = 0) {
    if (!this.live) return;
    this.note([74, 76, 78, 81, 83, 86][step % 6], this.ctx!.currentTime, 0.4); this.note([81, 83, 86, 88, 90, 93][step % 6], this.ctx!.currentTime + 0.07, 0.25);
  }
}
