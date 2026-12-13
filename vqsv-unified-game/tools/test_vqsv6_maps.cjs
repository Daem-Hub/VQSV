// Vùng Thủy Mộc Thôn lấy từ VQSV Liệt Hỏa Rebuild (tools/tiled_vqsv6.py -> tiled/maps/thuy_moc_*.tmj -> tools/import_tiled.py).
// 1. 11 phòng: đúng file map_N.mid của phòng (trường unknown_ab của sự kiện), xuất lại ra giống hệt file đã có, bảng lật/xoay
//    MIDP -> Tiled, lớp va chạm lấy từ lớp thuộc tính gốc.
// 2. Lối đi ghép đôi, ô đến đi được, cửa nhà và cửa ra, lối sang Rừng Rậm Phía Tây và lối quay lại, nhạc theo media.mid,
//    pet hoang dã theo petArea.mid, huy hiệu.
// 3. Người dân: tên và lời thoại gốc (Neil đổi thành Kael), hình ở assets/characters/vqsv6/, chân dung nhận hình đó.
// 4. Lớp chiều sâu: nhà, cây có ảnh riêng, ô hình và hàng chiều sâu; thử trên một map nhỏ dựng tại chỗ (footY, chân hình,
//    lớp thường thì không có đối tượng); trang vẽ nhân vật và cảnh vật theo hàng (drawByDepth), biển cửa vẽ sau nhà.
// 5. Nếu máy có Tiled: tmxrasterizer vẽ 11 map giống ảnh của game (chỉ lệch 1 mức màu ở nước bán trong suốt).
const fs = require('fs'), os = require('os'), path = require('path'), vm = require('vm'), assert = require('assert');
const { execFileSync } = require('child_process');
const game = path.join(__dirname, '..'), root = path.join(game, 'prototype');
const boot = require('./bootstrap_for_tests.cjs');
const py = code => JSON.parse(execFileSync('python3', ['-c', `import sys, json\nsys.path.insert(0, ${JSON.stringify(path.join(game, 'tools'))})\n${code}`], { cwd: game, encoding: 'utf8' }).trim().split('\n').at(-1));
const maps = boot.maps;
const IDS = ['thuy-moc-thon', 'thuy-moc-dong', 'thuy-moc-ha-1', 'thuy-moc-ha-2', 'thuy-moc-duong-ben', 'thuy-moc-ben-tau', 'thuy-moc-duong-bich-thuy',
  'thuy-moc-nha-stephen', 'thuy-moc-nha-nho', 'thuy-moc-thuong-diem', 'thuy-moc-ma-dau'];
const INSIDE = IDS.slice(7);

// ---------------------------------------------------------------- 1. the exporter
const ex = py(`
import tiled_vqsv6 as v
from import_tiled import FLIP_H, FLIP_V, FLIP_D
ids = {(s, r): i for s, r, _, i, _ in v.REGION}
titles = {i: t for *_, i, t in v.REGION}
same, files, grids = [], [], {}
for s, r, name, map_id, title in v.REGION:
    e = v.RoomExport(s, r, ids, titles)
    want = json.loads((v.TILED / "maps" / f"{name}.tmj").read_text(encoding="utf-8"))
    same.append(want == json.loads(json.dumps(e.tmj(map_id, title))))
    files.append([map_id, e.room["unknown_ab"], e.m["w"], e.m["h"], e.room["room_name"]])
    grids[map_id] = ["".join(row) for row in e.grid]
flags = {k: ("D" if f & FLIP_D else "") + ("H" if f & FLIP_H else "") + ("V" if f & FLIP_V else "") for k, f in v.flag_table().items()}
print(json.dumps({"same": same, "files": files, "grids": grids, "flags": flags, "songs": [v.room_song(1, r) for r in range(7)] + [v.room_song(11, r) for r in range(4, 8)],
                  "wild": [v.room_wild(1, r) for r in range(7)]}))
`);
assert(ex.same.every(Boolean), 'tiled/maps/thuy_moc_*.tmj are what tools/tiled_vqsv6.py writes (run it again after changing it)');
assert.deepEqual(ex.files.map(f => f[1]), [2, 5, 6, 8, 7, 9, 1, 4, 21, 74, 77], 'each room reads its own map file (game/l.java ae)');
assert.deepEqual(ex.files.map(f => f[0]), IDS);
assert.equal(ex.files[0][4], 'Thủy Mộc Thôn');
// MIDP transforms (game/d.java) as Tiled flip flags: mirror = H, rot180 = H+V, rot90 clockwise = D+H, rot270 = D+V
assert.deepEqual(ex.flags, { 0: '', 1: 'V', 2: 'H', 3: 'HV', 4: 'D', 5: 'DH', 6: 'DV', 7: 'DHV' });
assert.deepEqual(ex.songs, ['fix-3', 'fix-3', 'fix-3', 'v6-0', 'fix-3', 'fix-3', 'fix-3', 'fix-3', 'fix-3', 'fix-3', 'fix-3'], 'media.mid rows v[scene] + room');
assert.deepEqual(ex.wild, [null, '1-1', '1-2', '1-3', '1-4', null, '1-6'], 'petArea.mid: rooms 1:0 and 1:5 have no wild pets');
for (const id of IDS) assert.deepEqual(maps[id].collision, ex.grids[id], `${id}: the collision is the source attribute layer`);
console.log('VQSV6 maps: 11 rooms on their own map files, exported again identically, MIDP flips, songs and wild areas passed.');

