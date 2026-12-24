// Trận theo lượt của bản 3D. Luật và chỉ số ở đây là thiết kế mới, đơn giản (TRIAL); KHÔNG dùng công thức đã giải mã của VQSV5/VQSV6.
import { THREE } from "./engine.js";
const V = (x, y, z) => new THREE.Vector3(x, y, z), VOLTS = 4;

export const CAT = { hp: 70, claw: 11, bolt: 26, white: 46 };
export const FOES = {
  dummy: { name: "Bia gỗ", hp: 42, passive: true, height: 1.0 },
  wolf: { name: "Dã Lang Bão Tố", hp: 88, bite: 10, heavy: 25, height: 1.0, song: "battle", heavyName: "Bão Tố Xung Kích" },
  // held, not beaten: six of its turns and the possession breaks (MQ007)
  golem: { name: "Cuồng Nham Cự Tượng", hp: 320, bite: 13, heavy: 32, height: 2.1, song: "golem", heavyName: "Địa Chấn", survive: 6 },
  boss: { name: "Hắc Vân Khuyển", hp: 170, bite: 12, heavy: 30, height: 1.9, song: "boss", heavyName: "Hắc Vân Áp Đỉnh", awaken: .55 },
};
// Damage taken by a hit: shared with the test.
export function hitValue(base, timing, guard) { return Math.max(1, Math.round(base * (timing === 2 ? 1.35 : timing === 1 ? 1.1 : 1) * (guard ? .4 : 1))); }
export function blockValue(base, timing, guard) { return Math.max(1, Math.round(base * (timing === 2 ? .55 : timing === 1 ? .8 : 1) * (guard ? .4 : 1))); }
export function ringGrade(error) { const e = Math.abs(error); return e < .055 ? 2 : e < .13 ? 1 : 0; }     // seconds from the perfect moment

export class Battle {
  constructor(game, key, foe, { potions = 0, orb = null } = {}) {
    Object.assign(this, { g: game, key, foe, spec: FOES[key], orb, potions });
    this.hp = CAT.hp; this.volts = 1; this.fhp = this.spec.hp; this.guard = false; this.stun = false; this.tele = false; this.turn = 0; this.white = false; this.over = false; this.held = 0; this.stone = key === "golem"; this.big = key === "boss" || this.stone;
  }
  get cat() { return this.g.cat; }
  draw() { this.g.ui.cat(this.hp, CAT.hp, this.volts); this.g.ui.foe(this.spec.name, this.fhp, this.spec.hp, [this.spec.survive ? `Cầm cự: còn ${this.spec.survive - this.held} lượt.` : "", this.stun ? "Đang tê liệt" : this.tele ? `Sắp tung ${this.spec.heavyName}: hãy Thủ Thế!` : ""].filter(Boolean).join(" ")); }
  mid(a, k = .6) { return a.pos.clone().add(V(0, (a === this.foe ? this.spec.height : .5) * k + (a === this.foe && this.key === "boss" ? .3 : 0), 0)); }

