// Âm thanh tổng hợp bằng WebAudio, nhạc tự viết cho bản 3D (TRIAL). Không dùng nhạc hay tiếng của VQSV5/VQSV6.
const hz = n => 440 * 2 ** ((n - 69) / 12);
// Mỗi bài: nhịp, hợp âm theo ô nhịp, và nhiều câu nhạc nối nhau. Số là nốt MIDI, "." là nghỉ, mỗi ô 8 bước.
const SONGS = {
  // đàn gảy + sáo, giọng La thứ năm cung
  village: { bpm: 68, vol: .8, voice: "pluck", second: "flute",
    pad: [[45, 52, 57, 60], [41, 48, 53, 57], [43, 50, 55, 59], [45, 52, 57, 60], [41, 48, 53, 57], [36, 48, 52, 55], [40, 47, 52, 55], [45, 52, 57, 60]],
    lead: ["69 . 72 . 76 . . 74  72 . . 69 . . . .  67 . 69 . 74 . . 72  69 . . . . . . .", "72 . 74 . 77 . . 76  74 . 72 . 67 . . .  71 . 74 . 76 . 74 71  69 . . . . . . .", ". . . . . . . .  . . . . . . . .  . . . . . . . .  . . . . 64 . 67 ."],
    alt: [". . . . . . . .  . . . . . . . .  . . . . . . . .  . . . . . . . .", "81 . . . . . 79 .  76 . . . . . . .  . . 76 . 79 . 76 .  74 . . . . . . .", "76 . . . 74 . 72 .  69 . . . . . . .  67 . . . 71 . . .  69 . . . . . . ."] },
  trail: { bpm: 58, vol: .85, voice: "pluck", dark: 1, pulse: 1,
    pad: [[38, 45, 53], [38, 46, 53], [36, 43, 51], [37, 45, 52]], lead: ["62 . . . . . 65 .  . . 61 . . . . .  60 . . . . . 63 .  . . 61 . . . . .", ". . . . 74 . . .  . . 73 . . . . .  . . . . 72 . . .  . . 69 . . . . ."] },
  battle: { bpm: 132, vol: .75, drum: 1, voice: "reed",
    pad: [[45, 52, 57], [45, 52, 57], [41, 48, 53], [43, 50, 55]], bass: "33 33 . 33 36 . 33 31 33 33 . 33 40 . 38 36 29 29 . 29 33 . 29 28 31 31 . 31 35 . 38 35",
    lead: ["69 . 72 . 74 76 . .  74 72 . 69 . . 67 69  65 . 69 . 72 74 . .  71 . 74 . 76 . 79 .", "81 . 79 . 76 . 74 76  . . 72 . 69 . 72 .  77 . 76 . 72 . 69 72  74 . 71 . 67 . 71 ."] },
  golem: { bpm: 96, vol: .85, drum: 3, voice: "horn", dark: 1,
    pad: [[36, 43, 48], [34, 41, 46], [39, 46, 51], [38, 43, 47]], bass: "24 . . 24 . . 24 . 22 . . 22 . . 22 . 27 . . 27 . . 27 . 26 . . 26 . 26 31 .",
    lead: ["60 . . . 63 . . .  58 . . . . . 60 .  63 . . . 67 . . .  65 . . . 62 . . .", "72 . . . 70 . 67 .  65 . . . . . . .  67 . . . 70 . . .  71 . . . . . 67 ."] },
  blood: { bpm: 54, vol: .9, dark: 1, pulse: 1, voice: "flute",
    pad: [[38, 44, 50, 53], [37, 43, 49, 52], [38, 44, 50, 56], [36, 42, 48, 51]], lead: [". . . . 74 . . .  . . 73 . . . . .  . . 68 . . . . .  67 . . . . . . .", ". . . . . . . .  80 . . . 79 . . .  . . . . 74 . . .  73 . . . . . . ."] },
  boss: { bpm: 144, vol: .72, drum: 2, voice: "horn", dark: 1,
    pad: [[38, 45, 50], [39, 46, 51], [36, 43, 48], [37, 44, 49]], bass: "26 26 38 26 26 38 26 29 27 27 39 27 27 39 27 30 24 24 36 24 24 36 24 27 25 25 37 25 25 37 32 31",
    lead: ["62 . 65 68 . 65 . 62  63 . 66 70 . 66 . 63  60 . 63 66 . 63 . 67  68 . 67 . 65 . 64 .", "74 . . 73 . . 70 .  75 . . 74 . . 70 .  72 . . 70 . . 67 .  68 . 69 . 70 . 73 ."] },
  hope: { bpm: 76, vol: .9, voice: "pluck", second: "flute",
    pad: [[41, 48, 53, 57], [43, 50, 55, 59], [45, 52, 57, 60], [36, 48, 52, 55]], lead: ["72 . 77 . 76 . 72 .  74 . 79 . 77 . 74 .  76 . 81 . 79 . 76 .  72 . 74 . 76 . . .", "69 . 72 . 77 . 76 .  74 . 71 . 74 . 79 .  81 . . . 79 . 76 .  79 . . . . . . ."],
    alt: ["81 . . . . . . .  79 . . . . . . .  84 . . . . . 83 .  79 . . . . . . .", "77 . . . 81 . . .  83 . . . . . . .  84 . . . 81 . . .  84 . . . . . . ."] },
};
const beat = s => s.trim().split(/\s+/).map(v => v === "." ? 0 : +v);
for (const s of Object.values(SONGS)) { s.lead = s.lead.map(beat); if (s.alt) s.alt = s.alt.map(beat); if (s.bass) s.bass = beat(s.bass); }
export { SONGS };
// Giọng "nói" của từng người: cao độ và nhịp tiếng bíp
const VOICES = { "Kael": 74, "Trưởng làng Elden": 57, "Dược sĩ Mae": 79, "Thợ săn Bran": 62, "Cô Lan": 81, "Anh Tùng": 67, "Linh Hồn Cổ Thụ": 50, "Kẻ trùm áo choàng": 45 };

