// Nhân vật có xương từ people.glb. Không có hoạt hình dựng sẵn: mọi dáng đi, nói, đánh đều tính bằng công thức (TRIAL).
import { THREE, toonMaterial, glowMaterial } from "./engine.js";

const E = new THREE.Euler(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), { sin, cos, PI, max, min, abs } = Math;
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
export const turnGap = (a, b) => { let d = (b - a) % (2 * PI); return d > PI ? d - 2 * PI : d < -PI ? d + 2 * PI : d; };
let toon, glow;

export function cutCast(gltf) {        // name -> {rig, bones by their Blender names}
  const json = gltf.parser.json, byName = new Map();
  for (const [o, a] of gltf.parser.associations) if (o.isObject3D && a.nodes != null) { o.userData.blender = json.nodes[a.nodes].name; if (!o.isBone) byName.set(o.userData.blender, o); }
  return name => byName.get(name + "_rig");
}

export class Actor {
  constructor(scene, rig, kind, { scale = 1, radius = .3, name = "" } = {}) {
    this.name = name; this.kind = kind; this.beast = kind === "beast"; this.root = new THREE.Group(); this.lift = new THREE.Group();
    this.root.add(this.lift); this.lift.add(rig); scene.add(this.root);
    rig.updateWorldMatrix(true, true); this.lift.scale.setScalar(scale); this.scale = scale;
    toon ||= toonMaterial(); glow ||= glowMaterial(1.9);
    this.bones = {}; this.pose = {}; this.want = {}; this.meshes = [];
    const inv = new THREE.Matrix4().copy(this.root.matrixWorld).invert();
    const meshes = []; rig.traverse(o => { if (o.isSkinnedMesh) meshes.push(o); });
    this.toon = toon.clone(); this.toon.onBeforeCompile = toon.onBeforeCompile; this.toon.customProgramCacheKey = toon.customProgramCacheKey;
    this.glow = glow.clone(); this.glow.onBeforeCompile = glow.onBeforeCompile; this.glow.customProgramCacheKey = glow.customProgramCacheKey;
    for (const m of meshes) {
      const lit = m.material.name === "glow"; m.material = lit ? this.glow : this.toon;
      m.castShadow = !lit; m.receiveShadow = !lit; m.frustumCulled = false; this.meshes.push(m);
    }
    rig.traverse(o => {
      if (!o.isBone) return;
      const w = new THREE.Quaternion(), pw = new THREE.Quaternion();
      const m = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld); m.decompose(V, w, new THREE.Vector3());
      new THREE.Matrix4().multiplyMatrices(inv, o.parent.matrixWorld).decompose(V, pw, new THREE.Vector3());
      const up = new THREE.Vector3(0, 1, 0).applyQuaternion(w.clone().invert()), axis = [abs(up.x), abs(up.y), abs(up.z)].indexOf(max(abs(up.x), abs(up.y), abs(up.z)));
      this.bones[o.userData.blender] = { o, rest: o.quaternion.clone(), pos: o.position.clone(), w, wi: w.clone().invert(), pwi: pw.invert(), axis };
      this.pose[o.userData.blender] = [0, 0, 0];
    });
    this.pos = this.root.position; this.yaw = 0; this.turn = 0; this.speed = 0; this.phase = Math.random() * 6; this.t = Math.random() * 9; this.anim = "idle"; this.at = 0;
    this.hop = [0, 0, 0]; this.sway = 0; this.blink = 2; this.mood = 0; this.r = radius; this.quick = 14;
    this.body = { x: 0, z: 0, r: radius }; this.look = null; this.lookY = 0; this.lookX = 0;
  }
  play(anim, quick = 14) { if (this.anim !== anim) { this.anim = anim; this.at = 0; this.quick = quick; } return this; }
  place(x, z, world, yaw = this.yaw) { this.pos.set(x, world.ground(x, z), z); this.yaw = this.turn = yaw; this.body.x = x; this.body.z = z; return this; }
  face(x, z) { this.yaw = Math.atan2(x - this.pos.x, z - this.pos.z); return this; }
  show(v) { this.root.visible = v; return this; }
  tint(color, power) { this.toon.emissive.set(color).multiplyScalar(power); }
  rot(name, x = 0, y = 0, z = 0) { const w = this.want[name] ||= [0, 0, 0]; w[0] += x; w[1] += y; w[2] += z; }
  head(offset = .25) { const b = this.bones.head.o; return b.localToWorld(V.set(0, offset, 0)).clone(); }

  update(dt, world) {
    this.t += dt; this.at += dt; this.phase += dt * (this.beast ? 5.2 + this.speed * 2.4 / this.scale : 3.4 + this.speed * 2.25);
    this.want = {}; this.hopWant = [0, 0, 0];
    (this.beast ? beastPose : humanPose)(this, this.want);
    if (this.look) {
      const d = turnGap(this.turn, Math.atan2(this.look.x - this.pos.x, this.look.z - this.pos.z)), ok = abs(d) < 1.9;
      this.lookY = damp(this.lookY, ok ? max(-1, min(1, d)) : 0, 6, dt);
      const dist = Math.hypot(this.look.x - this.pos.x, this.look.z - this.pos.z);
      this.lookX = damp(this.lookX, ok ? max(-.5, min(.5, -Math.atan2((this.look.y || 0) - this.headY(), dist))) : 0, 6, dt);
    } else { this.lookY = damp(this.lookY, 0, 6, dt); this.lookX = damp(this.lookX, 0, 6, dt); }
    this.rot("head", this.lookX, this.lookY * .72, 0); this.rot(this.beast ? "neck" : "chest", 0, this.lookY * .22, 0);
    // tail / scarf trail behind a turn and speed
    this.sway = damp(this.sway, turnGap(this.turn, this.yaw) * 1.2, 8, dt);
    for (const [name, b] of Object.entries(this.bones)) {
      const w = this.want[name], p = this.pose[name];
      for (let i = 0; i < 3; i++) p[i] = damp(p[i], w ? w[i] : 0, this.quick, dt);
      E.set(p[0], p[1], p[2], "YXZ"); Q.setFromEuler(E);
      b.o.quaternion.copy(b.rest).multiply(b.wi).multiply(Q).multiply(b.w);
    }
    for (let i = 0; i < 3; i++) this.hop[i] = damp(this.hop[i], this.hopWant[i], this.quick, dt);
    const root = this.bones.root; root.o.position.copy(root.pos).add(V.set(...this.hop).applyQuaternion(root.pwi));
    // squash and stretch: a soft bounce in every step
    const glad = this.anim === "happy" || this.anim === "cheer", sq = this.stone ? .006 * sin(this.t * 1.6) : this.speed > .15 ? .034 * sin(this.phase * 2 + .5) * min(1, this.speed / 2.4) : glad ? .055 * sin(this.at * 14 - 1) : .010 * sin(this.t * 2.3);
    this.squash = damp(this.squash || 0, sq, 22, dt); this.lift.scale.set(this.scale * (1 - this.squash * .6), this.scale * (1 + this.squash), this.scale * (1 - this.squash * .6));
    // blink
    this.blink -= dt; if (this.blink < -.13) this.blink = 1.6 + Math.random() * 3.4;
    const eye = this.bones.eyes, lid = this.shut ? .12 : this.blink < 0 ? .12 : this.squint || 1; eye.o.scale.setComponent(eye.axis, damp(eye.o.scale.getComponent(eye.axis), lid, 40, dt));
    this.turn += turnGap(this.turn, this.yaw) * (1 - Math.exp(-(this.spin || 11) * dt));
    this.root.rotation.y = this.turn;
    if (world && !this.air) this.pos.y = damp(this.pos.y, world.ground(this.pos.x, this.pos.z), 22, dt);
    this.body.x = this.pos.x; this.body.z = this.pos.z;
  }
  headY() { return this.pos.y + (this.tall || (this.beast ? .45 * this.scale : 1.1)); }
}

