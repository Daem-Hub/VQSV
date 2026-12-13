// Story characters and dialogue portraits (characters.js, tools/build_story_characters.py): every NPC art key the quest
// scripts use is a real image, the speech box finds the right face, pet or sprite for a speaker (none for objects),
// and a villain speaks once before the first step of their quest (TAUNTS in quests.js).
const fs = require('fs'), vm = require('vm'), assert = require('assert'), path = require('path');
const root = path.join(__dirname, '..', 'prototype');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const code = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].at(-1)[1].replace(/    loadData\(\)\.catch\(err => \{[^\n]+\}\);/, '');

// ---- the page and the phone build load it ----
assert(/<script src="characters\.js"><\/script>\s*<script src="quests\.js">/.test(html), 'characters.js loads right before quests.js');
assert(/<div id="speech"[^>]*><canvas id="speakerFace"[^>]*hidden><\/canvas>/.test(html), 'the speech box has the portrait canvas');
assert(fs.readFileSync(path.join(__dirname, 'build_mobile_html.py'), 'utf8').includes('"characters.js"'), 'the phone build keeps the character images characters.js names');
assert(fs.readFileSync(path.join(root, 'village_ui.js'), 'utf8').includes('window.Characters?.syncPortrait()'), 'syncScene draws the portrait');

class Element {
  constructor() { this.children = []; this.listeners = {}; this.dataset = {}; this.style = { setProperty() {}, removeProperty() {} }; this.textContent = ''; this.hidden = false; this.value = 'all';
    this.classList = { set: new Set(), toggle(c, on) { on ? this.set.add(c) : this.set.delete(c); }, add(c) { this.set.add(c); }, remove(c) { this.set.delete(c); }, contains(c) { return this.set.has(c); } }; }
  append(...n) { this.children.push(...n); } replaceChildren(...n) { this.children = [...n]; }
  setAttribute() {} getAttribute() {} removeAttribute() {} toggleAttribute() {} addEventListener(e, f) { (this.listeners[e] ||= []).push(f); }
  showModal() { this.open = true; } close() { this.open = false; } focus() {} querySelector() { return null; } querySelectorAll() { return []; }
  getContext() { return new Proxy({}, { get: () => () => ({ addColorStop() {} }) }); }
}
class Canvas extends Element { constructor() { super(); this.width = 300; this.height = 150; } }
const els = {}, element = id => els[id] ||= (id === 'speakerFace' ? new Canvas() : new Element());
const store = new Map(), localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)) };
const boot = { window: {} }; vm.runInNewContext(fs.readFileSync(path.join(root, 'data/bootstrap.js'), 'utf8'), boot);
let clock = 1000;
class FakeImage { set src(v) { this._src = v; } get src() { return this._src; } }
const window = { addEventListener() {}, VQSVBootstrap: boot.window.VQSVBootstrap, matchMedia: () => ({ matches: false }), devicePixelRatio: 2 };
const ctx = vm.createContext({ window, document: { getElementById: element, createElement: t => t === 'canvas' ? new Canvas() : new Element(), querySelectorAll: () => [], querySelector: () => null, addEventListener() {}, body: { dataset: {} } },
  localStorage, Element, HTMLCanvasElement: Canvas, Image: FakeImage, getComputedStyle: () => ({ width: '96px' }), performance: { now: () => clock }, setTimeout: () => 1, clearTimeout() {}, console });
vm.runInContext(fs.readFileSync(path.join(root, 'pet_book.js'), 'utf8'), ctx);
vm.runInContext(code, ctx);
for (const f of ['characters.js', 'quests.js', 'side_quests.js', 'ambient_npcs.js']) vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx);
const run = js => vm.runInContext(js, ctx);
ctx.maps = boot.window.VQSVBootstrap.maps;
run('assets.maps = maps; assets.map = maps["slice01-border-village"]; reset()');
const C = run('window.Characters');

