"""Dựng toàn bộ mô hình 3D rồi xuất cho trang: prototype3d/assets/{people,props,terrain}.glb, world.json và blend/lang_suong_mu.blend.
Cần Blender dạng thư viện: pip install bpy==5.3.1 numpy scipy scikit-image
Chạy: python tools/blender3d/build.py [thư mục tạm cho GLB chưa nén]"""
import json
import math
import pathlib
import sys
import time

import bpy
import numpy as np

import beasts
import kit
import people
import props
import world
from kit import Model, export

ROOT = pathlib.Path(__file__).resolve().parents[2] / "prototype3d"
RAW = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "raw"
RAW.mkdir(parents=True, exist_ok=True)
(ROOT / "blend").mkdir(parents=True, exist_ok=True)
(ROOT / "assets").mkdir(parents=True, exist_ok=True)
t0 = time.time()
bpy.ops.wm.read_factory_settings(use_empty=True)

kit.DETAIL = .62
cast = {}
for name in [*people.PEOPLE, *beasts.BEASTS]:
    cast[name] = (people if name in people.PEOPLE else beasts).build(name)
    print(f"{time.time() - t0:5.0f}s {name}: {cast[name].tris} tris", flush=True)
objs = [o for m in cast.values() for o in (m.arm, m.ob)]
export(RAW / "people.glb", objs)
for m in cast.values():        # out of the props export, parked beside the village in the .blend
    m.arm.select_set(False); m.ob.select_set(False)

kit.DETAIL = 1.0
stock = {}
for name in props.PROPS:
    stock[name] = props.build(name)
print(f"{time.time() - t0:5.0f}s props:", {k: m.tris for k, m in stock.items()}, flush=True)
export(RAW / "props.glb", [m.ob for m in stock.values()])

ground, H, (nx, ny) = world.terrain()
land = Model("terrain", [ground], ao=0)
export(RAW / "terrain.glb", [land.ob])
P, solid, lamps = world.props()


def at(x, y):
    u, v = (x - world.X0) / world.STEP, (y - world.Y0) / world.STEP
    i, j = int(np.clip(u, 0, nx - 2)), int(np.clip(v, 0, ny - 2))
    u, v = u - i, v - j
    return (H[j, i] * (1 - u) + H[j, i + 1] * u) * (1 - v) + (H[j + 1, i] * (1 - u) + H[j + 1, i + 1] * u) * v


r = lambda v, n=2: round(float(v), n)
xs = world.X0 + np.arange(nx) * world.STEP
# steep hills and the stream cannot be walked; the page adds the bridge
gy, gx = np.gradient(H, world.STEP)
X, Y = np.meshgrid(world.X0 + np.arange(nx) * world.STEP, world.Y0 + np.arange(ny) * world.STEP)
blocked = (world.play_dist(X, Y) > 1.2) | ((np.abs(Y - world.stream_y(X)) < 2.9) & (np.abs(X) > 1.12))
bits = "".join("1" if b else "0" for b in blocked.ravel())
runs, last = [], "0"
for c in bits:                 # run lengths, starting with free cells
    if c == last and runs:
        runs[-1] += 1
    elif not runs:
        runs = [1] if c == "0" else [0, 1]
    else:
        runs.append(1)
    last = c
data = {
    "grid": {"x0": world.X0, "y0": world.Y0, "step": world.STEP, "nx": nx, "ny": ny}, "water": world.WATER, "wall": world.R_WALL,
    "height_cm": np.rint(H * 100).astype(int).ravel().tolist(), "blocked": runs,
    "places": world.PLACES, "herbs": world.HERBS, "prints": world.PRINTS, "houses": [[n, x, y, r(t), w, d] for n, x, y, t, w, d in world.HOUSES], "lamps": lamps,
    "props": {k: [[r(x), r(y), r(t, 1), r(s), r(0 if k == "bridge" else at(x, y) + dz)] for x, y, t, s, dz in v] for k, v in P.items()},
    "circles": [[r(x), r(y), r(q)] for x, y, q in solid["c"]], "boxes": [[r(x), r(y), r(a), r(b), r(t, 1)] for x, y, a, b, t in solid["b"]],
    "paths": world.PATHS, "yards": world.YARDS, "stream": [r(world.stream_y(np.array(x))) for x in xs],
}
(ROOT / "assets" / "world.json").write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")))
print({k: len(v) for k, v in P.items()}, "circles", len(solid["c"]))

# ---- the .blend: the whole village, ready to open in Blender
sc = bpy.context.scene
store = bpy.data.collections.new("Kho mô hình"); sc.collection.children.link(store)
town = bpy.data.collections.new("Làng Sương Mù"); sc.collection.children.link(town)
crowd = bpy.data.collections.new("Nhân vật"); sc.collection.children.link(crowd)


def move(ob, col):
    for c in list(ob.users_collection):
        c.objects.unlink(ob)
    col.objects.link(ob)


move(land.ob, town)
for name, m in stock.items():
    move(m.ob, store)
    for i, (x, y, t, s, dz) in enumerate(P.get(name, [])):
        o = bpy.data.objects.new(f"{name}.{i:03d}", m.ob.data)
        o.location, o.rotation_euler, o.scale = (x, y, 0 if name == "bridge" else at(x, y) + dz), (0, 0, math.radians(t)), (s, s, s)
        town.objects.link(o)
store.hide_viewport = store.hide_render = True
where = {"kael": "start", "elden": "elden", "mae": "mae", "bran": "bran", "villager_a": "villager_a", "villager_b": "villager_b", "da_lang": "wolf", "khuyen_than": "boss", "nham_tuong": "golem", "cloaked": "cloaked"}
for name, m in cast.items():
    move(m.arm, crowd); move(m.ob, crowd)
    x, y = world.PLACES[where[name]] if name in where else (-9.6, 3.4)
    m.arm.location = (x, y, at(x, y))
for i, (x, y) in enumerate(world.HERBS):
    o = bpy.data.objects.new(f"co_da_quang.{i}", stock["herb"].ob.data); o.location = (x, y, at(x, y)); town.objects.link(o)
sun = bpy.data.objects.new("Trăng", bpy.data.lights.new("Trăng", "SUN")); sun.data.energy = 1.6; sun.data.color = (.62, .74, 1); sun.rotation_euler = (.85, .15, .7); sc.collection.objects.link(sun)
for i, (x, y) in enumerate(lamps):
    o = bpy.data.objects.new(f"Đèn.{i}", bpy.data.lights.new(f"Đèn.{i}", "POINT")); o.data.energy = 90; o.data.color = (1, .62, .28); o.location = (x, y, at(x, y) + 2.0); town.objects.link(o)
w = bpy.data.worlds.new("Đêm"); sc.world = w; w.use_nodes = True
bg = w.node_tree.nodes.get("Background") or w.node_tree.nodes.new("ShaderNodeBackground")
bg.inputs[0].default_value = (.03, .06, .14, 1); bg.inputs[1].default_value = .6
cam = bpy.data.objects.new("Máy quay", bpy.data.cameras.new("Máy quay")); cam.location = (24, -34, 22); cam.rotation_euler = (math.radians(62), 0, math.radians(35)); cam.data.lens = 30; sc.collection.objects.link(cam); sc.camera = cam
sc.view_settings.view_transform = "AgX"
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT / "blend" / "lang_suong_mu.blend"), compress=True)
print(f"{time.time() - t0:5.0f}s done")
