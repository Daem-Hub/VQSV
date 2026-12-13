// Nhân vật truyện và chân dung trong hộp thoại (TRIAL).
// Story characters are drawn with VQSV5's own townsfolk (assets/characters/story/, cut by
// tools/build_story_characters.py): <key>_hd.png is the sharpened 4x sprite the map draws, <key>.png the 1x frame.
// Which townsperson plays which character is a design choice (TRIAL). Five characters have one of VQSV5's dialogue
// faces (assets/portraits/face_N.png), and their map sprite is the VQSV5 person who owns that face:
//   Lyra = face 1 "Nữ nhân tóc xanh"   Cha Kael = face 4 "General"   Tiến sĩ Vane = face 3 "Hiệu trưởng Jieqi"
//   Jax  = face 5 "Nam nhân Đông Phương thần bí"   Sư Tôn Ẩn Dật = face 6 "Nam Cung Vân"
// Seraphina has no sprite; her voice uses face 2 "Quỷ Vương Địa Phủ" (TRIAL). The village keeps its own NPCs.
//
// The speech box shows who is talking, standing on its top edge like VQSV5's faces: a VQSV5 face when the speaker has
// one, a pet when a pet talks, else the head and shoulders of the speaker's sprite. Objects and places show none.
// Pixel art is scaled by whole numbers on a canvas sized in device pixels, so every pixel stays square and sharp.
(() => {
  if (typeof assets === "undefined") return;
  // [map sprite (4x, sharpened), 1x frame]. Paths are written out in full: the phone build packs only the character
  // images named literally in its sources.
  const ART = {
    lyra: ["assets/characters/story/lyra_hd.png", "assets/characters/story/lyra.png"],
    father: ["assets/characters/story/father_hd.png", "assets/characters/story/father.png"],
    vane: ["assets/characters/story/vane_hd.png", "assets/characters/story/vane.png"],
    jax: ["assets/characters/story/jax_hd.png", "assets/characters/story/jax.png"],
    sage: ["assets/characters/story/sage_hd.png", "assets/characters/story/sage.png"],
    drake: ["assets/characters/story/drake_hd.png", "assets/characters/story/drake.png"],
    seaguard: ["assets/characters/story/seaguard_hd.png", "assets/characters/story/seaguard.png"],
    sailor: ["assets/characters/story/sailor_hd.png", "assets/characters/story/sailor.png"],
    veteran: ["assets/characters/story/veteran_hd.png", "assets/characters/story/veteran.png"],
    skyfolk: ["assets/characters/story/skyfolk_hd.png", "assets/characters/story/skyfolk.png"],
    caravan: ["assets/characters/story/caravan_hd.png", "assets/characters/story/caravan.png"],
    priestess: ["assets/characters/story/priestess_hd.png", "assets/characters/story/priestess.png"],
    farmer: ["assets/characters/story/farmer_hd.png", "assets/characters/story/farmer.png"],
    smith: ["assets/characters/story/smith_hd.png", "assets/characters/story/smith.png"],
    hunter: ["assets/characters/story/hunter_hd.png", "assets/characters/story/hunter.png"],
    spirit: ["assets/characters/story/spirit_hd.png", "assets/characters/story/spirit.png"],
    archeo: ["assets/characters/story/archeo_hd.png", "assets/characters/story/archeo.png"],
    temple: ["assets/characters/story/temple_hd.png", "assets/characters/story/temple.png"],
    fairy: ["assets/characters/story/fairy_hd.png", "assets/characters/story/fairy.png"],
    star: ["assets/characters/story/star_hd.png", "assets/characters/story/star.png"],
    scholar: ["assets/characters/story/scholar_hd.png", "assets/characters/story/scholar.png"],
    librarian: ["assets/characters/story/librarian_hd.png", "assets/characters/story/librarian.png"],
    merchant: ["assets/characters/story/merchant_hd.png", "assets/characters/story/merchant.png"],
    volunteer: ["assets/characters/story/volunteer_hd.png", "assets/characters/story/volunteer.png"],
    resistance: ["assets/characters/story/resistance_hd.png", "assets/characters/story/resistance.png"],
    sheriff: ["assets/characters/story/sheriff_hd.png", "assets/characters/story/sheriff.png"],
    escapee: ["assets/characters/story/escapee_hd.png", "assets/characters/story/escapee.png"],
    rebel: ["assets/characters/story/rebel_hd.png", "assets/characters/story/rebel.png"],
    birdkeeper: ["assets/characters/story/birdkeeper_hd.png", "assets/characters/story/birdkeeper.png"],
  };
  const FACE = {
    1: "assets/portraits/face_1.png", 2: "assets/portraits/face_2.png", 3: "assets/portraits/face_3.png",
    4: "assets/portraits/face_4.png", 5: "assets/portraits/face_5.png", 6: "assets/portraits/face_6.png",
  };
  // Who has a VQSV5 face, by the name shown in the speech box.
  const FACE_OF = {
    "Lyra": 1, "Lyra hát": 1, "Cha Kael": 4, "Giọng cha Kael": 4, "Tiến sĩ Vane": 3, "Hướng dẫn viên Jax": 5,
    "Sư Tôn Ẩn Dật": 6, "Seraphina": 2, "Giọng nói Seraphina": 2, "Xác pha lê Seraphina": 2,
  };
  // Pets that talk, by name: the pet their quest is about (TRIAL where the quest names no pet). "lead" is Lôi Miêu in
  // its current form.
  const PET_OF = {
    "Lôi Miêu": "lead", "Thần Cự Kình": "vqsv5-db-68", "Cá voi con": "vqsv5-db-68", "Rùa biển": "vqsv5-db-75",
    "U Linh Sa Ngư": "vqsv5-db-99", "K-9": "vqsv6-db-22", "Robot Bị Hỏng K-9": "vqsv6-db-22",
    "Tuyết Y Linh Thú": "vqsv6-db-60", "Viêm Long Tí Nị": "vqsv6-db-16",
    "Thống Lĩnh Boran": "vqsv5-db-27",        // no art of his own: VQSV5's Tướng Thiết Giáp stands in for him (TRIAL)
  };
  // NPCs that are pets stand on the map as the pet itself: art "pet-<pet id>" (side_quests.js).
  const PET_NPCS = ["vqsv5-db-99", "vqsv6-db-22"];

  const images = new Map();
  function image(path) {
    if (!path) return null;
    if (!images.has(path)) {
      const img = new Image();
      img.onload = () => { if (state.mode === "dialogue") window.syncScene?.(); };
      img.src = path;
      images.set(path, img);
    }
    return images.get(path);
  }
  // The quest scripts give each NPC an art key (NPC_ART in quests.js, NPC(...) in side_quests.js, PASSERS in
  // ambient_npcs.js) and copy assets.chars[key] the first time the NPC is shown.
  const onePixel = new Map();                  // map sprite -> its 1x frame
  for (const [key, [hd, one]] of Object.entries(ART)) {
    assets.chars["story-" + key] = image(hd);
    onePixel.set(assets.chars["story-" + key], one);
  }

  const visible = img => !!img && (img instanceof HTMLCanvasElement ? img.width > 1 : img.complete && img.naturalWidth > 0);
  const petTeam = () => window.VQSVPetTeam;
  function petImage(id) {
    if (id === "lead") {
      const form = typeof leadForm === "function" ? leadForm() : null;
      const evolved = form && typeof LEAD_DEFAULT_FORM !== "undefined" && form !== LEAD_DEFAULT_FORM ? petTeam()?.info(form) : null;
      return evolved ? image(evolved.image || evolved.portrait) : assets.pets.hero || assets.pets.companion;
    }
    const info = petTeam()?.info(id);
    return info ? image(info.portrait || info.image) : null;
  }
  // The visible part of an image (source frames have wide transparent borders).
  function visibleRect(img) {
    if (!(img instanceof HTMLCanvasElement) && typeof trimRect === "function") return trimRect(img);
    return { x: 0, y: 0, w: img.naturalWidth || img.width, h: img.naturalHeight || img.height };
  }

  // A pet standing on the map at about 30 of the 38 pixels an NPC is drawn at: the canvas is the pet's visible part,
  // bottom-aligned, with empty space above it. It is filled in once the pet's image has loaded.
  const PET_HEIGHT = 30, NPC_HEIGHT = 38;
  function petSprite(petId) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 1;
    const fill = () => {
      const img = petImage(petId);
      if (!visible(img)) return false;
      const r = visibleRect(img), k = Math.max(1, Math.round(160 / r.h));
      canvas.width = r.w * k; canvas.height = Math.round(r.h * k * NPC_HEIGHT / PET_HEIGHT);
      const g = canvas.getContext("2d");
      g.imageSmoothingEnabled = false;
      g.drawImage(img, r.x, r.y, r.w, r.h, 0, canvas.height - r.h * k, r.w * k, r.h * k);
      return true;
    };
    const retry = () => { if (!fill()) setTimeout(retry, 400); };
    retry();
    return canvas;
  }
  for (const petId of PET_NPCS) assets.chars["pet-" + petId] = petSprite(petId);

  // ---- the speaker's portrait ----
  // The 1x pixel art of an NPC's sprite: its own map asset (village NPCs, the townsfolk of the VQSV6 maps in characters/vqsv6/),
  // the 1x frame of a story sprite, or the 1x
  // asset of the map NPC whose picture it shares (Bran shares the forest scout's). Else the sprite itself.
  function pixelSprite(npc) {
    if (/^characters\/(vqsv6\/)?[^/]+\.png$/.test(npc.asset || "")) return { img: image("assets/" + npc.asset), pixel: true };
    const sprite = assets.chars[npc.id];
    if (!sprite) return null;
    if (onePixel.has(sprite)) return { img: image(onePixel.get(sprite)), pixel: true };
    const elder = assets.map?.entities?.elder;
    if (sprite === assets.chars.elder && elder?.asset) return { img: image("assets/" + elder.asset), pixel: true };
    for (const map of Object.values(assets.maps || {})) for (const v of map.entities?.villagers || [])
      if (assets.chars[v.id] === sprite && /^characters\/(vqsv6\/)?[^/]+\.png$/.test(v.asset || "")) return { img: image("assets/" + v.asset), pixel: true };
    return { img: sprite, pixel: false };
  }
  // { kind, img, pixel } or null. kind: "face" (a VQSV5 face), "pet", "sprite" (head and shoulders).
  function portraitOf(npc) {
    if (!npc) return null;
    const name = npc.name || "";
    if (FACE_OF[name]) return { kind: "face", img: image(FACE[FACE_OF[name]]), pixel: true };
    const petId = PET_OF[name];
    if (petId) { const img = petImage(petId); return img ? { kind: "pet", img, pixel: true } : null; }
    if (String(npc.id || "").startsWith("quest-")) return null;          // a quest line said by an object or a place
    const sprite = pixelSprite(npc);
    return sprite ? { kind: "sprite", ...sprite } : null;
  }
  function drawPortrait(canvas, portrait) {
    // the backing store in device pixels: the CSS size of the canvas times the screen's pixel ratio
    const css = parseFloat(getComputedStyle(canvas).width) || 88, dpr = Math.max(1, window.devicePixelRatio || 1);
    const size = Math.max(32, Math.round(css * dpr));
    if (canvas.width !== size) canvas.width = canvas.height = size;
    const g = canvas.getContext("2d");
    g.clearRect(0, 0, size, size);
    const img = portrait.img, r = visibleRect(img);
    if (!r.w || !r.h) return false;
    let crop = r;
    // Head and shoulders: VQSV5 townsfolk have big heads, a little over the top half of the body.
    if (portrait.kind === "sprite") crop = { ...r, h: Math.min(r.h, Math.round(r.w * 1.35)) };
    const fit = Math.min(size * (portrait.kind === "face" ? 1 : .94) / crop.w, size / crop.h);
    // VQSV5 faces are 90 pixels tall: they keep a whole-number scale even when that leaves room around them
    const k = portrait.pixel ? Math.max(1, Math.floor(fit)) : fit;
    g.imageSmoothingEnabled = !portrait.pixel; g.imageSmoothingQuality = "high";
    const w = Math.round(crop.w * k), h = Math.round(crop.h * k);
    g.drawImage(img, crop.x, crop.y, crop.w, crop.h, Math.round((size - w) / 2), size - h, w, h);
    return true;
  }
  let shownKey = null;
  // Called by syncScene (village_ui.js) whenever the scene changes.
  function syncPortrait() {
    const canvas = document.getElementById("speakerFace"), speech = document.getElementById("speech");
    if (!canvas || !speech) return;
    const npc = state.mode === "dialogue" ? state.activeNpc : null;
    const portrait = portraitOf(npc);
    const ready = !!portrait && visible(portrait.img);
    canvas.hidden = !ready;
    speech.classList.toggle("has-face", ready);
    if (!ready) { shownKey = null; return; }
    const key = `${npc.id}|${npc.name}|${portrait.img.src || portrait.kind}|${portrait.img.width}|${window.devicePixelRatio}`;
    if (key === shownKey) return;
    shownKey = key;
    canvas.dataset.kind = portrait.kind;
    drawPortrait(canvas, portrait);
    canvas.classList.remove("face-in"); void canvas.offsetWidth; canvas.classList.add("face-in");   // VQSV5 slides faces in
  }

  window.Characters = { ART, FACE, FACE_OF, PET_OF, PET_NPCS, portraitOf, syncPortrait };
})();
