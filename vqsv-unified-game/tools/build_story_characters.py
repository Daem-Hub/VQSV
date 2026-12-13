#!/usr/bin/env python3
"""Story characters and dialogue faces taken from VQSV5's own art.

VQSV5 keeps its townsfolk in data/npc0/<sheet>.png. The frame layout is in vqsv5.jar data/npc0/<sheet>.data, which
has the same format as data/npc2 (decoded by tools/decode_vqsv5_npc2_animations.py). Each person has six sequences,
three idle and three walking. The first composition of a person's first sequence is that person standing and facing
the camera.

This tool cuts that standing frame for each character in CHARACTERS and writes it twice to
prototype/assets/characters/story/:
  <key>.png     the frame as it is (1x); the speech box shows its head and shoulders as crisp pixel art
  <key>_hd.png  the frame enlarged 4x and sharpened with tools/sharpen_npcs.py, the same treatment the village NPCs got;
                the map draws it at their size (38 pixels tall)

It also copies the dialogue faces data/face/1..6.png to prototype/assets/portraits/face_<n>.png. Class `at` of
vqsv5.jar loads data/face/<n> by speaker name; the names were read from its constant pool. Face 0 is the protagonist
Tắc Kỳ and is not used. The faces are copied unchanged, 63-84 x 90 pixels.

Which VQSV5 person plays which character of this story is a design choice (TRIAL). VQSV5 never names most of these
townsfolk. The exceptions are the four people whose face is known (sheets 40, 42, 43 and 61): their pairing with a
story character follows the face. Usage: python3 tools/build_story_characters.py
"""
from __future__ import annotations

import ast
import json
import struct
import zipfile
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "sources" / "game"
JAR = SOURCE / "vqsv5.jar"
NPC0 = SOURCE / "vqsv5" / "images" / "data" / "npc0"
FACES = SOURCE / "vqsv5" / "images" / "data" / "face"
PROTO = ROOT / "prototype"
OUT = PROTO / "assets" / "characters" / "story"
PORTRAITS = PROTO / "assets" / "portraits"

# key: (npc0 sheet, composition, who it is in VQSV5, who plays it here). TRIAL pairings, see the module docstring.
CHARACTERS = {
    "lyra": (40, 0, "Angel / Nữ nhân tóc xanh (face 1)", "Lyra"),
    "father": (42, 0, "General / Hiệu trưởng General (face 4)", "Cha Kael"),
    "vane": (43, 0, "Hiệu trưởng Jieqi (face 3)", "Tiến sĩ Vane"),
    "jax": (61, 22, "Nam nhân Đông Phương thần bí (face 5)", "Hướng dẫn viên Jax"),
    "sage": (61, 0, "Nam Cung Vân (face 6)", "Sư Tôn Ẩn Dật"),
    "drake": (76, 0, "thuyền trưởng mũ trắng", "Thuyền trưởng Drake"),
    "seaguard": (44, 0, "hiệp sĩ giáp trắng cầm giáo", "Lính gác Hải Tộc, Hộ Vệ Biển Sâu, Đội Trưởng Tuần Tra"),
    "sailor": (45, 0, "thủy thủ tóc xanh lá", "Thủy thủ đoàn, Quán Quân Tộc Biển"),
    "veteran": (46, 0, "lính giáp đen cầm giáo và khiên", "Tàn binh giáo phái"),
    "skyfolk": (7, 0, "thanh niên tóc trắng áo lam", "Cư dân Thiên Không, Trọng Tài Bầu Trời"),
    "caravan": (41, 0, "người đàn ông tóc nâu áo xanh", "Trưởng đoàn buôn, Chủ Đấu Trường Ryan"),
    "priestess": (8, 0, "cô gái tóc vàng váy tím", "Nữ Tế Tư Atlantis, Bản Sao Phản Tỉnh"),
    "farmer": (5, 0, "người tóc bạc áo cam", "Chủ Trang Trại, Đại Sư Lực Lượng"),
    "smith": (33, 13, "người đàn ông để ria, áo khoác nâu", "Thợ Rèn Hepha"),
    "hunter": (33, 0, "người đàn ông áo khoác nâu dài", "Thợ Săn Già, Bác Thợ Săn Lão Luyện"),
    "spirit": (34, 0, "hồn ma xanh", "Linh Hồn Rừng, Linh Hồn Lửa Cổ, Linh Hồn Huấn Luyện Sư Đầu Tiên"),
    "archeo": (2, 30, "cậu bé tóc nâu", "Nhà Khảo Cổ Băng"),
    "temple": (4, 0, "người hầu gái cầm chổi", "Đền Lửa Aethelgard"),
    "fairy": (32, 0, "cô gái tai mèo tóc tím", "Tiên Hoa Pha Lê"),
    "star": (3, 30, "cô gái tóc xanh buộc hai bên", "Tinh Linh Tinh Tú"),
    "scholar": (6, 0, "người đàn ông tóc cam cầm thước", "Học Giả Noel"),
    "librarian": (3, 15, "cô gái tóc be", "Thủ Thư Biển Sâu, Thiên Tài Lập Trình Rin"),
    "merchant": (2, 0, "cậu bé tóc tím", "Thương Nhân Sa Mạc"),
    "volunteer": (3, 0, "cô gái tóc hồng", "Tình Nguyện Viên Biển"),
    "resistance": (78, 0, "chàng trai tóc xanh dựng đứng", "Biệt Đội Kháng Chiến"),
    "sheriff": (77, 0, "chàng trai tóc vàng dựng đứng", "Cảnh Sát Trưởng Biển"),
    "escapee": (9, 0, "cậu bé tóc cam áo xanh lá", "Nô Lệ Đào Tẩu"),
    "rebel": (2, 15, "cậu bé tóc vàng", "Quân Khởi Nghĩa"),
    "birdkeeper": (65, 0, "cô gái tóc đỏ", "Người Nuôi Thú Trời"),
}
FACE_NAMES = {1: "Angel / Nữ nhân tóc xanh", 2: "Quỷ Vương Địa Phủ", 3: "Hiệu trưởng Jieqi", 4: "General",
              5: "Nam nhân Đông Phương thần bí", 6: "Nam Cung Vân"}