  async run() {
    const { g, foe, cat } = this, k = g.kael, ui = g.ui;
    // the line of battle: foe -> cat, Kael behind and to the side
    const d = V(k.pos.x - foe.pos.x, 0, k.pos.z - foe.pos.z); if (d.length() < .2) d.set(0, 0, 1); d.normalize(); const side = V(d.z, 0, -d.x);
    const gap = this.stone ? 5.6 : this.key === "boss" ? 4.6 : this.key === "wolf" ? 3.7 : 2.3;
    this.open(d, side, gap);
    this.d = d; this.side = side; this.home = foe.pos.clone().addScaledVector(d, gap); this.fhome = foe.pos.clone();
    const spot = foe.pos.clone().addScaledVector(d, gap + 1.7).addScaledVector(side, 1.15);
    foe.yaw !== undefined && !this.spec.passive && foe.face(this.home.x, this.home.z);
    await Promise.all([g.walk(cat, this.home.x, this.home.z, 4.6), g.walk(k, spot.x, spot.z, 3.6)]);
    cat.face(foe.pos.x, foe.pos.z); k.face(foe.pos.x, foe.pos.z); cat.play("ready"); k.play("ready"); cat.look = this.mid(foe); k.look = this.mid(foe);
    ui.fight(true); this.draw(); if (this.spec.song) g.sound.play(this.spec.song);
    this.wide();
    let result;
    while (!result) { result = await this.round(); }
    ui.fight(false); cat.look = k.look = null; g.view = null;
    return result;
  }
  // Turn the line of battle to the freest direction near Kael's, so no house or lamp stands between the camera and the fight.
  open(d, side, gap) {
    const { g, foe } = this, a0 = Math.atan2(d.x, d.z), from = foe.pos.clone().add(V(0, .9, 0)); let best = null;
    for (let i = 0; i < 16; i++) for (const s of [1, -1]) {
      const off = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI / 8, a = a0 + off, q = V(Math.sin(a), 0, Math.cos(a)), w = V(q.z, 0, -q.x).multiplyScalar(s); let score = -Math.abs(off) * .7 + (this.spec.passive ? 2.4 * Math.cos(a - foe.turn) : 0);
      const cam = q.clone().multiplyScalar(gap + 4.2).addScaledVector(w, -2.2).add(V(0, .9, 0)), n = cam.length(); score += Math.min(g.world.clear(from, cam.clone().normalize(), n), n) * 1.6;
      for (const [u, v] of [[gap, 0], [gap + 1.7, 1.15], [gap * .5, 0], [gap + 1.2, -1.2]]) if (g.world.blocked(foe.pos.x + q.x * u + w.x * v, foe.pos.z + q.z * u + w.z * v)) score -= 6;
      if (!best || score > best.score) best = { score, q, w };
    }
    d.copy(best.q); side.copy(best.w);
  }
  wide() {      // over Kael's shoulder, slowly breathing
    const { g, d, side, big } = this, t0 = g.time, a = this.home.clone().lerp(this.fhome, .45);
    const back = big ? 5.4 : 4.3, tall = innerHeight > innerWidth ? 1.5 : 1;
    g.view = () => { const s = Math.sin((g.time - t0) * .35) * .5; return { pos: a.clone().addScaledVector(d, back * tall + .6).addScaledVector(side, -1.9 + s).add(V(0, big ? 2.25 : 1.9, 0)), look: a.clone().add(V(0, big ? 1.35 : .75, 0)), fov: 46, k: 3.2 }; };
  }
  close(target, dist = 2.5, high = 1.1, off = 1) { const p = target.clone().addScaledVector(this.d, dist).addScaledVector(this.side, -off * 1.4).add(V(0, high, 0)); this.g.view = () => ({ pos: p, look: target, fov: 42, k: 6 }); }

  async round() {
    const { g } = this, ui = g.ui; this.turn++; this.guard = false; this.draw();
    if (this.key === "boss" && !this.white && (this.fhp <= this.spec.hp * this.spec.awaken || this.hp <= CAT.hp * .3)) await this.awaken();
    const first = this.key === "dummy" && this.turn === 1, can = this.volts >= 2;
    ui.say(this.spec.survive && this.turn === 1 ? "Đừng cố hạ nó. Hãy trụ vững đủ 6 lượt!" : first ? "Chọn Vồ Nhanh để Lôi Miêu tích điện." : this.key === "dummy" && can ? "Đủ 2 tia điện rồi! Thử Điện Kích đi." : "Kael ra lệnh gì cho Lôi Miêu?");
    const list = [
      { id: "claw", name: "Vồ Nhanh", cost: "+1 điện", text: "Lao tới cào một đòn" },
      { id: "bolt", name: "Điện Kích", cost: "2 điện", text: "Sét đánh mạnh, canh chuẩn thì tê liệt", off: !can },
      { id: "guard", name: "Thủ Thế", cost: "+1 điện", text: "Giảm 60% đòn kế, hồi 6 máu" },
    ];
    if (this.potions !== null && g.hasTonic) list.push({ id: "tonic", name: "Thuốc Dạ Quang", cost: `còn ${this.potions}`, text: "Hồi 35 máu", off: !this.potions || this.hp >= CAT.hp });
    if (this.white) list.unshift({ id: "white", name: "Lôi Kích Trắng", cost: "3 điện", text: "Dòng máu cổ thức tỉnh: phá vỡ Ma Khống Cầu", white: true, off: this.volts < 3 });
    const id = await ui.choose(list); g.kael.play("command");
    await this[`do${id[0].toUpperCase()}${id.slice(1)}`]();
    this.draw(); g.kael.play("ready"); this.cat.play("ready");
    if (this.fhp <= 0) return "win";
    await g.wait(.35);
    if (this.spec.passive) { this.wide(); return; }
    await this.enemy(); this.held++; this.draw(); this.wide();
    if (this.hp <= 0) { if (this.key === "boss" && !this.white) { this.hp = 1; this.draw(); return; } return "lose"; }
    if (this.spec.survive && this.held >= this.spec.survive) return "win";
  }