// Signs: +x turns the top of a part forward (so a hanging arm or leg swings back); left arm +z lifts it outward.
function humanPose(a) {
  const { t, at } = a, s = a.speed, R = (n, x, y, z) => a.rot(n, x, y, z), breath = sin(t * 1.9);
  R("arm.L", 0, 0, -.18); R("arm.R", 0, 0, .18); R("fore.L", -.12); R("fore.R", -.12);
  R("chest", breath * .014); R("arm.L", 0, 0, breath * .012); R("arm.R", 0, 0, -breath * .012); a.hopWant[1] += breath * .003;
  const flow = min(1, s / 4), wave = sin(t * (2 + flow * 7));
  R("scarf1", .10 + flow * .55 + wave * .05, a.sway * .5, 0); R("scarf2", .06 + flow * .35 + sin(t * (2 + flow * 7) - .9) * (.07 + flow * .12), a.sway * .3, sin(t * 1.7) * .05); R("scarf3", sin(t * (2 + flow * 7) - 1.8) * (.10 + flow * .18), 0, sin(t * 1.4) * .08);
  if (s > .15) {
    const p = a.phase, run = max(0, min(1, (s - 2.2) / 2.2)), A = .42 * min(1, s / 1.4) + .42 * run, leg = q => -A * sin(q) - .06 * run, knee = q => .10 + (.55 + .75 * run) * max(0, cos(q - .25));
    R("leg.L", leg(p)); R("leg.R", leg(p + PI)); R("shin.L", knee(p)); R("shin.R", knee(p + PI));
    R("foot.L", -.18 * cos(p)); R("foot.R", .18 * cos(p));
    if (a.anim === "idle" || a.anim === "talk") { R("arm.L", A * .95 * sin(p), 0, -.02); R("arm.R", -A * .95 * sin(p), 0, .02); R("fore.L", -.25 - run * .85 - .2 * max(0, -sin(p))); R("fore.R", -.25 - run * .85 - .2 * max(0, sin(p))); }
    R("hips", 0, .12 * sin(p), .055 * sin(p)); R("chest", .06 + .14 * run, -.18 * sin(p), -.03 * sin(p)); R("head", -.05 - .10 * run, .08 * sin(p), .045 * sin(p));
    a.hopWant[1] += (.018 + .03 * run) * (abs(cos(p)) - .5) * 1.6; return;
  }
  R("spine", 0, 0, sin(t * .7) * .012); R("hips", 0, sin(t * .5) * .03); R("head", sin(t * .8) * .02, sin(t * .37) * .10, 0);
  switch (a.anim) {
    case "talk": { const k = sin(at * 3.1), j = sin(at * 2.2 + 1);
      R("head", .04 * sin(at * 6.2), 0, .05 * j); R("arm.R", -.55 - .18 * k, -.2, -.15); R("fore.R", -1.05 - .3 * j); R("hand.R", .2 * k); R("chest", .02, .05 * j); R("arm.L", -.12 * max(0, k)); R("fore.L", -.35 * max(0, k)); break; }
    case "staff": R("arm.R", -.28, 0, .02); R("fore.R", -.20); if (a.talking) { R("head", .05 * sin(at * 5.5), 0, .04 * sin(at * 2)); R("arm.L", -.5 - .15 * sin(at * 2.6), 0, .1); R("fore.L", -.95 + .25 * sin(at * 3.3)); } break;
    case "wave": R("arm.R", -.2, 0, -2.25); R("fore.R", 0, 0, -.35 + .5 * sin(at * 9)); R("head", 0, 0, -.08); break;
    case "point": R("arm.R", -1.42, .1, 0); R("fore.R", .08); R("chest", .06, .22); R("leg.L", -.22); R("leg.R", .2); R("shin.L", .2); R("head", -.02); break;
    case "command": R("arm.R", -1.35 - .1 * sin(at * 2), -.15, 0); R("fore.R", -.05); R("leg.L", -.25); R("leg.R", .28); R("shin.L", .28); R("chest", .10, .28); R("arm.L", .25); R("fore.L", -.9); a.hopWant[1] -= .02; break;
    case "ready": { const b = sin(t * 3); R("leg.L", -.22, 0, .10); R("leg.R", .2, 0, -.10); R("shin.L", .32); R("shin.R", .2); R("chest", .10, .18); R("arm.L", -.35, 0, .12); R("arm.R", .10, 0, -.12); R("fore.L", -.95 + b * .03); R("fore.R", -.95 - b * .03); a.hopWant[1] -= .03 + b * .006; break; }
    case "hold": R("arm.L", -.72, -.25, 0); R("fore.L", -1.05); R("arm.R", -.72, .25, 0); R("fore.R", -1.05); R("head", .32); break;
    case "raise": R("arm.R", -2.65, 0, -.1); R("fore.R", -.1); R("head", -.28); R("chest", -.08); R("arm.L", .1, 0, .15); break;
    case "kneel": R("leg.L", -1.35); R("shin.L", 1.45); R("leg.R", .15); R("shin.R", 1.5); R("foot.R", .5); R("spine", .22); R("head", .18); R("arm.R", -.75); R("fore.R", -.35); R("arm.L", -.35); R("fore.L", -.6); a.hopWant[1] -= .20; break;
    case "pet": R("leg.L", -1.35); R("shin.L", 1.45); R("leg.R", .15); R("shin.R", 1.5); R("foot.R", .5); R("spine", .12); R("head", .10, 0, .10 + .04 * sin(at * 5)); R("arm.R", -1.05 + .14 * sin(at * 7), -.25, 0); R("fore.R", -.25 + .18 * sin(at * 7 + 1)); R("arm.L", -.35); R("fore.L", -.6); a.hopWant[1] -= .17; break;
    case "hurt": R("chest", -.25); R("head", .25); R("arm.L", -.5, 0, .5); R("arm.R", -.5, 0, -.5); R("leg.L", -.2); break;
    case "shield": R("arm.L", -1.5, 0, .1); R("fore.L", -1.2); R("arm.R", -1.4, 0, -.1); R("fore.R", -1.2); R("head", .25, .2); R("spine", .2); a.hopWant[1] -= .04; break;
    case "fear": R("arm.L", -1.0); R("fore.L", -1.5); R("arm.R", -1.0); R("fore.R", -1.5); R("chest", -.10); R("head", -.18, .1 * sin(at * 14)); R("spine", 0, 0, .015 * sin(at * 30)); break;
    case "cheer": R("arm.L", -2.6 + .2 * sin(at * 9), 0, .2); R("arm.R", -2.6 - .2 * sin(at * 9), 0, -.2); R("head", -.2); a.hopWant[1] += max(0, sin(at * 8)) * .08; break;
    case "work": R("arm.L", -.7); R("arm.R", -.75 + .15 * sin(t * 2.2)); R("fore.L", -.8); R("fore.R", -.9 + .3 * sin(t * 2.2)); R("head", .28); R("spine", .06); break;
  }
}

