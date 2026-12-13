"""Nhạc nền: chuyển 16 bản MIDI gốc sang prototype/data/music.js để prototype/music.js phát bằng Web Audio.

    python3 tools/build_music.py

Nguồn (chạy trong vqsv-unified-game, đọc sources/game/):
  - VQSV5 music/0.mid … 8.mid. Mã gốc (vqsv5.jar, lớp ai) phát "/music/" + số + ".mid" và lặp lại. Bài cho từng map lấy từ
    bảng ak.e trong data/data.d (đọc ở ak.j(), một byte cho mỗi map trong 68 map). Bảng đó cho biết nghĩa của các bài:
    0 phố, nhà, cửa hàng · 1 học viện, đấu trường · 2 ngoại thành, cao nguyên, rừng phía tây · 3 di tích, phế tích ·
    4 bến tàu, vực Bắc Hải · 5 rừng u ám, trường cũ · 8 bầu trời, Thiên Không Thành. Bài 6 phát khi vào trận (ak.k(),
    at.u()), bài 7 ở màn hình chính (ag.e(), lớp hỏi "Bạn có muốn bật nhạc không?").
  - VQSV6 data/sound/0.mid, bài duy nhất trong jar.
  - VQSV Liệt Hỏa Rebuild (FIX 2.7, sources/game/VQSV_FIX_2.7.zip): sound/1.mid … 6.mid, đọc thẳng trong ZIP (0.mid của bản đó
    giống hệt bài VQSV6). Bản đó phát bài 4 khi vào trận; script/media.mid cho mỗi map của nó một bài (xem fix_media_use).
Game: map dựng trên map VQSV5 (source5) dùng đúng bài của map gốc; map atlas chỉ ghép với map VQSV5 theo hình dáng nên bài
chọn theo chủ đề vùng (BY_MAP, TRIAL); trận dùng bài 6, cảnh kết chương/kết thúc dùng bài 7. Map Tiled đặt thuộc tính music.

Mỗi nốt được gói thành 7 byte (khoảng cách tới nốt trước ms 2 byte, độ dài ms 2 byte, cao độ, lực, nhạc cụ GM, 128 = trống)
rồi mã hóa base64.
"""
import base64
import json
import os
import re
import struct
import zipfile
from pathlib import Path

