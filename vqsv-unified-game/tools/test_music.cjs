// Nhạc nền (music.js, data/music.js từ tools/build_music.py): dữ liệu 16 bản MIDI gốc (VQSV5, VQSV6, VQSV Liệt Hỏa Rebuild đọc
// trong VQSV_FIX_2.7.zip), bảng bài theo map VQSV5, chọn bài theo chế độ và map, bộ hẹn giờ phát nốt (lặp bài, đổi bài, tắt) chạy
// với AudioContext giả, và chỗ gắn vào index.html.
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const { execFileSync } = require('child_process');
const root = path.join(__dirname, '..', 'prototype');
const boot = require('./bootstrap_for_tests.cjs');

// ---------------------------------------------------------------- the data file is up to date with the MIDI files
const dataText = fs.readFileSync(path.join(root, 'data/music.js'), 'utf8');
const dctx = { window: {} };
vm.runInNewContext(dataText, dctx);
const DATA = dctx.window.VQSVMusicData;
assert.deepEqual(Object.keys(DATA.songs), ['v5-0', 'v5-1', 'v5-2', 'v5-3', 'v5-4', 'v5-5', 'v5-6', 'v5-7', 'v5-8', 'v6-0',
  'fix-1', 'fix-2', 'fix-3', 'fix-4', 'fix-5', 'fix-6']);
const fresh = JSON.parse(execFileSync('python3', ['-c', `import sys, json, hashlib
sys.path.insert(0, ${JSON.stringify(__dirname)})
from midi_read import read_midi
from build_music import SONGS, SOURCE, vqsv5_map_music, fix_songs, fix_media_use
fix = fix_songs()
counts = {k: len(read_midi(SOURCE / p)[0]) for k, p, *_ in SONGS}
counts.update({f"fix-{n}": len(read_midi(b)[0]) for n, b in fix.items()})
print(json.dumps({"counts": counts, "ak_e": vqsv5_map_music(), "fixSha": {n: hashlib.sha256(b).hexdigest() for n, b in fix.items()},
                  "media": fix_media_use()}))`], { encoding: 'utf8' }));
for (const [key, count] of Object.entries(fresh.counts)) assert.equal(DATA.songs[key].count, count, `${key} matches its MIDI file (run tools/build_music.py)`);
assert.equal(Object.keys(fresh.counts).length, 16);
assert.deepEqual(DATA.source5, fresh.ak_e);
assert.equal(DATA.source5.length, 68);
// the meaning of the VQSV5 songs, from the maps that use them (ak.e)
assert.equal(DATA.source5[1], 0);       // Quảng Trường Cầu Vồng: town
assert.equal(DATA.source5[16], 2);      // Rừng rậm phía tây 1: field
assert.equal(DATA.source5[31], 4);      // Vực Bắc Bắc Hải: sea
assert.equal(DATA.source5[41], 5);      // Rừng rậm u ám 4: dark forest
assert.equal(DATA.source5[49], 8);      // Thiên Không Thành 1: sky
// the Liệt Hỏa Rebuild songs are the files listed in the FIX 2.7 inventory, byte for byte (SHA-256)
const inventory = fs.readFileSync(path.join(__dirname, '..', 'asset_review/vqsv_fix_2_7_inventory.csv'), 'utf8').split(/\r?\n/);
for (let n = 1; n <= 6; n++) {
  const row = inventory.find(line => line.startsWith(`sound,exe/VQSV Liet Hoa Rebuild/app/modules/sound/original/${n}.mid,`));
  assert(row, `inventory row for ${n}.mid`);
  assert.equal(fresh.fixSha[n], row.split(',').at(-1), `${n}.mid is the inventoried file`);
}
// how the rebuild uses them (script/media.mid over its 102 maps): song 3 is the most common map song, songs 1 and 2 are also the
// battle songs of some story events; the song descriptions in the data come from this count
const [use, fixMaps] = fresh.media;
assert.equal(fixMaps, 102);
assert.deepEqual(Object.values(use).map(u => u.maps), [2, 11, 5, 39, 1, 21, 23]);
assert.equal(Object.values(use).reduce((a, u) => a + u.maps, 0), 102);
assert.deepEqual([use[1].eventBattles, use[2].eventBattles, use[4].eventBattles], [7, 1, 6]);
assert(DATA.songs['fix-3'].source.includes('39/102 map') && DATA.songs['fix-4'].source.includes('W.a(4, 1)'));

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
  assert(song.length > (key.startsWith('fix-') ? 12000 : 30000), `${key} is a full loop`);   // Liệt Hỏa song 5 loops every 12.8 s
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
console.log('Music: 16 MIDI songs, the VQSV5 song of every map, song choice by mode and map, scheduling and settings passed.');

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

