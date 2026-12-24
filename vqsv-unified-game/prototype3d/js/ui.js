// Giao diện: hộp thoại, nhiệm vụ, la bàn, nút hành động, số sát thương và vòng canh nhịp.
import { THREE } from "./engine.js";
const $ = id => document.getElementById(id), P = new THREE.Vector3();
const BOLT = '<svg viewBox="0 0 20 24"><path d="M12 0 2 14h6L6 24 18 9h-7Z"/></svg>';
const VOL = on => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9Z" fill="currentColor"/>${on ? '<path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.500 8.500 0 0 1 0 12"/>' : '<path d="m17 9 5 6M22 9l-5 6"/>'}</svg>`;

export class Ui {
  constructor(sound) {
    this.sound = sound; this.typing = null; this.waiting = null;
    $("ticks").innerHTML = Array.from({ length: 8 }, (_, i) => `<path d="M0-36V-${i % 2 ? 32 : 29}" transform="rotate(${i * 45})"/>`).join("");
    $("volts").innerHTML = BOLT.repeat(4);
    $("mute").innerHTML = VOL(true);
    $("mute").onclick = () => { $("mute").innerHTML = VOL(sound.toggle()); };
    $("help").onclick = () => this.help();
    $("talk").onclick = () => this.advance();
    $("panelOk").onclick = () => { $("panel").hidden = true; const f = this.closed; this.closed = null; f?.(); };
  }
  touch() { document.body.classList.add("touch"); }
  get open() { return !$("panel").hidden; }
  hud(on) { $("hud").hidden = !on; }
  bars(on) { $("bars").classList.toggle("on", on); }
  fade(on) { $("fade").style.opacity = on ? 1 : 0; }
  flash(color = "#e6f8ff", a = .8, calm) { const f = $("flash"); if (calm) a *= .25; f.style.transition = "none"; f.style.background = color; f.style.opacity = a; f.offsetWidth; f.style.transition = "opacity .7s"; f.style.opacity = 0; }
  toast(text, ms = 3200) { const t = $("toast"); t.textContent = text; t.classList.add("on"); clearTimeout(this.toastT); this.toastT = setTimeout(() => t.classList.remove("on"), ms); }
  quest(title, goal) {
    if ($("questTitle").textContent !== title) { const q = $("quest"); q.classList.remove("new"); q.offsetWidth; q.classList.add("new"); }
    $("questTitle").textContent = title; $("questGoal").textContent = goal; $("quest").hidden = !title;
  }
  compass(on, angle = 0, far = null) { $("compass").hidden = !on; if (!on) return; $("needle").setAttribute("transform", `rotate(${angle * 180 / Math.PI})`); $("far").textContent = far == null ? "Rảnh rỗi" : far < 3 ? "Ngay đây" : `${Math.round(far)} m`; }
  action(text) { const a = $("act"); if (!text) { a.hidden = true; return; } a.hidden = false; $("actText").textContent = text; }

  // ---- speech: resolves when the line has been read
  line(who, text) {
    $("talk").hidden = false; $("who").textContent = who; $("line").classList.toggle("told", !who); $("more").style.visibility = "hidden";
    const chars = [...text]; let n = 0; const el = $("line");
    clearInterval(this.typing);
    this.full = () => { clearInterval(this.typing); this.typing = null; el.textContent = text; $("more").style.visibility = ""; };
    el.textContent = "";
    this.typing = setInterval(() => { n += 1; el.textContent = chars.slice(0, n).join(""); if (n % 3 === 0 && who && /\p{L}/u.test(chars[n - 1] || "")) this.sound.speak(who); if (n >= chars.length) this.full(); }, 24);
    return new Promise(r => { this.waiting = r; });
  }
  advance() { if ($("talk").hidden) return false; if (this.typing) { this.full(); return true; } const w = this.waiting; this.waiting = null; w?.(); return true; }
  endTalk() { $("talk").hidden = true; }