from midi_read import read_midi

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "sources" / "game"
OUT = Path(os.environ.get("VQSV_MUSIC_OUT", ROOT / "prototype" / "data" / "music.js"))
# VQSV Liệt Hỏa Rebuild (FIX 2.7) is in the repository as a ZIP. Its 0.mid is the VQSV6 song above; its other 6 songs are read
# straight out of the ZIP (VQSV_FIX_SOUND_DIR, when set, reads N.mid from a folder instead; the tests use it). How that game uses
# them, from its decompiled code (modules/source_code/decoded, game/l.java and game/e.java):
#   - song 4 when a battle starts: ah() for wild battles, and story battles whose event has no battle song of its own (W.a(4, 1));
#   - script/media.mid, one row per map (row v[scene] + room): [event, song, ?, n, then n × (event, explore song, battle song)].
#     The map plays its song; while one of the n story events runs, its own explore song and battle song replace them.
# The game has no maps built on VQSV6 maps, so only song 4 has a place of its own here: battles against VQSV6 pets (battle6).
# The others can be put on a map with BY_MAP or with the music property of a Tiled map (fix-1 … fix-6).
FIX_ZIP = SOURCE / "VQSV_FIX_2.7.zip"
FIX_APP = "exe/VQSV Liet Hoa Rebuild/app/modules/"
FIX_NAMES = {1: "Liệt Hỏa 1", 2: "Liệt Hỏa 2", 3: "Liệt Hỏa: đi đường", 4: "Liệt Hỏa: trận đấu", 5: "Liệt Hỏa 5", 6: "Liệt Hỏa 6"}
SONGS = [
    ("v5-0", "vqsv5/music/music/0.mid", "Phố", "VQSV5 bài 0: khu phố, quảng trường, cửa hàng, nhà dân"),
    ("v5-1", "vqsv5/music/music/1.mid", "Học viện", "VQSV5 bài 1: học viện, phòng học, đấu trường"),
    ("v5-2", "vqsv5/music/music/2.mid", "Cánh đồng", "VQSV5 bài 2: ngoại thành, cao nguyên, rừng phía tây"),
    ("v5-3", "vqsv5/music/music/3.mid", "Di tích", "VQSV5 bài 3: Kim Loại Di Tích, Nam Chi Phế Tích"),
    ("v5-4", "vqsv5/music/music/4.mid", "Biển Bắc Hải", "VQSV5 bài 4: bến tàu và vực Bắc Hải"),
    ("v5-5", "vqsv5/music/music/5.mid", "Rừng u ám", "VQSV5 bài 5: rừng rậm u ám, rừng thần bí, trường cũ Bắc Hải"),
    ("v5-6", "vqsv5/music/music/6.mid", "Trận đấu", "VQSV5 bài 6: nhạc trận"),
    ("v5-7", "vqsv5/music/music/7.mid", "Màn hình chính", "VQSV5 bài 7: màn hình chính"),
    ("v5-8", "vqsv5/music/music/8.mid", "Bầu trời", "VQSV5 bài 8: bầu trời phương bắc, Thiên Không Thành"),
    ("v6-0", "vqsv6/music/data/sound/0.mid", "Vương Quốc Pokemon", "VQSV6 data/sound/0.mid, bài nhạc duy nhất của VQSV6"),
]
# Maps that are not on their VQSV5 map by theme (atlas maps were paired with VQSV5 maps by shape), the village and its rooms:
# a song chosen by the region's mood (TRIAL). Maps with source5 and no entry here play the song of their VQSV5 map.
BY_MAP = {
    "slice01-border-village": "v5-0", "village-apothecary": "v5-0", "village-charms": "v5-0",
    "red-dunes": "v5-2", "sand-canyon": "v5-3", "eternal-volcano": "v5-5",
    "ice-pass": "v6-0", "ice-plain": "v6-0", "ancient-ice-lake": "v6-0",
    "deep-marsh": "v5-5", "ryan-shore": "v5-4",
    "tower-ascent": "v5-3", "tower-halls": "v5-3", "tower-crown": "v5-8",
    "ryan-port": "v5-0", "endless-sea": "v5-4", "thunder-whirlpool": "v5-5",
    "atlantis": "v6-0", "coral-grotto": "v5-4", "wreck-graveyard": "v5-5", "ocean-abyss": "v5-5",
    "aethelgard-gate": "v5-8", "obsidian-crater": "v5-5", "boran-arena": "v5-1",
    "cloud-stair": "v5-8", "crystal-palace": "v5-8", "mirror-hall": "v5-5",
    "aethelgard-summit": "v5-8", "sky-monolith": "v5-8",
    "orbit": "v5-8", "machine-ring": "v5-3", "red-moon": "v5-5",
    "jade-terraces": "v5-2", "jade-observatory": "v5-1", "coral-lagoons": "v5-4", "island-docks": "v5-0",
    "copper-gorge": "v5-2", "copper-ruins": "v5-3",
}


def vqsv5_map_music():
    """ak.e of data/data.d: the song of each of the 68 VQSV5 maps (same section order as tools/decode_vqsv5_pet_stats.py)."""
    blob = (SOURCE / "vqsv5" / "raw_data" / "data" / "data.d").read_bytes()
    data, pos = blob[2:], 0

    def take(n):
        nonlocal pos
        pos += n
        return data[pos - n:pos]

    def byte():
        return take(1)[0]

    def matrix():
        return [list(take(byte())) for _ in range(byte())]

    def strings():
        return [take(byte() * 2) for _ in range(byte())]

    for read in (matrix, matrix, matrix) + (strings,) * 9 + (matrix, matrix, matrix, strings):
        read()
    trait_values, ak_u, ak_e, ak_v = (list(take(byte())) for _ in range(4))
    if len(ak_e) != 68 or max(ak_e) > 8:
        raise ValueError("unexpected ak.e table in data.d")
    return ak_e


def fix_songs():
    """{n: MIDI bytes} of Liệt Hỏa Rebuild songs 1–6: from the folder VQSV_FIX_SOUND_DIR when it is set, else from the ZIP."""
    folder = os.environ.get("VQSV_FIX_SOUND_DIR")
    if folder:
        return {n: (Path(folder) / f"{n}.mid").read_bytes() for n in range(1, 7) if (Path(folder) / f"{n}.mid").exists()}
    if not FIX_ZIP.exists():
        return {}
    with zipfile.ZipFile(FIX_ZIP) as z:
        names = set(z.namelist())
        return {n: z.read(f"{FIX_APP}sound/original/{n}.mid") for n in range(1, 7) if f"{FIX_APP}sound/original/{n}.mid" in names}


