// Nhạc nền: phát bằng Web Audio 16 bản MIDI gốc của VQSV5, VQSV6 và VQSV Liệt Hỏa Rebuild (FIX 2.7), đã chuyển thành dữ liệu
// nốt bởi tools/build_music.py (data/music.js); không cần tệp âm thanh. Nhạc cụ General MIDI được tổng hợp lại kiểu chiptune
// (dao động sóng + đường bao), trống kênh 10 bằng tiếng ồn lọc: đây là cách phát của prototype, không phải âm sắc của máy
// điện thoại gốc.
// Chọn bài: trận đấu bài 6 (trận với pet VQSV6: bài trận của Liệt Hỏa), cảnh kết bài 7, map theo bài của map VQSV5 gốc hoặc theo
// vùng (xem tools/build_music.py).
// window.VQSVMusic.follow(mode, map) được vòng lặp game gọi mỗi khung hình; bài chỉ đổi khi cần.
(function () {
  const DATA = typeof window !== "undefined" ? window.VQSVMusicData : null;
  const KEY = "vqsv-unified-music-v1";
  const LOOKAHEAD = 0.3, TICK_MS = 60, FADE = 0.6, LEVEL = 1.5;       // LEVEL: master gain at full volume
  let settings = { on: true, volume: 0.5 };
  try { const raw = JSON.parse(localStorage.getItem(KEY) || "null"); if (raw && typeof raw === "object") settings = { on: raw.on !== false, volume: Math.max(0, Math.min(1, Number(raw.volume ?? 0.5) || 0)) }; } catch (_) {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch (_) {} };
  const AudioCtx = typeof window !== "undefined" && (window.AudioContext || window.webkitAudioContext);
  let ctx = null, master = null, noiseBuffer = null, timer = null;
  let wanted = null, current = null;                     // wanted: song key the game asks for; current: the song playing
  const decoded = new Map();

  // ---- song data: 7 bytes a note (gap ms, duration ms, pitch, velocity, program; 128 = drum channel) ----
  function decode(key) {
    if (decoded.has(key)) return decoded.get(key);
    const song = DATA?.songs?.[key];
    if (!song) return null;
    const raw = atob(song.notes), bytes = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
    const notes = [];
    let t = 0;
    for (let i = 0; i + 7 <= bytes.length; i += 7) {
      t += bytes[i] | bytes[i + 1] << 8;
      const v = bytes[i + 5];
      if (v) notes.push({ t, d: bytes[i + 2] | bytes[i + 3] << 8, p: bytes[i + 4], v, g: bytes[i + 6] });
    }
    const out = { key, name: song.name, length: Math.max(song.length, notes.length ? notes[notes.length - 1].t + 1 : 1), notes };
    out.level = Math.max(0.4, Math.min(6, TARGET_RMS / loudness(out)));     // every song about as loud as the others
    decoded.set(key, out);
    return out;
  }
  // Rough loudness of a song through this synth (energy of each note's envelope and wave), to even out the songs.
  const WAVE_POWER = { sine: .5, triangle: .33, square: 1, sawtooth: .33 }, TARGET_RMS = 0.03;
  const NYQUIST = 22050;                                // drum noise is measured against a 44.1 kHz output
  function drumEnergy(p, v) {
    // Same voices as drum() below. Each hit fades exponentially from its peak to 0.0001 over dur, so it carries
    // peak² · power · τ / 2 with τ = dur / ln(peak / 0.0001). Power: .5 for a sine sweep, .33 for a triangle, and for noise
    // 1/3 (uniform white noise) times the share of the band its filter lets through.
    const hit = (peak, dur, power) => peak > 1e-4 ? peak * peak * power * dur / (2 * Math.log(peak / 1e-4)) : 0;
    const high = hz => Math.max(0, 1 - hz / NYQUIST) / 3, band = (hz, q) => Math.min(1, Math.PI / 2 * hz / q / NYQUIST) / 3;
    if (p === 35 || p === 36) return hit(v * 1.4, .2, .5);
    if (p === 38 || p === 40 || p === 37 || p === 39) return hit(v * .8, .16, high(1200)) + hit(v * .5, .09, .33);
    if (p === 42 || p === 44) return hit(v * .45, .05, high(7500));
    if (p === 46) return hit(v * .4, .3, high(7000));
    if ([41, 43, 45, 47, 48, 50].includes(p)) return hit(v * .9, .22, .5);
    if (p === 49 || p === 57 || p === 52 || p === 55) return hit(v * .35, 1.1, high(4500));
    if (p === 51 || p === 59 || p === 53) return hit(v * .25, .45, band(6500, 1.5));
    return hit(v * .35, .08, band(2500 + (p % 12) * 300, 2));
  }
  function loudness(song) {
    let energy = 0;
    for (const n of song.notes) {
      if (n.g === 128) { energy += drumEnergy(n.p, Math.pow(n.v / 127, 1.3) * 0.5); continue; }
      const ins = instrument(n.g);
      if (ins.noise) continue;
      const peak = ins.gain * Math.pow(n.v / 127, 1.4) * 0.22, dur = n.d / 1000, tau = ins.dec / 3;
      const shape = Math.min(dur, ins.a) / 3 + tau / 2 * (1 - ins.s * ins.s) + ins.s * ins.s * Math.max(0, dur - ins.a - tau);
      energy += peak * peak * WAVE_POWER[ins.wave] * (ins.cut ? .6 : 1) * shape;
    }
    return Math.max(1e-4, Math.sqrt(energy / Math.max(1, song.length / 1000)));
  }

  // Which song for a game mode and map: battle 6, endings 7, defeat silence; a map's own `music`, the region table, rooms,
  // the song of the VQSV5 map it is laid on, then the field song.
  function trackFor(mode, map, battle = null) {
    if (!DATA) return null;
    // battle6: the Liệt Hỏa Rebuild battle song (its song 4, W.a(4, 1)) for VQSV6 opponents; VQSV5 opponents keep VQSV5 song 6
    if (mode === "battle") return DATA.battle6 && battle?.enemy && !battle.enemy.v5 ? DATA.battle6 : DATA.battle;
    if (mode === "ending") return DATA.ending;
    if (mode === "defeat" || mode === "loading" || !map) return null;
    const own = map.music ?? DATA.byMap?.[map.id];
    if (own != null && own !== "") return typeof own === "number" || /^\d+$/.test(String(own)) ? `v5-${own}` : String(own);
    if (map.interior) return DATA.interior;
    const source = map.source5?.map;
    if (source != null && DATA.source5?.[source] != null) return `v5-${DATA.source5[source]}`;
    return DATA.fallback;
  }

  // ---- instruments: General MIDI families -> wave, filter and envelope (attack, decay to sustain, release) ----
  function instrument(g) {
    if (g < 8) return g === 6 || g === 7 ? { wave: "square", cut: 2600, a: .003, dec: .35, s: .05, r: .15, gain: .5 } : { wave: "triangle", a: .004, dec: .7, s: .25, r: .3, gain: 1 };
    if (g < 16) return { wave: "sine", a: .002, dec: g === 14 ? 1.6 : .9, s: 0, r: .4, gain: 1, bell: true };
    if (g < 24) return { wave: "square", cut: 2400, a: .01, dec: .3, s: .7, r: .12, gain: .45 };
    if (g < 32) return { wave: "triangle", a: .003, dec: .55, s: .12, r: .2, gain: .9 };
    if (g < 40) return g >= 38 ? { wave: "sawtooth", cut: 900, a: .005, dec: .3, s: .6, r: .1, gain: .7 } : { wave: "triangle", a: .005, dec: .4, s: .55, r: .12, gain: 1.25 };
    if (g === 45) return { wave: "triangle", a: .002, dec: .25, s: 0, r: .1, gain: .9 };
    if (g === 46) return { wave: "triangle", a: .002, dec: .9, s: 0, r: .3, gain: .95, bell: true };
    if (g === 47) return { wave: "sine", a: .002, dec: .5, s: 0, r: .2, gain: 1.2 };
    if (g < 45) return { wave: "sawtooth", cut: 2200, a: .05, dec: .4, s: .8, r: .25, gain: .42, vib: 5 };
    if (g < 52) return { wave: "sawtooth", cut: 1700, a: .12, dec: .5, s: .85, r: .45, gain: .34 };
    if (g < 55) return { wave: "triangle", a: .14, dec: .5, s: .85, r: .45, gain: .5 };
    if (g === 55) return { wave: "sawtooth", cut: 2000, a: .003, dec: .25, s: 0, r: .1, gain: .6 };
    if (g < 64) return { wave: "sawtooth", cut: 2500, a: .025, dec: .3, s: .7, r: .15, gain: .38 };
    if (g < 72) return { wave: "square", cut: 2100, a: .02, dec: .3, s: .75, r: .12, gain: .34, vib: 4 };
    if (g < 80) return { wave: "sine", a: .03, dec: .3, s: .85, r: .15, gain: .75, vib: 5 };
    if (g < 88) return { wave: "square", cut: 3000, a: .01, dec: .2, s: .7, r: .1, gain: .32 };
    if (g < 96) return { wave: "triangle", a: .28, dec: .6, s: .85, r: .8, gain: .5 };
    if (g < 104) return { wave: "sine", a: .01, dec: 1.1, s: .25, r: .8, gain: .65, bell: true };
    if (g < 112) return { wave: "triangle", a: .003, dec: .5, s: .1, r: .2, gain: .85 };
    if (g === 119) return { noise: true, swell: true, gain: .35 };
    if (g < 120) return { wave: "sine", a: .002, dec: .25, s: 0, r: .1, gain: .9 };
    return { noise: true, gain: .25 };
  }

  // master volume -> a soft compressor -> speakers, and one second of white noise for the drums
  function chain(context, level) {
    const squash = context.createDynamicsCompressor();
    squash.threshold.value = -14; squash.ratio.value = 4;
    const gain = context.createGain(); gain.gain.value = level;
    gain.connect(squash); squash.connect(context.destination);
    const buffer = context.createBuffer(1, context.sampleRate, context.sampleRate), data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return [gain, buffer];
  }
  function audio() {
    if (!AudioCtx) return null;
    if (!ctx) {
      ctx = new AudioCtx();
      [master, noiseBuffer] = chain(ctx, settings.on ? settings.volume * LEVEL : 0);
    }
    if (ctx.state === "suspended" && !(typeof document !== "undefined" && document.hidden)) ctx.resume().catch(() => {});
    return ctx;
  }

  const freq = p => 440 * Math.pow(2, (p - 69) / 12);
  function noise(t, dur, peak, out, { type = "highpass", hz = 6000, q = .7, swell = false } = {}) {
    const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = noiseBuffer; src.loop = true;
    f.type = type; f.frequency.value = hz; f.Q.value = q;
    g.gain.setValueAtTime(swell ? 0.0001 : peak, t);
    if (swell) g.gain.exponentialRampToValueAtTime(peak, t + dur); else g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(out);
    src.start(t); src.stop(t + dur + .02);
  }
  function sweep(t, from, to, dur, peak, out, wave = "sine") {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = wave; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
    g.gain.setValueAtTime(peak, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + .02);
  }
  // General MIDI drum keys on channel 10
  function drum(p, t, vel, out) {
    const v = Math.pow(vel / 127, 1.3) * 0.5;
    if (p === 35 || p === 36) return sweep(t, 150, 42, .2, v * 1.4, out);
    if (p === 38 || p === 40 || p === 37 || p === 39) { noise(t, .16, v * .8, out, { hz: 1200 }); return sweep(t, 220, 120, .09, v * .5, out, "triangle"); }
    if (p === 42 || p === 44) return noise(t, .05, v * .45, out, { hz: 7500 });
    if (p === 46) return noise(t, .3, v * .4, out, { hz: 7000 });
    if ([41, 43, 45, 47, 48, 50].includes(p)) return sweep(t, freq(p + 12), freq(p) * .7, .22, v * .9, out);
    if (p === 49 || p === 57 || p === 52 || p === 55) return noise(t, 1.1, v * .35, out, { hz: 4500 });
    if (p === 51 || p === 59 || p === 53) return noise(t, .45, v * .25, out, { type: "bandpass", hz: 6500, q: 1.5 });
    return noise(t, .08, v * .35, out, { type: "bandpass", hz: 2500 + (p % 12) * 300, q: 2 });
  }
  function voice(n, t, out) {
    if (n.g === 128) return drum(n.p, t, n.v, out);
    const ins = instrument(n.g), dur = Math.max(.03, n.d / 1000), peak = ins.gain * Math.pow(n.v / 127, 1.4) * 0.22;
    if (ins.noise) return noise(t, ins.swell ? dur : Math.min(dur, .4), peak, out, { hz: 3000, swell: ins.swell });
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = ins.wave; o.frequency.value = freq(n.p);
    let node = o;
    if (ins.cut) { const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = ins.cut; lp.Q.value = .6; o.connect(lp); node = lp; }
    let lfo = null;
    if (ins.vib && dur > .35) {
      lfo = ctx.createOscillator(); const depth = ctx.createGain();
      lfo.frequency.value = ins.vib; depth.gain.value = freq(n.p) * .006;
      lfo.connect(depth); depth.connect(o.frequency); lfo.start(t + .15); lfo.stop(t + dur + ins.r + .05);
    }
    if (ins.bell) {                                       // a quiet octave partial for bells, harps and crystals
      const o2 = ctx.createOscillator(), g2 = ctx.createGain();
      o2.type = "sine"; o2.frequency.value = freq(n.p) * 2;
      g2.gain.setValueAtTime(peak * .3, t); g2.gain.exponentialRampToValueAtTime(0.0001, t + Math.min(dur, ins.dec) + .05);
      o2.connect(g2); g2.connect(out); o2.start(t); o2.stop(t + Math.min(dur, ins.dec) + .1);
    }
    const end = t + dur, attack = Math.min(ins.a, dur / 2);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(peak, t + attack);
    g.gain.setTargetAtTime(peak * ins.s, t + attack, ins.dec / 3);
    g.gain.cancelScheduledValues(end);
    g.gain.setTargetAtTime(0, end, ins.r / 4);
    node.connect(g); g.connect(out);
    o.start(t); o.stop(end + ins.r + .05);
  }

  // ---- playback: a lookahead scheduler; songs loop like the J2ME players did ----
  function tick() {
    if (!ctx || !current) return;
    const song = current.song, horizon = ctx.currentTime + LOOKAHEAD;
    for (let guard = 0; guard < 400; guard++) {
      if (current.index >= song.notes.length) { current.start += song.length / 1000; current.index = 0; current.loops++; if (!song.notes.length) return; }
      const n = song.notes[current.index], at = current.start + n.t / 1000;
      if (at > horizon) return;
      if (at >= ctx.currentTime - 0.05) voice(n, Math.max(at, ctx.currentTime), current.out);
      current.index++;
    }
  }
  function fadeOut(song) {
    if (!song) return;
    const g = song.out.gain, now = ctx.currentTime;
    g.cancelScheduledValues(now); g.setValueAtTime(g.value, now); g.linearRampToValueAtTime(0, now + FADE);
    setTimeout(() => { try { song.out.disconnect(); } catch (_) {} }, FADE * 1000 + 3000);
  }
  function start(key) {
    if (!audio()) return;
    if (current?.key === key) return;
    fadeOut(current);
    current = null;
    const song = key && decode(key);
    if (!song) return;
    const out = ctx.createGain();
    out.gain.setValueAtTime(0, ctx.currentTime); out.gain.linearRampToValueAtTime(song.level, ctx.currentTime + .4);
    out.connect(master);
    current = { key, song, out, start: ctx.currentTime + .08, index: 0, loops: 0 };
    if (!timer) timer = setInterval(tick, TICK_MS);
    tick();
  }
  function stop() { if (ctx) fadeOut(current); current = null; }
  // The first seconds of a song rendered silently (checks of level and silence; nothing is played).
  async function render(key, seconds = 8, rate = 22050) {
    const Offline = window.OfflineAudioContext || window.webkitOfflineAudioContext, song = decode(key);
    if (!Offline || !song) return null;
    const saved = [ctx, master, noiseBuffer], off = new Offline(1, Math.ceil(seconds * rate), rate);
    ctx = off;
    [master, noiseBuffer] = chain(off, 0.5 * LEVEL);
    const out = off.createGain(); out.gain.value = song.level; out.connect(master);
    try { for (const n of song.notes) { if (n.t / 1000 >= seconds) break; voice(n, n.t / 1000, out); } }
    finally { [ctx, master, noiseBuffer] = saved; }
    return off.startRendering();
  }
  function apply() { if (!ctx) return; if (settings.on && wanted) start(wanted); else stop(); }

  function follow(mode, map, battle = null) {
    const key = trackFor(mode, map, battle);
    if (key === wanted) return key;
    wanted = key;
    apply();
    return key;
  }
  function setOn(on) {
    settings.on = !!on; save();
    if (settings.on) audio();
    if (master) master.gain.value = settings.on ? settings.volume * LEVEL : 0;
    apply();
  }
  function setVolume(v) { settings.volume = Math.max(0, Math.min(1, Number(v) || 0)); save(); if (master) master.gain.value = settings.on ? settings.volume * LEVEL : 0; }

  // Browsers only allow sound after a user gesture: start on the first key or tap; pause while the tab is hidden.
  for (const type of ["pointerdown", "keydown", "touchstart"]) window.addEventListener?.(type, () => { if (settings.on) { audio(); apply(); } }, { once: true, passive: true });
  if (typeof document !== "undefined") document.addEventListener?.("visibilitychange", () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend?.().catch?.(() => {}); else ctx.resume?.().catch?.(() => {});
  });

  window.VQSVMusic = {
    follow, trackFor, decode, setOn, setVolume, stop: () => { wanted = null; stop(); },
    settings: () => ({ ...settings }), songs: () => Object.keys(DATA?.songs || {}), playing: () => current?.key || null,
    wanted: () => wanted, supported: !!AudioCtx && !!DATA, render, _tick: tick, _state: () => current && { key: current.key, index: current.index, loops: current.loops, start: current.start }
  };
})();
