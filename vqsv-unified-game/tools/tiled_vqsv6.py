"""Xuất map VQSV Liệt Hỏa Rebuild (bản VQSV6 làm lại, FIX 2.7) sang Tiled, và đưa vùng Thủy Mộc Thôn, Bích Thủy Thành vào game.

    python3 tools/tiled_vqsv6.py                 # bộ gạch, hình cảnh vật, hình người dân và 23 phòng của hai vùng
                                                 # (tiled/maps/thuy_moc_*.tmj, bich_thuy_*.tmj, son_dong.tmj)
    python3 tools/tiled_vqsv6.py room 3 0 --out tiled/maps/nguyen_moc.tmj   # một phòng bất kỳ (cảnh 3, phòng 0) ra một file để sửa tiếp
    rồi:    python3 tools/import_tiled.py        # đọc tiled/maps/ vào game

Nguồn: sources/game/VQSV_FIX_2.7.zip, thư mục exe/VQSV Liet Hoa Rebuild/app/modules/ (đọc thẳng trong ZIP, mã đã dịch ngược
nằm trong source_code/decoded):
  - event/decoded/data__event__scene_S.mid.json: cảnh S chia thành phòng. Mỗi phòng ghi số file map của nó (trường unknown_ab,
    game/l.java đọc vào ae rồi k.a(ae) nạp map/map_N.mid) và danh sách actor (game/h.java a(short[], int)):
      [loại, sprite, hoạt ảnh, x, y, hiện, kiểu, ...] với x, y tính bằng điểm ảnh, là chân của hình.
      loại 0: nhà, cây, cột đèn... (sprite từ 186), người dân (sprite dưới 86), pet đi dạo trong thôn (86-185).
              Người dân: [11] là dòng thoại trong script/npcDialog.mid, [12] là tên trong post_actor_strings của phòng.
      loại 1: lối sang phòng khác khi Kael chạm vào (h.java, trạng thái 9): [8] cảnh, [9] phòng, [10] số thứ tự actor ở phòng đến
              làm chỗ đứng (l.java ad()). Sprite 213 là cửa nhà (mở ra khi lại gần), 223 là mũi tên ở mép map, 203 là cửa hang;
              cửa nhà cây Bích Thủy, cửa đá trong hang... là các sprite khác (197, 277, 280, 305, 312).
      loại 0 với [6] = 9 hoặc 10: lá sen (vương liên) chở Kael qua nước (h.java z() case 9/10, r(); j.java trạng thái 7):
              Kael bước lên từ bờ theo hướng trôi, lá trôi 4 px mỗi khung trên ô nước (thuộc tính 2) tới khi mép lá chạm bờ
              bên kia rồi Kael bước xuống; vị trí lá được lưu lại (t()). [6] = 9 trôi ngang, 10 trôi dọc.
      loại 3: bảo rương (j.java w()): [7] số lượng, [8] bảng (10 là bảng 4 đạo cụ của db.mid), [9] dòng; [6] = 1 là rương khóa
              cần chìa (vật phẩm 17).
    Actor ẩn ([5] = 0) chỉ hiện trong cảnh truyện nên không xuất.
    Huy chương (j.java C, db.mid bảng 2, lệnh sự kiện 53): Thủy Lam Chương (số 3) cho đi trên ô nước (j.java a(byte)).
  - map/original/map_N.mid: ô 16 px; lớp 0 thuộc tính (0 đi được, 1 chặn, 2 nước), lớp 1 và 2 vẽ dưới nhân vật, lớp 3 vẽ trên.
    Mỗi ô: v & 0xFFF là mảnh của mod, (v >> 12) & 7 qua bảng F = [0, 5, 3, 6, 2, 4, 1, 7] (game/d.java) là phép lật/xoay MIDP.
  - mod/original/modInfo.mid, mod_N.mid: mỗi mod là danh sách ảnh (img/decoded) và các mảnh (ảnh, x, y, rộng, cao).
  - script/decoded/data__script__sprite.mid.json và spr/original/spr_N_all(r): hình của sprite N (mảnh, ô ghép, hoạt ảnh).
  - script/original/media.mid: bài nhạc của từng phòng, dòng v[S] + phòng với v = [0, 2, 9, 17, 25, 38, 45, 47, 60, 67, 75, 90]
    (0 là bài VQSV6, tức v6-0; 1-6 là fix-1 … fix-6). script/decoded/data__script__petArea.mid.json: pet hoang dã của phòng,
    đã có trong game dưới tên vùng "S-R" (thuộc tính wildAreas).

Ra Tiled (ô 16 px; game kéo mỗi ô thành ô 20 px như mọi map Tiled). Chỉ dùng những gì Tiled 1.8 trở lên đều đọc được:
  - tiled/tilesets/vqsv6_modN.tsj: bộ gạch của mod N trên một ảnh lưới 16 cột (tiled/tilesets/vqsv6/modN.png), gạch số r là
    mảnh r của mod; lật/xoay bằng cờ lật của Tiled như game gốc.
  - tiled/tilesets/vqsv6_modN_lon.tsj: mảnh lớn hơn ô (cầu, thuyền, vách...), mỗi mảnh một ảnh, đặt bằng đối tượng gạch có góc
    trên trái ở góc trên trái ô; mảnh nào map gốc xoay 90° thì có thêm ảnh đã xoay (Tiled không xoay đối tượng gạch bằng cờ).
  - tiled/tilesets/vqsv6_canh.tsj: nhà, cây, cửa... của mọi phòng, mỗi hình một ảnh; thuộc tính footY là chỗ chân hình.
    Map đặt chúng ở lớp đối tượng "Cảnh vật" có thuộc tính depth = true: tools/import_tiled.py vẽ chúng vào nền và vẽ lại đè lên
    Kael khi Kael đứng phía sau (như game gốc xếp actor theo chiều sâu).
  - tiled/tilesets/vqsv6_nhan_vat.tsj: người dân và pet đi dạo (ảnh ở prototype/assets/characters/vqsv6/, đứng nhìn xuống),
    tiled/tilesets/va_cham_16.tsj: gạch va chạm 16 px (cùng số với va_cham.tsj).
  - Map: Nền 1, Nền 2, Va chạm, Cảnh vật, Trên nhân vật, Đối tượng (Kael, lối đi, người dân với lời thoại gốc, lá sen loại raft
    với thuộc tính huong = ngang/doc, rương gốc loại chest với bag = dòng đạo cụ VQSV6). Map ngoài trời có waterMedal = true:
    có Thủy Lam Chương thì đi được trên nước như game gốc.

Vùng đưa vào game (REGION): Thủy Mộc Thôn (7 phòng ngoài trời của cảnh 1, 4 nhà của cảnh 11) và Bích Thủy Thành (8 phòng của
cảnh 2 tới hang Sơn Động, 4 nhà của cảnh 11), nối với nhau như game gốc. Cửa hang ở Thủy Mộc Thôn hạ 2 (bản gốc dẫn tới
Hỏa Phượng Hoàng, chưa đưa vào) dẫn ra Rừng Rậm Phía Tây (OUTSIDE), nên đi từ rừng vào thì cấp pet hoang dã tăng dần:
Thủy Mộc 5-8, Bích Thủy 8-14, hang 14-16. Tên map, lối ra rừng, huy hiệu và việc đổi tên Neil (nhân vật chính của bản gốc)
thành Kael trong lời thoại là TRIAL.
"""
import argparse
import ast
import functools
import json
import math
import struct
import sys
import zipfile
from pathlib import Path

