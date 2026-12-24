// Chương 1 bản 3D: theo MQ001–MQ004, MQ006, MQ008, MQ009 trong DANH_SACH_NHIEM_VU.md; lời thoại lấy từ prototype/quests.js,
// các câu nối thêm (trong đó có lời kẻ trùm áo choàng) là TRIAL.
import { THREE, halo } from "./engine.js";
import { Battle } from "./battle.js";

export const STEPS = [
  { id: "elden", title: "Một sớm ở Làng Sương Mù", goal: "Nói chuyện với Trưởng làng Elden", at: "elden" },
  { id: "dummy", title: "Tia Chớp Phế Phẩm", goal: "Cùng Lôi Miêu đánh bia gỗ", at: "dummy" },
  { id: "cellar", title: "Bí Mật Của Người Cha", goal: "Mở căn hầm cũ cạnh nhà Kael", at: "cellar" },
  { id: "mae", title: "Thảo Dược Hồi Phục", goal: "Gặp Dược sĩ Mae ở tiệm mái xanh ngọc", at: "mae" },
  { id: "herbs", title: "Thảo Dược Hồi Phục", goal: "Hái Cỏ Dạ Quang ở đồng cỏ bên kia cầu", at: "herb" },
  { id: "tonic", title: "Thảo Dược Hồi Phục", goal: "Mang cỏ về cho Dược sĩ Mae", at: "mae" },
  { id: "bran", title: "Tiếng Gầm Ngoài Biên Giới", goal: "Gặp Thợ săn Bran ngoài cổng đông", at: "bran" },
  { id: "wolf", title: "Tiếng Gầm Ngoài Biên Giới", goal: "Hạ Dã Lang Bão Tố đầu đàn ở bìa rừng", at: "wolf" },
  { id: "prints", title: "Bóng Đêm Thập Thò", goal: "Lần theo dấu chân tà khí dọc Suối Sấm, ngoài cổng nam", at: "print", count: 3 },
  { id: "report", title: "Bóng Đêm Thập Thò", goal: "Về báo Trưởng làng Elden", at: "elden" },
  { id: "rescue", title: "Đêm Trăng Huyết Thứ Bảy", goal: "Cứu dân làng khỏi lửa hắc ám", at: "victim", count: 3 },
  { id: "golem", title: "Cuồng Bạo Nham Cự Tượng", goal: "Ra cổng đông, cầm chân Nham Cự Tượng", at: "arena" },
  { id: "night", title: "Lôi Sét Trắng Thức Tỉnh", goal: "Quay lại giữa làng. Ma Khống Cầu ở đó!", at: "boss" },
  { id: "spirit", title: "Hạt Nhân Khởi Nguyên", goal: "Theo kim la bàn đến Điện Thờ Cổ", at: "shrine" },
  { id: "free", title: "Hết Chương 1", goal: "Làng đã yên. Cứ dạo chơi tuỳ thích.", at: null },
];
const VICTIMS = ["mae", "villager_a", "villager_b"];
const L = (who, ...lines) => lines.map(t => [who, t]);

export class Story {
  constructor(g) { this.g = g; this.i = 0; this.picked = new Set(); this.saved = new Set(); this.seen = 0; this.fires = []; this.rings = new Map(); }
  get step() { return STEPS[this.i]; }
  is(id) { return this.step.id === id; }
  past(id) { return this.i > STEPS.findIndex(s => s.id === id); }
  point(id) { const [x, y] = this.g.world.data.places[id]; return { x, z: -y }; }

  get red() { return this.is("rescue") || this.is("golem") || this.is("night"); }      // the Blood Moon is up
  home(n) { const p = this.point(n.id); n.place(p.x, p.z, this.g.world, n.home); n.play(n.base); return n; }
  refuge(n) { const i = ["mae", "villager_a", "villager_b"].indexOf(n.id), [x, z] = [[-1.5, -9.9], [3.6, -9.6], [-3.0, -9.0]][i]; n.place(x, z, this.g.world, Math.PI * .0).play("idle"); return n; }
  goal() {      // where the compass points
    const { g } = this, at = this.step.at; if (!at) return null;
    if (at === "herb") { let best = null, d0 = 1e9; g.herbs.forEach((h, i) => { if (this.picked.has(i)) return; const d = h.pos.distanceTo(g.kael.pos); if (d < d0) { d0 = d; best = h.pos; } }); return best; }
    if (at === "print") return g.prints[this.seen]?.pos || null;
    if (at === "victim") { let best = null, d0 = 1e9; for (const n of g.people) { const d = n.pos.distanceTo(g.kael.pos); if (VICTIMS.includes(n.id) && !this.saved.has(n.id) && d < d0) { d0 = d; best = n.pos; } } return best; }
    return this.point(at);
  }
  begin(i, picked = [], saved = [], seen = 0) {
    this.i = i; this.picked = new Set(picked); this.saved = new Set(saved); this.seen = seen; const { g } = this;
    g.hasCompass = this.past("cellar"); g.hasTonic = this.past("tonic");
    g.herbs.forEach((h, k) => { h.group.visible = !this.picked.has(k) && !this.past("herbs"); });
    if (this.past("cellar")) g.openDoors(1);
    g.wolf.show(!this.past("wolf")); g.boss.show(false); g.orb.visible = false; g.cloaked.show(false); this.showPrints(); this.golemMood(this.is("golem")); g.spirit.visible = this.is("spirit") || this.past("spirit");
    g.catGlow(this.past("night")); g.sound.play(this.song());
    if (this.red) { this.bloodOn(true); for (const n of g.people) if (VICTIMS.includes(n.id) && (this.saved.has(n.id) || !this.is("rescue"))) this.refuge(n); }
    this.show();
  }
  song() { return this.red ? "blood" : this.is("prints") ? "trail" : this.is("spirit") ? "hope" : "village"; }
  show() { const s = this.step, n = { herbs: `${this.picked.size}/5`, prints: `${this.seen}/3`, rescue: `${this.saved.size}/3` }[s.id]; this.g.ui.quest(s.title, n ? `${s.goal} (${n})` : s.goal); }
  showPrints() { this.g.prints.forEach((p, i) => { p.group.visible = this.is("prints") && i <= this.seen; }); }
  golemMood(mad) { const m = this.g.golem, q = this.point("arena"); m.mad = mad; m.squint = mad ? .66 : 0; if (mad) m.place(q.x, q.z, this.g.world, -Math.PI / 2 - .2); m.glow.color.set(mad ? "#ff5a3a" : "#8fd0ff").multiplyScalar(mad ? 1.5 : .75); if (m.anim !== "bow") m.play(mad ? "ready" : "idle"); }
  next(text) { this.i++; this.g.save(); this.show(); this.g.sound.sfx("quest"); if (text) this.g.ui.toast(text); }

