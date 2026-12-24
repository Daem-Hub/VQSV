// Âm thanh tổng hợp bằng WebAudio, nhạc tự viết cho bản 3D (TRIAL). Không dùng nhạc hay tiếng của VQSV5/VQSV6.
const hz = n => 440 * 2 ** ((n - 69) / 12);
// Mỗi bài: nhịp, gam và các lớp. Số là nốt MIDI, "." là nghỉ.
const SONGS = {
  village: { bpm: 66, len: 32, pad: [[45, 52, 57, 60], [41, 48, 53, 57], [43, 50, 55, 59], [40, 47, 52, 55]], lead: "69 . 72 . 76 . . 74 . 72 . . 69 . . . 65 . 69 . 72 . . 71 . 67 . . 64 . . .", bell: 1, vol: .8 },
  battle: { bpm: 132, len: 32, pad: [[45, 52, 57], [45, 52, 57], [41, 48, 53], [43, 50, 55]], bass: "33 33 . 33 36 . 33 31 33 33 . 33 40 . 38 36 29 29 . 29 33 . 29 28 31 31 . 31 35 . 38 35", lead: "69 . 72 . 74 76 . . 74 72 . 69 . . 67 69 65 . 69 . 72 74 . . 71 . 74 . 76 . 79 .", drum: 1, vol: .75 },
  blood: { bpm: 52, len: 32, pad: [[38, 44, 50, 53], [37, 43, 49, 52], [38, 44, 50, 56], [36, 42, 48, 51]], lead: ". . . . 74 . . . . . 73 . . . . . . . 68 . . . . . 67 . . . . . . .", vol: .9, dark: 1 },
  boss: { bpm: 144, len: 32, pad: [[38, 45, 50], [39, 46, 51], [36, 43, 48], [37, 44, 49]], bass: "26 26 38 26 26 38 26 29 27 27 39 27 27 39 27 30 24 24 36 24 24 36 24 27 25 25 37 25 25 37 32 31", lead: "62 . 65 68 . 65 . 62 63 . 66 70 . 66 . 63 60 . 63 66 . 63 . 67 68 . 67 . 65 . 64 .", drum: 2, vol: .8, dark: 1 },
  hope: { bpm: 74, len: 32, pad: [[41, 48, 53, 57], [43, 50, 55, 59], [45, 52, 57, 60], [36, 48, 52, 55]], lead: "72 . 77 . 76 . 72 . 74 . 79 . 77 . 74 . 76 . 81 . 79 . 76 . 72 . 74 . 76 . . .", bell: 1, vol: .95 },
};
for (const s of Object.values(SONGS)) for (const k of ["lead", "bass"]) if (s[k]) s[k] = s[k].split(" ").map(v => v === "." ? 0 : +v);