from PIL import Image, ImageDraw

from import_tiled import FLIP_D, FLIP_H, FLIP_V, apply_flips

ROOT = Path(__file__).resolve().parents[1]
TILED = ROOT / "tiled"
SETS = TILED / "tilesets"
ASSETS = ROOT / "prototype" / "assets"
NPC_DIR = ASSETS / "characters" / "vqsv6"
ZIP = ROOT / "sources" / "game" / "VQSV_FIX_2.7.zip"
APP = "exe/VQSV Liet Hoa Rebuild/app/modules/"
TILED_VERSION = {"version": "1.10", "tiledversion": "1.11.0"}
T = 16
ROOM_ROW = [0, 2, 9, 17, 25, 38, 45, 47, 60, 67, 75, 90]     # game/l.java v: row of a room in media.mid / petArea = v[scene] + room
F = [0, 5, 3, 6, 2, 4, 1, 7]                                 # game/d.java c: the 3 transform bits of a map cell -> MIDP transform
PETS = range(86, 186)                                        # aa.a(): sprites 86-185 are pets (one frame, fixed animation)
SCENERY_FROM = 186
WARP_ARROW, DOOR = 223, 213
RAFT_AXIS = {9: "ngang", 10: "doc"}          # h.java w 9 floats left/right, w 10 up/down (j.java boards it facing 1/3 or 0/2)
CHEST_TABLE = {9: 1, 10: 0, 11: 2, 12: 3}    # h.java F of a chest: 0 = db.mid table 4 (items), 2 = table 3
NPC_MIN_H = 38          # the game draws NPCs 38 px tall: a shorter picture gets empty rows on top so it is not enlarged
# Collision tiles for a 16 px grid: the digits of the game (index.html BLOCK5), like tiled/tilesets/va_cham.tsj (tools/tiled_vqsv5.py)
COLLISION = [("Chặn", 1, (220, 50, 50)), ("Nước sâu", 2, (40, 90, 220)), ("Nước nông", 3, (70, 200, 230)),
             ("Chặn (vách)", 4, (230, 140, 30)), ("Đi được", 0, (60, 200, 90))]
ATTRIBUTE = {1: 1, 2: 2}                                     # layer 0 value -> game digit (1 chặn, 2 nước sâu); 0 đi được

# The rooms that go into the game: (scene, room, file name, map id, title). The source names are the designers' notes
# ("Bắt được Thủy Mộc Thôn", "Nhân vật chính"...), kept in the map property tenGoc; the titles are TRIAL.
REGION = [
    (1, 0, "thuy_moc_thon", "thuy-moc-thon", "Thủy Mộc Thôn"),
    (1, 1, "thuy_moc_dong", "thuy-moc-dong", "Đồng cỏ đông Thủy Mộc"),
    (1, 2, "thuy_moc_ha_1", "thuy-moc-ha-1", "Thủy Mộc Thôn hạ 1"),
    (1, 3, "thuy_moc_ha_2", "thuy-moc-ha-2", "Thủy Mộc Thôn hạ 2"),
    (1, 4, "thuy_moc_duong_ben", "thuy-moc-duong-ben", "Đường ra bến tàu"),
    (1, 5, "thuy_moc_ben_tau", "thuy-moc-ben-tau", "Bến tàu Thủy Mộc Thôn"),
    (1, 6, "thuy_moc_duong_bich_thuy", "thuy-moc-duong-bich-thuy", "Đường đi Bích Thủy"),
    (11, 4, "thuy_moc_nha_stephen", "thuy-moc-nha-stephen", "Nhà Stephen"),
    (11, 5, "thuy_moc_nha_nho", "thuy-moc-nha-nho", "Ngôi nhà nhỏ trong thôn"),
    (11, 6, "thuy_moc_thuong_diem", "thuy-moc-thuong-diem", "Thương Điếm Thôn"),
    (11, 7, "thuy_moc_ma_dau", "thuy-moc-ma-dau", "Mã Đầu Thôn"),
    # Bích Thủy Thành: south of the lotus path, the city on the water, its quarters, and the cave towards Nguyên Mộc
    (2, 0, "bich_thuy_thuong", "bich-thuy-thuong", "Bích Thủy Thành Thượng"),
    (2, 1, "bich_thuy_thanh", "bich-thuy-thanh", "Bích Thủy Thành"),
    (2, 2, "bich_thuy_ha", "bich-thuy-ha", "Bích Thủy Thành Hạ"),
    (2, 3, "bich_thuy_huu_nhat", "bich-thuy-huu-nhat", "Bích Thủy Thành Hữu Nhất"),
    (2, 4, "bich_thuy_huu_thuong", "bich-thuy-huu-thuong", "Bích Thủy Thành Hữu Thượng"),
    (2, 5, "bich_thuy_huu_ha", "bich-thuy-huu-ha", "Bích Thủy Thành Hữu Hạ"),
    (2, 6, "bich_thuy_duong_son_dong", "bich-thuy-duong-son-dong", "Đường đi Sơn Động"),
    (2, 7, "son_dong", "son-dong", "Sơn Động đi Nguyên Mộc"),
    (11, 8, "bich_thuy_thuong_diem", "bich-thuy-thuong-diem", "Bích Thủy Thương Điếm"),
    (11, 9, "bich_thuy_tru_so", "bich-thuy-tru-so", "Trụ sở bí mật"),
    (11, 10, "bich_thuy_nha_jack", "bich-thuy-nha-jack", "Nhà Jack"),
    (11, 11, "bich_thuy_nha_lilia", "bich-thuy-nha-lilia", "Nhà Lilia"),
]
# Left out: 11:14 (the Bích Thủy chief's house; two Hắc Long soldiers guard its door and its people only come in during the story,
# so the door stays a note) and 11:15 "Vô dụng" (unused).
# Rooms left out of the game whose exits lead into the world instead (TRIAL): (scene, room) -> (map id, backX, backY).
# The cave in Thủy Mộc Thôn hạ 2 (to Hỏa Phượng Hoàng 1, scene 10 room 13) comes out at the top edge of Rừng Rậm Phía Tây,
# so the way in from the forest meets the low-level maps first. These links are plain (stepped on), also when not at an edge.
OUTSIDE = {(10, 13): ("tiled-west-forest", 21, 0)}
# The first map with wild pets of each region gives 1 huy hiệu (TRIAL): the lotus path, Bích Thủy Thành Thượng and the cave.
BADGE = {"thuy-moc-duong-bich-thuy", "bich-thuy-thuong", "son-dong"}
HERO = ("Neil", "Kael")                      # the hero of the source game -> the hero of this one, in the townsfolk's lines (TRIAL)


