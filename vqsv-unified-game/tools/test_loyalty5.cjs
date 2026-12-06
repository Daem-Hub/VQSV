// Độ trung thành lâu dài của pet VQSV5 (vqsv5.jar: byte 6 của al): giá trị đầu theo hạng (100 / 120), lưu theo từng pet,
// mất 1 khi được đưa vào sân, mất 10 khi bị hạ, mất một phần vì kỹ năng 26; kỹ năng 40 chặn mọi lần mất; Hưng phấn cô +30,
// Mật tâm đường hồi đầy (dùng trong Túi, ngoài trận); hai đạo cụ này vào túi thay vì đổi ra kim tiền, và không bày bán.
const fs = require('fs'), vm = require('vm'), assert = require('assert'), path = require('path');
const root = path.join(__dirname, '..', 'prototype');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const code = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].at(-1)[1].replace(/    loadData\(\)\.catch\(err => \{[^\n]+\}\);/, '');
class Element {
  constructor() { this.children = []; this.listeners = {}; this.dataset = {}; this.style = { setProperty() {}, removeProperty() {} }; this.textContent = ''; this.hidden = false; this.value = 'all'; }
  append(...n) { this.children.push(...n); } replaceChildren(...n) { this.children = [...n]; }
  setAttribute() {} getAttribute() {} removeAttribute() {} toggleAttribute() {} addEventListener(e, f) { (this.listeners[e] ||= []).push(f); }
  showModal() { this.open = true; } close() { this.open = false; } focus() {} querySelector() { return null; } querySelectorAll() { return []; }
  getContext() { return new Proxy({}, { get: () => () => ({ addColorStop() {} }) }); }
}
const els = {}, element = id => els[id] ||= new Element();
const store = new Map(), localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)) };
const boot = { window: {} }; vm.runInNewContext(fs.readFileSync(path.join(root, 'data/bootstrap.js'), 'utf8'), boot);
const window = { addEventListener() {}, VQSVBootstrap: boot.window.VQSVBootstrap, matchMedia: () => ({ matches: false }) };
const ctx = vm.createContext({ window, document: { getElementById: element, createElement: () => new Element(), querySelectorAll: () => [], querySelector: () => null, addEventListener() {}, body: { dataset: {} } },
  localStorage, Element, Image: class {}, performance: { now: () => 1000 }, setTimeout: () => 1, clearTimeout() {}, console });
vm.runInContext(fs.readFileSync(path.join(root, 'pet_book.js'), 'utf8'), ctx);
vm.runInContext(code, ctx);
const run = js => vm.runInContext(js, ctx);
const J = js => { const t = JSON.stringify(run(js)); return t === undefined ? undefined : JSON.parse(t); };
ctx.maps = boot.window.VQSVBootstrap.maps;
run('assets.maps = maps; assets.map = maps["ryan-meadow"]; reset(); state.spokeToElder = true');

const S5 = boot.window.VQSVBootstrap.vqsv5Stats;
const low = S5.pets.find(p => p.rank <= 3).pet_id, high = S5.pets.find(p => p.rank > 3).pet_id;
run(`window.VQSVPetTeam.recordCatch("${low}", 20, 1); window.VQSVPetTeam.recordCatch("${high}", 20, 1); window.VQSVPetTeam.setTeam(["${low}", "${high}"])`);

// starting loyalty is the cap of the rank (ak.o = [100, 120] by rank / 4)
assert.equal(run(`loyaltyOf5("${low}")`), 100);
assert.equal(run(`loyaltyOf5("${high}")`), 120);
// a team pet carries its stored loyalty into battle
run(`progress["${low}"] = { ...(progress["${low}"] || { level: 20, exp: 0 }), loyalty: 77 }`);
const team = J('buildTeam().map(p => [p.id, p.loyalty])');
assert.deepEqual(team.find(([id]) => id === low), [low, 77]);
assert.deepEqual(team.find(([id]) => id === high), [high, 120]);

