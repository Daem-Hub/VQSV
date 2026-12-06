// Nhạc nền (music.js, data/music.js từ tools/build_music.py): dữ liệu 10 bản MIDI gốc, bảng bài theo map VQSV5, chọn bài theo
// chế độ và map, bộ hẹn giờ phát nốt (lặp bài, đổi bài, tắt) chạy với AudioContext giả, và chỗ gắn vào index.html.
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const { execFileSync } = require('child_process');
const root = path.join(__dirname, '..', 'prototype');
const boot = require('./bootstrap_for_tests.cjs');

// ---------------------------------------------------------------- the data file is up to date with the MIDI files
const dataText = fs.readFileSync(path.join(root, 'data/music.js'), 'utf8');
const dctx = { window: {} };
vm.runInNewContext(dataText, dctx);
const DATA = dctx.window.VQSVMusicData;
assert.deepEqual(Object.keys(DATA.songs), ['v5-0', 'v5-1', 'v5-2', 'v5-3', 'v5-4', 'v5-5', 'v5-6', 'v5-7', 'v5-8', 'v6-0']);
const fresh = JSON.parse(execFileSync('python3', ['-c', `import sys, json
sys.path.insert(0, ${JSON.stringify(__dirname)})
from midi_read import read_midi
from build_music import SONGS, SOURCE, vqsv5_map_music
print(json.dumps({"counts": {k: len(read_midi(SOURCE / p)[0]) for k, p, *_ in SONGS}, "ak_e": vqsv5_map_music()}))`], { encoding: 'utf8' }));
for (const [key, count] of Object.entries(fresh.counts)) assert.equal(DATA.songs[key].count, count, `${key} matches its MIDI file (run tools/build_music.py)`);
assert.deepEqual(DATA.source5, fresh.ak_e);
assert.equal(DATA.source5.length, 68);
// the meaning of the VQSV5 songs, from the maps that use them (ak.e)
assert.equal(DATA.source5[1], 0);       // Quảng Trường Cầu Vồng: town
assert.equal(DATA.source5[16], 2);      // Rừng rậm phía tây 1: field
assert.equal(DATA.source5[31], 4);      // Vực Bắc Bắc Hải: sea
assert.equal(DATA.source5[41], 5);      // Rừng rậm u ám 4: dark forest
assert.equal(DATA.source5[49], 8);      // Thiên Không Thành 1: sky

// ---------------------------------------------------------------- the player with a fake Web Audio
let made = { osc: 0, noise: 0 };
class Param { constructor(v = 0) { this.value = v; } setValueAtTime(v) { this.value = v; return this; } linearRampToValueAtTime(v) { this.value = v; return this; }
  exponentialRampToValueAtTime(v) { this.value = v; return this; } setTargetAtTime() { return this; } cancelScheduledValues() { return this; } }
class Node { connect() {} disconnect() {} }
class FakeAudio {
  constructor() { this.currentTime = 0; this.sampleRate = 8000; this.state = 'running'; this.destination = new Node(); }
  resume() { return Promise.resolve(); } suspend() { return Promise.resolve(); }
  createGain() { return Object.assign(new Node(), { gain: new Param(1) }); }
  createOscillator() { made.osc++; return Object.assign(new Node(), { type: 'sine', frequency: new Param(440), detune: new Param(0), start() {}, stop() {} }); }
  createBiquadFilter() { return Object.assign(new Node(), { type: 'lowpass', frequency: new Param(1000), Q: new Param(1) }); }
  createBufferSource() { made.noise++; return Object.assign(new Node(), { buffer: null, loop: false, start() {}, stop() {} }); }
  createBuffer(c, n) { return { getChannelData: () => new Float32Array(n) }; }
  createDynamicsCompressor() { return Object.assign(new Node(), { threshold: new Param(), ratio: new Param() }); }
}
const store = new Map();
const window = { VQSVMusicData: DATA, AudioContext: FakeAudio, addEventListener() {} };
const ctx = vm.createContext({ window, document: { hidden: false, addEventListener() {} }, localStorage: { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) },
  atob, setInterval: () => 1, setTimeout: () => 1, Math, console });