# ---------------------------------------------------------------- reading the source ZIP

@functools.lru_cache(None)
def source():
    if not ZIP.exists():
        sys.exit(f"Không thấy {ZIP.relative_to(ROOT)}")
    return zipfile.ZipFile(ZIP)


def raw(name):
    return source().read(APP + name)


def decoded(name):
    return json.loads(raw(name))


@functools.lru_cache(None)
def mod_info():
    data, pos = raw("mod/original/modInfo.mid"), 1
    out = []
    for _ in range(data[0]):
        count = data[pos]
        out.append(list(struct.unpack_from(f">{count}h", data, pos + 1)))
        pos += 1 + 2 * count
    return out


@functools.lru_cache(None)
def mod(n):
    data = raw(f"mod/original/mod_{n}.mid")
    count = struct.unpack_from(">h", data, 0)[0]
    return [(data[2 + 9 * i],) + struct.unpack_from(">hhhh", data, 3 + 9 * i) for i in range(count)]


@functools.lru_cache(None)
def sheet(i):
    """img_i of the rebuild as RGBA, or None when the game has no such picture (ids from 10000 are built at run time)."""
    try:
        return Image.open(source().open(APP + f"img/decoded/data__img__img_{i}.mid.png")).convert("RGBA")
    except KeyError:
        return None


@functools.lru_cache(None)
def read_map(n):
    """map_n.mid (game/j.java a(int)): mode, mod, width, height, cell size, then layers of (x, y, value) records."""
    data, pos = raw(f"map/original/map_{n}.mid"), 0

    def take(fmt):
        nonlocal pos
        value = struct.unpack_from(fmt, data, pos)[0]
        pos += struct.calcsize(fmt)
        return value
    mode, mod_n = take(">b"), take(">b")
    w = take(">b") if mode == 1 else take(">h")
    h = take(">b") if mode == 1 else take(">h")
    cell, count = take(">b"), take(">b")
    layers = []
    for _ in range(count):
        kind, enc, records = take(">b"), take(">b"), take(">h")
        recs = []
        for _ in range(records):
            x, y = (take(">b"), take(">b")) if mode == 1 else (take(">h"), take(">h"))
            recs.append((x, y, take(">h")))
        layers.append((kind, enc, recs))
    return {"n": n, "mod": mod_n, "w": w, "h": h, "cell": cell, "layers": layers}


@functools.lru_cache(None)
def scene(s):
    return decoded(f"event/decoded/data__event__scene_{s}.mid.json")


def scenes():
    names = source().namelist()
    return [s for s in range(64) if f"{APP}event/decoded/data__event__scene_{s}.mid.json" in names]


def room(s, r):
    return scene(s)["rooms"][r]


@functools.lru_cache(None)
def sprite_images():
    return {row[0]: row[1:] for row in decoded("script/decoded/data__script__sprite.mid.json")["rows"] if row and row[0] >= 0}


@functools.lru_cache(None)
def spr(sid):
    """spr_N_all(r) (aa.a): frames (picture slot, x, y, w, h), cells (frame, dx, dy, flip), animations (ticks, cell),
    then two box tables (cell, x, y, w, h). None when the sprite has no file."""
    try:
        blob = raw(f"spr/original/spr_{sid}_all(r)")
    except KeyError:
        return None
    pos = 0

    def short():
        nonlocal pos
        value = struct.unpack_from(">h", blob, pos)[0]
        pos += 2
        return value

    def flat():
        n, cols = short(), short()
        return [[short() for _ in range(cols)] for _ in range(n)]

    def matrix():
        n, cols = short(), short()
        return [[short() for _ in range(short() * cols)] for _ in range(n)]
    frames, cells, anims, hit, boxes = flat(), matrix(), matrix(), flat(), flat()
    return {"frames": frames, "cells": cells, "anims": anims, "hit": hit, "boxes": boxes}


@functools.lru_cache(None)
def part_transform():
    """apply_source_transform() of tools/decode_vqsv5_npc2_animations.py (the flip codes of sprite cells), without running that tool."""
    src = (ROOT / "tools" / "decode_vqsv5_npc2_animations.py").read_text(encoding="utf-8")
    keep = [n for n in ast.parse(src).body if isinstance(n, ast.FunctionDef) and n.name == "apply_source_transform"]
    env = {"Image": Image}
    exec(compile(ast.Module(body=keep, type_ignores=[]), "decode_vqsv5_npc2_animations.py", "exec"), env)
    return env["apply_source_transform"]


@functools.lru_cache(None)
def npc_lines():
    return decoded("script/decoded/data__script__npcDialog.mid.json")["rows"]


@functools.lru_cache(None)
def media():
    blob, rows, pos = raw("script/original/media.mid"), [], 2
    for _ in range(struct.unpack_from(">h", blob, 0)[0]):
        size = struct.unpack_from(">h", blob, pos)[0]
        rows.append(struct.unpack_from(f">{size}b", blob, pos + 2))
        pos += 2 + size
    return rows


@functools.lru_cache(None)
def pet_area():
    return {(row[0], row[1]): row for row in decoded("script/decoded/data__script__petArea.mid.json")["rows"]}


@functools.lru_cache(None)
def db_tables():
    return decoded("script/decoded/data__script__db.mid.json")["groups"]


@functools.lru_cache(None)
def strings():
    return decoded("script/decoded/data__script__chs.mid.json")["rows"]


def item_name(row):
    """Name of row `row` of db.mid table 4 (the items: balls, food, stones...), from the strings of chs.mid."""
    return strings()[db_tables()[4][row][0]][0]


@functools.lru_cache(None)
def pet_names():
    """VQSV6 pet name by its walking sprite (source_ids.sprite_key of the unified roster)."""
    path = ROOT / "prototype" / "data" / "pet_roster_v1.json"
    names = {}
    if path.exists():
        for rec in json.loads(path.read_text(encoding="utf-8")).get("records", []):
            key = (rec.get("source_ids") or {}).get("sprite_key")
            if (rec.get("source_ids") or {}).get("game") == "VQSV6" and key is not None:
                names.setdefault(key, rec["display_name"])
    return names


def room_song(s, r):
    row = media()[ROOM_ROW[s] + r] if s < len(ROOM_ROW) and ROOM_ROW[s] + r < len(media()) else None
    return None if row is None or row[1] < 0 else ("v6-0" if row[1] == 0 else f"fix-{row[1]}")