  // Shrinking ring; the perfect moment is `lead` seconds after the call.
  async ring(target, lead, label, block) {
    const { g } = this, ui = g.ui; let t = 0, hit = null; g.tap = () => { hit ??= t; };
    await g.each(dt => { t += dt; const k = Math.max(.12, 1.35 - (1.35 - .60) * t / lead); ui.ringAt(typeof target === "function" ? target() : target, g.camera, k, label, block); return hit != null || t > lead + .16; });
    g.tap = null; ui.ringOff();
    const q = hit == null ? 0 : ringGrade(hit - lead); if (hit != null && t < lead) await g.wait(lead - t);
    if (q === 2) g.sound.sfx("perfect");
    return q;
  }
  hurt(who, n, q, white) {
    const { g } = this, at = this.mid(who, 1.15);
    if (who === this.foe) this.fhp = Math.max(0, this.fhp - n); else this.hp = Math.max(0, this.hp - n);
    g.ui.float(at, g.camera, String(n), who === this.foe ? (q === 2 ? "crit" : "") : "bad");
    if (q === 2) g.ui.float(at.clone().add(V(0, .35, 0)), g.camera, who === this.foe ? "Chuẩn!" : "Đỡ đẹp!", "word");
    if (who.play) who.play("hurt", 26); else this.wobble();
    who.tint?.(white ? "#ffffff" : who === this.foe ? "#ffd2a0" : "#ff5a4a", .9); setTimeout(() => who.tint?.("#000", 0), 130);
    this.draw();
  }
  wobble() { const f = this.foe, t0 = this.g.time; this.g.each(() => { const t = this.g.time - t0; f.root.rotation.x = Math.sin(t * 15) * .32 * Math.exp(-t * 3.2) * (Math.cos(f.turn) || 1); return t > 1.6; }); }
  async jump(a, to, dur, high, pose) {
    const { g } = this, from = a.pos.clone(); a.air = true; a.play(pose || "leap", 22); let t = 0;
    await g.each(dt => { t += dt; const k = Math.min(1, t / dur); a.pos.lerpVectors(from, to, k); a.pos.y = from.y + (to.y - from.y) * k + Math.sin(Math.PI * k) * high; return k >= 1; });
    a.air = false;
  }
  near(d) { const p = this.fhome.clone().addScaledVector(this.d, d); p.y = this.g.world.ground(p.x, p.z); return p; }

