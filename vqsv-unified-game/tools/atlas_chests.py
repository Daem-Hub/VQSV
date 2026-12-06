"""Rương thật của VQSV5 cho các map atlas (gọi trong build_prototype_bootstrap.py).

Map atlas được dựng trên một map VQSV5 (`source5.map`, ghép theo hình dáng, TRIAL) và dùng lưới va chạm của map đó, nhưng chưa
có rương. Bước này đặt rương thật của chính map VQSV5 đó (data/vqsv5_map_chests.json, giải mã raw_data/4) vào đúng ô gốc, cùng
luật với tools/build_vqsv5_walk_maps.py: chỉ rương nằm trong vùng đi lại chính (vùng ô thông nhau lớn nhất) và không sát lối ra,
ô đến hay chỗ đứng đầu. Map VQSV5 nào được hai map của game dùng chung thì bỏ qua, để một rương gốc không xuất hiện hai lần.
"""
import json
from collections import Counter, deque


def main_area(m):
    """The largest group of connected open cells (collision 0 or 3)."""
    W, H, rows = m["width"], m["height"], m["collision"]
    free = lambda x, y: 0 <= x < W and 0 <= y < H and rows[y][x] not in "124"
    seen, best = set(), set()
    for y in range(H):
        for x in range(W):
            if free(x, y) and (x, y) not in seen:
                comp, queue = {(x, y)}, deque([(x, y)])
                while queue:
                    cx, cy = queue.popleft()
                    for p in ((cx + 1, cy), (cx - 1, cy), (cx, cy + 1), (cx, cy - 1)):
                        if free(*p) and p not in comp:
                            comp.add(p)
                            queue.append(p)
                seen |= comp
                if len(comp) > len(best):
                    best = comp
    return best


def attach_atlas_chests(maps, chests_path):
    """Give each atlas map without chests the reachable real chests of its VQSV5 map. Returns {map id: count}."""
    source = {m["map"]: m["chests"] for m in json.loads(chests_path.read_text(encoding="utf-8"))["maps"]}
    uses = Counter(m["source5"]["map"] for m in maps.values() if m.get("source5"))
    added = {}
    for map_id, m in maps.items():
        s = m.get("source5")
        if not s or m.get("atlasRegion") is None or m.get("chests") or not m.get("collision") or uses[s["map"]] > 1:
            continue
        best = main_area(m)
        keep_clear = {(l["x"], l["y"]) for l in m.get("links", [])} | {tuple(v) for v in (m.get("arrivals") or {}).values()}
        if m.get("entities", {}).get("player"):
            keep_clear.add((m["entities"]["player"]["x"], m["entities"]["player"]["y"]))
        chests = [{"id": f"{map_id}:{i}", "x": c["x"], "y": c["y"], "source_map": s["map"], "reward": {k: v for k, v in c.items() if k not in ("x", "y")}}
                  for i, c in enumerate(source.get(s["map"], []))
                  if (c["x"], c["y"]) in best and not any(abs(c["x"] - x) + abs(c["y"] - y) <= 1 for x, y in keep_clear)]
        if chests:
            m["chests"] = chests
            added[map_id] = len(chests)
    return added