def room_wild(s, r):
    row = pet_area().get((s, r))
    return f"{s}-{r}" if row and row[2] > 0 else None


# ---------------------------------------------------------------- pictures

def midp(img, code):
    """MIDP Sprite.TRANS_*: 0 none, 1 mirror + rot180, 2 mirror, 3 rot180, 4 mirror + rot270, 5 rot90, 6 rot270, 7 mirror + rot90
    (rotations clockwise; the mirror first)."""
    T_ = Image.Transpose
    steps = {0: (), 1: (T_.FLIP_LEFT_RIGHT, T_.ROTATE_180), 2: (T_.FLIP_LEFT_RIGHT,), 3: (T_.ROTATE_180,),
             4: (T_.FLIP_LEFT_RIGHT, T_.ROTATE_90), 5: (T_.ROTATE_270,), 6: (T_.ROTATE_90,), 7: (T_.FLIP_LEFT_RIGHT, T_.ROTATE_270)}[code]
    for step in steps:
        img = img.transpose(step)
    return img


@functools.lru_cache(None)
def flag_table():
    """MIDP transform -> Tiled flip flags, found by comparing pictures."""
    probe = Image.new("RGBA", (3, 5))
    probe.putdata([(i * 13 % 256, i * 41 % 256, i * 7 % 256, 255) for i in range(15)])
    table = {}
    for code in range(8):
        want = midp(probe, code)
        for flags in (0, FLIP_H, FLIP_V, FLIP_H | FLIP_V, FLIP_D, FLIP_D | FLIP_H, FLIP_D | FLIP_V, FLIP_D | FLIP_H | FLIP_V):
            got = apply_flips(probe, flags)
            if got.size == want.size and got.tobytes() == want.tobytes():
                table[code] = flags
                break
        assert code in table, f"no Tiled flips for MIDP transform {code}"
    return table


def cell_of_anim(sid, anim):
    """The cell shown first by animation `anim` (the actor's [2]); pets always show their first cell (aa.a)."""
    data = spr(sid)
    if not data or not data["cells"]:
        return None
    if sid in PETS:
        return 0
    anims = data["anims"]
    row = anims[anim] if 0 <= anim < len(anims) and anims[anim] else next((a for a in anims if a), None)
    return row[1] if row and 0 <= row[1] < len(data["cells"]) else 0


@functools.lru_cache(None)
def compose(sid, cell):
    """(picture, left, top) of a sprite cell; left and top place the picture from the actor's foot point. None if it has no picture."""
    data = spr(sid)
    if not data or cell is None or not (0 <= cell < len(data["cells"])):
        return None
    pics = [sheet(i) for i in sprite_images().get(sid, [])]
    row, parts = data["cells"][cell], []
    for i in range(0, len(row) - 3, 4):
        fid, dx, dy, flag = row[i:i + 4]
        if not 0 <= fid < len(data["frames"]):
            continue
        slot, x, y, w, h = data["frames"][fid]
        if not 0 <= slot < len(pics) or pics[slot] is None or w <= 0 or h <= 0 or x + w > pics[slot].width or y + h > pics[slot].height:
            continue
        parts.append((part_transform()(pics[slot].crop((x, y, x + w, y + h)), flag & 7), dx, dy))
    if not parts:
        return None
    x0, y0 = min(dx for _, dx, _ in parts), min(dy for _, _, dy in parts)
    x1, y1 = max(dx + p.width for p, dx, _ in parts), max(dy + p.height for p, _, dy in parts)
    pic = Image.new("RGBA", (x1 - x0, y1 - y0))
    for p, dx, dy in parts:
        pic.alpha_composite(p, (dx - x0, dy - y0))
    box = pic.getbbox()
    if not box:
        return None
    return pic.crop(box), x0 + box[0], y0 + box[1]


def box_of(sid, cell):
    """The sprite's own box for a cell (5th table of the spr file; what touching a warp is tested against), or None."""
    data = spr(sid)
    for row in (data or {}).get("boxes", []):
        if row[0] == cell:
            return row[1:5]
    return None


def is_npc(sid):
    return sid < SCENERY_FROM


def visible_actors(s, r):
    """(index, values) of the actors shown when the room opens: kind 0 and 1 with [5] = 1."""
    return [(i, a["values"]) for i, a in enumerate(room(s, r)["actors"]) if a["kind"] in (0, 1) and a["values"][5] == 1]


def scenery_actor(v):
    """Kind 0 scenery, and the visible warps (doors, cave mouths); not the arrows of map edges."""
    return (v[0] == 0 and not is_npc(v[1])) or (v[0] == 1 and v[1] != WARP_ARROW)


def is_raft(v):
    """A lotus leaf that carries Kael over the water (kind 0, [6] = 9 or 10)."""
    return v[0] == 0 and not is_npc(v[1]) and v[6] in RAFT_AXIS


def all_scenery():
    """Every (sprite, cell) a room shows as scenery, over all scenes: the content of tiled/tilesets/vqsv6_canh.tsj."""
    seen = set()
    for s in scenes():
        for r in range(len(scene(s)["rooms"])):
            for _, v in visible_actors(s, r):
                if scenery_actor(v):
                    cell = cell_of_anim(v[1], v[2])
                    if cell is not None and compose(v[1], cell):
                        seen.add((v[1], cell))
    return sorted(seen)


def npc_sprites():
    """Every townsfolk and pet sprite with a picture: the content of tiled/tilesets/vqsv6_nhan_vat.tsj."""
    return [sid for sid in range(SCENERY_FROM) if compose(sid, cell_of_anim(sid, 0))]


def npc_picture(sid):
    """Standing frame of a townsperson or pet, feet at the bottom, at least NPC_MIN_H px tall (empty rows on top)."""
    pic, _, _ = compose(sid, cell_of_anim(sid, 0))
    if pic.height >= NPC_MIN_H:
        return pic
    out = Image.new("RGBA", (pic.width, NPC_MIN_H))
    out.alpha_composite(pic, (0, NPC_MIN_H - pic.height))
    return out


# ---------------------------------------------------------------- tilesets

def save_png(img, path):
    """Write only when the pixels changed, so a rerun leaves the files (and git) alone."""
    path.parent.mkdir(parents=True, exist_ok=True)
    if path.exists():
        old = Image.open(path)
        if old.size == img.size and old.convert("RGBA").tobytes() == img.convert("RGBA").tobytes():
            return
    img.save(path, optimize=True)


def write_json(path, data, compact=False):
    path.parent.mkdir(parents=True, exist_ok=True)
    text = json.dumps(data, ensure_ascii=False, separators=(",", ":")) if compact else json.dumps(data, ensure_ascii=False, indent=1)
    path.write_text(text + "\n", encoding="utf-8")