export class Sound {
  constructor() { this.on = true; this.want = "village"; }
  start() {
    if (this.ctx) { this.ctx.resume?.(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try { this.ctx = new AC(); } catch { return; }
    const c = this.ctx; c.resume?.();
    this.out = c.createGain(); this.out.gain.value = this.on ? .8 : 0;
    const comp = c.createDynamicsCompressor(); this.out.connect(comp).connect(c.destination);
    this.music = c.createGain(); this.music.gain.value = .5; this.fx = c.createGain(); this.fx.gain.value = .9; this.amb = c.createGain(); this.amb.gain.value = 1;
    this.echo = c.createDelay(1); this.echo.delayTime.value = .31; const fb = c.createGain(); fb.gain.value = .36; const lp = c.createBiquadFilter(); lp.frequency.value = 2100;
    this.echo.connect(lp).connect(fb).connect(this.echo); lp.connect(this.out);
    this.music.connect(this.out); this.fx.connect(this.out); this.amb.connect(this.out);
    const len = c.sampleRate * 2, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0); let b = 0;
    for (let i = 0; i < len; i++) { d[i] = Math.random() * 2 - 1; } this.white = buf;
    // night wind
    const w = c.createBufferSource(); w.buffer = buf; w.loop = true; const f = c.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 320; f.Q.value = .6; const g = this.wind = c.createGain(); g.gain.value = .05;
    const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = .09; lg.gain.value = 160; lfo.connect(lg).connect(f.frequency); lfo.start(); w.connect(f).connect(g).connect(this.amb); w.start();
    this.next = c.currentTime + .1; this.step = 0; this.song = null; this.cricket = c.currentTime + 1;
    this.timer = setInterval(() => this.tick(), 90);
  }
  toggle() { this.on = !this.on; if (this.ctx) this.out.gain.setTargetAtTime(this.on ? .8 : 0, this.ctx.currentTime, .05); return this.on; }
  play(name) { this.want = name; }
  hush(v) { if (this.ctx) this.music.gain.setTargetAtTime(v * 2.2, this.ctx.currentTime, .4); }
  note(t, midi, len, vol, { type = "triangle", to = this.music, a = .01, cut = 0, echo = 0, bend = 0 } = {}) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(hz(midi), t); if (bend) o.frequency.exponentialRampToValueAtTime(hz(midi + bend), t + len);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + a); g.gain.exponentialRampToValueAtTime(.0008, t + len);
    let n = o; if (cut) { const f = c.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = cut; o.connect(f); n = f; }
    n.connect(g); g.connect(to); if (echo) { const e = c.createGain(); e.gain.value = echo; g.connect(e).connect(this.echo); }
    o.start(t); o.stop(t + len + .05);
  }
  noise(t, len, vol, { type = "bandpass", f0 = 1000, f1 = f0, q = 1, to = this.fx, a = .004 } = {}) {
    const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.white; s.loop = true; f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + a); g.gain.exponentialRampToValueAtTime(.0008, t + len);
    s.connect(f).connect(g).connect(to); s.start(t, Math.random()); s.stop(t + len + .05);
  }
  tick() {
    const c = this.ctx; if (!c || c.state !== "running" || !this.on) { if (c) this.next = Math.max(this.next, c.currentTime + .05); return; }
    if (this.song !== this.want) { this.song = this.want; this.step = 0; this.next = c.currentTime + .15; }
    const s = SONGS[this.song]; if (!s) return;
    if (this.next < c.currentTime) this.next = c.currentTime + .02;
    while (this.next < c.currentTime + .25) {
      const dt = 60 / s.bpm / 2, i = this.step % s.len, t = this.next, bar = Math.floor(this.step / 8) % 4, v = s.vol;
      if (i % 8 === 0) for (const n of s.pad[bar]) { this.note(t, n + 12, dt * 9, .055 * v, { type: s.dark ? "sawtooth" : "triangle", a: dt * (s.drum ? .1 : 1.6), cut: s.dark ? 520 : 1300 }); this.note(t, n + 12.08, dt * 9, .04 * v, { type: "sine", a: dt * 1.2 }); }
      const rest = this.step % (s.len * 3) >= s.len * 2 && !s.drum;
      if (s.lead[i] && !rest) this.note(t, s.lead[i], dt * (s.bell ? 4.5 : 1.7), (s.bell ? .11 : .075) * v, { type: s.bell ? "sine" : s.dark ? "square" : "triangle", cut: s.bell ? 0 : 2300, echo: .4 });
      if (s.bell && s.lead[i] && !rest) this.note(t, s.lead[i] + 12, dt * 1.5, .028 * v, { type: "sine", echo: .5 });
      if (s.bass?.[i]) this.note(t, s.bass[i] + 12, dt * .95, .16 * v, { type: "sawtooth", cut: 420 });
      if (s.drum) { if (i % 4 === 0 || (s.drum > 1 && i % 8 === 6)) this.kick(t, .34 * v); if (i % 8 === 4) this.noise(t, .16, .15 * v, { f0: 1900, f1: 900, q: .7, to: this.music }); this.noise(t, .035, (i % 2 ? .025 : .05) * v, { type: "highpass", f0: 7500, to: this.music }); }
      this.next += dt; this.step++;
    }
    if (c.currentTime > this.cricket && !this.song.match(/boss|blood|battle/)) { const t0 = c.currentTime + .02; for (let k = 0; k < 4; k++) this.note(t0 + k * .055, 98 + (this.step % 3), .04, .010, { type: "sine", to: this.amb }); this.cricket = c.currentTime + .7 + Math.random() * 1.8; }
  }
  kick(t, v) { const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(42, t + .13); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + .22); o.connect(g).connect(this.music); o.start(t); o.stop(t + .25); }
  sfx(name, k = 1) {
    if (!this.ctx || !this.on || this.ctx.state !== "running") return;
    const t = this.ctx.currentTime + .005, F = this.fx, n = (dt, m, l, v, o = {}) => this.note(t + dt, m, l, v * k, { to: F, ...o }), z = (dt, l, v, o) => this.noise(t + dt, l, v * k, o);
    switch (name) {
      case "step": z(0, .07, .05, { type: "lowpass", f0: 700 + Math.random() * 300, f1: 200 }); break;
      case "wood": z(0, .05, .06, { f0: 420, f1: 240, q: 4 }); break;
      case "blip": n(0, 76 + Math.random() * 4, .035, .022, { type: "square", cut: 1800 }); break;
      case "ok": n(0, 76, .09, .07, { type: "sine" }); n(.06, 83, .16, .07, { type: "sine", echo: .3 }); break;
      case "pick": [79, 83, 86, 91].forEach((m, i) => n(i * .06, m, .3, .07, { type: "sine", echo: .5 })); break;
      case "quest": [69, 72, 76, 81].forEach((m, i) => n(i * .1, m, .6, .09, { type: "triangle", echo: .5 })); break;
      case "swing": z(0, .18, .16, { f0: 600, f1: 2600, q: 1.4 }); break;
      case "hit": z(0, .13, .34, { type: "lowpass", f0: 1800, f1: 180 }); n(0, 45, .16, .30, { type: "sine", bend: -14 }); break;
      case "heavy": z(0, .35, .45, { type: "lowpass", f0: 1300, f1: 90 }); n(0, 36, .4, .42, { type: "sine", bend: -12 }); break;
      case "zap": for (let i = 0; i < 6; i++) z(i * .035, .05, .24, { f0: 2600 + Math.random() * 3000, f1: 900, q: 2.5 }); n(0, 88, .22, .06, { type: "sawtooth", bend: -30 }); break;
      case "thunder": z(0, .12, .5, { type: "highpass", f0: 2200, f1: 700 }); z(.04, 1.9, .5, { type: "lowpass", f0: 900, f1: 60 }); n(.03, 33, 1.1, .32, { type: "sine", bend: -9 }); break;
      case "charge": n(0, 52, .8, .07, { type: "sawtooth", bend: 26, cut: 1800, a: .3 }); z(0, .8, .06, { f0: 500, f1: 4200, q: 3, a: .5 }); break;
      case "guard": n(0, 72, .3, .07, { type: "sine" }); n(.02, 79, .4, .05, { type: "sine", echo: .4 }); break;
      case "perfect": n(0, 88, .12, .08, { type: "sine" }); n(.05, 95, .3, .08, { type: "sine", echo: .5 }); break;
      case "roar": n(0, 40, 1.1, .20, { type: "sawtooth", bend: -9, cut: 700, a: .08 }); n(.02, 40.6, 1.1, .18, { type: "sawtooth", bend: -11, cut: 620, a: .1 }); z(0, 1.0, .20, { f0: 420, f1: 150, q: .8, a: .1 }); break;
      case "growl": n(0, 34, .6, .14, { type: "sawtooth", bend: -4, cut: 480, a: .1 }); z(0, .55, .08, { f0: 260, f1: 160, q: 1, a: .1 }); break;
      case "mew": n(0, 79, .16, .07, { type: "triangle", bend: 5, a: .03 }); n(.13, 84, .22, .06, { type: "triangle", bend: -7, a: .02 }); break;
      case "hurt": n(0, 81, .24, .08, { type: "triangle", bend: -12, a: .02 }); break;
      case "open": z(0, .7, .12, { f0: 200, f1: 460, q: 6, a: .2 }); n(.55, 38, .25, .2, { type: "sine", bend: -8 }); break;
      case "shatter": for (let i = 0; i < 12; i++) n(i * .025 + Math.random() * .04, 88 + Math.random() * 18, .35, .035, { type: "sine", echo: .4 }); z(0, .5, .3, { type: "highpass", f0: 3500, f1: 1200 }); break;
      case "bell": n(0, 57, 3.2, .16, { type: "sine" }); n(0, 64.2, 2.6, .08, { type: "sine" }); n(0, 72.9, 1.8, .05, { type: "sine", echo: .5 }); break;
      case "heal": [72, 76, 79, 84].forEach((m, i) => n(i * .07, m, .5, .05, { type: "sine", echo: .5 })); break;
      case "win": [69, 72, 76, 81, 84].forEach((m, i) => n(i * .12, m, .7, .09, { type: "triangle", echo: .4 })); break;
      case "lose": [64, 60, 57, 52].forEach((m, i) => n(i * .22, m, .8, .08, { type: "triangle", echo: .4 })); break;
      case "splash": z(0, .4, .12, { f0: 900, f1: 300 }); break;
    }
  }
}