  // What the action button offers here.
  offer() {
    const { g } = this, k = g.kael.pos, near = (p, r) => Math.hypot(p.x - k.x, p.z - k.z) < r;
    if (this.is("herbs")) for (let i = 0; i < g.herbs.length; i++) if (!this.picked.has(i) && near(g.herbs[i].pos, 1.35)) return { text: "Hái Cỏ Dạ Quang", run: () => this.pick(i) };
    if (this.is("prints") && this.seen < 3 && near(g.prints[this.seen].pos, 1.7)) return { text: "Xem dấu chân tà khí", run: () => this.print() };
    if (this.is("rescue")) for (const n of g.people) if (VICTIMS.includes(n.id) && !this.saved.has(n.id) && near(n.pos, 3.0)) return { text: `Cứu ${n.name}`, run: () => this.rescue(n) };
    if (this.is("dummy") && near(g.dummy.pos, 2.6)) return { text: "Đánh bia gỗ", run: () => this.train() };
    if (this.is("cellar") && near(this.point("cellar"), 2.3)) return { text: "Mở căn hầm cũ", run: () => this.cellar() };
    if (this.is("spirit") && near(this.point("shrine"), 3.4)) return { text: "Lắng nghe", run: () => this.spirit() };
    for (const n of g.people) if (n.root.visible && near(n.pos, 1.9)) return { text: `Nói chuyện với ${n.name}`, run: () => this.chat(n) };
    if (!this.is("golem") && near(g.golem.pos, 3.1)) return { text: "Chạm vào Nham Cự Tượng", run: () => g.talk(null, L("", ...(this.past("golem") ? ["Nham Cự Tượng cúi thấp đầu, vòi đá chạm nhẹ lên trán Lôi Miêu.", "Vết khắc trên mình nó sáng xanh trở lại."] : ["Con voi đá phủ rêu đứng gác cổng đông từ trước khi làng có tên.", "Dưới lòng bàn tay Kael, đá ấm như đang thở."]))) };
    if (near(this.point("board"), 1.7)) return { text: "Đọc bảng tin", run: () => g.talk(null, L("Bảng tin", "“Sương xuống thì thắp đèn, đóng cổng đông trước giờ Tuất.” Trưởng làng Elden.", "“Cần Cỏ Dạ Quang, đổi thuốc.” Tiệm Mae.")) };
    if (near(this.point("well"), 1.9)) return { text: "Nhìn xuống giếng", run: () => g.talk(null, L("", this.red ? "Mặt nước đỏ như máu. Không có ngôi sao nào trong đó." : this.is("prints") || this.is("report") ? "Mặt nước lặng, in một mảnh trăng tròn." : "Mặt nước lặng, in một khoảng trời xanh. Lôi Miêu thò đầu xuống ngó bóng mình.")) };
    if (!this.red && g.cat.anim === "sit" && near(g.cat.pos, 1.7)) return { text: "Vuốt ve Lôi Miêu", run: () => this.cuddle() };
    return null;
  }
  async cuddle() {      // no reward, just hearts (TRIAL)
    const { g } = this, k = g.kael, c = g.cat, d = c.pos.clone().sub(k.pos).setY(0); g.mode = "cut"; k.speed = c.speed = 0; if (d.length() < .1) d.set(0, 0, 1); d.normalize();
    const gap = .92 - c.pos.distanceTo(k.pos); if (gap > 0) g.world.slide(c.pos, d.x * gap, d.z * gap, .16, c.body); k.face(c.pos.x, c.pos.z);
    // watch from the side with more room; Lôi Miêu turns a little toward the camera
    const m = c.pos.clone().lerp(k.pos, .45).setY(c.pos.y + .5), side = [1, -1].map(s => new THREE.Vector3(d.z * s, .16, -d.x * s).normalize()), free = side.map(v => g.world.clear(m, v, 2.5)), v = side[free[0] >= free[1] ? 0 : 1], far = Math.min(2.5, Math.max(...free));
    c.yaw = Math.atan2(-d.x + v.x * 1.3, -d.z + v.z * 1.3); g.view = () => ({ pos: m.clone().addScaledVector(v, far), look: m.clone().setY(m.y + .10), fov: 42, k: 5 });
    k.play("pet", 8); await g.wait(.5); c.play("happy", 8); c.shut = true; g.sound.sfx("purr"); await g.wait(2.8); c.shut = false; g.rest = 0; g.free();
  }
  // Places that act by themselves when Kael walks in.
  watch() {
    const { g } = this, k = g.kael.pos;
    if (this.is("wolf") && Math.hypot(g.wolf.pos.x - k.x, g.wolf.pos.z - k.z) < 6.4) return this.hunt();
    if (this.is("golem") && Math.hypot(g.golem.pos.x - k.x, g.golem.pos.z - k.z) < 7.2) return this.golem();
    if (this.is("night") && Math.hypot(k.x, k.z) < 9.5) return this.boss();
    return null;
  }