vm.runInContext(fs.readFileSync(path.join(root, 'music.js'), 'utf8'), ctx);
const M = window.VQSVMusic;
assert.equal(M.supported, true);

// every song decodes to sorted notes that match the data
for (const key of M.songs()) {
  const song = M.decode(key);
  assert(song.notes.length > 50 && song.notes.length <= DATA.songs[key].count, key);
  assert(song.notes.every((n, i) => i === 0 || n.t >= song.notes[i - 1].t), `${key} notes in time order`);
  assert(song.notes.every(n => n.p < 128 && n.v > 0 && n.v < 128 && n.g <= 128 && n.d > 0), `${key} note values`);
  assert(song.length > 30000, `${key} lasts over 30 s`);
  assert(song.level >= 0.4 && song.level <= 6, `${key} loudness correction`);
}

// which song: battle 6, endings 7, defeat and loading silent; maps by their own song, the region table, rooms, the VQSV5 map
const maps = boot.maps;
const T = (mode, id) => M.trackFor(mode, id ? maps[id] : null);
assert.equal(T('battle', 'ryan-meadow'), 'v5-6');
assert.equal(T('ending', 'red-moon'), 'v5-7');
assert.equal(T('defeat', 'ryan-meadow'), null);
assert.equal(T('loading', null), null);
assert.equal(T('explore', 'slice01-border-village'), 'v5-0');
assert.equal(T('dialogue', 'village-apothecary'), 'v5-0');
assert.equal(T('explore', 'ryan-phong-loi-forest'), 'v5-2');      // on VQSV5 map 16
assert.equal(T('explore', 'ryan-lakeside'), 'v5-4');              // on VQSV5 map 31
assert.equal(T('explore', 'ryan-ashfield'), 'v5-5');              // on VQSV5 map 41
assert.equal(T('explore', 'ryan-skyridge'), 'v5-8');              // on VQSV5 map 24
assert.equal(T('explore', 'atlantis'), 'v6-0');
assert.equal(T('explore', 'tiled-west-forest'), 'v5-2');          // music property of the Tiled map
assert.equal(M.trackFor('explore', { id: 'x', music: 3 }), 'v5-3');
assert.equal(M.trackFor('explore', { id: 'x' }), DATA.fallback);
for (const id of Object.keys(maps)) assert(DATA.songs[T('explore', id)], `${id} has a song`);

// scheduling: notes are sent ahead of time, the song loops, songs change with the mode, music turns off and back on
M.setOn(true);
assert.equal(M.follow('explore', maps['slice01-border-village']), 'v5-0');
assert.equal(M.playing(), 'v5-0');
assert.equal(M._state().key, 'v5-0');
made = { osc: 0, noise: 0 };
M.setOn(false);
assert.equal(M.playing(), null);
M.setOn(true);
assert.equal(M.playing(), 'v5-0');
assert(made.osc + made.noise > 0, 'the first notes are scheduled at once');
assert.equal(M.follow('battle', maps['ryan-meadow']), 'v5-6');
assert.equal(M.playing(), 'v5-6');
assert.equal(M.follow('explore', maps['ryan-meadow']), 'v5-2');
assert.equal(M.playing(), 'v5-2');
assert.equal(M.follow('defeat', maps['ryan-meadow']), null);
assert.equal(M.playing(), null);
M.setVolume(0.3);
assert.deepEqual({ ...M.settings() }, { on: true, volume: 0.3 });
assert.deepEqual(JSON.parse(store.get('vqsv-unified-music-v1')), { on: true, volume: 0.3 });
console.log('Music: 10 MIDI songs, the VQSV5 song of every map, song choice by mode and map, scheduling and settings passed.');

