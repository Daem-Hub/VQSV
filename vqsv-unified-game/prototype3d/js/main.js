// Bản 3D chương mở đầu: khởi động, điều khiển, máy quay và vòng lặp.
import { THREE, U, MOON, makeSky, halo, breathe, softShadows } from "./engine.js";
import { GLTFLoader, MeshoptDecoder } from "../vendor/three.js";
import { World } from "./world.js";
import { Actor, cutCast, turnGap } from "./actors.js";
import { Fx } from "./fx.js";
import { Sound } from "./sound.js";
import { Ui } from "./ui.js";
import { Post } from "./post.js";
import { Story, STEPS } from "./story.js";

const $ = id => document.getElementById(id), KEY = "vqsv-3d-chuong1-v1", V3 = THREE.Vector3;
const store = { get() { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } }, set(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* private mode */ } }, clear() { try { localStorage.removeItem(KEY); } catch { /* same */ } } };
const phone = matchMedia("(pointer: coarse)").matches, damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const TALL = 1.14;      // the chibi figures are modelled 1.3 m tall
const AIR_OF = { bran: "gold", wolf: "gold", prints: "dusk", report: "dusk", rescue: "dusk", golem: "dusk", night: "dusk", spirit: "dawn" };      // everything else happens by day

class Game {
  constructor() {
    this.sound = new Sound(); this.ui = new Ui(this.sound); this.calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    this.time = 0; this.played = 0; this.rate = 1; this.jobs = new Set(); this.mode = "title"; this.view = null; this.blood = 0; this.bloodNow = 0; this.keys = new Set(); this.move = { x: 0, y: 0 };
    this.cam = { yaw: Math.PI * .25, pitch: .27, dist: 4.7, want: 4.7, at: new V3(), idle: 0 }; this.hasCompass = false; this.hasTonic = false;
  }
  async load() {
    const bar = v => { $("loadBar").style.width = `${v * 100}%`; }, sizes = { people: 1.12, props: 2.03, terrain: .25, world: .3 }, got = {}; const total = Object.values(sizes).reduce((a, b) => a + b);
    const grab = async (name, url) => {
      const res = await fetch(url); if (!res.ok) throw new Error(url + " " + res.status);
      if (!res.body?.getReader) { const b = await res.arrayBuffer(); got[name] = sizes[name]; return b; }
      const reader = res.body.getReader(), parts = []; let n = 0; for (;;) { const { done, value } = await reader.read(); if (done) break; parts.push(value); n += value.length; got[name] = Math.min(sizes[name], n / 1e6); bar(Object.values(got).reduce((a, b) => a + b) / total * .92); }
      const out = new Uint8Array(n); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; } return out.buffer;
    };
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), model = async name => {
      let raw; try { raw = await grab(name, `assets/${name}.glb`); if (new DataView(raw).getUint32(0, true) !== 0x46546c67) throw new Error("not glTF"); }
      catch { const b = atob(JSON.parse(new TextDecoder().decode(await grab(name, `assets/${name}.json`))).glb), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); raw = u.buffer; }      // hosts that will not serve .glb get the same file as text
      return loader.parseAsync(raw, "");
    };
    const [raw, people, props, terrain] = await Promise.all([grab("world", "assets/world.json"), model("people"), model("props"), model("terrain")]);
    this.build(JSON.parse(new TextDecoder().decode(raw)), people, props, terrain); bar(1);
  }
  build(data, people, props, terrain) {
    const canvas = $("view"), low = phone, r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" }), level = this.level = { thap: 0, vua: 1, cao: 2 }[new URLSearchParams(location.search).get("hinh")] ?? (low ? 1 : 2);
    r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; softShadows(level > 1 ? 16 : 9); this.post = new Post(r, level > 1); this.ratio = Math.min(devicePixelRatio || 1, 2);
    this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(50, 1, .08, 260);
    this.sky = makeSky(); this.scene.add(this.sky);
    this.world = new World(this.scene, data, props, terrain, { level });
    const sun = this.sun = new THREE.DirectionalLight("#fff0d2", 2.7); sun.castShadow = true; sun.shadow.mapSize.setScalar([1024, 1536, 2048][level]); Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 17, bottom: -17, near: 1, far: 80 }); sun.shadow.bias = -.0007; sun.shadow.normalBias = .035; sun.shadow.radius = level > 1 ? 4.2 : 3;
    this.hemi = new THREE.HemisphereLight("#cfe4ff", "#c8dba0", 2); this.scene.add(sun, sun.target, this.hemi);
    this.fx = new Fx(this.scene, this.calm);
    const get = cutCast(people), at = data.places, add = (id, model, kind, opt) => { const a = new Actor(this.scene, get(model), kind, opt); a.id = id; return a; };
    this.kael = add("kael", "kael", "human", { name: "Kael", radius: .27, scale: TALL }).place(at.start[0], -at.start[1], this.world, Math.PI / 2);
    this.cat = add("cat", "loi_mieu", "beast", { name: "Lôi Miêu", scale: 1.02, radius: .2 }).place(at.start[0] - .9, -at.start[1] + .7, this.world, Math.PI / 2); this.cat.cat = true;
    const town = [["elden", "Trưởng làng Elden", 0, "staff"], ["mae", "Dược sĩ Mae", -.75, "idle"], ["bran", "Thợ săn Bran", 1.4, "idle"], ["villager_a", "Cô Lan", -.4, "idle"], ["villager_b", "Anh Tùng", 2.4, "work"]];
    this.people = town.map(([id, name, yaw, base]) => { const a = add(id, id, "human", { name, scale: TALL }).place(at[id][0], -at[id][1], this.world, yaw).play(base); a.base = base; a.home = yaw; this.world.movers.add(a.body); return a; });
    this.wolf = add("wolf", "da_lang", "beast", { name: "Dã Lang Bão Tố", scale: .98, radius: .6 }).place(at.wolf[0], -at.wolf[1], this.world, -1.6); this.world.movers.add(this.wolf.body);
    this.boss = add("boss", "khuyen_than", "beast", { name: "Hắc Vân Khuyển", scale: 1.55, radius: 1.2 }).place(0, 0, this.world, 0).show(false); this.bossGlow = this.boss.glow.color.clone();
    this.golem = add("golem", "nham_tuong", "beast", { name: "Nham Cự Tượng", scale: 1.02, radius: 1.25 }).place(at.golem[0], -at.golem[1], this.world, -.9); Object.assign(this.golem, { stone: true, home: -.9, tall: 1.9, spin: 3 }); this.world.movers.add(this.golem.body);
    this.cloaked = add("cloaked", "cloaked", "human", { name: "Kẻ trùm áo choàng", radius: .3, scale: TALL }).show(false);
    this.cast = [this.kael, this.cat, ...this.people, this.wolf, this.boss, this.golem, this.cloaked];
    // things that move: practice dummy, cellar doors, herbs, orb, compass, spirit
    const still = this.world.chunks.find(c => c.userData.name === "dummy"); this.world.chunks.filter(c => c.userData.name === "dummy").forEach(c => { c.visible = false; }); const d = this.world.model("dummy"), dp = at.dummy; d.position.set(dp[0], this.world.ground(dp[0], -dp[1]), -dp[1]); d.rotation.order = "YXZ"; d.scale.setScalar(1.05); if (still) { const m = new THREE.Matrix4(); still.getMatrixAt(0, m); d.rotation.y = new THREE.Euler().setFromRotationMatrix(m, "YXZ").y; } this.scene.add(d);
    this.dummy = { root: d, pos: d.position, turn: d.rotation.y };
    const c = at.cellar, cy = this.world.ground(c[0], -c[1]); this.doors = [-1, 1].map(s => { const g = new THREE.Group(), m = this.world.model("cellar_door"); g.add(m); g.position.set(c[0] + s * .73, cy + .30, -c[1] - .02); g.rotation.y = s < 0 ? 0 : Math.PI; this.scene.add(g); return m; });
    this.herbs = data.herbs.map(([x, y], i) => { const g = this.world.model("herb"), pos = new V3(x, this.world.ground(x, -y), -y); g.position.copy(pos); g.rotation.y = i * 1.7; g.scale.setScalar(1.15); const h = halo("#6fffd0", 1.9, .5); h.position.y = .5; g.add(h); this.scene.add(g); return { group: g, pos, h }; });
    const foot = document.createElement("canvas"); foot.width = foot.height = 128; { const c = foot.getContext("2d"); c.fillStyle = "#fff"; for (const [x, y, r] of [[44, 74, -.12], [84, 44, .12]]) { c.save(); c.translate(x, y); c.rotate(r); c.beginPath(); c.ellipse(0, -10, 13, 22, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(0, 24, 10, 11, 0, 0, 7); c.fill(); c.restore(); } }
    const mark = new THREE.CanvasTexture(foot); this.prints = data.prints.map(([x, y], i, all) => { const pos = new V3(x, this.world.ground(x, -y), -y), g = new THREE.Group(), n = all[i + 1] || at.cloaked; const m = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), new THREE.MeshBasicMaterial({ map: mark, color: "#5a14b0", transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 })); m.rotation.set(-Math.PI / 2, 0, Math.atan2(n[0] - x, n[1] - y) * -1, "XYZ"); m.position.y = .05; const h = halo("#8a3cff", 2.6, .4); h.position.y = .35; g.add(m, h); g.position.copy(pos); g.visible = false; this.scene.add(g); return { group: g, pos, h }; });
    this.orb = this.world.model("orb"); this.orb.scale.setScalar(1.5); this.orbHalo = halo("#ff2a40", 2.6, .7); this.orb.add(this.orbHalo); this.orb.visible = false; this.scene.add(this.orb);
    this.compassModel = new THREE.Group(); const body = this.world.model("compass"); this.needle = this.world.model("needle"); this.needle.position.y = .06; this.compassModel.add(body, this.needle); this.compassModel.visible = false; this.scene.add(this.compassModel);
    this.spirit = new THREE.Group(); const sh = at.shrine; this.spirit.position.set(sh[0], this.world.ground(sh[0], -sh[1]) + 2.2, -sh[1]); for (const [col, s, o] of [["#bfffe0", 1.0, 1], ["#5fe8a8", 2.6, .7], ["#2f9a78", 5.4, .4]]) this.spirit.add(halo(col, s, o)); this.spirit.visible = false; this.scene.add(this.spirit);
    this.mark = halo("#ffe08a", .9, .95); this.scene.add(this.mark);
    this.catLight = halo("#dff8ff", 1.8, .55); this.catLight.visible = false; this.scene.add(this.catLight);
    this.story = new Story(this);
    this.controls(canvas); this.resize(); addEventListener("resize", () => this.resize());
    this.titleView(); this.last = performance.now(); r.setAnimationLoop(t => this.frame(t));
  }
  resize() { const w = innerWidth, h = innerHeight; this.renderer.setPixelRatio(this.ratio); this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); const q = this.renderer.getDrawingBufferSize(new THREE.Vector2()); this.post.size(q.x, q.y); }
  titleView() {
    const k = this.kael, tall = innerHeight > innerWidth; k.place(-1.3, 3.0, this.world, .55); this.cat.place(-.35, 3.55, this.world, .35).play("sit"); k.play("idle");
    this.view = () => { const s = Math.sin(this.time * .12) * .25; return tall ? { pos: new V3(.9 + s, 1.25, 7.4), look: new V3(-.7, .62, 2), fov: 50, k: 9 } : { pos: new V3(-.1 + s, 1.05, 6.6), look: new V3(-2.3, 1.22, 2), fov: 44, k: 9 }; };
  }

  // ---- time: everything scripted waits on the game's own clock
  each(fn) { return new Promise(r => this.jobs.add({ fn, r })); }
  wait(s) { let t = 0; return this.each(dt => (t += dt) >= s); }
  walk(a, x, z, speed = 3.4) { let t = 0; a.going = true; return this.each(dt => { t += dt; const dx = x - a.pos.x, dz = z - a.pos.z, d = Math.hypot(dx, dz); if (d < .06 || t > 3.2) { a.speed = 0; a.going = false; if (d >= .06) a.pos.set(x, this.world.ground(x, z), z); return true; } const s = Math.min(speed * dt, d); a.pos.x += dx / d * s; a.pos.z += dz / d * s; a.speed = speed; a.yaw = Math.atan2(dx, dz); return false; }); }
  async tell(who, text) { const p = this.ui.line(who, text); await p; await null; setTimeout(() => { if (!this.ui.waiting) this.ui.endTalk(); }, 0); }
  async say(lines) { for (const [who, text] of lines) { const n = this.people.find(p => p.name === who); for (const p of this.people) p.talking = p === n; await this.tell(who, text); } for (const p of this.people) p.talking = false; }
  // A conversation: both turn to each other and the camera moves in beside them.
  async talk(n, lines) {
    this.mode = "talk"; const k = this.kael; k.speed = 0; this.ui.action(null);
    if (n) {
      n.face(k.pos.x, k.pos.z); k.face(n.pos.x, n.pos.z); n.look = k.pos.clone().setY(k.pos.y + 1); k.look = n.pos.clone().setY(n.pos.y + 1); if (n.base !== "staff" && n.anim !== "fear") n.play("talk");
      const d = n.pos.clone().sub(k.pos).setY(0), gap = d.length(); d.normalize(); if (gap < 1.05) this.world.slide(k.pos, -d.x * (1.05 - gap), -d.z * (1.05 - gap), .27, null);
      const m = n.pos.clone().lerp(k.pos, .45), tall = innerHeight > innerWidth ? 1.6 : 1; let best = null;
      for (const s of [1, -1]) { const o = new V3(d.z * s, 0, -d.x * s).multiplyScalar(1.9).addScaledVector(d, -1.35).setY(.42).multiplyScalar(tall), from = m.clone().setY(m.y + .95), len = o.length(), free = this.world.clear(from, o.clone().normalize(), len); if (!best || free > best.free + .2) best = { free, pos: from.clone().addScaledVector(o.normalize(), Math.min(len, free)) }; }
      this.view = () => ({ pos: best.pos, look: m.clone().setY(m.y + .80), fov: 42, k: 4 });
    }
    await this.say(lines);
    if (n) { n.look = null; k.look = null; if (n.anim === "talk") n.play(n.base); n.yaw = n.home; }
    this.free();
  }
  free() { this.mode = "play"; this.view = null; this.kael.look = this.cat.look = null; this.kael.speed = 0; this.kael.play("idle"); this.cat.play("idle"); this.cat.shut = false; this.ui.bars(false); this.cam.idle = 0; this.cam.yaw += turnGap(this.cam.yaw, this.kael.yaw + Math.PI) * .0; this.boss.glow.color.copy(this.bossGlow); if (!this.boss.root.visible) this.boss.tint("#000", 0); if (this.story.red) this.sound.play("blood"); else if (!this.story.is("spirit")) this.sound.play(this.story.song()); this.sound.hush(.5); }
  // Start with the camera where it has the most room.
  openView() { const p = this.kael.pos.clone(); p.y += 1.12; let best = -1; for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, d = new V3(Math.sin(a) * .96, .27, Math.cos(a) * .96), free = Math.min(this.world.clear(p, d, 5), 5) - Math.abs(turnGap(a, -Math.PI / 2)) * .35; if (free > best) { best = free; this.cam.yaw = a; } } this.cam.at.set(0, 99, 0); this.cam.dist = 4.2; }
  // Nearest spot to (x, z) with room to stand.
  spot(x, z) { for (let r = 0; r < 6; r += .4) for (let i = 0; i < (r ? 12 : 1); i++) { const a = i * Math.PI / 6, u = x + Math.sin(a) * r, v = z + Math.cos(a) * r; if (![[0, 0], [.6, 0], [-.6, 0], [0, .6], [0, -.6]].some(([p, q]) => this.world.blocked(u + p, v + q))) return [u, v]; } return [x, z]; }
  openDoors(k) { this.doors.forEach(m => { m.rotation.z = k * 1.95; }); }
  catGlow(on) { this.catLight.visible = on; this.cat.glow.color.setScalar(on ? 3.4 : 1.9); this.cat.tint("#bfefff", on ? .10 : 0); }
  save() { store.set({ step: this.story.step.id, picked: [...this.story.picked], saved: [...this.story.saved], seen: this.story.seen, x: +this.kael.pos.x.toFixed(2), z: +this.kael.pos.z.toFixed(2), played: Math.round(this.played) }); }

  // ---- input
  controls(canvas) {
    const act = () => { this.sound.start(); if (this.ui.open) return; if (!$("talk").hidden) return void this.ui.advance(); if (this.tap) return void this.tap(); if (this.mode === "play" && this.offer) { const o = this.offer; this.offer = null; this.ui.action(null); o.run(); } };
    this.act = act; $("act").onclick = act;
    addEventListener("keydown", e => {
      if (e.repeat && !/^(Key[WASDQR]|Arrow)/.test(e.code)) return; if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (this.mode === "title" || (this.ui.open && e.code !== "Escape")) return;
      if (e.code === "Escape" && this.ui.open) return $("panelOk").click();
      if (/^Digit[1-6]$/.test(e.code)) this.ui.pick?.(+e.code.slice(5) - 1);
      if (["KeyE", "Enter", "Space"].includes(e.code)) { if (document.activeElement?.tagName === "BUTTON" && e.code !== "KeyE" && $("fight").hidden === false && !this.tap) return; e.preventDefault(); act(); }
      if (e.code.startsWith("Arrow")) e.preventDefault(); this.keys.add(e.code);
    });
    addEventListener("keyup", e => this.keys.delete(e.code)); addEventListener("blur", () => this.keys.clear());
    const stick = $("stick"), knob = stick.firstElementChild, ptr = new Map(); let lead = null;
    canvas.addEventListener("pointerdown", e => {
      canvas.focus({ preventScroll: true }); this.sound.start(); try { canvas.setPointerCapture(e.pointerId); } catch { /* synthetic */ }
      if (e.pointerType === "touch") this.ui.touch();
      const walk = e.pointerType === "touch" && lead == null && e.clientX < innerWidth * .48 && this.mode === "play"; ptr.set(e.pointerId, { x: e.clientX, y: e.clientY, walk, far: 0 });
      if (walk) { lead = e.pointerId; stick.hidden = false; stick.style.left = e.clientX + "px"; stick.style.top = e.clientY + "px"; knob.style.transform = ""; this.origin = [e.clientX, e.clientY]; }
      else if (this.tap || !$("talk").hidden) act();
    });
    canvas.addEventListener("pointermove", e => {
      const p = ptr.get(e.pointerId); if (!p) return;
      if (p.walk) { let x = e.clientX - this.origin[0], y = e.clientY - this.origin[1]; const d = Math.hypot(x, y), m = Math.min(d, 48); if (d > 0) { x *= m / d; y *= m / d; } knob.style.transform = `translate(${x}px, ${y}px)`; this.move.x = d < 7 ? 0 : x / 48; this.move.y = d < 7 ? 0 : -y / 48; return; }
      const k = e.pointerType === "touch" ? .0062 : .0046; this.cam.yaw -= (e.clientX - p.x) * k; this.cam.pitch = Math.min(1.05, Math.max(-.12, this.cam.pitch + (e.clientY - p.y) * k * .75)); p.x = e.clientX; p.y = e.clientY; this.cam.idle = 0;
    });
    const end = e => { const p = ptr.get(e.pointerId); ptr.delete(e.pointerId); if (p?.walk) { lead = null; stick.hidden = true; this.move.x = this.move.y = 0; } }; canvas.addEventListener("pointerup", end); canvas.addEventListener("pointercancel", end);
    canvas.addEventListener("wheel", e => { e.preventDefault(); this.cam.want = Math.min(8.5, Math.max(2.4, this.cam.want * (1 + Math.sign(e.deltaY) * .09))); }, { passive: false }); canvas.addEventListener("contextmenu", e => e.preventDefault());
    // a tap on the battle picture also answers the ring
    addEventListener("pointerdown", e => { if (this.tap && e.target !== canvas) this.tap(); });
  }

  hero(dt) {
    const k = this.kael, key = (...c) => c.some(v => this.keys.has(v)) ? 1 : 0; let x = key("KeyD", "ArrowRight") - key("KeyA", "ArrowLeft") + this.move.x, y = key("KeyW", "ArrowUp") - key("KeyS", "ArrowDown") + this.move.y;
    this.cam.yaw += (key("KeyQ") - key("KeyR")) * dt * 2.2; const len = Math.hypot(x, y); let want = 0;
    if (len > .05) { const n = Math.min(1, len), dir = this.cam.yaw + Math.PI + Math.atan2(-x, y); want = (key("ShiftLeft", "ShiftRight") ? 1.6 : 4.5) * n; k.yaw = dir; k.stride = damp(k.stride || 0, want, 9, dt); this.world.slide(k.pos, Math.sin(k.turn) * k.stride * dt, Math.cos(k.turn) * k.stride * dt, .27, k.body); this.cam.idle += dt; if (this.cam.idle > 1.1) { const d = turnGap(this.cam.yaw, k.turn + Math.PI); if (Math.abs(d) < 2.5) this.cam.yaw += d * dt * .55; } }
    else k.stride = damp(k.stride || 0, 0, 16, dt); k.speed = k.stride < .1 ? 0 : k.stride;
    const beat = Math.floor((k.phase + Math.PI * .5) / Math.PI); if (k.speed > .8 && beat !== this.beat) { this.sound.sfx(this.world.onBridge(k.pos.x, k.pos.z) ? "wood" : "step"); if (k.speed > 3) this.fx.dust(k.pos, 1); } this.beat = beat;
  }
  pet(dt) {        // Lôi Miêu trots behind Kael's left shoulder
    const c = this.cat, k = this.kael, s = Math.sin(k.turn), q = Math.cos(k.turn), tx = k.pos.x - s * .85 + q * .75, tz = k.pos.z - q * .85 - s * .75, dx = tx - c.pos.x, dz = tz - c.pos.z, d = Math.hypot(dx, dz);
    if (d > 13) { c.place(k.pos.x - s * 1.6, k.pos.z - q * 1.6, this.world, k.turn); if (this.world.blocked(c.pos.x, c.pos.z)) c.place(k.pos.x, k.pos.z, this.world, k.turn); return; }
    const want = d < .35 ? 0 : k.speed > .3 || d > 1.3 ? Math.min(6.4, Math.max(1.2, d * 2.6)) : 0; c.stride = damp(c.stride || 0, want, 8, dt);
    if (c.stride > .15) { c.yaw = Math.atan2(dx, dz); const x0 = c.pos.x, z0 = c.pos.z; this.world.slide(c.pos, dx / d * c.stride * dt, dz / d * c.stride * dt, .16, c.body); this.petStuck = Math.hypot(c.pos.x - x0, c.pos.z - z0) < c.stride * dt * .25 ? (this.petStuck || 0) + dt : 0; if (this.petStuck > 1.4) { c.place(k.pos.x - s * .6, k.pos.z - q * .6, this.world); this.petStuck = 0; } c.speed = c.stride; this.rest = 0; }
    else { c.speed = 0; this.rest = (this.rest || 0) + dt; }
    if (c.anim === "idle" || c.anim === "sit") c.play(this.rest > 3.5 ? "sit" : "idle", 7);
  }
  follow(dt) {
    const c = this.cam, k = this.kael, head = k.pos.clone().add(new V3(0, 1.12, 0)); if (c.at.distanceTo(head) > 6) c.at.copy(head); else c.at.lerp(head, 1 - Math.exp(-14 * dt));
    const d = new V3(Math.sin(c.yaw) * Math.cos(c.pitch), Math.sin(c.pitch), Math.cos(c.yaw) * Math.cos(c.pitch)), tall = innerHeight > innerWidth ? 1.18 : 1, free = this.world.clear(c.at, d, c.want * tall); c.dist = free < c.dist ? damp(c.dist, free, 22, dt) : damp(c.dist, free, 3, dt);
    k.root.visible = c.dist > 1.15;      // squeezed against a wall: look past Kael
    return { pos: c.at.clone().addScaledVector(d, c.dist), look: c.at.clone().addScaledVector(d, -1.2).add(new V3(0, .12, 0)), fov: 52, k: 0 };
  }

  frame(now) {
    const real = Math.min(.1, (now - this.last) / 1000); this.last = now; this.tune(real);
    for (let left = Math.min(real * this.rate, .5); left > 1e-5;) { const dt = Math.min(left, .05); left -= dt; this.update(dt); }
    this.render(real);
  }
  update(dt) {
    if (this.ui.open) dt *= .25; this.time += dt; U.uTime.value = this.time; if (this.mode !== "title") this.played += dt;
    if (this.mode === "play") { this.hero(dt); this.pet(dt); }
    for (const j of [...this.jobs]) if (j.fn(dt)) { this.jobs.delete(j); j.r(); }
    if (this.mode === "play") { const run = this.story.watch(); if (run) { this.ui.action(null); this.offer = null; this.kael.speed = 0; } else { this.offer = this.story.offer(); this.ui.action(this.offer?.text); } }
    const k = this.kael.pos;
    for (const a of this.cast) {
      if (!a.root.visible) continue; const far = Math.hypot(a.pos.x - k.x, a.pos.z - k.z);
      if (this.mode === "play" && this.people.includes(a)) a.look = far < 3.6 ? new V3(k.x, k.y + 1, k.z) : null;
      if (a === this.wolf && this.mode === "play") a.look = far < 14 ? new V3(k.x, k.y + 1, k.z) : null;
      if (far < 34) a.update(dt, this.world);
    }
    if (this.orb.visible) { const b = this.boss, u = b.turn; this.orb.position.set(b.pos.x - Math.sin(u) * .35, b.pos.y + 3.05 + Math.sin(this.time * 1.9) * .10, b.pos.z - Math.cos(u) * .35); this.orb.rotation.y += dt * 1.2; this.orb.rotation.x = Math.sin(this.time) * .2; this.orbHalo.material.opacity = .55 + .25 * Math.sin(this.time * 6); }
    if (this.catLight.visible) { this.catLight.position.copy(this.cat.pos).y += .55; this.catLight.material.opacity = .34 + .1 * Math.sin(this.time * 5); }
    for (const h of this.herbs) h.h.material.opacity = .42 + .16 * Math.sin(this.time * 2 + h.pos.x);
    for (const p of this.prints) if (p.group.visible) { p.h.material.opacity = .3 + .15 * Math.sin(this.time * 3); if (Math.random() < dt * 8) this.fx.spark(p.pos.x + Math.random() * .8 - .4, p.pos.y + .1, p.pos.z + Math.random() * .8 - .4, 0, .7, 0, "#8a3cff", .3, 1.3, { drag: .2 }); }
    if (this.cat.anim === "happy" && this.cat.root.visible && Math.random() < dt * 5) this.fx.heart(this.cat.pos.x, this.cat.pos.y + .75, this.cat.pos.z);
    if ((this.earT = (this.earT || 0) - dt) < 0) { this.earT = .25; this.hear(k); }
    if (this.spirit.visible) { this.spirit.children.forEach((s, i) => { s.position.y = Math.sin(this.time * .9 + i) * .12; }); if (Math.random() < dt * 9) this.fx.spark(this.spirit.position.x + Math.random() * 3 - 1.5, this.spirit.position.y - 1.8, this.spirit.position.z + Math.random() * 3 - 1.5, 0, .7, 0, "#7fffc0", .16, 2, { drag: .1 }); }
    this.bloodNow = damp(this.bloodNow, this.blood, .9, dt);
  }
  // What the place sounds like from where Kael stands.
  hear(k) {
    const w = this.world, near = (x, z, r) => Math.max(0, 1 - Math.hypot(k.x - x, k.z - z) / r); let fire = 0; for (const p of w.data.props.brazier || []) fire = Math.max(fire, near(p[0], -p[1], 7)); let dark = 0; for (const f of this.fx.fires) dark = Math.max(dark, near(f.pos.x, f.pos.z, 8));
    this.sound.place({ water: Math.max(0, 1 - Math.abs(k.z - 30) / 15), fire, dark, woods: Math.min(1, Math.max(0, (Math.hypot(k.x, k.z) - 17) / 9)) });
  }
  render(dt) {
    const v = (this.view || (() => this.follow(dt)))(), c = this.camera; this.eye ||= { pos: v.pos.clone(), look: v.look.clone(), fov: v.fov };
    if (this.view) this.kael.root.visible = true; if (this.shown !== this.mode) { this.shown = this.mode; document.body.dataset.mode = this.mode; }
    const e = this.eye; if (e.pos.distanceTo(v.pos) > 26) { e.pos.copy(v.pos); e.look.copy(v.look); }
    this.follow4 = this.view ? 0 : Math.min(1, (this.follow4 || 0) + dt * 1.6); const rate = v.k ? 1 - Math.exp(-v.k * dt * Math.max(1, this.rate)) : this.follow4 >= 1 ? 1 : 1 - Math.exp(-(4 + 22 * this.follow4) * dt);
    e.pos.lerp(v.pos, rate); e.look.lerp(v.look, rate); e.fov += (v.fov - e.fov) * Math.min(1, rate); const floor = this.world.terrainY(e.pos.x, e.pos.z) + .22; c.position.copy(e.pos); if (c.position.y < floor) c.position.y = floor;
    c.lookAt(e.look); const s = this.fx.shakeK; if (s > .002) { c.position.x += (Math.random() - .5) * s * .22; c.position.y += (Math.random() - .5) * s * .22; c.rotation.z += (Math.random() - .5) * s * .03; }
    const fov = e.fov * (innerHeight > innerWidth ? 1.16 : 1); if (Math.abs(c.fov - fov) > .01) { c.fov = fov; c.updateProjectionMatrix(); } c.updateMatrixWorld();
    U.uHero.value.copy(this.view ? e.look : this.cam.at); if (v.solid || this.compassModel.visible) U.uHero.value.y = -999;      // whatever stands between the camera and its subject fades
    // skinned figures are the heaviest thing here: skip those out of sight, and the shadow of distant ones
    const front = c.getWorldDirection(new V3());
    for (const a of this.cast) { if (!a.root.visible) continue; const v3 = a.pos.clone().sub(c.position), far = v3.length(), seen = far < 6 || far < 48 && v3.dot(front) > far * .25; for (const m of a.meshes) { m.visible = seen; if (m.receiveShadow) m.castShadow = far < 18; } }
    const part = this.mode === "title" ? "day" : AIR_OF[this.story.step.id] || "day", air = breathe(part, this.bloodNow, dt, this.newAir); this.newAir = false;
    // light follows the scene, on a grid so shadows do not swim
    const f = (this.view ? v.look : this.kael.pos), g = .5; this.sun.target.position.set(Math.round(f.x / g) * g, 0, Math.round(f.z / g) * g); this.sun.position.copy(this.sun.target.position).addScaledVector(MOON, 40);
    const b = this.bloodNow; this.sun.color.copy(air.sun); this.sun.intensity = air.sunI; this.hemi.color.copy(air.sky); this.hemi.groundColor.copy(air.earth); this.hemi.intensity = air.hemiI; this.world.lit = air.lamp; this.sky.material.uniforms.uRift.value = b * b;
    const px = innerHeight * this.renderer.getPixelRatio(); this.world.focus = this.view ? v.look : this.kael.pos; this.world.update(this.time, c, px * .0032); this.fx.update(Math.min(dt * this.rate, .05), c, px);
    // goal
    const goal = this.mode === "play" ? this.story.goal() : null; this.mark.visible = !!goal; if (goal) { const y = this.world.ground(goal.x, goal.z) + (this.story.step.at === "herb" ? 1.25 : this.story.step.at === "arena" ? 5 : this.story.step.at === "print" ? 1.3 : ["wolf", "boss"].includes(this.story.step.at) ? 2.5 : 2.0); this.mark.position.set(goal.x, y + Math.sin(this.time * 2.6) * .1, goal.z); this.mark.material.opacity = .6 + .3 * Math.sin(this.time * 2.6); }
    if (this.hasCompass && this.mode === "play") { if (goal) { const p = this.kael.pos, a = Math.atan2(goal.x - p.x, goal.z - p.z); this.ui.compass(true, this.cam.yaw + Math.PI - a + Math.sin(this.time * 3) * .04, Math.hypot(goal.x - p.x, goal.z - p.z)); } else this.ui.compass(true, Math.sin(this.time * .6) * .3, null); } else this.ui.compass(false);
    if (phone) { this.renderer.shadowMap.autoUpdate = false; this.renderer.shadowMap.needsUpdate = (this.odd = !this.odd); }      // phones redraw shadows every other frame
    U.uPush.value.forEach((v, i) => { const a = [this.kael, this.cat, this.boss, this.wolf][i]; if (a.root.visible) v.set(a.pos.x, a.pos.y, a.pos.z, a === this.boss ? 1.5 : a === this.wolf ? 1.0 : a === this.cat ? .42 : .50); else v.y = -99; });
    this.post.render(this.scene, c);
  }
  // Slow machine: give things up one at a time, the least visible first. Edges stay smooth to the end: the picture never drops below about one pixel per point.
  tune(dt) {
    if (document.hidden || this.rate !== 1 || this.fixed) return; this.acc = (this.acc || 0) + dt; this.frames = (this.frames || 0) + 1; if (this.acc < 2) return; const ms = this.acc / this.frames * 1000; this.acc = this.frames = 0; if (this.time < 3) return;
    this.slow = ms > 24 ? (this.slow || 0) + 1 : 0; if (this.slow < 2 && ms < 45) return; this.slow = 0; this.lighter();
  }
  lighter() {
    const lawn = this.world.lawn, least = Math.min(this.ratio, phone ? 1.25 : 1), d = this.given || 0;
    if (this.ratio > least + .01) { this.ratio = Math.max(least, this.ratio * .84); return this.resize(); }
    this.given = d + 1;
    if (d === 0 && this.post.full) { this.post.plain(); return this.resize(); }
    if (d < 2) { this.given = 2; lawn.share = .5; return; }
    if (d === 2) { this.sun.castShadow = false; return; }
    if (d === 3) { lawn.share = .25; this.ratio = Math.min(this.ratio, 1); return this.resize(); }
    if (this.ratio > .81) { this.ratio = Math.max(.8, this.ratio * .88); this.resize(); }
  }

  start(fresh) {
    this.sound.start(); const s = fresh ? null : store.get(); if (fresh) store.clear(); $("title").classList.add("out"); setTimeout(() => { $("title").hidden = true; }, 850); $("view").focus({ preventScroll: true });
    let i = Math.max(0, STEPS.findIndex(q => q.id === s?.step)); const at = this.world.data.places.start; this.played = s?.played || 0; this.story.begin(i, s?.picked || [], s?.saved || [], s?.seen || 0); this.ui.hud(true); this.ui.fade(true);
    setTimeout(() => {
      const ok = s && i && Number.isFinite(s.x) && Number.isFinite(s.z) && !this.world.blocked(s.x, s.z); let p = ok ? [s.x, s.z] : [at[0], -at[1]]; if (this.story.is("night") && Math.hypot(...p) < 12) p = [18, -1]; if (this.story.is("golem") && Math.hypot(p[0] - 32.6, p[1] - 1.8) < 9) p = [18.5, -.4]; this.newAir = true; this.kael.place(...p, this.world, Math.PI / 2); this.cat.place(p[0] - .9, p[1] + .6, this.world, Math.PI / 2); this.free(); this.view = null; this.eye = null; this.openView(); this.ui.fade(false); this.story.show();
      if (!i) this.intro();
    }, 650);
  }
  async intro() {
    this.mode = "cut"; this.ui.bars(true); const t0 = this.time; this.view = () => { const t = Math.min(1, (this.time - t0) / 7), q = t * t * (3 - 2 * t); return { pos: new V3(20 - 21 * q, 11 - 8.6 * q, 24 - 17 * q), look: new V3(-2 - 7 * q, 1.5 - .4 * q, -4 * q + .5), fov: 50, k: 8 }; };
    await this.tell("", "Làng Sương Mù, biên giới phía đông lục địa Ryan.");
    await this.tell("", "Kael sống ở đây cùng Lôi Miêu, con mèo sấm mang vết sẹo dị tật trên tai phải. Người ta gọi nó là đồ phế phẩm.");
    this.free(); this.ui.toast(document.body.classList.contains("touch") ? "Kéo nửa trái màn hình để đi, nửa phải để nhìn" : "W A S D để đi, kéo chuột để nhìn, E để nói chuyện", 5200);
  }
}

const game = new Game(); window.vqsv3d = game;
if (phone) game.ui.touch();
game.load().then(() => {
  $("load").hidden = true; $("start").hidden = false; const s = store.get(), i = STEPS.findIndex(q => q.id === s?.step); if (i > 0) { $("go").textContent = "Chơi tiếp"; $("again").hidden = false; }
  $("go").onclick = () => game.start(false); $("again").onclick = () => game.start(true); $("go").focus({ preventScroll: true }); game.ready = true;
}).catch(e => { console.error(e); $("loadText").textContent = /WebGL/i.test(e.message) ? "Trình duyệt này không mở được đồ hoạ 3D (WebGL 2)." : "Không tải được bản đồ. Hãy tải lại trang."; });