  async doClaw() {
    const { g, cat, foe } = this; g.ui.say("Lôi Miêu, Vồ Nhanh!"); cat.play("crouch"); g.sound.sfx("mew");
    this.close(this.fhome.clone().lerp(this.home, .4).add(V(0, this.big ? 1.45 : .7, 0)), this.big ? 5.6 : 3.1, 1.0, 1.1);
    const reach = this.near(this.stone ? 2.5 : this.key === "boss" ? 1.55 : this.key === "wolf" ? .95 : .62), ring = this.ring(() => this.mid(foe, .7), .62, "Bấm khi hai vòng khớp nhau");
    await g.wait(.30); g.sound.sfx("swing"); const go = this.jump(cat, reach, .34, .75);
    const q = await ring; await go; cat.play("strike", 26);
    g.fx.claw(this.mid(foe, .75).addScaledVector(this.d, .35), Math.atan2(this.d.x, this.d.z), "#dff6ff", this.big ? 1.5 : .9); g.fx.burst(this.mid(foe), "#ffe2b0", 16, 3.4, .16); g.sound.sfx("hit"); g.fx.shake(.12);
    this.hurt(foe, hitValue(CAT.claw, q), q); this.volts = Math.min(VOLTS, this.volts + 1);
    await g.wait(.34); await this.jump(cat, this.home, .36, .55); cat.face(foe.pos.x, foe.pos.z);
  }
  async doBolt() {
    const { g, cat, foe } = this; g.ui.say("Điện Kích!"); cat.play("cast"); g.sound.sfx("charge"); this.volts -= 2; this.draw();
    this.close(this.home.clone().lerp(this.fhome, .4).add(V(0, .8, 0)), 3.6, 1.1, 1.2);
    const tip = () => cat.head(.35); let on = true; g.each(() => { g.fx.gather(tip(), "#7fdcff", 1.0, 2); return !on; });
    const q = await this.ring(() => this.mid(foe, .7), .85, "Bấm khi hai vòng khớp nhau"); on = false;
    const to = this.mid(foe); g.fx.bolt(tip(), to, { width: .11 }); g.fx.sky(to, "#a8ecff", .13); g.fx.burst(to, "#8fe8ff", 34, 5, .22); g.fx.ring(foe.pos.clone().add(V(0, .08, 0)), "#7fdcff", 2.6); g.ui.flash("#c9f3ff", .4, g.calm); g.sound.sfx("zap"); g.sound.sfx("thunder", .5); g.fx.shake(.3);
    this.hurt(foe, hitValue(CAT.bolt, q), q);
    if (q === 2 && !this.spec.passive) { this.stun = true; this.tele = false; g.ui.float(this.mid(foe, 1.5), g.camera, "Tê liệt", "word"); }
    await g.wait(.75);
  }
  async doTonic() {
    const { g, cat } = this; g.ui.say("Kael đút thuốc cho Lôi Miêu."); this.potions--; this.close(this.home.clone().add(V(0, .5, 0)), 2.1, .8); cat.play("happy"); g.sound.sfx("heal");
    for (let i = 0; i < 24; i++) g.fx.spark(cat.pos.x + Math.random() - .5, cat.pos.y + .1, cat.pos.z + Math.random() - .5, 0, 1 + Math.random(), 0, "#7fffc8", .2, .9, { drag: .4 });
    const n = Math.min(35, CAT.hp - this.hp); this.hp += n; g.ui.float(this.mid(cat, 1.6), g.camera, `+${n}`, "good"); this.draw(); await g.wait(1.0);
  }