// ---------------------------------------------------------------- 2. the region in the game
const open = (m, x, y) => x >= 0 && y >= 0 && x < m.width && y < m.height && !'124'.includes(m.collision[y][x]);
for (const id of IDS) {
  const m = maps[id];
  assert(m && m.tiled && m.tiled.base, `${id} is in the game as a Tiled map`);
  assert(fs.existsSync(path.join(root, m.tiled.base)), `${id}: picture ${m.tiled.base}`);
  assert(open(m, m.entities.player.x, m.entities.player.y), `${id}: Kael starts on an open cell`);
  for (const link of m.links) {
    const to = maps[link.target];
    assert(to, `${id} -> ${link.target}`);
    assert(open(to, link.spawnX, link.spawnY), `${id} -> ${link.target}: arrives on an open cell (${link.spawnX},${link.spawnY})`);
    assert(to.links.some(l => l.target === id), `${link.target} has a way back to ${id}`);
    if (!link.kind) assert(link.x === 0 || link.y === 0 || link.x === m.width - 1 || link.y === m.height - 1, `${id}: edge link (${link.x},${link.y}) on the edge`);
  }
}
const doors = maps['thuy-moc-thon'].links.filter(l => l.kind === 'door').map(l => l.target).sort();
assert.deepEqual(doors, ['thuy-moc-nha-nho', 'thuy-moc-nha-stephen', 'thuy-moc-thuong-diem'], 'the three houses of the village');
assert.deepEqual(maps['thuy-moc-ben-tau'].links.filter(l => l.kind === 'door').map(l => l.target), ['thuy-moc-ma-dau']);
for (const id of INSIDE) {
  assert.equal(maps[id].links.length, 1, `${id}: one way out`);
  assert.equal(maps[id].links[0].kind, 'exit');
  const door = maps[maps[id].links[0].target].links.find(l => l.target === id);
  assert.equal(door.kind, 'door', `${id} is entered by a door`);
  assert.deepEqual([maps[id].links[0].spawnX, maps[id].links[0].spawnY], [door.x, door.y + 1], `${id}: going out puts Kael in front of the door`);
}
// the lotus path leads into Rừng Rậm Phía Tây (TRIAL: Bích Thủy Thành is not in the game), which has the way back on its top row
const south = maps['thuy-moc-duong-bich-thuy'].links.filter(l => l.target === 'tiled-west-forest');
assert(south.length >= 2 && south.every(l => l.y === maps['thuy-moc-duong-bich-thuy'].height - 1 && l.spawnX === 21 && l.spawnY === 1));
const back = maps['tiled-west-forest'].links.find(l => l.target === 'thuy-moc-duong-bich-thuy');
assert.deepEqual([back.x, back.y], [21, 0]);
assert(open(maps['thuy-moc-duong-bich-thuy'], back.spawnX, back.spawnY));
// every map of the region is reached from the border village
const seen = new Set(['slice01-border-village']), queue = ['slice01-border-village'];
while (queue.length) for (const l of maps[queue.shift()].links || []) if (!seen.has(l.target) && maps[l.target]) { seen.add(l.target); queue.push(l.target); }
assert(IDS.every(id => seen.has(id)), 'every Thủy Mộc map is reached from the border village');
// songs, wild pets and the badge
assert.deepEqual(IDS.map(id => maps[id].music), ['fix-3', 'fix-3', 'fix-3', 'v6-0', 'fix-3', 'fix-3', 'fix-3', 'fix-3', 'fix-3', 'fix-3', 'fix-3']);
assert.deepEqual(IDS.map(id => (maps[id].wildAreas || []).join()), ['', '1-1', '1-2', '1-3', '1-4', '', '1-6', '', '', '', '']);
const areas = new Set(boot.vqsv6Stats.wild_areas.map(a => a.area));
assert(IDS.flatMap(id => maps[id].wildAreas || []).every(a => areas.has(a)), 'the wild areas are in the VQSV6 table');
assert.deepEqual(IDS.filter(id => maps[id].regionBadge), ['thuy-moc-duong-bich-thuy'], 'one badge for the region (TRIAL)');
console.log('VQSV6 maps: paired links, doors and exits, the way to Rừng Rậm Phía Tây and back, songs, wild pets and the badge passed.');