// ---------------------------------------------------------------- looping through the scheduler with a clock we control
{
  let clockNow = 0;
  class ClockAudio extends FakeAudio { get currentTime() { return clockNow; } set currentTime(v) {} }
  const w2 = { VQSVMusicData: DATA, AudioContext: ClockAudio, addEventListener() {} };
  const c2 = vm.createContext({ window: w2, document: { hidden: false, addEventListener() {} }, localStorage: { getItem: () => null, setItem() {} }, atob, setInterval: () => 1, setTimeout: () => 1, Math, console });
  vm.runInContext(fs.readFileSync(path.join(root, 'music.js'), 'utf8'), c2);
  const P = w2.VQSVMusic;
  P.setOn(true); P.follow('explore', maps['ryan-skyridge']);
  const song = P.decode('v5-8');
  let sent = 0;
  made = { osc: 0, noise: 0 };
  for (clockNow = 0; clockNow < song.length / 1000 * 1.5; clockNow += 0.06) P._tick();
  sent = made.osc + made.noise;
  const st = P._state();
  assert.equal(st.loops, 1, 'the song started over once');
  assert(sent > song.notes.length, 'every note of the first loop and part of the second were played');
  console.log('Music scheduler: notes sent ahead of the clock, the song loops like the J2ME player passed.');
}

// ---------------------------------------------------------------- the Liệt Hỏa Rebuild songs (VQSV_FIX_2.7), when they are copied in
// They are not in the repository; with only the original data every battle uses song 6. A stand-in MIDI named 4.mid shows the
// path they take: they become fix-N songs and song 4 plays in battles against VQSV6 pets, as the rebuild's W.a(4, 1) does.
{
  const os = require('os');
  assert.equal(DATA.battle6, undefined);
  assert.equal(M.trackFor('battle', maps['ryan-meadow'], { enemy: { v5: false } }), 'v5-6');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fix-music-'));
  fs.mkdirSync(path.join(dir, 'sound'));
  fs.copyFileSync(path.join(__dirname, '..', 'sources/game/vqsv5/music/music/2.mid'), path.join(dir, 'sound', '4.mid'));
  const outFile = path.join(dir, 'music.js');
  execFileSync('python3', [path.join(__dirname, 'build_music.py')], { env: { ...process.env, VQSV_FIX_SOUND_DIR: path.join(dir, 'sound'), VQSV_MUSIC_OUT: outFile }, encoding: 'utf8' });
  const c3 = { window: {} }; vm.runInNewContext(fs.readFileSync(outFile, 'utf8'), c3);
  const D3 = c3.window.VQSVMusicData;
  assert.deepEqual(Object.keys(D3.songs).filter(k => k.startsWith('fix-')), ['fix-4']);
  assert.equal(D3.battle6, 'fix-4');
  const w3 = { VQSVMusicData: D3, addEventListener() {} };
  const x3 = vm.createContext({ window: w3, document: { hidden: false, addEventListener() {} }, localStorage: { getItem: () => null, setItem() {} }, atob, setInterval: () => 1, setTimeout: () => 1, Math, console });
  vm.runInContext(fs.readFileSync(path.join(root, 'music.js'), 'utf8'), x3);
  assert.equal(w3.VQSVMusic.trackFor('battle', maps['ryan-meadow'], { enemy: { v5: false } }), 'fix-4');
  assert.equal(w3.VQSVMusic.trackFor('battle', maps['ryan-meadow'], { enemy: { v5: true } }), 'v5-6');
  assert(w3.VQSVMusic.decode('fix-4').notes.length > 100);
  fs.rmSync(dir, { recursive: true, force: true });
  console.log('Music: the Liệt Hỏa Rebuild songs are taken in when copied to sources/game/vqsv_fix_2_7/sound (song 4 for VQSV6 battles) passed.');
}

// ---------------------------------------------------------------- wired into the game page
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
assert(html.includes('<script src="data/music.js"></script>') && html.includes('<script src="music.js"></script>'));
assert(/window\.VQSVMusic\?\.follow\(state\.mode, assets\.map, state\.battle\)/.test(html), 'the game loop tells the player the mode, map and battle');
assert(html.includes('id="toggleMusic"') && html.includes('id="musicVolume"') && html.includes('key === "h"'));
console.log('Music in the page: scripts, game loop, menu button, volume and key H passed.');