  async enemy() {
    const { g, foe, cat, spec } = this, ui = g.ui, boss = this.big, red = this.key === "boss";
    if (this.stun) { ui.say(`${spec.name} tê liệt, không cử động được!`); this.close(this.fhome.clone().add(V(0, spec.height * .6, 0)), boss ? 4.4 : 2.9, 1); foe.play("hurt"); for (let i = 0; i < 5; i++) { g.fx.burst(this.mid(foe), "#8fe8ff", 8, 2, .14); g.sound.sfx("zap", .3); await g.wait(.17); } this.stun = false; foe.play("ready"); await g.wait(.2); return; }
    const heavy = this.tele; if (!heavy && this.turn % 3 === 2) {
      this.tele = true; ui.say(`${spec.name} đang tụ khí…`); this.draw(); this.close(this.fhome.clone().add(V(0, spec.height * .7, 0)), boss ? 4.8 : 3, 1); foe.play("charge"); g.sound.sfx(this.stone ? "grind" : "growl"); g.sound.sfx("charge", .7);
      let t = 0; await g.each(dt => { t += dt; g.fx.gather(this.mid(foe), red ? "#ff3a4a" : this.stone ? "#ffb060" : "#a8f0ff", boss ? 2.4 : 1.4, 3); return t > 1.15; }); return;
    }
    this.tele = false; foe.play("crouch"); ui.say(heavy ? `${spec.name} tung ${spec.heavyName}!` : `${spec.name} lao tới!`);
    this.close(this.home.clone().lerp(this.fhome, .35).add(V(0, boss ? 1.3 : .8, 0)), boss ? 5.4 : 3.4, 1.1, -1.1); g.sound.sfx(this.stone ? (heavy ? "trumpet" : "grind") : heavy ? "roar" : "growl"); if (this.guard) cat.play("guard");
    const lead = heavy ? .95 : .72, ring = this.ring(() => this.mid(cat, 1), lead, "Bấm đúng lúc để đỡ", true); await g.wait(lead - .36);
    const hit = this.home.clone().addScaledVector(this.d, this.stone ? -2.75 : boss ? -1.45 : -.85); g.sound.sfx("swing"); const go = this.jump(foe, hit, .36, this.stone ? (heavy ? .55 : .08) : heavy ? (boss ? 2.0 : 1.3) : .5, this.stone && !heavy ? "bite" : null);
    const q = await ring; await go; foe.play(heavy ? "strike" : "bite", 26); if (this.stone) { g.sound.sfx("stone"); g.fx.dust(foe.pos.clone().addScaledVector(this.d, .9), heavy ? 40 : 10); }
    const n = blockValue(heavy ? spec.heavy : spec.bite, q, this.guard); g.fx.burst(this.mid(cat), red ? "#ff4a5a" : "#ffd6a0", heavy ? 34 : 14, heavy ? 5 : 3, .2); g.sound.sfx(heavy ? "heavy" : "hit"); g.fx.shake(heavy ? .5 : .18);
    if (heavy) { g.fx.ring(this.home.clone().add(V(0, .08, 0)), red ? "#ff2f4a" : this.stone ? "#ffb060" : "#a8f0ff", boss ? 4.2 : 3); g.fx.dust(this.home, 14); }
    if (this.guard) g.fx.dome(cat.pos.clone().add(V(0, .4, 0)));
    this.hurt(cat, n, q); if (this.guard) cat.play("guard"); else g.sound.sfx("hurt");
    await g.wait(.45); await this.jump(foe, this.fhome, this.stone ? .7 : .42, this.stone ? .05 : .4, this.stone ? "ready" : null); foe.face(this.home.x, this.home.z); foe.play("ready"); await g.wait(.15);
  }