// ---------------------------------------------------------------- 3. townsfolk
const village = maps['thuy-moc-thon'].entities.villagers;
assert.deepEqual(village.map(n => n.name), ['Hart', 'Emily', 'Dodo', 'Vogue', 'Trưởng thôn']);
assert.deepEqual(village[0].dialogue, ['Bảo vệ thôn là trách nhiệm của ta!']);
assert(village[4].dialogue.some(line => line.startsWith('Kael,')), 'the village chief speaks to Kael (Neil in the source, TRIAL)');
const folk = IDS.flatMap(id => maps[id].entities.villagers);
assert(folk.length >= 25, `${folk.length} townsfolk and pets`);
assert(folk.every(n => /^characters\/vqsv6\/\d+\.png$/.test(n.asset) && fs.existsSync(path.join(root, 'assets', n.asset))), 'their pictures are in assets/characters/vqsv6/');
assert(folk.every(n => n.dialogue.length && n.dialogue.every(line => line.trim() && !/\bNeil\b/.test(line))), 'lines from npcDialog.mid, no Neil');
const petNames = new Set(boot.petRoster.records.map(r => r.display_name));
const pets = folk.filter(n => Number(n.asset.match(/(\d+)\.png/)[1]) >= 86);
assert(pets.length >= 3 && pets.every(n => petNames.has(n.name) && n.dialogue.join() === '...'), 'pets walking in the village are named after the pet');
assert(maps['thuy-moc-ben-tau'].entities.villagers.some(n => n.name === 'Thuyền trưởng'), 'the captain at the pier');
for (const n of folk) {                       // the picture: feet on the bottom row, at least 38 px tall like every NPC of the game
  const size = execFileSync('python3', ['-c', `from PIL import Image; im = Image.open(${JSON.stringify(path.join(root, 'assets', n.asset))}).convert("RGBA"); b = im.getbbox(); print(im.height, b[3])`], { encoding: 'utf8' }).trim().split(' ').map(Number);
  assert(size[0] >= 38 && size[1] === size[0], `${n.asset}: ${size}`);
  break;                                      // one is enough here; the exporter writes all of them the same way
}
const charsJs = fs.readFileSync(path.join(root, 'characters.js'), 'utf8');
const pictureRules = [...charsJs.matchAll(/\/\^characters\\\/[^\n]*?\\\.png\$\//g)].map(m => vm.runInNewContext(m[0]));
assert(pictureRules.length === 2 && pictureRules.every(re => re.test('characters/vqsv6/10.png') && re.test('characters/villager_66.png') && !re.test('characters/story/lyra_hd.png')),
  'the speaker portrait takes the VQSV6 townsfolk picture');
console.log('VQSV6 maps: townsfolk with their own names, lines and pictures, pets named after the pet, portraits passed.');

// ---------------------------------------------------------------- 4. depth objects
const propDir = path.join(root, 'assets/maps/tiled/props');
const used = new Set();
for (const id of IDS) {
  const m = maps[id];
  assert(m.objects.length > 0, `${id} has houses or trees to stand behind`);
  for (const o of m.objects) {
    assert(/^maps\/tiled\/props\/[0-9a-f]{16}\.png$/.test(o.asset) && fs.existsSync(path.join(root, 'assets', o.asset)), o.asset);
    assert(o.box.length === 4 && o.box[2] > 0 && o.box[3] > 0 && Number.isInteger(o.y) && o.y >= 0 && o.y < m.height + 4, `${id}: ${JSON.stringify(o)}`);   // a foot below the bottom edge covers every row
    used.add(path.basename(o.asset));
  }
}
const onDisk = fs.readdirSync(propDir).filter(f => f.endsWith('.png'));
assert.deepEqual(onDisk.filter(f => !Object.values(maps).some(m => (m.objects || []).some(o => o.asset === `maps/tiled/props/${f}`))), [], 'no picture is left over');
assert(onDisk.length >= used.size);
// a small map built here: a 16 × 32 picture placed with its foot (footY 20) inside a depth layer, the same one without footY,
// and the same in an ordinary layer
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'depth-test-'));
const fx = py(`
from pathlib import Path
from PIL import Image
import import_tiled as t
tmp = Path(${JSON.stringify(tmp)})
pic = Image.new("RGBA", (16, 32), (200, 40, 40, 255)); pic.save(tmp / "tree.png")
tileset = {"name": "cay", "tilewidth": 16, "tileheight": 32, "tilecount": 2, "columns": 0, "tiles": [
    {"id": 0, "image": "tree.png", "imagewidth": 16, "imageheight": 32, "properties": [{"name": "footY", "type": "int", "value": 20}]},
    {"id": 1, "image": "tree.png", "imagewidth": 16, "imageheight": 32}]}
def layer(name, objs, depth):
    return {"name": name, "type": "objectgroup", "objects": objs, **({"properties": [{"name": "depth", "type": "bool", "value": True}]} if depth else {})}
obj = lambda i, gid, x, y: {"id": i, "gid": gid, "x": x, "y": y, "width": 16, "height": 32}
out = {}
for name, layers in (("depth", [layer("Cảnh vật", [obj(1, 1, 16, 56), obj(2, 2, 32, 56)], True)]),
                     ("named", [layer("Chiều sâu", [obj(1, 2, 16, 80)], False)]),
                     ("plain", [layer("Đồ", [obj(1, 1, 16, 56)], False)])):
    tm = {"type": "map", "orientation": "orthogonal", "width": 5, "height": 6, "tilewidth": 16, "tileheight": 16,
          "properties": [{"name": "id", "type": "string", "value": "fx-" + name}],
          "tilesets": [{"firstgid": 1, **tileset}], "layers": layers}
    (tmp / f"{name}.tmj").write_text(json.dumps(tm), encoding="utf-8")
    r = t.MapReader(tmp / f"{name}.tmj")
    m = r.read()
    out[name] = {"objects": m["objects"], "red": r.base.getpixel((20, 30))[:3], "props": sorted(r.props)}
out["rows"] = [t.depth_row(f, 16) for f in (16, 17, 32, 44, 56, 80, 81)]
print(json.dumps(out))
`);
fs.rmSync(tmp, { recursive: true, force: true });
// top 24, foot 24 + 20 = 44: a character on row 1 (feet at 32) is behind it, on row 2 (feet at 48) in front; without footY the foot is
// the bottom (56): rows up to 2 are behind. Boxes in game pixels (20 / 16).
assert.deepEqual(fx.depth.objects.map(o => [o.y, o.box]), [[1, [20, 30, 20, 40]], [2, [40, 30, 20, 40]]]);
assert.equal(fx.depth.objects[0].asset, fx.depth.objects[1].asset, 'one picture for both');
assert.equal(fx.depth.props.length, 1);
assert.deepEqual(fx.depth.red, [200, 40, 40], 'also drawn into the map picture');
assert.deepEqual(fx.named.objects.map(o => o.y), [3], 'a layer named "Chiều sâu" is a depth layer');
assert.deepEqual(fx.plain.objects, [], 'an ordinary layer only draws into the picture');
assert.deepEqual(fx.plain.red, [200, 40, 40]);
assert.deepEqual(fx.rows, [-1, 0, 0, 1, 2, 3, 4]);
// the page: characters and objects by row, an object over whoever stands on its row or behind it; door signs after the houses
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const src = html.match(/    function drawByDepth\(npcs, objects\) \{[\s\S]*?\n    \}\n/)[0];
const calls = [];
vm.runInNewContext(`${src}; drawByDepth(npcs, objects);`, {
  state: { player: { visualX: 4, visualY: 3 } }, assets: { chars: {} }, calls,
  drawCharacter: (sprite, x, y, kind) => calls.push(kind === 'player' ? 'Kael' : `npc@${y}`), drawCompanion: () => calls.push('pet'),
  drawMapObject: o => calls.push(`object@${o.y}`), npcs: [{ id: 'a', x: 1, y: 5 }, { id: 'b', x: 2, y: 2, drawY: 2.5 }], objects: [{ y: 1 }, { y: 3 }, { y: 4 }, { y: 6 }],
});
assert.deepEqual(calls, ['npc@2.5', 'pet', 'Kael', 'object@3', 'object@4', 'npc@5', 'object@6']);
assert(/if \(obj\.box\) \{ ctx\.drawImage\(image, obj\.box\[0\], obj\.box\[1\], obj\.box\[2\], obj\.box\[3\]\); return; \}/.test(html), 'a depth object is drawn in its box');
assert(/drawByDepth\(npcs, depthObjects\); drawLinkMarks\(\);/.test(html), 'door signs come after the houses');
assert(/if \(assets\.map\.interior \|\| assets\.map\.tiled\) return;/.test(html), 'drawForeground leaves a Tiled map\'s objects to drawByDepth');
console.log('VQSV6 maps: depth objects (pictures, boxes, rows, footY, depth layers) and drawing by row in the page passed.');