// ---- the images exist ----
const exists = p => fs.existsSync(path.join(root, p));
for (const [key, pair] of Object.entries(C.ART)) {
  assert.equal(pair.length, 2, key);
  for (const p of pair) assert(exists(p), `${key}: ${p}`);
  assert.equal(pair[0], `assets/characters/story/${key}_hd.png`); assert.equal(pair[1], `assets/characters/story/${key}.png`);
  assert(run(`assets.chars["story-${key}"]`), `assets.chars["story-${key}"] is preloaded`);
}
for (const p of Object.values(C.FACE)) assert(exists(p), p);
const roster = new Set(boot.window.VQSVBootstrap.petRoster.records.map(r => r.pet_id));
for (const [name, id] of Object.entries(C.PET_OF)) if (id !== 'lead') assert(roster.has(id), `${name}: pet ${id} is in the roster`);
for (const id of C.PET_NPCS) { assert(roster.has(id), id); assert(run(`assets.chars["pet-${id}"]`), `pet NPC sprite ${id}`); }
// a sprite 4x the size of its 1x frame (the sharpened copy the map draws)
const size = p => { const b = fs.readFileSync(path.join(root, p)); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
for (const [key, [hd, one]] of Object.entries(C.ART)) { const [w, h] = size(one), [W, H] = size(hd); assert(W === w * 4 && H === h * 4, `${key}: ${W}x${H} is 4 x ${w}x${h}`); }
// provenance names the VQSV5 source of every story image and face
const prov = JSON.parse(fs.readFileSync(path.join(root, 'assets/provenance.json'), 'utf8'));
for (const [hd, one] of Object.values(C.ART)) for (const p of [hd, one]) assert(/^vqsv5\/images\/data\/npc0\/\d+\.png$/.test(prov[p.slice(7)]?.source), `provenance of ${p}`);
for (const p of Object.values(C.FACE)) assert(/^vqsv5\/images\/data\/face\/\d\.png$/.test(prov[p.slice(7)]?.source), `provenance of ${p}`);

// ---- every NPC of the story, the side quests and the passers-by has art that exists ----
const artKeys = Object.values(run('window.Quests.kit.NPC_ART'));
const side = fs.readFileSync(path.join(root, 'side_quests.js'), 'utf8');
const sideArt = [...side.matchAll(/NPC\("([a-z0-9-]+)", "[^"]*", "[^"]*", \[[^\]]*\], "([^"]+)"/g)].map(m => [m[1], m[2]]);
assert(sideArt.length >= 39, 'side-quest NPCs found');
const passers = run('window.Quests.ambient.list.map(d => [d.id, d.art, d.map])');
const known = key => key.startsWith('story-') ? !!C.ART[key.slice(6)] : key.startsWith('pet-') ? C.PET_NPCS.includes(key.slice(4)) : ['elder', 'herbalist', 'villager', 'scout'].includes(key);
for (const key of artKeys) assert(known(key) && key.startsWith('story-'), `story NPC art ${key}`);
for (const [id, key] of sideArt) assert(known(key) && key !== 'herbalist' && key !== 'scout' && key !== 'villager', `side NPC ${id}: ${key}`);
for (const [id, key] of passers) assert(known(key) && key.startsWith('story-'), `passer-by ${id}: ${key}`);
assert.equal(run('window.Quests.kit.NPC_ART.lyra'), 'story-lyra'); assert.equal(run('window.Quests.kit.NPC_ART.father'), 'story-father');
assert(sideArt.every(([id, key]) => !id.startsWith('lyra') || key === 'story-lyra'), 'every Lyra looks like Lyra');
assert.equal(sideArt.find(([id]) => id === 'k9')[1], 'pet-vqsv6-db-22', 'K-9 is the robot dog it becomes');

// ---- the speaker's portrait ----
const P = npc => run(`(() => { const p = window.Characters.portraitOf(${JSON.stringify(npc)}); return p && { kind: p.kind, src: p.img?.src || (p.img && "canvas"), pixel: p.pixel }; })()`);
assert.deepEqual(P({ id: 'quest-Lyra', name: 'Lyra' }), { kind: 'face', src: 'assets/portraits/face_1.png', pixel: true });
assert.equal(P({ id: 'quest-Cha Kael', name: 'Cha Kael' }).src, 'assets/portraits/face_4.png');
assert.equal(P({ id: 'quest-Giọng cha Kael', name: 'Giọng cha Kael' }).src, 'assets/portraits/face_4.png');
assert.equal(P({ id: 'jax', name: 'Hướng dẫn viên Jax' }).src, 'assets/portraits/face_5.png');
assert.equal(P({ id: 'quest-Seraphina', name: 'Seraphina' }).src, 'assets/portraits/face_2.png');
assert.equal(P({ id: 'quest-Căn hầm cũ', name: 'Căn hầm cũ' }), null, 'an object speaks without a portrait');
assert.equal(P({ id: 'quest-Bia đá', name: 'Bia đá' }), null);
run('assets.pets.hero = new Image(); assets.pets.hero.src = "assets/illustrations/loi-mieu.webp"');            // loadData() is not run here
assert.deepEqual(P({ id: 'quest-Lôi Miêu', name: 'Lôi Miêu' }), { kind: 'pet', src: 'assets/illustrations/loi-mieu.webp', pixel: true }, 'Lôi Miêu in its first form');
assert.equal(P({ id: 'quest-Rùa biển', name: 'Rùa biển' }).src, run('window.VQSVPetTeam.info("vqsv5-db-75").portrait'));
assert.equal(P({ id: 'quest-Thống Lĩnh Boran', name: 'Thống Lĩnh Boran' }).src, run('window.VQSVPetTeam.info("vqsv5-db-27").portrait'));
// the village elder and a map villager: their own 1x sprite, as pixel art
const elder = run('JSON.parse(JSON.stringify(villageNpcs().find(n => n.id === "elder")))');
assert.deepEqual(P(elder), { kind: 'sprite', src: 'assets/' + elder.asset, pixel: true });
const mae = run('JSON.parse(JSON.stringify(villageNpcs().find(n => n.id === "herbalist")))');
assert.deepEqual(P(mae), { kind: 'sprite', src: 'assets/characters/villager_74.png', pixel: true });
// a story NPC (its art copied by the quest script): the 1x frame of its sprite
run('assets.chars["sq-noel"] = assets.chars["story-scholar"]');
assert.deepEqual(P({ id: 'sq-noel', name: 'Học Giả Noel' }), { kind: 'sprite', src: 'assets/characters/story/scholar.png', pixel: true });
// Bran shares the forest scout's picture: the scout's 1x sprite
run('assets.chars.scout = new Image(); assets.chars.bran = assets.chars.scout');
assert.deepEqual(P({ id: 'bran', name: 'Thợ săn Bran' }), { kind: 'sprite', src: 'assets/characters/villager_75.png', pixel: true });
// an NPC with no picture at all
assert.equal(P({ id: 'nobody', name: 'Ai đó' }), null);

// syncPortrait: hidden while the image is loading or when nobody with a picture speaks; drawn once it has loaded
run('state.mode = "dialogue"; state.activeNpc = { id: "quest-Lyra", name: "Lyra", dialogue: ["…"] }; window.Characters.syncPortrait()');
assert.equal(els.speakerFace.hidden, true, 'not shown before the face has loaded');
run('(() => { const img = window.Characters.portraitOf(state.activeNpc).img; img.complete = true; img.naturalWidth = 84; img.naturalHeight = 90; window.Characters.syncPortrait(); })()');
assert.equal(els.speakerFace.hidden, false); assert.equal(els.speakerFace.dataset.kind, 'face'); assert(els.speech.classList.contains('has-face'));
assert.equal(els.speakerFace.width, 192, 'backing store = 96 CSS px x pixel ratio 2');
run('state.activeNpc = { id: "quest-Căn hầm cũ", name: "Căn hầm cũ", dialogue: ["…"] }; window.Characters.syncPortrait()');
assert.equal(els.speakerFace.hidden, true); assert(!els.speech.classList.contains('has-face'));

// ---- villains speak once, before the first step of their quest ----
const taunts = run('window.Quests.kit.TAUNTS');
assert.deepEqual(Object.keys(taunts), ['MQ019', 'MQ037', 'MQ051', 'MQ061', 'MQ068', 'MQ070']);
for (const [id, [name, lines]] of Object.entries(taunts)) {
  assert(lines.length >= 2, id);
  if (name !== 'Kẻ cầm đầu giáo phái') assert(C.FACE_OF[name] || C.PET_OF[name], `${id}: ${name} has a portrait`);
}
const where = id => run(`window.Quests.where(${JSON.stringify(id)})`);
const stand = s => run(`assets.map = maps[${JSON.stringify(s.map)}]; state.mode = "explore"; state.battle = newBattle(); (() => { for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) if (!blocked(${s.x} + dx, ${s.y} + dy)) { Object.assign(state.player, { x: ${s.x} + dx, y: ${s.y} + dy, visualX: ${s.x} + dx, visualY: ${s.y} + dy, step: null }); return; } })()`);
const talkThrough = () => { for (let i = 0; i < 12 && run('state.mode') === 'dialogue'; i++) run('interact()'); };
run('window.Quests.jump("MQ037")');
let w = where('MQ037'); stand(w.spots[0]); run('interact()');
assert.equal(run('state.mode'), 'dialogue'); assert.equal(run('state.activeNpc.name'), 'Tiến sĩ Vane');
assert.equal(P(run('({ ...state.activeNpc, questAfter: null })')).src, 'assets/portraits/face_3.png', 'Vane has his VQSV5 face');
talkThrough();
assert.equal(run('state.mode'), 'battle', 'the fight starts when Vane is done talking');
assert.equal(run('window.Quests.save().taunted'), 'MQ037', 'saved');
stand(w.spots[0]); run('interact()');
assert.equal(run('state.mode'), 'battle', 'Vane does not repeat himself');
// a quest whose steps are not fights (MQ061, the mirror maze): Seraphina speaks, then the step goes on
run('state.battle = newBattle(); state.mode = "explore"; window.Quests.jump("MQ061")');
w = where('MQ061'); stand(w.spots[0]); run('interact()');
assert.equal(run('state.activeNpc.name'), 'Seraphina');
talkThrough();
assert.notEqual(run('state.activeNpc?.name'), 'Seraphina');
assert.equal(run('state.mode'), 'explore'); assert.deepEqual(run('window.Quests.state().marks'), [0], 'the first mirror is touched after her words');
console.log(`Story characters: ${Object.keys(C.ART).length} VQSV5 sprites and ${Object.keys(C.FACE).length} faces in place; ${artKeys.length + sideArt.length + passers.length} NPCs use them; portraits and ${Object.keys(taunts).length} villain lines passed.`);