def mod_tileset_name(n):
    return f"vqsv6_mod{n}"


COLS = 16               # columns of a mod's grid picture


def piece(n, r):
    """Piece r of mod n as a picture, or None when it lies in a picture the game builds at run time."""
    slot, x, y, w, h = mod(n)[r]
    images = mod_info()[n]
    pic = sheet(images[slot]) if 0 <= slot < len(images) else None
    if pic is None or w <= 0 or h <= 0 or x + w > pic.width or y + h > pic.height:
        return None
    return pic.crop((x, y, x + w, y + h))


@functools.lru_cache(None)
def big_pieces(n):
    """Pieces of mod n bigger than a cell: they cannot sit in the grid, so maps place them as tile objects."""
    return frozenset(r for r, (_, _, _, w, h) in enumerate(mod(n)) if (w > T or h > T) and piece(n, r) is not None)


@functools.lru_cache(None)
def turned_uses():
    """(mod, piece) -> the turning transforms (MIDP 4-7) a map gives a big piece: Tiled cannot turn a tile object by flip
    flags, so those get pictures of their own."""
    out = {}
    for n in range(256):
        try:
            m = read_map(n)
        except KeyError:
            break
        for kind, _, recs in m["layers"]:
            for _, _, v in recs:
                r, code = v & 0xFFF, F[(v >> 12) & 7]
                if kind and code >= 4 and r in big_pieces(m["mod"]):
                    out.setdefault((m["mod"], r), set()).add(code)
    return out