  // The story's turning point: Lôi Miêu throws itself in front of Kael and the old blood wakes.
  async awaken() {
    const { g, foe, cat } = this, k = g.kael, ui = g.ui; ui.fight(false); ui.bars(true); this.tele = false; this.stun = false;
    this.close(this.mid(foe, .9), 4.6, .8); foe.play("roar"); g.sound.sfx("roar"); g.fx.shake(.5); await g.wait(1.2);
    await g.tell("", "Hắc Vân Khuyển bỏ qua Lôi Miêu và lao thẳng về phía Kael!");
    k.play("shield"); const front = k.pos.clone().addScaledVector(this.d, -1.0); front.y = g.world.ground(front.x, front.z);
    this.close(k.pos.clone().add(V(0, .8, 0)), 2.6, .7, -1.4); const rush = this.jump(foe, k.pos.clone().addScaledVector(this.d, -2.5), .8, 1.6); await g.wait(.25); await this.jump(cat, front, .35, .5); await rush;
    g.fx.burst(this.mid(cat), "#ff4a5a", 40, 5, .24); g.sound.sfx("heavy"); g.sound.sfx("hurt"); g.fx.shake(.6); ui.flash("#ff5a4a", .4, g.calm); cat.play("down", 9); cat.shut = true; this.hp = 1;
    await this.jump(foe, this.fhome, .55, .8); foe.face(cat.pos.x, cat.pos.z); foe.play("ready"); k.play("kneel"); k.face(cat.pos.x, cat.pos.z); k.look = cat.pos; g.sound.hush(.12);
    const low = cat.pos.clone().add(V(0, .35, 0)); g.view = () => ({ pos: low.clone().addScaledVector(this.d, -1.5).addScaledVector(this.side, -1.5).add(V(0, .6, 0)), look: low.clone().add(V(0, .15, 0)), fov: 40, k: 3 });
    await g.tell("Kael", "Lôi Miêu! Sao em lại đỡ cho anh… Dậy đi, Lôi Miêu!");
    g.sound.sfx("bell"); let on = true; g.each(() => { const e = cat.pos.clone().add(V(0, .45, 0)); g.fx.gather(e, "#ffffff", 1.5, 2); return !on; }); cat.tint("#bfefff", .5);
    await g.tell("", "Vết sẹo trên tai phải của Lôi Miêu bỗng sáng rực. Dòng máu cổ đang thức tỉnh.");
    on = false; for (let i = 0; i < 3; i++) { g.fx.sky(cat.pos.clone(), "#ffffff", .22 + i * .08); g.sound.sfx("thunder"); ui.flash("#ffffff", .75, g.calm); g.fx.shake(.45); await g.wait(.28); }
    cat.shut = false; cat.play("roar", 10); cat.tint("#d6f6ff", .32); g.catGlow(true); g.fx.ring(cat.pos.clone().add(V(0, .1, 0)), "#e8fbff", 5, .9); g.sound.sfx("mew"); k.play("command"); k.look = this.mid(foe);
    this.hp = Math.round(CAT.hp * .75); this.white = true; this.volts = VOLTS; g.sound.hush(.5); await g.wait(1.1);
    await g.tell("", "Lôi Miêu học được Lôi Kích Trắng!");
    ui.bars(false); await this.jump(cat, this.home, .4, .5); cat.face(foe.pos.x, foe.pos.z); cat.play("ready"); ui.fight(true); this.draw(); this.wide(); await g.wait(.4);
  }
  async doGuard() { const { g, cat } = this; g.ui.say("Lôi Miêu, Thủ Thế!"); cat.play("guard"); g.sound.sfx("guard"); g.fx.dome(cat.pos.clone().add(V(0, .4, 0))); this.guard = true; this.volts = Math.min(VOLTS, this.volts + 1); const n = Math.min(6, CAT.hp - this.hp); this.hp += n; if (n) g.ui.float(this.mid(cat, 1.6), g.camera, `+${n}`, "good"); await g.wait(.7); }
  async doWhite() {
    const { g, cat, foe } = this; g.ui.say("LÔI KÍCH TRẮNG!"); this.volts -= 3; this.draw(); cat.play("cast"); g.sound.sfx("charge"); this.close(cat.pos.clone().add(V(0, .6, 0)), -2.1, .5, .9);
    let on = true; g.each(() => { g.fx.gather(cat.head(.4), "#ffffff", 1.8, 4); return !on; }); await g.wait(.8); this.close(this.mid(foe, .9), 5.2, 1.4, .8);
    const q = await this.ring(() => (this.orb ? this.orb.position : this.mid(foe)), .8, "Bấm khi hai vòng khớp nhau"); on = false; const to = this.orb ? this.orb.position.clone() : this.mid(foe);
    for (let i = 0; i < 4; i++) { g.fx.sky(to, "#ffffff", .30); if (i === 0) { g.ui.flash("#ffffff", .9, g.calm); g.fx.bolt(cat.head(.35), to, { color: "#ffffff", width: .2 }); } g.fx.burst(to, "#e8fbff", 26, 6.5, .26); g.sound.sfx("thunder"); g.fx.shake(.6); await g.wait(.13); }
    g.fx.ring(foe.pos.clone().add(V(0, .1, 0)), "#ffffff", 6, .8); this.hurt(foe, hitValue(CAT.white, q), q, true); if (this.orb) this.orb.userData.crack = (this.orb.userData.crack || 0) + 1; await g.wait(.9);
  }
}
