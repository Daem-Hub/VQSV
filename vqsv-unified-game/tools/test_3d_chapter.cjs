// Bản 3D (prototype3d): dữ liệu, đường đi tới mọi điểm nhiệm vụ, luật trận và tên gọi.
const assert = require("assert"), fs = require("fs"), path = require("path"), { pathToFileURL } = require("url");
const root = path.join(__dirname, "..", "prototype3d"), read = f => fs.readFileSync(path.join(root, f));
globalThis.self = globalThis;
const paint = new Proxy({}, { get: () => () => ({ addColorStop() {} }), set: () => true });
globalThis.document = { createElement: () => ({ getContext: () => paint }) };

(async () => {
  const load = f => import(pathToFileURL(path.join(root, f)).href);
  const { GLTFLoader, MeshoptDecoder } = await load("vendor/three.js"), { THREE } = await load("js/engine.js");
  const { World } = await load("js/world.js"), { STEPS } = await load("js/story.js"), battle = await load("js/battle.js");
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const glb = async n => { const b = read(`assets/${n}.glb`); return loader.parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), ""); };
  const data = JSON.parse(read("assets/world.json")), [people, props, terrain] = await Promise.all(["people", "props", "terrain"].map(glb));
  const world = new World(new THREE.Scene(), data, props, terrain, { grass: 6 });

  // every character the story needs is in the file
  const names = new Set(); people.scene.traverse(o => names.add(o.name));
  for (const n of ["kael", "elden", "mae", "bran", "villager_a", "villager_b", "loi_mieu", "khuyen_than", "da_lang", "nham_tuong", "cloaked"]) assert([...names].some(x => x.startsWith(n)), "thiếu mẫu " + n);

  // walk the map the way Kael does, from the start
  const step = .4, key = (i, j) => i + "," + j, [sx, sy] = data.places.start, seen = new Map([[key(0, 0), [sx, -sy]]]), queue = [[0, 0]];
  while (queue.length) {
    const [i, j] = queue.pop(), [x, z] = seen.get(key(i, j));
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = key(i + a, j + b); if (seen.has(k)) continue; const p = { x, y: 0, z }; world.slide(p, a * step, b * step, .27, null); const tx = sx + (i + a) * step, tz = -sy + (j + b) * step; if (Math.hypot(p.x - tx, p.z - tz) > .12) continue; seen.set(k, [tx, tz]); queue.push([i + a, j + b]); }
  }
  const spots = [...seen.values()], reach = (x, y) => Math.min(...spots.map(([a, b]) => Math.hypot(a - x, b + y)));
  assert(spots.length > 2000, "vùng đi được quá nhỏ: " + spots.length);
  const near = { elden: 1.8, mae: 1.8, bran: 1.8, villager_a: 1.8, villager_b: 1.8, dummy: 2.5, cellar: 2.2, board: 1.6, wolf: 6.3, boss: 9.4, shrine: 3.3, well: 1.8, golem: 3.0, arena: 2, cloaked: 4 };
  for (const [id, r] of Object.entries(near)) assert(reach(...data.places[id]) < r, `không tới được ${id}: ${reach(...data.places[id]).toFixed(2)}`);
  assert(data.herbs.length >= 5); data.herbs.forEach((h, i) => assert(reach(...h) < 1.3, `không tới được cỏ ${i}`));
  assert.strictEqual(data.prints.length, 3); data.prints.forEach((h, i) => assert(reach(...h) < 1.6, `không tới được dấu chân ${i}`));
  assert(!spots.some(([x, z]) => Math.hypot(x, z) > 90), "Kael đi ra khỏi map");

  // story order follows the chapter; every goal has a place
  assert.deepStrictEqual(STEPS.map(s => s.id), ["elden", "dummy", "cellar", "mae", "herbs", "tonic", "bran", "wolf", "prints", "report", "rescue", "golem", "night", "spirit", "free"]);
  for (const s of STEPS) if (s.at && !["herb", "print", "victim"].includes(s.at)) assert(data.places[s.at], "thiếu chỗ " + s.at);

  // battle rules (TRIAL)
  const { hitValue, blockValue, ringGrade, CAT, FOES } = battle;
  assert.strictEqual(ringGrade(0), 2); assert.strictEqual(ringGrade(.1), 1); assert.strictEqual(ringGrade(-.4), 0);
  assert(hitValue(CAT.bolt, 2) > hitValue(CAT.bolt, 1) && hitValue(CAT.bolt, 1) > hitValue(CAT.bolt, 0));
  assert(blockValue(FOES.boss.heavy, 0, true) < blockValue(FOES.boss.heavy, 0, false) / 2);
  assert(blockValue(FOES.boss.heavy, 0, false) < CAT.hp, "một đòn không được hạ gục từ đầy máu");

  // a player who never hits the ring can still win both fights by guarding when warned and drinking the potions
  for (const id of ["wolf", "golem", "boss"]) {
    const f = FOES[id]; let hp = CAT.hp, foe = f.hp, volts = 1, potions = 3, tele = false, white = false, turn = 0, held = 0;
    while (hp > 0 && foe > 0 && ++turn < 60) {
      if (id === "boss" && !white && (foe <= f.hp * f.awaken || hp <= CAT.hp * .3)) { white = true; hp = Math.round(CAT.hp * .75); volts = 4; }
      let guard = false; if (white && volts >= 3) { volts -= 3; foe -= hitValue(CAT.white, 0); } else if (tele) { guard = true; volts = Math.min(4, volts + 1); hp = Math.min(CAT.hp, hp + 6); } else if (hp < 32 && potions) { potions--; hp = Math.min(CAT.hp, hp + 35); } else if (volts >= 2) { volts -= 2; foe -= hitValue(CAT.bolt, 0); } else { volts++; foe -= hitValue(CAT.claw, 0); }
      if (foe <= 0) break; if (tele) { hp -= blockValue(f.heavy, 0, guard); tele = false; } else if (turn % 3 === 2) tele = true; else hp -= blockValue(f.bite, 0, guard);
      if (f.survive && ++held >= f.survive && hp > 0) foe = 0;
    }
    assert(foe <= 0 && hp > 0, `${id}: không thắng được khi chơi thường (${hp}, ${foe})`);
  }

  // music: every phrase is whole bars, and every step stays in a playable range
  const { SONGS } = await load("js/sound.js");
  for (const [n, q] of Object.entries(SONGS)) { for (const line of [...q.lead, ...(q.alt || []), ...(q.bass ? [q.bass] : [])]) { assert.strictEqual(line.length, 32, "câu nhạc lệch nhịp: " + n); assert(line.every(v => v === 0 || v >= 20 && v <= 96), "nốt lạ: " + n); } if (q.alt) assert.strictEqual(q.alt.length, q.lead.length); }

  // the boss's 3D name is its own; nothing is loaded from the 2D game's extracted data
  const code = ["index.html", "style.css", ...fs.readdirSync(path.join(root, "js")).map(f => "js/" + f)].map(f => read(f).toString()).join("\n");
  assert(!/Tà Vân Khuyển/.test(code)); assert(!/\.\.\/prototype\/|bootstrap\.js/.test(code));
  const size = ["assets/people.glb", "assets/props.glb", "assets/terrain.glb", "assets/world.json", "vendor/three.js"].reduce((n, f) => n + read(f).length, 0); assert(size < 8e6, "gói tải quá nặng");
  console.log(`PASS bản 3D: ${spots.length} ô đi được, ${Object.keys(near).length} điểm nhiệm vụ, ${data.herbs.length} ngọn cỏ, tải ${(size / 1e6).toFixed(1)} MB`);
})().catch(e => { console.error(e); process.exit(1); });