def export_tilesets():
    """Every mod as a tileset over its pictures, the scenery and townsfolk pictures, and 16 px collision tiles."""
    SETS.mkdir(parents=True, exist_ok=True)
    keep = set()
    for n in range(len(mod_info())):
        pieces = mod(n)
        rows = max(1, -(-len(pieces) // COLS))
        grid = Image.new("RGBA", (COLS * T, rows * T))
        for r in range(len(pieces)):
            pic = piece(n, r)
            if pic is not None and r not in big_pieces(n):
                grid.alpha_composite(pic, ((r % COLS) * T, (r // COLS) * T))
        save_png(grid, SETS / "vqsv6" / f"mod{n}.png")
        keep.add(f"mod{n}.png")
        write_json(SETS / f"{mod_tileset_name(n)}.tsj", {
            "type": "tileset", **TILED_VERSION, "name": mod_tileset_name(n), "tilewidth": T, "tileheight": T, "tilecount": rows * COLS,
            "columns": COLS, "margin": 0, "spacing": 0, "image": f"vqsv6/mod{n}.png", "imagewidth": COLS * T, "imageheight": rows * T,
            "properties": [{"name": "ghichu", "type": "string", "value": f"Bộ gạch số {n} của VQSV Liệt Hỏa Rebuild (mod_{n}.mid): gạch số r là mảnh r "
                            "của mod, ô 16 px; mảnh lớn hơn ô nằm ở bộ " + f"{mod_tileset_name(n)}_lon; xuất bởi tools/tiled_vqsv6.py"}]})
        tiles = []
        for r in sorted(big_pieces(n)):
            for code in [0] + sorted(turned_uses().get((n, r), ())):
                pic = midp(piece(n, r), code)
                name = f"mod{n}_{r}.png" if code == 0 else f"mod{n}_{r}_{code}.png"
                save_png(pic, SETS / "vqsv6" / name)
                keep.add(name)
                tiles.append({"id": r * 8 + code, "image": f"vqsv6/{name}", "imagewidth": pic.width, "imageheight": pic.height,
                              "properties": [{"name": "manh", "type": "int", "value": r}] + ([{"name": "xoay", "type": "int", "value": code}] if code else [])})
        if tiles:
            write_json(SETS / f"{mod_tileset_name(n)}_lon.tsj", {
                "type": "tileset", **TILED_VERSION, "name": f"{mod_tileset_name(n)}_lon", "tilewidth": max(t["imagewidth"] for t in tiles),
                "tileheight": max(t["imageheight"] for t in tiles), "tilecount": len(tiles), "columns": 0, "margin": 0, "spacing": 0,
                "grid": {"orientation": "orthogonal", "width": T, "height": T}, "tiles": tiles,
                "properties": [{"name": "ghichu", "type": "string", "value": f"Mảnh lớn hơn ô 16 px của mod_{n}.mid (gạch số 8 × mảnh + phép xoay MIDP); "
                                "đặt bằng đối tượng gạch, góc trên trái của mảnh ở góc trên trái ô như game gốc"}]})
        elif (SETS / f"{mod_tileset_name(n)}_lon.tsj").exists():
            (SETS / f"{mod_tileset_name(n)}_lon.tsj").unlink()
    for stale in (SETS / "vqsv6").glob("*.png"):
        if stale.name not in keep:
            stale.unlink()
    # scenery: houses, trees, doors... of every room, with the foot point the game sorts them by
    tiles, folder = [], SETS / "vqsv6_canh"
    keep = set()
    for i, (sid, cell) in enumerate(all_scenery()):
        pic, left, top = compose(sid, cell)
        name = f"{sid}_{cell}.png"
        keep.add(name)
        save_png(pic, folder / name)
        tiles.append({"id": i, "image": f"vqsv6_canh/{name}", "imagewidth": pic.width, "imageheight": pic.height,
                      "properties": [{"name": "footY", "type": "int", "value": -top}, {"name": "footX", "type": "int", "value": -left},
                                     {"name": "sprite", "type": "int", "value": sid}, {"name": "cell", "type": "int", "value": cell}]})
    for stale in folder.glob("*.png"):
        if stale.name not in keep:
            stale.unlink()
    write_json(SETS / "vqsv6_canh.tsj", {
        "type": "tileset", **TILED_VERSION, "name": "vqsv6_canh", "tilewidth": max(t["imagewidth"] for t in tiles),
        "tileheight": max(t["imageheight"] for t in tiles), "tilecount": len(tiles), "columns": 0, "margin": 0, "spacing": 0,
        "grid": {"orientation": "orthogonal", "width": T, "height": T}, "tiles": tiles,
        "properties": [{"name": "ghichu", "type": "string", "value": "Nhà, cây, cửa... của VQSV Liệt Hỏa Rebuild. Đặt vào lớp đối tượng "
                        "có thuộc tính depth = true để chúng che Kael khi Kael đứng sau (footY: chỗ chân hình, tính từ mép trên)"}]})
    # townsfolk and pets, pictures in the game's assets so the importer takes them as the NPC's art
    tiles, keep = [], set()
    for i, sid in enumerate(npc_sprites()):
        pic = npc_picture(sid)
        save_png(pic, NPC_DIR / f"{sid}.png")
        keep.add(f"{sid}.png")
        name = pet_names().get(sid, "Sủng vật") if sid in PETS else f"Người dân {sid}"
        tiles.append({"id": i, "image": f"../../prototype/assets/characters/vqsv6/{sid}.png", "imagewidth": pic.width, "imageheight": pic.height,
                      "properties": [{"name": "ten", "type": "string", "value": name}, {"name": "sprite", "type": "int", "value": sid}]})
    for stale in NPC_DIR.glob("*.png"):
        if stale.name not in keep:
            stale.unlink()
    write_json(SETS / "vqsv6_nhan_vat.tsj", {
        "type": "tileset", **TILED_VERSION, "name": "vqsv6_nhan_vat", "tilewidth": max(t["imagewidth"] for t in tiles),
        "tileheight": max(t["imageheight"] for t in tiles), "tilecount": len(tiles), "columns": 0, "margin": 0, "spacing": 0,
        "grid": {"orientation": "orthogonal", "width": T, "height": T}, "tiles": tiles})
    # collision tiles, 16 px
    pic = Image.new("RGBA", (T * len(COLLISION), T), (0, 0, 0, 0))
    pen = ImageDraw.Draw(pic)
    for i, (_, digit, rgb) in enumerate(COLLISION):
        x = i * T
        pen.rectangle((x, 0, x + T - 1, T - 1), fill=rgb + (110,), outline=rgb + (255,))
        if digit in (1, 4):
            pen.line((x + 3, 3, x + T - 4, T - 4), fill=rgb + (255,), width=2)
            pen.line((x + T - 4, 3, x + 3, T - 4), fill=rgb + (255,), width=2)
        elif digit == 0:
            pen.ellipse((x + 5, 5, x + T - 6, T - 6), outline=rgb + (255,), width=2)
        else:
            for wy in (5, 10):
                pen.line((x + 3, wy, x + 7, wy + 2, x + 12, wy), fill=(255, 255, 255, 220), width=1)
    save_png(pic, SETS / "va_cham_16.png")
    write_json(SETS / "va_cham_16.tsj", {
        "type": "tileset", **TILED_VERSION, "name": "va_cham_16", "tilewidth": T, "tileheight": T, "tilecount": len(COLLISION),
        "columns": len(COLLISION), "margin": 0, "spacing": 0, "image": "va_cham_16.png", "imagewidth": pic.width, "imageheight": T,
        "tiles": [{"id": i, "type": "collision", "properties": [{"name": "terrain", "type": "int", "value": digit}, {"name": "ten", "type": "string", "value": name}]}
                  for i, (name, digit, _) in enumerate(COLLISION)]})


# ---------------------------------------------------------------- one room as a Tiled map

class RoomExport:
    def __init__(self, s, r, ids=None, titles=None):
        """ids: (scene, room) -> map id of every room exported with this one (their warps become links); titles: map id -> title."""
        self.s, self.r = s, r
        self.room = room(s, r)
        self.m = read_map(self.room["unknown_ab"])
        self.W, self.H = self.m["w"], self.m["h"]
        self.ids = ids or {}
        self.titles = titles or {}
        self.notes = []
        self.next_object = 1
        self.grid = [["0"] * self.W for _ in range(self.H)]
        for kind, _, recs in self.m["layers"]:
            if kind == 0:
                for x, y, v in recs:
                    if 0 <= x < self.W and 0 <= y < self.H and v in ATTRIBUTE:
                        self.grid[y][x] = str(ATTRIBUTE[v])
        self.scenery = all_scenery()
        self.npcs = npc_sprites()

    def obj(self, **fields):
        o = {"id": self.next_object, "rotation": 0, "visible": True, **fields}
        self.next_object += 1
        return o

    # -- tiles
    def tile_layers(self, big_first):
        """Tile layers for map layers 1 and 2 (below) and 3, 4 (above), and an object layer for the pieces bigger than a cell."""
        n, flags = self.m["mod"], flag_table()
        pieces, out = mod(n), []
        for name, kinds, above in [("Nền", [1, 2], False), ("Trên nhân vật", [3, 4], True)]:
            number = 0
            for kind, _, recs in self.m["layers"]:
                if kind not in kinds or not recs:
                    continue
                grids, big = [], []
                for x, y, v in recs:
                    r, code = v & 0xFFF, F[(v >> 12) & 7]
                    if not (0 <= r < len(pieces)) or not (0 <= x < self.W and 0 <= y < self.H) or piece(n, r) is None:
                        continue
                    if r in big_pieces(n):           # top-left corner on the cell's top-left corner, as the game draws it
                        w, h = midp(piece(n, r), code).size
                        gid = big_first + r * 8 + (code if code >= 4 else 0) | (flags[code] if code < 4 else 0)
                        big.append(self.obj(gid=gid, x=x * T, y=y * T + h, width=w, height=h))
                        continue
                    level = 0
                    while level < len(grids) and grids[level][y * self.W + x]:
                        level += 1                       # one tile per cell and layer: a second piece goes one layer up
                    while len(grids) <= level:
                        grids.append([0] * (self.W * self.H))
                    grids[level][y * self.W + x] = (1 + r) | flags[code]
                for g in grids:
                    number += 1
                    out.append(("tile", f"{name} {number}", g, above))
                if big:
                    number += 1
                    out.append(("objects", f"{name} {number} (mảnh lớn)", big, above))
        return out

    # -- actors
    def scenery_objects(self, first):
        objs = []
        index = {key: i for i, key in enumerate(self.scenery)}
        for i, v in sorted(visible_actors(self.s, self.r), key=lambda t: (t[1][4], t[1][3])):
            if not scenery_actor(v) or is_raft(v):
                continue
            cell = cell_of_anim(v[1], v[2])
            if (v[1], cell) not in index:
                continue
            pic, left, top = compose(v[1], cell)
            objs.append(self.obj(gid=first + index[(v[1], cell)], x=v[3] + left, y=v[4] + top + pic.height, width=pic.width, height=pic.height,
                                 name="", properties=[{"name": "actor", "type": "int", "value": i}]))
        return objs

    def raft_objects(self, first):
        """The lotus leaves as objects of type raft, with their picture and the way they float (huong)."""
        objs, index = [], {key: i for i, key in enumerate(self.scenery)}
        for i, v in visible_actors(self.s, self.r):
            if not is_raft(v):
                continue
            cell = cell_of_anim(v[1], v[2])
            if (v[1], cell) not in index:
                continue
            pic, left, top = compose(v[1], cell)
            objs.append(self.obj(type="raft", name="Lá sen", gid=first + index[(v[1], cell)], x=v[3] + left, y=v[4] + top + pic.height,
                                 width=pic.width, height=pic.height,
                                 properties=[{"name": "huong", "type": "string", "value": RAFT_AXIS[v[6]]},
                                             {"name": "actor", "type": "int", "value": i}]))
        return objs

    def chest_objects(self):
        """The treasure chests (kind 3) on the cell of their foot, with the item of db.mid table 4 they hold."""
        objs = []
        for i, a in enumerate(self.room["actors"]):
            v = a["values"]
            if a["kind"] != 3 or v[5] != 1:
                continue
            table, row, count = CHEST_TABLE.get(v[8], v[8]), v[9], v[7]
            x, y = v[3] // T, (v[4] - 1) // T
            if table != 0 or not (0 <= x < self.W and 0 <= y < self.H):
                self.notes.append(f"rương #{i} (bảng {table}, dòng {row}) không xuất")
                continue
            props_ = [{"name": "id", "type": "string", "value": f"lh-{i}"}, {"name": "bag", "type": "int", "value": row},
                      {"name": "quantity", "type": "int", "value": count}, {"name": "name", "type": "string", "value": item_name(row)}]
            if v[6] == 1:                               # a locked chest: the source wants the key (item 17); opened freely here (TRIAL)
                props_.append({"name": "khoa", "type": "bool", "value": True})
            objs.append(self.obj(type="chest", name=item_name(row), x=x * T, y=y * T, width=T, height=T, properties=props_))
        return objs

    def npc_objects(self, first):
        names, lines, objs = self.room["post_actor_strings"], npc_lines(), []
        index = {sid: i for i, sid in enumerate(self.npcs)}
        for i, v in visible_actors(self.s, self.r):
            if v[0] != 0 or not is_npc(v[1]) or v[1] not in index:
                continue
            if not (0 <= v[3] < self.W * T and 0 < v[4] <= self.H * T + T // 2):
                continue
            if v[1] in PETS:
                name, said = pet_names().get(v[1], "Sủng vật"), ["..."]
            else:
                name = names[v[12]] if 0 <= v[12] < len(names) else "Người dân"
                said = list(lines[v[11]]) if 0 <= v[11] < len(lines) else ["..."]
            said = [line.replace(HERO[0], HERO[1]).strip() for line in said if line and line.strip()] or ["..."]
            pic = npc_picture(v[1])
            objs.append(self.obj(type="npc", name=name, gid=first + index[v[1]], x=v[3] - pic.width / 2, y=min(v[4], self.H * T),
                                 width=pic.width, height=pic.height,
                                 properties=[{"name": "dialogue", "type": "string", "value": "\n".join(said)},
                                             {"name": "actor", "type": "int", "value": i}]))
        return objs

    def warp_cells(self, v):
        """(edge, cells) for a warp at a map edge: the open cells of that edge the warp's box touches; (None, [cell]) otherwise."""
        sid, j, k = v[1], v[3], v[4]
        cell = cell_of_anim(sid, v[2])
        box = box_of(sid, cell) or [-T // 2, -T, T, T]
        x0, y0, x1, y1 = j + box[0], k + box[1], j + box[0] + box[2], k + box[1] + box[3]
        dist = {"left": j, "right": self.W * T - j, "top": k, "bottom": self.H * T - k}
        edge = min(dist, key=dist.get)
        if sid == WARP_ARROW and dist[edge] <= 2 * T:
            cols = range(max(0, x0 // T), min(self.W, -(-x1 // T)))
            rows = range(max(0, y0 // T), min(self.H, -(-y1 // T)))
            if edge in ("left", "right"):
                line = [(0 if edge == "left" else self.W - 1, y) for y in rows]
            else:
                line = [(x, 0 if edge == "top" else self.H - 1) for x in cols]
            cells = [(x, y) for x, y in line if self.grid[y][x] == "0"]
            if cells:
                return edge, cells
        found = compose(sid, cell)
        if found:                                       # a door or a hole: the middle of its picture
            pic, left, top = found
            cx, cy = (j + left + pic.width / 2) // T, (k + top + pic.height / 2) // T
        else:
            cx, cy = j // T, (k - 1) // T
        return None, [(int(min(self.W - 1, max(0, cx))), int(min(self.H - 1, max(0, cy))))]

    def link_objects(self):
        objs, arrival = [], None
        for i, v in visible_actors(self.s, self.r):
            if v[0] != 1:
                continue
            target_room = (v[8], v[9])
            if not (0 <= v[3] <= self.W * T and 0 <= v[4] <= self.H * T + T):
                self.notes.append(f"lối #{i} sang cảnh {v[8]} phòng {v[9]} nằm ngoài map, bỏ qua")
                continue
            edge, cells = self.warp_cells(v)
            back = None
            if target_room in self.ids:
                target = self.ids[target_room]
            elif target_room in OUTSIDE:
                target, *back = OUTSIDE[target_room]
            else:
                self.notes.append(f"lối #{i} sang cảnh {v[8]} phòng {v[9]} ({cells[0]}) chưa có map trong game, chỉ để ghi chú")
                x, y = cells[0]
                objs.append(self.obj(name=f"→ cảnh {v[8]} phòng {v[9]}", x=x * T, y=y * T, width=T, height=T,
                                     properties=[{"name": "ghichu", "type": "string", "value": "Lối của game gốc tới một phòng chưa đưa vào game"}]))
                continue
            props_ = [{"name": "target", "type": "string", "value": target}]
            if back:
                props_ += [{"name": "backX", "type": "int", "value": back[0]}, {"name": "backY", "type": "int", "value": back[1]}]
            if target_room in OUTSIDE:                  # a way out into the world: stepped on, like an edge
                kind = "link"
            elif edge is None:                          # a door into a house
                kind = "door"
            elif self.s == 11 and target_room[0] != 11:  # the way out of a house (scene 11 holds the rooms inside houses)
                kind, cells = "exit", [cells[len(cells) // 2]]
            else:
                kind = "link"
            runs = []
            for x, y in cells:                          # neighbouring cells -> one rectangle
                if runs and ((runs[-1][2] == x and runs[-1][3] + 1 == y) or (runs[-1][3] == y and runs[-1][2] + 1 == x)):
                    runs[-1][2:] = [x, y]
                else:
                    runs.append([x, y, x, y])
            for x0, y0, x1, y1 in runs:
                objs.append(self.obj(type=kind, name=self.titles.get(target, target), x=x0 * T, y=y0 * T,
                                     width=(x1 - x0 + 1) * T, height=(y1 - y0 + 1) * T, properties=props_))
            if arrival is None:
                arrival = self.inward(*cells[0], edge)
        return objs, arrival

    def inward(self, x, y, edge):
        step = {"left": (1, 0), "right": (-1, 0), "top": (0, 1), "bottom": (0, -1)}.get(edge, (0, 1))
        for dx, dy in [step, (0, 1), (1, 0), (-1, 0), (0, -1)]:
            nx, ny = x + dx, y + dy
            if 0 <= nx < self.W and 0 <= ny < self.H and self.grid[ny][nx] == "0":
                return nx, ny
        return x, y

    # -- the map
    def tmj(self, map_id, title, wild=True):
        n = self.m["mod"]
        tilesets, firstgid = [{"firstgid": 1, "source": f"../tilesets/{mod_tileset_name(n)}.tsj"}], 1 + max(1, -(-len(mod(n)) // COLS)) * COLS
        big_first = firstgid
        if big_pieces(n):
            tilesets.append({"firstgid": big_first, "source": f"../tilesets/{mod_tileset_name(n)}_lon.tsj"})
            firstgid += (max(big_pieces(n)) + 1) * 8
        collision_first = firstgid
        tilesets.append({"firstgid": collision_first, "source": "../tilesets/va_cham_16.tsj"})
        firstgid += len(COLLISION)
        scenery_first = firstgid
        tilesets.append({"firstgid": scenery_first, "source": "../tilesets/vqsv6_canh.tsj"})
        firstgid += len(self.scenery)
        npc_first = firstgid
        tilesets.append({"firstgid": npc_first, "source": "../tilesets/vqsv6_nhan_vat.tsj"})

        layers, next_layer = [], 1

        def add(layer):
            nonlocal next_layer
            layers.append({"id": next_layer, "x": 0, "y": 0, "opacity": 1, "visible": True, **layer})
            next_layer += 1
        tiles = self.tile_layers(big_first)
        digits = [c[1] for c in COLLISION]
        collision = [0 if c == "0" else collision_first + digits.index(int(c)) for row in self.grid for c in row]
        for kind, name, data, above in [t for t in tiles if not t[3]]:
            add({"name": name, "type": "tilelayer", "width": self.W, "height": self.H, "data": data} if kind == "tile"
                else {"name": name, "type": "objectgroup", "draworder": "index", "objects": data})
        add({"name": "Va chạm", "type": "tilelayer", "width": self.W, "height": self.H, "data": collision})
        # in the order of their feet, as the game sorts its actors (draworder index: Tiled keeps that order instead of sorting by bottom)
        add({"name": "Cảnh vật", "type": "objectgroup", "draworder": "index", "objects": self.scenery_objects(scenery_first),
             "properties": [{"name": "depth", "type": "bool", "value": True}]})
        for kind, name, data, above in [t for t in tiles if t[3]]:
            extra = {"properties": [{"name": "above", "type": "bool", "value": True}]}
            add({"name": name, "type": "tilelayer", "width": self.W, "height": self.H, "data": data, **extra} if kind == "tile"
                else {"name": name, "type": "objectgroup", "draworder": "index", "objects": data, **extra})
        links, arrival = self.link_objects()
        objects = links + self.npc_objects(npc_first) + self.raft_objects(scenery_first) + self.chest_objects()
        if arrival:
            objects.insert(0, self.obj(type="player", name="Kael", x=arrival[0] * T + T / 2, y=arrival[1] * T + T / 2, point=True))
        add({"name": "Đối tượng", "type": "objectgroup", "draworder": "topdown", "objects": objects})

        song, area = room_song(self.s, self.r), room_wild(self.s, self.r)
        props_ = [{"name": "id", "type": "string", "value": map_id}, {"name": "title", "type": "string", "value": title},
                  {"name": "tenGoc", "type": "string", "value": self.room["room_name"]},
                  {"name": "lietHoa", "type": "string", "value": f"cảnh {self.s} phòng {self.r}, map_{self.m['n']}.mid"},
                  {"name": "autoBlock", "type": "bool", "value": False}]
        if song:
            props_.append({"name": "music", "type": "string", "value": song})
        if wild and area:
            props_.append({"name": "wildAreas", "type": "string", "value": area})
        if map_id in BADGE:
            props_.append({"name": "badge", "type": "bool", "value": True})
        if self.s != 11:                                # outdoors the Thủy Lam Chương lets Kael walk on the water
            props_.append({"name": "waterMedal", "type": "bool", "value": True})
        return {"type": "map", **TILED_VERSION, "orientation": "orthogonal", "renderorder": "right-down", "width": self.W, "height": self.H,
                "tilewidth": T, "tileheight": T, "infinite": False, "backgroundcolor": "#000000" if self.s == 11 else "#1c2e22",
                "nextlayerid": next_layer, "nextobjectid": self.next_object, "compressionlevel": -1,
                "properties": props_, "tilesets": tilesets, "layers": layers}


def write_map(tmj, path):
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    text = json.dumps(tmj, ensure_ascii=False, separators=(",", ":"))
    path.write_text(text.replace(',"layers":[', ',\n"layers":[\n').replace('},{"id"', '},\n{"id"') + "\n", encoding="utf-8")
    return path


def export_region():
    ids = {(s, r): map_id for s, r, _, map_id, _ in REGION}
    titles = {map_id: title for *_, map_id, title in REGION}
    written = []
    for s, r, name, map_id, title in REGION:
        export = RoomExport(s, r, ids, titles)
        written.append((write_map(export.tmj(map_id, title), TILED / "maps" / f"{name}.tmj"), export.notes))
    return written


def main():
    ap = argparse.ArgumentParser(description="Xuất map VQSV Liệt Hỏa Rebuild sang Tiled")
    ap.add_argument("what", nargs="?", default="all", choices=["all", "tilesets", "room"])
    ap.add_argument("scene", nargs="?", type=int)
    ap.add_argument("room", nargs="?", type=int)
    ap.add_argument("--out", help="file .tmj ghi ra khi xuất một phòng (mặc định tiled/maps/lh_S_R.tmj)")
    args = ap.parse_args()
    if args.what in ("all", "tilesets"):
        export_tilesets()
        print(f"Đã xuất {len(mod_info())} bộ gạch, {len(all_scenery())} hình cảnh vật và {len(npc_sprites())} hình người dân/pet")
    if args.what == "all":
        for path, notes in export_region():
            print(f"  {path.relative_to(ROOT)}")
            for note in notes:
                print(f"    chú ý: {note}")
        print(f"Đã xuất {len(REGION)} phòng Thủy Mộc Thôn và Bích Thủy Thành vào tiled/maps/. Chạy python3 tools/import_tiled.py để đưa vào game.")
    if args.what == "room":
        if args.scene is None or args.room is None:
            ap.error("cần số cảnh và số phòng, vd: room 2 1")
        if not (SETS / "vqsv6_canh.tsj").exists():
            export_tilesets()
        out = Path(args.out) if args.out else TILED / "maps" / f"lh_{args.scene}_{args.room}.tmj"
        if out.resolve().parent != (TILED / "maps").resolve():
            sys.exit("--out phải nằm trong tiled/maps/ (map tham chiếu bộ gạch bằng ../tilesets/)")
        export = RoomExport(args.scene, args.room)
        name = export.room["room_name"]
        print("Đã xuất", write_map(export.tmj(f"lh-{args.scene}-{args.room}", name), out))
        for note in export.notes:
            print(f"  chú ý: {note}")


if __name__ == "__main__":
    main()