function beastPose(a) {
  const { t, at } = a, s = a.speed / a.scale, cat = a.cat, big = !cat, R = (n, x, y, z) => a.rot(n, x, y, z);
  const breath = sin(t * (big ? 1.6 : 2.4));
  R("chest", breath * .016); R("neck", -breath * .012); a.hopWant[1] += breath * .003;
  const tail = cat ? 1 : .55;
  for (let i = 1; i <= 4; i++) R("tail" + i, sin(t * 1.5 - i * .7) * .05 * tail, sin(t * 1.9 - i * .75) * .16 * tail + a.sway * .25, 0);
  if (sin(t * .83) > .965) R("earL", 0, 0, .35 * sin(t * 40)); if (sin(t * .61 + 2) > .965) R("earR", 0, 0, .35 * sin(t * 37));
  const L = (n, k, k2) => { R(n, k); R(n.replace(".", "2."), k2); };
  if (s > .12) {
    const p = a.phase, run = max(0, min(1, (s - 2.4) / 2.5)), A = .40 * min(1, s) + .38 * run;
    const step = (n, q, f) => L(n, -A * sin(q), f * (.10 + (.55 + .35 * run) * max(0, cos(q - .3))));
    const g = run * .9;     // trot -> gallop
    step("fore.L", p, 1); step("hind.R", p + g * .7, -.8); step("fore.R", p + PI - g * 2.2, 1); step("hind.L", p + PI - g * 1.5, -.8);
    R("body", run * .10 * sin(p + .5)); R("chest", -run * .14 * sin(p + .5), .05 * sin(p)); R("neck", .05 + run * .12); R("head", -.05 - run * .10 + .04 * sin(p * 2));
    a.hopWant[1] += (.012 + .05 * run) * (.5 + .5 * sin(p * (run > .5 ? 1 : 2))) * a.scale ** .3;
    if (run > .2) { R("tail1", .5 * run); R("earL", -.4 * run); R("earR", -.4 * run); }
    return;
  }
  R("head", sin(t * .9) * .03, sin(t * .43) * .14, sin(t * .31) * .05);
  // the stone elephant: heavy, slow, and it has a trunk
  if (a.stone) {
    for (let i = 1; i <= 4; i++) R("trunk" + i, sin(t * .9 - i * .6) * .05, sin(t * .6 - i * .5) * .05, 0);
    R("earL", 0, .12 * sin(t * .8), 0); R("earR", 0, -.12 * sin(t * .8), 0);
    const curl = k => { R("trunk1", -.55 * k); R("trunk2", -.45 * k); R("trunk3", -.55 * k); R("trunk4", -.6 * k); };
    switch (a.anim) {
      case "ready": R("neck", .10); R("head", .10); R("body", 0, 0, .025 * sin(t * 1.7)); curl(.25); break;
      case "crouch": R("neck", .22); R("head", .20); R("body", .05); a.hopWant[1] -= .05; curl(.5); break;
      case "bite": R("head", .10, .75 * sin(min(PI, at * 7))); R("neck", 0, .35 * sin(min(PI, at * 7))); R("trunk1", -.7); R("trunk2", 0, .7 * sin(min(PI, at * 7))); R("chest", .05, .12); break;      // swings the trunk
      case "leap": case "roar": R("body", -.42); a.hopWant[1] += .18; L("fore.L", -.75, .9); L("fore.R", -.6, .8); L("hind.L", .42, -.1); L("hind.R", .42, -.1); R("neck", -.2); R("head", -.25); curl(a.anim === "roar" ? 1.5 : .9); R("earL", 0, -.6, 0); R("earR", 0, .6, 0); break;
      case "strike": R("body", .10); R("neck", .15); R("head", .15); L("fore.L", -.12, .1); L("fore.R", -.12, .1); a.hopWant[1] -= .06; break;
      case "charge": R("body", 0, 0, .012 * sin(t * 50)); R("head", -.15); R("neck", -.1); curl(1.2); R("earL", 0, -.5, 0); R("earR", 0, .5, 0); L("fore.R", -.25 + .25 * sin(t * 5), .5); break;
      case "hurt": R("head", .1, .3 * sin(at * 16)); R("body", .04, 0, .04); break;
      case "bow": R("body", .16); R("chest", .10); L("fore.L", -.75, 1.45); L("fore.R", -.75, 1.45); a.hopWant[1] -= .26; R("neck", .28); R("head", .12); R("trunk1", .3); break;
    }
    return;
  }
  const sit = () => { R("body", -.62); R("chest", .10); L("hind.L", -.95, 1.35); L("hind.R", -.95, 1.35); L("fore.L", .50, 0); L("fore.R", .50, 0); R("neck", .25); R("head", .28); R("tail1", .85); a.hopWant[1] -= .055; };
  const down = k => { a.hopWant[1] -= .055 * k * (big ? 3.2 : 1); L("fore.L", -.62 * k, .95 * k); L("fore.R", -.62 * k, .95 * k); L("hind.L", -.55 * k, .95 * k); L("hind.R", -.55 * k, .95 * k); };
  switch (a.anim) {
    case "sit": sit(); break;
    case "ready": down(.45); R("head", -.08); R("neck", .10); R("tail1", -.2 + .1 * sin(t * 4)); break;
    case "crouch": down(1); R("chest", .10); R("neck", .15); R("head", -.2); R("earL", -.5); R("earR", -.5); R("tail2", 0, .5 * sin(t * 11)); break;
    case "leap": R("body", -.28); L("fore.L", -1.25, .15); L("fore.R", -1.15, .15); L("hind.L", .95, .2); L("hind.R", .85, .2); R("head", .18); R("jaw", .45); R("tail1", .55); break;
    case "strike": R("body", .20); R("chest", .10, .35); L("fore.R", -1.25, -.2); L("fore.L", -.35, .2); R("head", .22, .2); R("jaw", .55); break;
    case "bite": R("neck", .42); R("head", -.1); R("jaw", .62 * abs(sin(at * 9))); R("chest", .14); L("fore.L", -.35, .1); L("fore.R", .25, .2); break;
    case "charge": down(.7); R("head", -.32); R("neck", .12); R("body", .015 * sin(t * 60)); R("tail1", -.5); R("tail2", -.3); break;
    case "cast": R("body", -.20); R("chest", -.12); R("neck", -.25); R("head", -.32); R("jaw", .3); L("fore.L", .22, 0); L("fore.R", -.3, .5); R("tail1", -.6); R("tail2", -.4); break;
    case "roar": R("neck", -.35); R("head", -.42, .05 * sin(at * 40)); R("jaw", .85); R("chest", -.10); L("fore.L", -.2, .1); L("fore.R", -.2, .1); L("hind.L", .15, .1); L("hind.R", .15, .1); break;
    case "guard": down(.9); R("body", 0, .35); R("neck", .25); R("head", .12, -.25); R("tail1", -.5); R("tail2", -.5); R("earL", -.6); R("earR", -.6); break;
    case "hurt": R("body", .10, 0, .10); R("neck", -.3); R("head", .3, .5 * sin(at * 20)); down(.5); break;
    case "limp": down(.55); R("neck", .38); R("head", .20); R("tail1", .7); R("earL", -.7); R("earR", -.7); break;
    case "down": R("root", 0, 0, 1.35); R("neck", .35); R("head", .2); L("fore.L", -.3, .3); L("hind.L", .2, .2); a.hopWant[1] -= (big ? -.18 : -.05); break;
    case "happy": R("head", 0, 0, .22 * sin(at * 5)); R("tail1", -.3, .5 * sin(at * 9)); R("tail2", 0, .5 * sin(at * 9 - 1)); a.hopWant[1] += max(0, sin(at * 7)) * .07; break;
  }
}