// ---------------------------------------------------------------- the Liệt Hỏa Rebuild songs (VQSV_FIX_2.7)
// Song 4 is the rebuild's battle song (W.a(4, 1)): battles against VQSV6 pets play it, battles against VQSV5 pets keep VQSV5 song 6.
// The other songs are only played where a map asks for them (music: 'fix-N'): the Thủy Mộc Thôn and Bích Thủy Thành maps taken
// from the rebuild (tools/tiled_vqsv6.py) play the song media.mid gives their room: song 3 everywhere but room 1:3 (song 0,
// VQSV6's own) and the cave 2:7 (song 5).
// Without the songs (VQSV_FIX_SOUND_DIR set to an empty folder) every battle falls back to song 6.
{
  const os = require('os');
  assert.equal(DATA.battle6, 'fix-4');
  assert.equal(M.trackFor('battle', maps['ryan-meadow'], { enemy: { v5: false } }), 'fix-4');
  assert.equal(M.trackFor('battle', maps['ryan-meadow'], { enemy: { v5: true } }), 'v5-6');
  assert.equal(M.trackFor('explore', { id: 'x', music: 'fix-3' }), 'fix-3');
  assert.equal(M.follow('battle', maps['ryan-meadow'], { enemy: { v5: false } }), 'fix-4');
  assert.equal(M.playing(), 'fix-4');
  const fixMaps = Object.keys(maps).filter(id => String(T('explore', id)).startsWith('fix-')).sort();
  const rebuilt = Object.keys(maps).filter(id => /^(thuy-moc|bich-thuy)-|^son-dong$/.test(id)).sort();
  assert.equal(rebuilt.length, 23);
  assert.deepEqual(fixMaps, rebuilt.filter(id => id !== 'thuy-moc-ha-2'), 'only the maps of the rebuild play its songs');
  assert(fixMaps.every(id => T('explore', id) === (id === 'son-dong' ? 'fix-5' : 'fix-3')) && T('explore', 'thuy-moc-ha-2') === 'v6-0', 'the songs media.mid gives the rooms');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fix-music-'));
  fs.mkdirSync(path.join(dir, 'sound'));
  const outFile = path.join(dir, 'music.js');
  execFileSync('python3', [path.join(__dirname, 'build_music.py')], { env: { ...process.env, VQSV_FIX_SOUND_DIR: path.join(dir, 'sound'), VQSV_MUSIC_OUT: outFile }, encoding: 'utf8' });
  const c3 = { window: {} }; vm.runInNewContext(fs.readFileSync(outFile, 'utf8'), c3);
  const D3 = c3.window.VQSVMusicData;
  assert.deepEqual(Object.keys(D3.songs).filter(k => k.startsWith('fix-')), []);
  assert.equal(D3.battle6, undefined);
  const w3 = { VQSVMusicData: D3, addEventListener() {} };
  const x3 = vm.createContext({ window: w3, document: { hidden: false, addEventListener() {} }, localStorage: { getItem: () => null, setItem() {} }, atob, setInterval: () => 1, setTimeout: () => 1, Math, console });
  vm.runInContext(fs.readFileSync(path.join(root, 'music.js'), 'utf8'), x3);
  assert.equal(w3.VQSVMusic.trackFor('battle', maps['ryan-meadow'], { enemy: { v5: false } }), 'v5-6');
  fs.rmSync(dir, { recursive: true, force: true });
  console.log('Music: the 6 Liệt Hỏa Rebuild songs from VQSV_FIX_2.7.zip (inventory hashes, media.mid use, song 4 for VQSV6 battles) passed.');
}

// ---------------------------------------------------------------- wired into the game page
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
assert(html.includes('<script src="data/music.js"></script>') && html.includes('<script src="music.js"></script>'));
assert(/window\.VQSVMusic\?\.follow\(state\.mode, assets\.map, state\.battle\)/.test(html), 'the game loop tells the player the mode, map and battle');
assert(html.includes('id="toggleMusic"') && html.includes('id="musicVolume"') && html.includes('key === "h"'));
console.log('Music in the page: scripts, game loop, menu button, volume and key H passed.');