export class Sound {
  constructor() { this.on = true; this.want = "village"; this.level = .5; this.spot = { water: 0, fire: 0, dark: 0, woods: 0 }; }
  start() {
    if (this.ctx) { this.ctx.resume?.(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try { this.ctx = new AC(); } catch { return; }
    this.ctx.resume?.(); this.wire();
    this.timer = setInterval(() => this.tick(), 90);
  }
  wire() {
    const c = this.ctx, gain = v => { const g = c.createGain(); g.gain.value = v; return g; };
    this.out = gain(this.on ? .8 : 0); const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5; this.out.connect(comp).connect(c.destination);
    this.music = gain(this.level * 2.2); this.fx = gain(.9); this.amb = gain(1); for (const g of [this.music, this.fx, this.amb]) g.connect(this.out);
    // a small stone-and-forest room, made from decaying noise
    const n = Math.floor(c.sampleRate * 2.1), room = c.createBuffer(2, n, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const d = room.getChannelData(ch); let low = 0; for (let i = 0; i < n; i++) { low += ((Math.random() * 2 - 1) - low) * (.55 - .42 * i / n); d[i] = low * (1 - i / n) ** 3.2; } }
    this.echo = c.createConvolver(); this.echo.buffer = room; const wet = gain(.9); this.echo.connect(wet).connect(this.out);
    const buf = this.white = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const bed = (type, f, q, sway, rate) => { const s = c.createBufferSource(), b = c.createBiquadFilter(), g = gain(0), l = c.createOscillator(), a = gain(sway); s.buffer = buf; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; l.frequency.value = rate; l.connect(a).connect(b.frequency); l.start(); s.connect(b).connect(g).connect(this.amb); s.start(0, Math.random()); return g; };
    this.wind = bed("bandpass", 320, .6, 160, .09); this.wind.gain.value = .05; this.leaves = bed("highpass", 3600, .3, 1100, .13); this.stream = bed("bandpass", 1050, .5, 260, .7); this.brook = bed("lowpass", 420, .8, 90, .31); this.blaze = bed("lowpass", 260, .9, 90, 2.3);
    this.next = c.currentTime + .1; this.step = 0; this.song = null; this.cricket = this.owl = this.pop = c.currentTime + 1;
  }
  toggle() { this.on = !this.on; if (this.ctx) this.out.gain.setTargetAtTime(this.on ? .8 : 0, this.ctx.currentTime, .05); return this.on; }
  play(name) { this.want = name; }
  hush(v) { this.level = v; if (this.ctx) this.music.gain.setTargetAtTime(v * 2.2, this.ctx.currentTime, .4); }
  place(p) { this.spot = p; if (!this.ctx) return; const t = this.ctx.currentTime, to = (g, v) => g.gain.setTargetAtTime(v, t, .5); to(this.stream, .075 * p.water ** 1.5); to(this.brook, .20 * p.water ** 1.5); to(this.leaves, .012 + .022 * p.woods); to(this.wind, .04 + .04 * p.woods + .05 * p.dark); to(this.blaze, .30 * Math.max(p.fire * .6, p.dark)); }

  note(t, midi, len, vol, { type = "triangle", to = this.music, a = .01, cut = 0, echo = 0, bend = 0, slide = 0 } = {}) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(hz(midi + slide), t); if (slide) o.frequency.exponentialRampToValueAtTime(hz(midi), t + .07); if (bend) o.frequency.exponentialRampToValueAtTime(hz(midi + bend), t + len);
    g.gain.value = 0; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + a); g.gain.exponentialRampToValueAtTime(.0008, t + Math.max(len, a + .02));
    let n = o; if (cut) { const f = c.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = cut; o.connect(f); n = f; }
    n.connect(g); g.connect(to); if (echo) { const e = c.createGain(); e.gain.value = echo; g.connect(e).connect(this.echo); }
    o.start(t); o.stop(t + Math.max(len, a + .02) + .05); return o;
  }
  noise(t, len, vol, { type = "bandpass", f0 = 1000, f1 = f0, q = 1, to = this.fx, a = .004, echo = 0 } = {}) {
    const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.white; s.loop = true; f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + len); g.gain.value = 0; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + a); g.gain.exponentialRampToValueAtTime(.0008, t + Math.max(len, a + .02));
    s.connect(f).connect(g).connect(to); if (echo) { const e = c.createGain(); e.gain.value = echo; g.connect(e).connect(this.echo); } s.start(t, Math.random()); s.stop(t + Math.max(len, a + .02) + .05);
  }
  // instruments
  pluck(t, m, len, v) { this.note(t, m, Math.min(1.9, len * 3 + .5), .13 * v, { type: "triangle", a: .004, echo: .32, slide: -.35 }); this.note(t, m + 12.03, .5, .040 * v, { type: "sine", a: .003, echo: .3 }); this.note(t, m, .10, .050 * v, { type: "sawtooth", a: .002, cut: 3200 }); }
  flute(t, m, len, v) { const L = Math.max(.5, len * 2.6), o = this.note(t, m, L, .072 * v, { type: "sine", a: .09, echo: .55, slide: -.6 }), c = this.ctx, l = c.createOscillator(), g = c.createGain(); l.frequency.value = 5.1; g.gain.value = 0; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(hz(m) * .009, t + .4); l.connect(g).connect(o.frequency); l.start(t); l.stop(t + L); this.note(t, m + 12, L * .8, .012 * v, { type: "triangle", a: .1, echo: .4 }); this.noise(t, .16, .010 * v, { f0: hz(m) * 2, q: 3, to: this.music, a: .03 }); }
  reed(t, m, len, v) { this.note(t, m, len * 1.5, .070 * v, { type: "square", cut: 2100, echo: .22, a: .008 }); this.note(t, m + .07, len * 1.5, .045 * v, { type: "sawtooth", cut: 2600, a: .012 }); }
  horn(t, m, len, v) { const L = Math.max(.4, len * 2.4); this.note(t, m, L, .085 * v, { type: "sawtooth", cut: 1100, echo: .35, a: .035 }); this.note(t, m - 12, L, .060 * v, { type: "sawtooth", cut: 700, a: .04 }); }
  drum(t, v) { this.kick(t, v); this.noise(t, .09, v * .30, { type: "lowpass", f0: 900, f1: 200, to: this.music }); }
  kick(t, v) { const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(42, t + .13); g.gain.value = 0; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + .22); o.connect(g).connect(this.music); o.start(t); o.stop(t + .25); }

  tick() { const c = this.ctx; if (!c || c.state !== "running" || !this.on) { if (c) this.next = Math.max(this.next, c.currentTime + .05); return; } this.score(c.currentTime, .25); this.nature(c.currentTime); }
  score(now, ahead) {
    if (this.song !== this.want) { this.song = this.want; this.step = 0; this.next = now + .15; }
    const s = SONGS[this.song]; if (!s) return; if (this.next < now) this.next = now + .02;
    while (this.next < now + ahead) {
      const dt = 60 / s.bpm / 2, i = this.step % 32, part = Math.floor(this.step / 32) % s.lead.length, bar = Math.floor(this.step / 8) % s.pad.length, t = this.next + (s.drum ? 0 : (i % 2) * dt * .06), v = s.vol;
      if (i % 8 === 0) s.pad[bar].forEach((n, k) => { this.note(t, n + 12, dt * 9.5, .045 * v, { type: s.dark ? "sawtooth" : "triangle", a: dt * (s.drum ? .15 : 1.6 + k * .3), cut: s.dark ? 520 : 1300, echo: .15 }); this.note(t, n + 12.08, dt * 9.5, .034 * v, { type: "sine", a: dt * 1.2 }); });
      if (!s.drum && !s.dark && i % 8 === 0) this.note(t, s.pad[bar][0], dt * 7, .10 * v, { type: "sine", a: .02 });
      if (s.lead[part][i]) this[s.voice](t, s.lead[part][i], dt, v);
      if (s.alt?.[part][i]) this[s.second](t, s.alt[part][i], dt, v);
      if (s.bass?.[i]) this.note(t, s.bass[i] + 12, dt * .95, .15 * v, { type: "sawtooth", cut: 420 });
      if (s.pulse && i % 8 === 0) { this.kick(t, .16 * v); this.kick(t + dt * .7, .10 * v); }        // a heartbeat
      if (s.drum === 3) { if (i % 8 === 0) this.drum(t, .55 * v); if (i % 8 === 3 || i % 8 === 6) this.drum(t, .28 * v); if (i % 16 === 12) this.noise(t, .3, .10 * v, { f0: 700, f1: 300, q: .8, to: this.music, echo: .3 }); }
      else if (s.drum) { if (i % 4 === 0 || (s.drum > 1 && i % 8 === 6)) this.kick(t, .34 * v); if (i % 8 === 4) this.noise(t, .16, .15 * v, { f0: 1900, f1: 900, q: .7, to: this.music, echo: .12 }); this.noise(t, .035, (i % 2 ? .025 : .05) * v, { type: "highpass", f0: 7500, to: this.music }); if (i >= 29) this.drum(t, .2 * v); }
      this.next += dt; this.step++;
    }
  }
  nature(now) {
    const p = this.spot, calm = !/boss|blood|battle|golem/.test(this.song), t = now + .02;
    if (now > this.cricket) { if (calm) for (let k = 0; k < 4; k++) this.note(t + k * .055, 98 + (this.step % 3), .04, .010 + .006 * p.woods, { type: "sine", to: this.amb }); this.cricket = now + .7 + Math.random() * 1.8; }
    if (now > this.owl) { if (calm && p.woods > .3) { for (const [d, m] of [[0, 62], [.34, 60], [.62, 60]]) this.note(t + d, m, .26, .030 * p.woods, { type: "sine", to: this.amb, a: .05, echo: .9 }); } this.owl = now + 9 + Math.random() * 14; }
    if (now > this.pop) { const f = Math.max(p.fire, p.dark); if (f > .05) this.noise(t, .02 + Math.random() * .03, .10 * f * Math.random(), { f0: 1400 + Math.random() * 2600, q: 2, to: this.amb }); this.pop = now + .05 + Math.random() * .3; }
  }
  speak(who) { if (!this.ctx || !this.on || this.ctx.state !== "running") return; const m = VOICES[who] ?? 72, low = m < 52, t = this.ctx.currentTime + .005; this.note(t, m + Math.random() * 5 - 2, low ? .07 : .045, low ? .050 : .030, { type: low ? "sawtooth" : "square", cut: low ? 700 : 1700, to: this.fx, a: .004, echo: low ? .5 : .08 }); }

  sfx(name, k = 1) {
    if (!this.ctx || !this.on || this.ctx.state !== "running") return;
    const t = this.ctx.currentTime + .005, F = this.fx, n = (dt, m, l, v, o = {}) => this.note(t + dt, m, l, v * k, { to: F, ...o }), z = (dt, l, v, o) => this.noise(t + dt, l, v * k, o);
    switch (name) {
      case "step": z(0, .07, .06, { type: "lowpass", f0: 700 + Math.random() * 400, f1: 200 }); z(.012, .03, .012, { type: "highpass", f0: 3000 }); break;
      case "wood": z(0, .05, .07, { f0: 420 + Math.random() * 80, f1: 240, q: 4 }); n(0, 47 + Math.random() * 3, .07, .06, { type: "sine", bend: -5 }); break;
      case "ok": n(0, 76, .09, .07, { type: "sine" }); n(.06, 83, .16, .07, { type: "sine", echo: .3 }); break;
      case "purr": n(0, 81, .16, .06, { type: "sine", bend: 5 }); n(.17, 88, .22, .06, { type: "sine", bend: -4, echo: .3 }); for (let i = 0; i < 22; i++) z(.45 + i * .085, .05, .05 + .03 * (i % 2), { type: "lowpass", f0: 260, f1: 150 }); break;      // a chirp, then purring
      case "pick": [79, 83, 86, 91].forEach((m, i) => n(i * .06, m, .3, .07, { type: "sine", echo: .5 })); break;
      case "quest": [69, 72, 76, 81].forEach((m, i) => n(i * .1, m, .6, .09, { type: "triangle", echo: .5 })); break;
      case "swing": z(0, .18, .16, { f0: 600, f1: 2600, q: 1.4 }); break;
      case "hit": z(0, .13, .34, { type: "lowpass", f0: 1800, f1: 180 }); n(0, 45, .16, .30, { type: "sine", bend: -14 }); z(0, .03, .16, { type: "highpass", f0: 2600 }); break;
      case "heavy": z(0, .35, .45, { type: "lowpass", f0: 1300, f1: 90, echo: .15 }); n(0, 36, .4, .42, { type: "sine", bend: -12 }); break;
      case "zap": for (let i = 0; i < 6; i++) z(i * .035, .05, .24, { f0: 2600 + Math.random() * 3000, f1: 900, q: 2.5, echo: .12 }); n(0, 88, .22, .06, { type: "sawtooth", bend: -30 }); break;
      case "thunder": z(0, .12, .5, { type: "highpass", f0: 2200, f1: 700 }); z(.04, 1.9, .5, { type: "lowpass", f0: 900, f1: 60, echo: .25 }); z(.45, 1.6, .18, { type: "lowpass", f0: 300, f1: 60, a: .2 }); n(.03, 33, 1.1, .32, { type: "sine", bend: -9 }); break;
      case "charge": n(0, 52, .8, .07, { type: "sawtooth", bend: 26, cut: 1800, a: .3 }); z(0, .8, .06, { f0: 500, f1: 4200, q: 3, a: .5 }); break;
      case "guard": n(0, 72, .3, .07, { type: "sine" }); n(.02, 79, .4, .05, { type: "sine", echo: .4 }); break;
      case "perfect": n(0, 88, .12, .08, { type: "sine" }); n(.05, 95, .3, .08, { type: "sine", echo: .5 }); break;
      case "roar": n(0, 40, 1.1, .20, { type: "sawtooth", bend: -9, cut: 700, a: .08, echo: .3 }); n(.02, 40.6, 1.1, .18, { type: "sawtooth", bend: -11, cut: 620, a: .1 }); z(0, 1.0, .20, { f0: 420, f1: 150, q: .8, a: .1, echo: .2 }); break;
      case "growl": n(0, 34, .6, .14, { type: "sawtooth", bend: -4, cut: 480, a: .1 }); z(0, .55, .08, { f0: 260, f1: 160, q: 1, a: .1 }); break;
      case "trumpet": for (const [d, m, b, l] of [[0, 55, 9, .35], [.30, 64, -7, .95]]) { n(d, m, l, .13, { type: "sawtooth", bend: b, cut: 1500, a: .06, echo: .5 }); n(d, m + .3, l, .09, { type: "square", bend: b, cut: 1100, a: .07 }); } n(.1, 31, 1.0, .20, { type: "sawtooth", cut: 300, a: .15 }); break;
      case "grind": z(0, .6, .22, { type: "lowpass", f0: 260, f1: 420, q: 3, a: .12 }); for (let i = 0; i < 5; i++) z(i * .1 + Math.random() * .05, .05, .10, { f0: 500 + Math.random() * 500, f1: 260, q: 5 }); break;
      case "stone": z(0, .45, .55, { type: "lowpass", f0: 620, f1: 70, echo: .3 }); n(0, 31, .5, .45, { type: "sine", bend: -8 }); for (let i = 0; i < 7; i++) z(.12 + i * .06 + Math.random() * .05, .05, .11, { f0: 700 + Math.random() * 900, f1: 350, q: 5 }); break;
      case "whisper": for (let i = 0; i < 5; i++) z(i * .17, .20, .07, { f0: 1700 + Math.random() * 1900, f1: 2400, q: 6, a: .06, echo: 1 }); n(0, 41, 1.6, .06, { type: "sawtooth", cut: 260, a: .6, bend: -2 }); break;
      case "ignite": z(0, .9, .28, { type: "lowpass", f0: 180, f1: 1500, a: .22, echo: .2 }); n(0, 38, .9, .16, { type: "sine", bend: 7, a: .2 }); break;
      case "douse": z(0, 1.1, .20, { type: "highpass", f0: 1500, f1: 5200, echo: .3 }); n(.05, 84, .7, .05, { type: "sine", bend: 7, echo: .6 }); break;
      case "mew": n(0, 79, .16, .07, { type: "triangle", bend: 5, a: .03 }); n(.13, 84, .22, .06, { type: "triangle", bend: -7, a: .02, echo: .15 }); break;
      case "hurt": n(0, 81, .24, .08, { type: "triangle", bend: -12, a: .02 }); break;
      case "open": z(0, .7, .12, { f0: 200, f1: 460, q: 6, a: .2 }); n(.55, 38, .25, .2, { type: "sine", bend: -8 }); break;
      case "shatter": for (let i = 0; i < 12; i++) n(i * .025 + Math.random() * .04, 88 + Math.random() * 18, .35, .035, { type: "sine", echo: .4 }); z(0, .5, .3, { type: "highpass", f0: 3500, f1: 1200, echo: .2 }); break;
      case "bell": n(0, 57, 3.2, .16, { type: "sine", echo: .4 }); n(0, 64.2, 2.6, .08, { type: "sine" }); n(0, 72.9, 1.8, .05, { type: "sine", echo: .5 }); break;
      case "heal": [72, 76, 79, 84].forEach((m, i) => n(i * .07, m, .5, .05, { type: "sine", echo: .5 })); break;
      case "win": [69, 72, 76, 81, 84].forEach((m, i) => n(i * .12, m, .7, .09, { type: "triangle", echo: .4 })); break;
      case "lose": [64, 60, 57, 52].forEach((m, i) => n(i * .22, m, .8, .08, { type: "triangle", echo: .4 })); break;
    }
  }
  // Renders a song without playing it, to measure levels: await sound.render("village", 20)
  static async render(name, seconds, rate = 24000) {
    const s = new Sound(); s.ctx = new OfflineAudioContext(2, seconds * rate, rate); s.want = name; s.wire(); s.wind.gain.value = 0; s.score(0, seconds - .3); return s.ctx.startRendering();
  }
}