def npc_decoder():
    """decode(), signed() and apply_source_transform() from the npc2 tool, without running that tool's own setup."""
    src = (ROOT / "tools" / "decode_vqsv5_npc2_animations.py").read_text(encoding="utf-8")
    keep = [n for n in ast.parse(src).body if isinstance(n, ast.FunctionDef) and n.name in ("decode", "signed", "apply_source_transform")]
    env = {"Image": Image, "struct": struct}
    exec(compile(ast.Module(body=keep, type_ignores=[]), "decode_vqsv5_npc2_animations.py", "exec"), env)
    return env["decode"], env["signed"], env["apply_source_transform"]


def standing_frame(jar, sheet, composition):
    decode, signed, transform = npc_decoder()
    rects, comps, _seqs, encoding = decode(jar.read(f"data/npc0/{sheet}.data"))
    atlas = Image.open(NPC0 / f"{sheet}.png").convert("RGBA")
    bits = 16 if encoding.startswith("u16") else 8
    placed, box = [], [0, 0, 1, 1]
    for rect, dx, dy, flag in comps[composition]:
        x, y, w, h = rects[rect]
        crop = transform(atlas.crop((x, y, x + w, y + h)), flag)
        dx, dy = signed(dx, bits), signed(dy, bits)
        placed.append((crop, dx, dy))
        box = [min(box[0], dx), min(box[1], dy), max(box[2], dx + crop.width), max(box[3], dy + crop.height)]
    image = Image.new("RGBA", (box[2] - box[0], box[3] - box[1]))
    for crop, dx, dy in placed:
        image.alpha_composite(crop, (dx - box[0], dy - box[1]))
    return image.crop(image.getbbox())


def sharpener():
    src = (ROOT / "tools" / "sharpen_npcs.py").read_text(encoding="utf-8")
    keep = [n for n in ast.parse(src).body if isinstance(n, ast.FunctionDef)]
    from PIL import ImageFilter
    env = {"Image": Image, "ImageFilter": ImageFilter}
    exec(compile(ast.Module(body=keep, type_ignores=[]), "sharpen_npcs.py", "exec"), env)
    return env["sharpen"]


def provenance_text(data):
    """provenance.json keeps one entry per line: { "source": ..., "role": ... }."""
    def value(v):
        if isinstance(v, dict):
            return "{ " + ", ".join(f"{json.dumps(k, ensure_ascii=False)}: {value(x)}" for k, x in v.items()) + " }"
        return json.dumps(v, ensure_ascii=False, separators=(", ", ": "))
    return "{\n" + ",\n".join(f"  {json.dumps(k, ensure_ascii=False)}: {value(v)}" for k, v in data.items()) + "\n}\n"


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    PORTRAITS.mkdir(parents=True, exist_ok=True)
    sharpen = sharpener()
    jar = zipfile.ZipFile(JAR)
    made = {}
    for stale in OUT.glob("*.png"):              # characters dropped from CHARACTERS
        if stale.stem.removesuffix("_hd") not in CHARACTERS:
            stale.unlink()
    for key, (sheet, composition, source_role, story_role) in CHARACTERS.items():
        frame = standing_frame(jar, sheet, composition)
        frame.save(OUT / f"{key}.png", optimize=True)              # 1x, for the dialogue portrait (pixel art)
        sharpen(frame).save(OUT / f"{key}_hd.png", optimize=True)
        made[key] = {"source": f"vqsv5/images/data/npc0/{sheet}.png", "composition": composition, "size": list(frame.size),
                     "vqsv5": source_role, "plays": story_role, "confidence": "TRIAL pairing; source sprite unchanged except the 4x sharpening"}
    for n, name in FACE_NAMES.items():
        Image.open(FACES / f"{n}.png").convert("RGBA").save(PORTRAITS / f"face_{n}.png", optimize=True)
    provenance = PROTO / "assets" / "provenance.json"
    data = json.loads(provenance.read_text(encoding="utf-8"))
    data = {k: v for k, v in data.items() if not k.startswith("characters/story/")}
    for key, info in made.items():
        data[f"characters/story/{key}_hd.png"] = info
        data[f"characters/story/{key}.png"] = {**info, "confidence": "TRIAL pairing; source sprite unchanged (1x, the dialogue portrait)"}
    for n, name in FACE_NAMES.items():
        data[f"portraits/face_{n}.png"] = {"source": f"vqsv5/images/data/face/{n}.png", "role": f"VQSV5 dialogue face: {name}",
                                           "confidence": "speaker name read from vqsv5.jar class at; use in this story is TRIAL"}
    provenance.write_text(provenance_text(data), encoding="utf-8")
    print(f"{len(made)} story characters -> {OUT.relative_to(ROOT)}, {len(FACE_NAMES)} faces -> {PORTRAITS.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