def fix_media_use():
    """script/media.mid of the rebuild (read like its a.e.b(): short row count, then short length + bytes per row): for each song,
    how many of its maps play it, and in how many story events it replaces the explore song or the battle song."""
    with zipfile.ZipFile(FIX_ZIP) as z:
        blob = z.read(f"{FIX_APP}script/original/media.mid")
        maps = sum(1 for name in z.namelist() if re.search(r"/modules/map/original/map_\d+\.mid$", name))
    rows, pos = [], 2
    for _ in range(struct.unpack_from(">h", blob, 0)[0]):
        size = struct.unpack_from(">h", blob, pos)[0]
        rows.append(struct.unpack_from(f">{size}b", blob, pos + 2))
        pos += 2 + size
    use = {n: {"maps": 0, "events": 0, "eventBattles": 0} for n in range(7)}
    for row in rows[:maps]:                     # the table has rows past the last map; nothing reads them
        use[row[1]]["maps"] += 1
        for k in range(4, 4 + 3 * max(0, row[3]), 3):
            if row[k + 1] >= 0:
                use[row[k + 1]]["events"] += 1
            if row[k + 2] >= 0:
                use[row[k + 2]]["eventBattles"] += 1
    return use, maps


def fix_note(n, use, maps):
    if use is None:
        return "VQSV Liệt Hỏa Rebuild"
    u = use[n]
    parts = [f"bài của {u['maps']}/{maps} map"]
    if u["events"]:
        parts.append(f"bài đi đường của {u['events']} sự kiện")
    if n == 4:
        parts.append("nhạc trận: mọi trận hoang dã và trận sự kiện không có bài riêng (W.a(4, 1))")
    elif u["eventBattles"]:
        parts.append(f"nhạc trận riêng của {u['eventBattles']} sự kiện")
    return "VQSV Liệt Hỏa Rebuild: " + ", ".join(parts)


def pack(notes):
    out, last = bytearray(), 0
    for start, dur, pitch, vel, prog, _channel in notes:
        gap = start - last
        while gap > 0xFFFF:                       # a silent filler note keeps the gap in two bytes
            out += struct.pack("<HHBBB", 0xFFFF, 1, 0, 0, 0)
            gap -= 0xFFFF
        out += struct.pack("<HHBBB", gap, min(dur, 0xFFFF), pitch, vel, prog)
        last = start
    return base64.b64encode(bytes(out)).decode()


def main():
    songs = {}
    for key, path, name, note in SONGS:
        notes, info = read_midi(SOURCE / path)
        songs[key] = {"name": name, "source": f"{path} — {note}", "length": info["length_ms"], "count": len(notes), "notes": pack(notes)}
    use, maps = fix_media_use() if FIX_ZIP.exists() else (None, 0)
    for n, blob in fix_songs().items():         # the Liệt Hỏa Rebuild songs
        notes, info = read_midi(blob)
        songs[f"fix-{n}"] = {"name": FIX_NAMES[n], "source": f"VQSV_FIX_2.7.zip sound/{n}.mid — {fix_note(n, use, maps)}",
                             "length": info["length_ms"], "count": len(notes), "notes": pack(notes)}
    data = {"source": "tools/build_music.py (MIDI gốc trong sources/game)", "songs": songs, "source5": vqsv5_map_music(), "byMap": BY_MAP,
            "battle": "v5-6", "ending": "v5-7", "interior": "v5-0", "fallback": "v5-2"}
    if "fix-4" in songs:                        # Liệt Hỏa's battle song for battles against VQSV6 pets; VQSV5 pets keep song 6
        data["battle6"] = "fix-4"
    OUT.write_text("window.VQSVMusicData = " + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";\n", encoding="utf-8")
    print(f"Wrote {OUT}: {len(songs)} bài, {sum(s['count'] for s in songs.values())} nốt, {OUT.stat().st_size // 1024} KB")


if __name__ == "__main__":
    main()