  chat(n) {
    const { g } = this, id = n.id;
    if (id === "elden" && this.is("elden")) return this.opening(n);
    if (id === "mae" && this.is("mae")) return g.talk(n, [...L("Dược sĩ Mae", "Ta là Mae. Vết sẹo trên tai Lôi Miêu cần cỏ Tinh Linh mới lành được."), ...L("Kael", "Cháu tìm nó ở đâu ạ?"), ...L("Dược sĩ Mae", "Ra cổng nam, qua cầu. Hái giúp ta 5 ngọn Cỏ Dạ Quang, chúng phát sáng giữa đồng cỏ.")]).then(() => this.next());
    if (id === "mae" && this.is("tonic")) return g.talk(n, L("Dược sĩ Mae", "Đủ 5 ngọn rồi! Ta sắc thuốc ngay cho Lôi Miêu.", "Cháu cầm thêm 3 lọ Thuốc Dạ Quang. Khi đánh nhau mà Lôi Miêu đuối sức thì cho nó uống.", "Bran vừa sai người nhắn: ngoài cổng đông có tiếng gầm lạ. Cháu qua xem chú ấy cần gì không.")).then(async () => { g.hasTonic = true; g.sound.sfx("heal"); this.next("Nhận 3 Thuốc Dạ Quang"); });
    if (id === "bran" && this.is("bran")) return g.talk(n, L("Thợ săn Bran", "Ta là Bran, thợ săn ở bìa rừng.", "Bầy Dã Lang Bão Tố hung hãn khác thường. Con đầu đàn đang quanh quẩn cuối đường, mắt nó đỏ lên từng lúc.", "Hạ nó thì cả bầy sẽ tản. Khi nó tụ khí, nhớ cho Lôi Miêu Thủ Thế!")).then(() => this.next());
    if (id === "elden" && this.is("report")) return this.report(n);
    const calm = this.past("night"), red = this.red, safe = red && VICTIMS.includes(id);
    const small = {
      elden: this.is("rescue") ? ["Lửa hắc ám! Cứu những người còn mắc kẹt trước đã!"] : this.is("golem") ? ["Nham Cự Tượng gác cổng đông đang nổi điên. Cầm cự để ta đưa dân làng đi!"] : red ? ["Tà khí tụ lại giữa làng. Ma Khống Cầu ở đó, Kael!"] : this.is("prints") ? ["Có kẻ trùm áo choàng quanh Suối Sấm. Cháu lần theo dấu chân giúp ta."] : calm ? ["La bàn chỉ về điện thờ cổ trong Rừng Phong Lôi. Linh Hồn Cổ Thụ sẽ cho cháu câu trả lời."] : this.is("dummy") ? ["Bia gỗ ngay gần nhà cháu đấy. Cho ta xem Lôi Miêu ra đòn nào."] : this.is("cellar") ? ["Căn hầm cũ phía tây làng là của cha cháu. Có lẽ đã đến lúc cháu mở nó."] : ["Sương hôm nay lạ lắm. Đi đâu cũng nhớ dắt Lôi Miêu theo."],
      mae: safe ? ["Ta băng bó cho mọi người ở đây. Cháu cứ đi đi, cẩn thận nhé."] : calm ? ["Vết sẹo của Lôi Miêu… nó đang sáng. Không phải vết thương, mà là một dấu ấn."] : this.is("herbs") ? [`Cháu đã hái ${this.picked.size}/5 ngọn. Cỏ Dạ Quang phát sáng giữa đồng cỏ, bên kia cầu.`] : ["Thuốc trong nồi sắp cạn rồi. Cẩn thận kẻo bỏng tay."],
      bran: this.past("wolf") ? ["Rừng yên hơn rồi. Cảm ơn cháu, Kael."] : this.is("wolf") ? ["Con đầu đàn ở cuối đường, trước dốc đá. Đừng để nó vồ trúng lúc tụ khí!"] : ["Vào rừng thì đi giữa đường. Trong bụi có mắt nhìn đấy."],
      villager_a: red ? ["Trời nứt ra rồi… Lôi Miêu, trông cậy cả vào em đấy!"] : calm ? ["Lôi Miêu cứu cả làng mình đó! Tôi sẽ không gọi nó là phế phẩm nữa."] : ["Người ta bảo Lôi Miêu của cậu là đồ phế phẩm. Nhưng tối qua nó xua chuột cả xóm giúp tôi."],
      villager_b: red ? ["Tôi thề là tôi thấy hắn! Kẻ trùm áo choàng, tay cầm quả cầu đỏ!"] : calm ? ["Tôi thấy sét trắng từ tận ruộng ngoài kia!"] : ["Hồi cha cậu còn ở đây, căn hầm ấy đêm nào cũng sáng đèn."],
    }[id];
    return g.talk(n, L(n.name, ...small));
  }