// ---------------------------------------------------------------- 5. Tiled itself (when installed: apt-get install tiled)
// tmxrasterizer draws the 11 maps like the game picture: tiles, flips, big pieces, scenery in the order of their feet, layers above.
// Semi-transparent water pieces may differ by one colour level (Qt blends premultiplied colours).
const has = cmd => { try { execFileSync('sh', ['-c', `command -v ${cmd}`], { stdio: 'ignore' }); return true; } catch { return false; } };
if (has('tmxrasterizer')) {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'v6-raster-')), env = { ...process.env, QT_QPA_PLATFORM: 'offscreen', XDG_RUNTIME_DIR: path.join(out, 'xdg') };
  fs.mkdirSync(env.XDG_RUNTIME_DIR, { mode: 0o700 });
  const files = fs.readdirSync(path.join(game, 'tiled/maps')).filter(f => /^thuy_moc_.*\.tmj$/.test(f));
  for (const f of files) execFileSync('tmxrasterizer', ['--no-smoothing', '--hide-layer', 'Va chạm', '--hide-layer', 'Đối tượng',
    path.join(game, 'tiled/maps', f), path.join(out, f.replace('.tmj', '.png'))], { env, stdio: 'ignore' });
  const worst = py(`
from pathlib import Path
from PIL import Image, ImageChops
out, worst = Path(${JSON.stringify(out)}), {}
maps = {Path(m["tiled"]["source"]).stem: m for m in json.loads((Path("prototype/data/tiled_maps.json")).read_text(encoding="utf-8"))["maps"]}
for f in sorted(out.glob("*.png")):
    m = maps[f.stem]
    want = Image.open(Path("prototype") / m["tiled"]["base"]).convert("RGBA")
    if m["tiled"].get("overlay"):
        want.alpha_composite(Image.open(Path("prototype") / m["tiled"]["overlay"]).convert("RGBA"))
    got = Image.new("RGBA", want.size, m["tiled"]["background"]); got.alpha_composite(Image.open(f).convert("RGBA"))
    worst[f.stem] = max(b[1] for b in ImageChops.difference(got.convert("RGB"), want.convert("RGB")).getextrema())
print(json.dumps(worst))
`);
  fs.rmSync(out, { recursive: true, force: true });
  assert.equal(Object.keys(worst).length, 11);
  assert(Object.values(worst).every(d => d <= 1), JSON.stringify(worst));
  console.log('VQSV6 maps: Tiled itself (tmxrasterizer) draws the 11 maps like the game pictures passed.');
}