  // ---- battle
  fight(on) { $("fight").hidden = !on; $("skills").classList.add("off"); $("say").textContent = ""; }
  foe(name, hp, max, note = "") { const f = $("foe"); f.querySelector("b").textContent = name; this.gauge(f, hp, max); f.querySelector("em").textContent = note; }
  cat(hp, max, volts) { this.gauge($("cat"), hp, max); [...$("volts").children].forEach((s, i) => s.classList.toggle("on", i < volts)); }
  gauge(el, hp, max) { const i = el.querySelector(".hp i"); i.style.width = `${Math.max(0, hp / max) * 100}%`; el.querySelector(".hp u").textContent = `${Math.max(0, Math.ceil(hp))} / ${max}`; }
  say(text) { $("say").textContent = text; }
  choose(skills) {
    const box = $("skills"); box.replaceChildren(...skills.map((s, i) => {
      const b = document.createElement("button"); b.type = "button"; b.disabled = !!s.off; if (s.white) b.className = "white";
      const t = document.createElement("b"); t.append(s.name); const c = document.createElement("i"); c.textContent = s.cost || ""; t.append(c); const d = document.createElement("small"); d.textContent = s.text; b.append(t, d); b.dataset.key = i + 1; return b;
    }));
    box.classList.remove("off");
    return new Promise(r => { this.pick = i => { if (!skills[i] || skills[i].off) return; box.classList.add("off"); this.pick = null; this.sound.sfx("ok"); r(skills[i].id); }; [...box.children].forEach((b, i) => { b.onclick = () => this.pick?.(i); }); });
  }
  project(v, camera) { P.copy(v).project(camera); return P.z > 1 ? null : [(P.x * .5 + .5) * innerWidth, (-P.y * .5 + .5) * innerHeight]; }
  float(v, camera, text, cls = "") { const p = this.project(v, camera); if (!p) return; const b = document.createElement("b"); b.className = cls; b.textContent = text; b.style.left = `${p[0] + (Math.random() - .5) * 26}px`; b.style.top = `${Math.max(p[1], innerHeight * .29)}px`; $("floats").append(b); setTimeout(() => b.remove(), 1000); }
  ringAt(v, camera, k, label, block) { const r = $("ring"), p = this.project(v, camera) || [innerWidth / 2, innerHeight / 2]; r.hidden = false; r.className = block ? "block" : ""; r.style.left = `${Math.min(Math.max(p[0], 124), innerWidth - 124)}px`; r.style.top = `${Math.min(Math.max(p[1], 90), innerHeight - 120)}px`; r.querySelector(".hand").style.transform = `scale(${k})`; r.querySelector("b").textContent = label; }
  ringOff() { $("ring").hidden = true; }

  panel(title, build, ok = "Đóng") { document.querySelector(".sheet h2").textContent = title; $("panelBody").replaceChildren(...build()); $("panelOk").textContent = ok; $("panel").hidden = false; $("panelOk").focus({ preventScroll: true }); return new Promise(r => { this.closed = r; }); }
  help() {
    const touch = document.body.classList.contains("touch");
    const rows = touch ? [["Đi lại", "Đặt ngón tay ở nửa trái màn hình rồi kéo"], ["Xoay máy quay", "Kéo ở nửa phải màn hình"], ["Hành động", "Chạm nút hiện ra khi đứng gần người hoặc vật"], ["Trong trận", "Chọn chiêu, rồi chạm màn hình khi vòng trắng khớp vòng màu"]]
      : [["Đi lại", "W A S D hoặc phím mũi tên, giữ Shift để đi chậm"], ["Xoay máy quay", "Kéo chuột hoặc Q và R, lăn chuột để lại gần"], ["Hành động", "E, Enter hoặc phím cách"], ["Trong trận", "Bấm chiêu hoặc phím 1 đến 4, rồi bấm phím cách khi vòng trắng khớp vòng màu"]];
    return this.panel("Cách chơi", () => { const dl = document.createElement("dl"); for (const [a, b] of rows) { const dt = document.createElement("dt"), dd = document.createElement("dd"); dt.textContent = a; dd.textContent = b; dl.append(dt, dd); } return [dl]; }, "Đã hiểu");
  }
}