  async opening(n) {
    const { g } = this;
    await g.talk(n, [...L("Trưởng làng Elden", "Sương sáng nay về sớm quá, Kael.", "Lôi Miêu của cháu còn yếu. Đừng đi xa khỏi đường làng."), ...L("Kael", "Nó không yếu đâu ông. Chỉ là chưa ai chịu tin nó thôi."),
      ...L("Trưởng làng Elden", "Ta vừa nghe tiếng động ở bìa rừng. La bàn của cha cháu cũng phát sáng.", "Ra bia gỗ đằng kia, cho ta xem Lôi Miêu ra đòn nào.")]);
    this.next();
  }
  async train() {
    const { g } = this; g.mode = "battle";
    const won = await new Battle(g, "dummy", g.dummy).run(); g.free();
    if (won === "win") { g.cat.play("happy"); g.sound.sfx("win"); setTimeout(() => g.cat.play("idle"), 2200); await g.talk(null, L("Trưởng làng Elden", "Khá lắm! Một con mèo mang sẹo mà đánh được tia điện như thế…", "Căn hầm cũ cạnh nhà là của cha cháu. Có lẽ đã đến lúc cháu mở nó.")); this.next("Lôi Miêu đã biết Vồ Nhanh, Điện Kích và Thủ Thế"); }
  }
  async cellar() {
    const { g } = this, c = this.point("cellar"), y = g.world.ground(c.x, c.z); g.mode = "cut"; g.ui.bars(true);
    await g.walk(g.kael, c.x, c.z + 1.75, 2.4); g.kael.face(c.x, c.z); g.kael.play("kneel", 8); g.cat.look = new THREE.Vector3(c.x, y, c.z);
    g.view = () => ({ pos: new THREE.Vector3(c.x + 2.5, y + 1.75, c.z - 1.5), look: new THREE.Vector3(c.x + .1, y + .55, c.z + .8), fov: 44, k: 3, solid: true });
    await g.wait(.5); g.sound.sfx("open"); let t = 0; await g.each(dt => { t += dt / 1.1; g.openDoors(Math.min(1, t)); return t >= 1; }); g.fx.dust(new THREE.Vector3(c.x, y + .2, c.z), 16);
    const glow = halo("#ffd27a", 2.2, .8); glow.position.set(c.x, y + .35, c.z); g.scene.add(glow);
    await g.say([...L("", "Dưới lớp bụi là chiếc hộp gỗ khắc tên cha Kael.")]);
    g.scene.remove(glow); g.kael.play("hold", 8); await this.showCompass("Bên trong: la bàn đồng rỉ sét và cuốn nhật ký sờn mép.", "Trang cuối viết vội: “Nếu trăng nhuốm máu, hãy theo kim la bàn.”");
    g.hasCompass = true; g.cat.look = null; g.free(); this.next("Nhận La Bàn Đồng Cổ và Nhật Ký Thất Lạc"); g.ui.toast("Kim la bàn sẽ chỉ hướng việc tiếp theo");
  }
  async showCompass(...lines) {       // the father's compass, held up to the camera
    const { g } = this, c = g.compassModel, k = g.kael; c.visible = true; c.rotation.order = "YXZ"; k.look = null;
    const f = new THREE.Vector3(Math.sin(k.yaw), 0, Math.cos(k.yaw)), at = k.pos.clone().addScaledVector(f, .50).add(new THREE.Vector3(0, .66, 0)); let on = true; const t0 = g.time;
    const eye = k.pos.clone().addScaledVector(f, 2.15).add(new THREE.Vector3(f.z * .40, 1.22, -f.x * .40)), look = at.clone().add(new THREE.Vector3(0, .12, 0));
    g.view = () => ({ pos: eye, look, fov: 40, k: 7 });
    g.each(() => { c.position.copy(at); c.rotation.set(1.02, k.yaw + .15, 0); c.scale.setScalar(.27); g.needle.rotation.y = Math.sin((g.time - t0) * 2.1) * .5 + (g.time - t0) * .4; return !on; });
    g.sound.sfx("pick"); await g.wait(.5); await g.say(L("", ...lines)); on = false; c.visible = false;
  }
  async pick(i) {
    const { g } = this, h = g.herbs[i]; g.mode = "cut"; g.kael.face(h.pos.x, h.pos.z); g.kael.play("kneel", 10); await g.wait(.45);
    h.group.visible = false; g.sound.sfx("pick"); g.fx.burst(h.pos.clone().add(new THREE.Vector3(0, .4, 0)), "#7fffd8", 26, 2.2, .16); this.picked.add(i); await g.wait(.25); g.free();
    if (this.picked.size >= 5) { g.herbs.forEach((q, k) => { if (!this.picked.has(k)) q.keep = true; }); this.next("Đủ 5 ngọn Cỏ Dạ Quang"); } else { g.save(); this.show(); g.ui.toast(`Cỏ Dạ Quang ${this.picked.size}/5`, 1500); }
  }
  async hunt() {
    const { g } = this, w = g.wolf; g.mode = "battle"; g.ui.bars(true); w.face(g.kael.pos.x, g.kael.pos.z); w.play("roar"); g.sound.sfx("roar"); g.kael.play("ready"); g.kael.face(w.pos.x, w.pos.z);
    const d = g.kael.pos.clone().sub(w.pos).setY(0).normalize(); g.view = () => ({ pos: w.pos.clone().addScaledVector(d, 2.9).add(new THREE.Vector3(d.z * .9, .9, -d.x * .9)), look: w.pos.clone().add(new THREE.Vector3(0, .95, 0)), fov: 42, k: 5 });
    await g.wait(1.3); g.ui.bars(false); w.play("ready");
    const won = await new Battle(g, "wolf", w, { potions: 3 }).run();
    if (won !== "win") return this.retry(this.point("bran"), 1.8);
    w.play("down", 7); w.shut = true; g.sound.sfx("win"); await g.wait(1.0);
    let t = 0; await g.each(dt => { t += dt; g.fx.gather(w.pos.clone().add(new THREE.Vector3(0, .4, 0)), "#a8f0ff", 1.1, 1); return t > .6; }); w.show(false); g.world.movers.delete(w.body); g.fx.burst(w.pos.clone().add(new THREE.Vector3(0, .5, 0)), "#a8f0ff", 40, 3, .2);
    g.sound.play("trail"); g.kael.look = null;
    await g.say([...L("", "Chỗ con sói ngã xuống hiện ra một dấu chân người, tím sẫm, còn bốc khói."), ...L("Kael", "Không phải sói… Có kẻ đã đứng đây điều khiển nó. Dấu chân đi về phía Suối Sấm!")]);
    g.free(); this.next(); this.showPrints(); g.sound.play("trail");
  }
  async retry(p, off = 0) {
    const { g } = this; g.sound.sfx("lose"); g.cat.play("down", 7); g.ui.fade(true); await g.wait(1.1);
    const [x, z] = g.spot(p.x - off, p.z + 1.2), [cx, cz] = g.spot(x - .9, z + .6); g.kael.place(x, z, g.world); g.cat.place(cx, cz, g.world); g.cat.play("idle"); if (g.wolf.root.visible) { const w = this.point("wolf"); g.wolf.place(w.x, w.z, g.world, -1.6).play("idle"); }
    if (g.boss.root.visible) { g.boss.show(false); g.orb.visible = false; g.world.movers.delete(g.boss.body); } g.catGlow(false); g.free(); g.ui.fade(false); if (this.is("golem")) { const q = this.point("arena"); g.golem.place(q.x, q.z, g.world, -Math.PI / 2); } g.sound.play(this.song()); g.ui.toast("Lôi Miêu kiệt sức. Nghỉ một chút rồi thử lại nhé.");
  }
  bloodOn(now) {
    const { g } = this; g.blood = 1; if (now) { g.bloodNow = 1; }
    if (this.fires.length) return;
    for (const [x, y] of [[-10.6, 8.6], [-8.2, -9.6], [9.0, -8.6], [15.4, 6.4], [-3.2, 11.2], [4.4, 11.4], [18.6, -3.4], [-17.2, 0]]) this.fires.push(g.fx.fire(new THREE.Vector3(x, g.world.ground(x, -y), -y), 1.15));
    if (this.is("rescue") || !now) for (const n of g.people) if (VICTIMS.includes(n.id) && !this.saved.has(n.id)) { n.play("fear"); this.rings.set(n.id, [0, 1, 2, 3].map(i => { const a = i * Math.PI / 2 + .6; return g.fx.fire(new THREE.Vector3(n.pos.x + Math.sin(a) * 1.15, n.pos.y, n.pos.z + Math.cos(a) * 1.15), .8); })); }
  }
  bloodOff() { const { g } = this; g.blood = 0; for (const f of [...g.fx.fires]) g.fx.douse(f); const s = this.point("golem"); g.golem.place(s.x, s.z, g.world, g.golem.home).play("idle"); this.fires = []; this.rings.clear(); for (const n of g.people) this.home(n); }
  // MQ005: three prints along the north bank; at the last one the hooded figure is waiting.
  async print() {
    const { g } = this, i = this.seen, p = g.prints[i].pos, k = g.kael; g.mode = "cut"; g.ui.bars(true); k.face(p.x, p.z); k.play("kneel", 8); g.cat.look = p; g.sound.sfx("whisper");
    const d = k.pos.clone().sub(p).setY(0); if (d.length() < .3) d.set(0, 0, 1); d.normalize(); const side = new THREE.Vector3(d.z, 0, -d.x);
    g.view = () => ({ pos: p.clone().addScaledVector(d, -1.7).addScaledVector(side, 1.3).add(new THREE.Vector3(0, 1.15, 0)), look: p.clone().addScaledVector(d, .35).add(new THREE.Vector3(0, .35, 0)), fov: 44, k: 3 });
    await g.wait(.6); await g.say(L("", ["Một dấu chân tím sẫm in trên bùn. Cỏ quanh nó héo rũ.", "Dấu thứ hai sâu hơn, hướng về phía cửa rừng. Không khí lạnh hẳn đi.", "Dấu cuối cùng còn mới. Khói tím chưa kịp tan."][i]));
    this.seen++; g.save(); if (this.seen < 3) { g.free(); this.show(); this.showPrints(); g.ui.toast(`Dấu chân tà khí ${this.seen}/3`, 1600); return; }
    const c = g.cloaked, q = this.point("cloaked"), m = new THREE.Vector3(); c.place(q.x, q.z, g.world).show(true); c.face(k.pos.x, k.pos.z); c.turn = c.yaw; c.play("idle"); c.look = k.pos.clone().setY(k.pos.y + 1); k.play("ready"); k.face(q.x, q.z); k.look = c.pos.clone().setY(c.pos.y + 1.1); g.cat.play("crouch"); g.cat.face(q.x, q.z); g.cat.look = k.look; g.sound.hush(.12); g.sound.sfx("growl");
    m.copy(c.pos).sub(k.pos).setY(0).normalize(); g.view = () => ({ pos: k.pos.clone().addScaledVector(m, -2.2).add(new THREE.Vector3(m.z * .95, 1.5, -m.x * .95)), look: c.pos.clone().add(new THREE.Vector3(0, .95, 0)), fov: 40, k: 3 });
    let on = true; g.each(() => { g.fx.gather(c.pos.clone().add(new THREE.Vector3(0, .5, 0)), "#a64cff", 1.2, 1); return !on; });
    await g.wait(1.1); await g.say(L("Kael", "Đứng lại! Ngươi là ai?"));
    g.view = () => ({ pos: c.pos.clone().addScaledVector(m, -1.75).add(new THREE.Vector3(m.z * .3, 1.12, -m.x * .3)), look: c.pos.clone().add(new THREE.Vector3(0, 1.02, 0)), fov: 38, k: 4 });
    await g.wait(.5); await g.say(L("Kẻ trùm áo choàng", "Vết sẹo ấy… Hoá ra nó vẫn còn sống.", "Ngẩng đầu lên đi, đứa trẻ mang la bàn. Trăng đêm nay sẽ đỏ.")); on = false;
    g.sound.sfx("whisper"); g.sound.sfx("charge", .6); let t = 0; await g.each(dt => { t += dt; for (let n = 0; n < 5; n++) g.fx.spark(c.pos.x + Math.random() * .8 - .4, c.pos.y + Math.random() * 1.4, c.pos.z + Math.random() * .8 - .4, Math.random() - .5, 1.6, Math.random() - .5, "#8a3cff", .45, .9); return t > .7; });
    c.show(false); g.fx.burst(c.pos.clone().add(new THREE.Vector3(0, .8, 0)), "#a64cff", 40, 3, .22); g.cat.play("ready"); await g.wait(.7);
    await g.say(L("Kael", "Biến mất rồi… Phải báo cho ông Elden ngay!")); g.free(); this.showPrints(); this.next();
  }
  async report(n) {
    const { g } = this; await g.talk(n, [...L("Kael", "Ông ơi! Có kẻ trùm áo choàng ở bờ suối. Hắn biết về vết sẹo của Lôi Miêu!"), ...L("Trưởng làng Elden", "Dấu chân tà khí dẫn tới cửa rừng ư?", "Trăng đêm nay…")]);
    await this.bloodMoon(n);
  }
  // MQ006
  async bloodMoon(e) {
    const { g } = this, k = g.kael, m = new THREE.Vector3(.35, .55, -.55).normalize(); g.mode = "cut"; g.ui.action(null); g.ui.fade(true); await g.wait(.7);
    k.place(0, 1.6, g.world, Math.atan2(m.x, m.z)); g.cat.place(-.95, 2.1, g.world, k.yaw); e.place(1.35, 1.9, g.world, k.yaw); g.ui.bars(true); k.play("idle"); g.cat.play("ready"); g.sound.hush(0);
    k.look = k.pos.clone().addScaledVector(m, 40); g.cat.look = e.look = k.look; g.eye = null;
    g.view = () => ({ pos: k.pos.clone().addScaledVector(m, -3.6).setY(k.pos.y + .75), look: k.pos.clone().addScaledVector(m, 20).add(new THREE.Vector3(0, 1.5, 0)), fov: 58, k: 1.8 }); g.ui.fade(false);
    await g.wait(1.4); g.sound.sfx("bell"); this.i = STEPS.findIndex(s => s.id === "rescue"); this.saved.clear(); this.bloodOn(); await g.wait(2.0); g.sound.sfx("thunder"); g.ui.flash("#ff4a5a", .5, g.calm); g.fx.shake(.4); await g.wait(1.0); g.sound.play("blood"); g.sound.hush(.5);
    await g.say([...L("Kael", "Trăng… nhuốm máu rồi. Giống hệt lời cha viết!"), ...L("Trưởng làng Elden", "Trăng đêm nay đỏ quá… Mau báo mọi người đóng cửa!")]);
    const v = g.people.find(p => p.id === "villager_b"), o = v.pos.clone(), f = k.pos.clone().sub(o).setY(0).normalize(); g.sound.sfx("ignite"); g.view = () => ({ pos: o.clone().addScaledVector(f, 4.2).add(new THREE.Vector3(f.z * 1.2, 1.7, -f.x * 1.2)), look: o.clone().add(new THREE.Vector3(0, .7, 0)), fov: 44, k: 3 }); await g.wait(1.2);
    await g.say(L("Trưởng làng Elden", "Lửa hắc ám! Cứu những người còn mắc kẹt trước đã!"));
    k.look = g.cat.look = e.look = null; this.home(e); g.free(); g.save(); this.show(); g.sound.sfx("quest"); g.ui.toast("Đứng gần ngọn lửa đen để Lôi Miêu đánh tan nó");
  }
  async rescue(n) {
    const { g } = this, k = g.kael, c = g.cat, ring = this.rings.get(n.id) || []; g.mode = "cut"; g.ui.bars(true); k.speed = 0;
    const d = k.pos.clone().sub(n.pos).setY(0); d.normalize(); const side = new THREE.Vector3(d.z, 0, -d.x), mid = n.pos.clone().add(new THREE.Vector3(0, .6, 0)), at = n.pos.clone().addScaledVector(d, 2.3), out = n.pos.clone().addScaledVector(d, 3.3).addScaledVector(side, -.9);
    g.view = () => ({ pos: n.pos.clone().addScaledVector(d, 4.4).addScaledVector(side, 1.9).add(new THREE.Vector3(0, 1.7, 0)), look: mid.clone().addScaledVector(d, .8), fov: 46, k: 3 });
    await Promise.all([g.walk(c, at.x, at.z, 4.4), g.walk(k, out.x, out.z, 3)]); c.face(n.pos.x, n.pos.z); k.face(n.pos.x, n.pos.z); k.play("command");
    if (!this.saved.size) await g.say(L("Kael", "Lôi Miêu, dùng Điện Kích thổi tắt ngọn lửa!"));
    for (let q = 0, i = 0; !q && i < 3; i++) {
      c.play("cast"); g.sound.sfx("charge"); q = await Battle.prototype.ring.call({ g }, mid, .85, "Bấm khi hai vòng khớp nhau"); if (i === 2) q = 1;
      g.fx.bolt(c.head(.35), mid, { width: .1 }); g.fx.burst(mid, "#8fe8ff", 30, 4, .2); g.sound.sfx("zap"); g.ui.flash("#c9f3ff", .3, g.calm);
      if (!q) { await g.wait(.5); await g.say(L("", "Ngọn lửa chập chờn rồi bùng lại. Thử lần nữa!")); }
    }
    for (const f of ring) g.fx.douse(f); this.rings.delete(n.id); g.fx.ring(n.pos.clone().add(new THREE.Vector3(0, .08, 0)), "#c9f3ff", 3.2); g.sound.sfx("douse"); n.play("cheer"); c.play("happy"); await g.wait(1.0); n.play("talk"); n.face(k.pos.x, k.pos.z);
    await g.say(L(n.name, ...{ mae: ["Lửa này không nóng, Kael ạ. Nó lạnh buốt…", "Cảm ơn cháu. Ta sang nhà ông Elden lo thuốc men cho mọi người."], villager_a: ["Tia sét của nó xua được cả lửa đen! Vậy mà tôi từng nghe người ta gọi nó là phế phẩm."], villager_b: ["Tôi thấy hắn! Kẻ trùm áo choàng đứng trên mái nhà, tay cầm một quả cầu đỏ!"] }[n.id]));
    g.ui.fade(true); await g.wait(.6); this.refuge(n); this.saved.add(n.id); c.play("idle"); g.free(); g.ui.fade(false);
    if (this.saved.size < 3) { g.save(); this.show(); g.ui.toast(`Đã cứu ${this.saved.size}/3 dân làng`, 1800); return; }
    g.mode = "cut"; g.fx.shake(.7); g.sound.sfx("stone"); g.sound.sfx("trumpet"); await g.wait(.9); await g.say([...L("", "Ba dân làng đã an toàn. Cổng đông rung chuyển…"), ...L("Trưởng làng Elden", "Nham Cự Tượng gác cổng đông đang nổi điên. Cầm cự để ta đưa dân làng đi!")]);
    this.golemMood(true); g.free(); this.next();
  }
  // MQ007: hold out for six turns
  async golem() {
    const { g } = this, m = g.golem, k = g.kael; g.mode = "battle"; g.ui.bars(true); g.sound.hush(.1); m.face(k.pos.x, k.pos.z); k.face(m.pos.x, m.pos.z); k.play("ready"); g.cat.play("ready");
    const d = k.pos.clone().sub(m.pos).setY(0).normalize(), side = new THREE.Vector3(d.z, 0, -d.x); g.view = () => ({ pos: m.pos.clone().addScaledVector(d, 5.6).addScaledVector(side, 1.9).add(new THREE.Vector3(0, 1.0, 0)), look: m.pos.clone().add(new THREE.Vector3(0, 1.75, 0)), fov: 48, k: 4 });
    await g.wait(.8); m.play("roar", 6); g.sound.sfx("trumpet"); g.fx.shake(.4); await g.wait(1.0); m.play("strike", 24); g.sound.sfx("stone"); g.sound.sfx("heavy"); g.fx.dust(m.pos.clone().addScaledVector(d, 1.0), 40); g.fx.shake(.7); await g.wait(.8);
    await g.say(L("Kael", "Mắt nó đỏ ngầu… Nó đang bị điều khiển. Mình không hạ nó, chỉ cầm chân thôi, Lôi Miêu!")); g.ui.bars(false); g.sound.hush(.5); m.play("ready");
    const won = await new Battle(g, "golem", m, { potions: 3 }).run(); if (won !== "win") return this.retry({ x: 18.5, z: -.4 });
    g.mode = "cut"; g.ui.bars(true); g.sound.hush(.1); m.play("roar", 6); g.sound.sfx("trumpet"); const at = m.pos.clone().add(new THREE.Vector3(0, 1.7, 0)); g.view = () => ({ pos: m.pos.clone().addScaledVector(d, 5.4).addScaledVector(side, -2.4).add(new THREE.Vector3(0, 1.5, 0)), look: m.pos.clone().add(new THREE.Vector3(0, 1.3, 0)), fov: 48, k: 3 });
    await g.wait(1.0); m.play("bow", 3); this.golemMood(false); g.sound.sfx("stone"); g.fx.dust(m.pos, 30); let t = 0; const to = new THREE.Vector3(-at.x, 1.5, -at.z).normalize().multiplyScalar(7);
    await g.each(dt => { t += dt; for (let i = 0; i < 4; i++) g.fx.spark(at.x + Math.random() - .5, at.y + Math.random() - .5, at.z + Math.random() - .5, to.x + Math.random() - .5, 1.6 + Math.random(), to.z + Math.random() - .5, "#c23cff", .5, 1.4, { drag: .1 }); return t > 1.4; });
    await g.say([...L("", "Kael và Lôi Miêu trụ vững. Nham Cự Tượng gục xuống, một luồng tà khí bay về giữa làng."), ...L("Trưởng làng Elden", "(Tiếng gọi vọng ra từ trong làng) Tà khí tụ lại giữa làng. Ma Khống Cầu ở đó, Kael!")]);
    g.free(); this.next(); setTimeout(() => { if (this.g.mode !== "battle") m.play("idle", 3); }, 6000);
  }
  async boss() {
    const { g } = this, b = g.boss, k = g.kael; g.mode = "battle"; g.ui.bars(true); k.play("ready"); k.face(0, 0); g.cat.play("ready"); g.sound.hush(.1);
    const elden = g.people.find(n => n.id === "elden"); elden.play("staff"); g.sound.sfx("ignite");
    b.place(0, 0, g.world, Math.atan2(k.pos.x, k.pos.z)); const away = k.pos.clone().setY(0).normalize(), side = new THREE.Vector3(away.z, 0, -away.x);
    g.view = () => ({ pos: away.clone().multiplyScalar(6.2).addScaledVector(side, 1.4).setY(1.0), look: new THREE.Vector3(0, 1.9, 0), fov: 50, k: 4 });
    await g.wait(.7); for (let i = 0; i < 3; i++) { g.fx.sky(new THREE.Vector3(), "#ff3048", .26); g.sound.sfx("thunder"); g.fx.shake(.5); await g.wait(.22); } g.ui.flash("#ff3048", .8, g.calm);
    b.show(true); g.orb.visible = true; g.orb.userData.crack = 0; b.air = true; b.pos.y = 3.2; b.play("leap", 40); b.update(.05, null); let t = 0; await g.each(dt => { t += dt; b.pos.y = Math.max(0, 3.2 - 11 * t * t); return b.pos.y <= 0; }); b.air = false; b.play("roar", 18); g.fx.dust(b.pos, 40); g.fx.ring(new THREE.Vector3(0, .1, 0), "#ff3048", 6, .8); g.sound.sfx("heavy"); g.sound.sfx("roar"); g.fx.shake(.8); await g.wait(1.5);
    await g.say([...L("Trưởng làng Elden", "Hắc Vân Khuyển! Nó vốn là thú canh rừng, sao lại…", "Quả cầu trên lưng nó… Ma Khống Cầu! Phá quả cầu, đừng để nó điều khiển con thú!"), ...L("Kael", "Lôi Miêu, mình cùng nhau!")]);
    g.ui.bars(false); g.world.movers.add(b.body); g.sound.hush(.5);
    const won = await new Battle(g, "boss", b, { potions: 3, orb: g.orb }).run();
    if (won !== "win") return this.retry({ x: 0, z: 14 });
    await this.dawn(b);
  }
  async dawn(b) {
    const { g } = this, k = g.kael; g.mode = "cut"; g.ui.bars(true); const o = g.orb.position.clone(); g.sound.hush(0);
    g.view = () => ({ pos: o.clone().add(new THREE.Vector3(2.6, .4, 3.0)), look: o, fov: 40, k: 4 }); await g.wait(.6);
    for (let i = 0; i < 5; i++) { g.fx.burst(o, "#ffffff", 10, 2, .16); g.sound.sfx("zap", .5); await g.wait(.16); }
    g.orb.visible = false; g.sound.sfx("shatter"); g.sound.sfx("thunder"); g.ui.flash("#ffffff", 1, g.calm); g.fx.burst(o, "#ff5a6a", 60, 7, .26); g.fx.burst(o, "#e8fbff", 70, 5, .24); g.fx.shake(.8); b.play("down", 5); b.shut = true; this.bloodOff(); await g.wait(1.8); g.sound.play("hope"); g.sound.hush(.5);
    b.tint("#4a6a9a", .16); b.glow.color.set("#7fdcff"); g.view = () => ({ pos: new THREE.Vector3(b.pos.x + 3.4, 1.9, b.pos.z + 4.2), look: new THREE.Vector3(b.pos.x, 1.0, b.pos.z), fov: 46, k: 2 });
    await g.say(L("", "Lôi Kích Trắng xé tan Ma Khống Cầu! Ánh đỏ trong mắt Hắc Vân Khuyển tắt dần.")); b.shut = false; b.play("idle", 3); await g.wait(1.6); b.look = g.cat.pos; await g.wait(.7);
    await g.say(L("", "Con thú cúi đầu trước Lôi Miêu, rồi lặng lẽ tan vào màn sương.")); let t = 0; await g.each(dt => { t += dt; for (let i = 0; i < 4; i++) g.fx.spark(b.pos.x + Math.random() * 2 - 1, .3 + Math.random() * 1.8, b.pos.z + Math.random() * 3 - 1.5, 0, .8, 0, "#7fa8e8", .4, 1); return t > .9; }); b.show(false); b.look = null; g.world.movers.delete(b.body);
    const e = g.people.find(n => n.id === "elden"); e.place(k.pos.x + 1.7, k.pos.z - .6, g.world); e.face(k.pos.x, k.pos.z); g.cat.play("happy"); this.i = STEPS.findIndex(s => s.id === "spirit"); g.save(); g.spirit.visible = true;
    await g.talk(e, [...L("Trưởng làng Elden", "Cháu cứu cả làng rồi, Kael. Cháu và con mèo mà ai cũng chê là phế phẩm.")]); g.mode = "cut"; g.ui.bars(true); k.play("hold", 8);
    await this.showCompass("Mặt la bàn toả sáng. Kim không còn run nữa: nó chỉ thẳng về phía đông.");
    g.cat.play("idle"); g.free(); this.show(); g.sound.sfx("quest"); g.ui.toast("La bàn chỉ về Điện Thờ Cổ trong Rừng Phong Lôi");
  }
  async spirit() {
    const { g } = this, s = g.spirit.position, k = g.kael; g.mode = "cut"; g.ui.bars(true); k.face(s.x, s.z); k.look = s; g.cat.look = s; g.cat.play("sit", 6); g.sound.play("hope");
    const d = k.pos.clone().sub(s).setY(0).normalize(); g.view = () => ({ pos: k.pos.clone().addScaledVector(d, 2.4).add(new THREE.Vector3(d.z * 1.5, 1.5, -d.x * 1.5)), look: s.clone().lerp(k.pos.clone().setY(s.y), .3), fov: 48, k: 2 });
    let on = true; g.each(() => { g.fx.gather(s, "#9fffcf", 2.2, 1); return !on; }); g.sound.sfx("bell"); await g.wait(1);
    await g.say([...L("Linh Hồn Cổ Thụ", "Hỡi đứa trẻ mang la bàn… ta đã chờ ngươi.", "Thuở trước, bốn thánh vật phong ấn lục địa Ryan: Băng, Hỏa, Lôi và Thiên Không.", "Ma Khống Cầu là dấu hiệu phong ấn đang rạn. Hãy cầm lấy bản đồ này và tìm bốn thánh vật."), ...L("Kael", "Cha đã đi con đường này trước con… Đi thôi, Lôi Miêu!")]);
    on = false; g.sound.sfx("win"); k.play("raise"); g.cat.play("happy"); g.fx.burst(s, "#9fffcf", 60, 4, .22); k.look = g.cat.look = null; this.next("Nhận Bản Đồ Ryan"); await g.wait(1.6);
    const mins = Math.max(1, Math.round(g.played / 60)); await g.ui.panel("Hết Chương 1", () => ["Kael và Lôi Miêu có bản đồ Ryan trong tay. Đường tới bốn thánh vật bắt đầu từ Đèo Băng phía bắc.", `Bạn đã chơi khoảng ${mins} phút. Bản 3D này dừng ở đây; làng và khu rừng vẫn mở để dạo chơi.`].map(t => { const p = document.createElement("p"); p.textContent = t; return p; }), "Dạo chơi tiếp");
    k.play("idle"); g.cat.play("idle"); g.sound.play("village"); g.free();
  }
}