// in a wild battle: sending a VQSV5 pet in costs 1, falling costs 10, both kept after the battle
run('state.battle = newBattle({ petId: "vqsv6-db-33", level: 5, quality: 1 }); state.mode = "battle"; state.battle.pendingUntil = 0');
const lowIndex = run(`state.battle.team.findIndex(p => p.id === "${low}")`);
run(`switchPet(${lowIndex})`);
assert.equal(run('activePet().loyalty'), 76);
assert.equal(run(`progress["${low}"].loyalty`), 76);
run('state.battle.pendingUntil = 0; activePet().hp = 0; handleFaint()');
assert.equal(run('activePet().loyalty'), 66);
assert.match(run('state.battle.message'), /Độ trung thành của .* giảm 10/);
run('handleFaint()');                                                   // the same fall is counted once
assert.equal(run(`progress["${low}"].loyalty`), 66);
// skill 26 of an enemy lowers it and that stays too
run(`state.battle.mustSwitch = false; activePet().hp = activePet().max; globalThis.E = vqsv5Combatant("vqsv5-db-0", 35, [], [26]); Math.random = () => 0; performMove(E, activePet(), E.skills.find(s => s.v5Id === 26), "E")`);
assert.equal(run(`progress["${low}"].loyalty`), 66 - Math.trunc(66 * 25 / 100));
// skill 40 (Trung thành đồng bọn) stops every loss
run(`progress["${low}"].loyalty = 50; activePet().loyalty = 50; activePet().passives = [40, -1]; activePet().hp = 0; activePet().downCounted = false; state.battle.pendingUntil = 0; handleFaint()`);
assert.equal(run(`progress["${low}"].loyalty`), 50);
run('state.battle = newBattle(); state.mode = "explore"');

// the loyalty items: from chests and treasure boxes into the bag (no longer gold), used from the Túi outside battle
const gold0 = run('wallet.gold');
assert.match(run('grantSource5(12, 1)'), /Hưng phấn cô ×1/);
assert.match(run('grantSource5(13, 2)'), /Mật tâm đường ×2/);
assert.equal(run('wallet.gold'), gold0);
assert.deepEqual(J('[mats5[12], mats5[13]]'), [1, 2]);
assert.doesNotMatch(run('stoneText()'), /Hưng phấn cô|Mật tâm đường/);   // not an evolution material
let used = J(`window.VQSVLoyalty5.use(12, "${low}")`);
assert.deepEqual([used.ok, used.before, used.after], [true, 50, 80]);
assert.equal(run('mats5[12]'), 0);
used = J(`window.VQSVLoyalty5.use(12, "${low}")`); assert.equal(used.ok, false);                 // none left
used = J(`window.VQSVLoyalty5.use(13, "${low}")`); assert.deepEqual([used.ok, used.after], [true, 100]);
used = J(`window.VQSVLoyalty5.use(13, "${low}")`); assert.equal(used.ok, false); assert.match(used.message, /đã đầy/);
run(`progress["${high}"] = { ...(progress["${high}"] || { level: 20, exp: 0 }), loyalty: 100 }`);
used = J(`window.VQSVLoyalty5.use(13, "${high}")`); assert.deepEqual([used.ok, used.after], [true, 120]);
assert.equal(run('mats5[13]'), 0);
// saved with the pet progress and the bag
assert.equal(JSON.parse(store.get('vqsv-unified-pet-progress-v1'))[low].loyalty, 100);
assert.deepEqual([12, 13].map(id => JSON.parse(store.get('vqsv-unified-mats5-v1'))[id]), [0, 0]);
run('mats5[12] = 1; state.mode = "battle"'); used = J(`window.VQSVLoyalty5.use(12, "${low}")`); assert.equal(used.ok, false); run('state.mode = "explore"');
// not for sale in any shop
run('shopMode = "buy"; shopVendor = null');
assert(!J('shopEntries().map(e => e.id)').includes('mat5-12'));
console.log('VQSV5 loyalty: stored per pet, send-in -1, fall -10, skill 26, skill 40, Hưng phấn cô / Mật tâm đường from chests and the bag passed.');
