"""Rương thật của VQSV5 cho mọi map dựng trên map VQSV5 (gọi trong build_prototype_bootstrap.py, sau khi nối map Tiled).

Nguồn rương: data/vqsv5_map_chests.json (giải mã raw_data/4). Một map của game lấy rương của map VQSV5 nó dựng trên
(`source5.map`), hoặc của map ghi ở thuộc tính `vqsv5Chests` nếu là map vẽ bằng Tiled (`chests5`). Map VQSV5 nào được hai map
của game dùng chung thì chỉ vùng Ryan dựng trên nó nhận rương (map atlas ghép cùng thì không), để một rương gốc không xuất hiện
hai lần.

1. Map atlas và map Tiled chưa có rương: đặt rương ở đúng ô gốc, cùng luật với tools/build_vqsv5_walk_maps.py (trong vùng đi lại chính, không
   sát lối ra, ô đến hay chỗ đứng đầu).
2. Rương gốc chưa đặt được (ô gốc ở khu không đi tới được bằng chân, hay sát lối ra) ở mọi map, kể cả 12 vùng Ryan và map Tiled:
   dời sang ô gần ô gốc nhất trong vùng đi lại chính, xa lối ra, không đè rương khác, có ô trống bên cạnh để đứng mở, và không
   cắt vùng đi lại làm đôi (TRIAL). Rương dời mang "moved": true và "source_cell" là ô gốc.
"""
import json
from collections import deque


def open_cells(m):
    W, H, rows = m["width"], m["height"], m["collision"]
    return {(x, y) for y in range(H) for x in range(W) if rows[y][x] not in "124"}


def components(cells):
    seen, out = set(), []
    for start in sorted(cells, key=lambda c: (c[1], c[0])):
        if start in seen:
            continue
        comp, queue = {start}, deque([start])
        while queue:
            cx, cy = queue.popleft()
            for p in ((cx + 1, cy), (cx - 1, cy), (cx, cy + 1), (cx, cy - 1)):
                if p in cells and p not in comp:
                    comp.add(p)
                    queue.append(p)
        seen |= comp
        out.append(comp)
    return out


def main_area(m):
    """The largest group of connected open cells (collision 0 or 3)."""
    return max(components(open_cells(m)), key=len, default=set())


def keep_clear_of(m):
    cells = {(l["x"], l["y"]) for l in m.get("links", [])} | {tuple(v) for v in (m.get("arrivals") or {}).values()}
    if m.get("entities", {}).get("player"):
        cells.add((m["entities"]["player"]["x"], m["entities"]["player"]["y"]))
    return cells


def relocate(m, cell, main, taken, clear):
    """The nearest place for a chest whose own cell cannot be used, or None."""
    sx, sy = cell
    people = {(v["x"], v["y"]) for v in m.get("entities", {}).get("villagers", [])}
    for cand in sorted(main, key=lambda c: (abs(c[0] - sx) + abs(c[1] - sy), c[1], c[0])):
        if cand in taken or cand in people or any(abs(cand[0] - x) + abs(cand[1] - y) <= 1 for x, y in clear):
            continue
        walk = main - taken - {cand}
        parts = components(walk)
        if len(parts) != 1:                                   # the chest would cut the walkable area in two
            continue
        if not any(n in walk for n in ((cand[0] + 1, cand[1]), (cand[0] - 1, cand[1]), (cand[0], cand[1] + 1), (cand[0], cand[1] - 1))):
            continue
        return cand
    return None


def attach_source_chests(maps, chests_path):
    """Place and relocate the real VQSV5 chests. Returns {map id: {"placed": n, "moved": n}}."""
    source = {m["map"]: m["chests"] for m in json.loads(chests_path.read_text(encoding="utf-8"))["maps"]}
    source_of = {mid: (m["source5"]["map"] if m.get("source5") else m.get("chests5")) for mid, m in maps.items()}
    # Who owns the chests of a VQSV5 map: the only game map on it; when a Ryan walk map shares it with atlas maps, the walk map
    # (it already holds the chests tools/build_vqsv5_walk_maps.py placed); otherwise nobody.
    owner = {}
    for n in {v for v in source_of.values() if v is not None}:
        users = [mid for mid, v in source_of.items() if v == n]
        walk = [mid for mid in users if maps[mid].get("atlasRegion") is None and maps[mid].get("source5")]
        owner[n] = users[0] if len(users) == 1 else walk[0] if len(walk) == 1 else None
    report = {}
    for map_id, m in maps.items():
        n = source_of[map_id]
        if n is None or owner.get(n) != map_id or not m.get("collision") or not source.get(n):
            continue
        main, clear = main_area(m), keep_clear_of(m)
        chests = list(m.get("chests") or [])
        placed = moved = 0
        if m.get("atlasRegion") is not None or m.get("chests5") is not None:   # 1. atlas and Tiled maps: chests on their own cells
            have = {c["id"] for c in chests}
            taken = {(c["x"], c["y"]) for c in chests}
            for i, c in enumerate(source[n]):
                if f"{map_id}:{i}" in have or (c["x"], c["y"]) in taken:
                    continue
                if (c["x"], c["y"]) in main and not any(abs(c["x"] - x) + abs(c["y"] - y) <= 1 for x, y in clear):
                    chests.append({"id": f"{map_id}:{i}", "x": c["x"], "y": c["y"], "source_map": n, "reward": {k: v for k, v in c.items() if k not in ("x", "y")}})
                    taken.add((c["x"], c["y"]))
                    placed += 1
        have = {c["id"] for c in chests}
        for i, c in enumerate(source[n]):                         # 2. every chest still missing: moved to the nearest good cell
            if f"{map_id}:{i}" in have:
                continue
            spot = relocate(m, (c["x"], c["y"]), main, {(k["x"], k["y"]) for k in chests}, clear)
            if spot is None:
                continue
            chests.append({"id": f"{map_id}:{i}", "x": spot[0], "y": spot[1], "source_map": n, "moved": True, "source_cell": [c["x"], c["y"]],
                           "reward": {k: v for k, v in c.items() if k not in ("x", "y")}})
            moved += 1
        if placed or moved:
            m["chests"] = sorted(chests, key=lambda k: int(k["id"].rsplit(":", 1)[1]) if k["id"].rsplit(":", 1)[1].isdigit() else 999)
            report[map_id] = {"placed": placed, "moved": moved}
    return report
