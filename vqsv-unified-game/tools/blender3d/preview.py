"""Ảnh xem thử một mô hình (Cycles, CPU): python preview.py kael out.png [góc]"""
import math
import sys

import bpy
from mathutils import Vector

import beasts
import people

name, out = sys.argv[1], sys.argv[2]
bpy.ops.wm.read_factory_settings(use_empty=True)
if name in people.PEOPLE:
    m = people.build(name)
elif name in beasts.BEASTS:
    m = beasts.build(name)
else:
    import props
    m = props.build(name)
print(name, "tris", m.tris)
sc = bpy.context.scene
co = [v.co for v in m.ob.data.vertices]
lo, hi = [Vector([f(c[i] for c in co) for i in range(3)]) for f in (min, max)]
mid, size = (lo + hi) / 2, (hi - lo).length
turns = [float(a) for a in sys.argv[3].split(",")] if len(sys.argv) > 3 else [25, 150]
base = m.arm or m.ob
gap = max(hi.x - lo.x, hi.y - lo.y) * 1.15
objs = []
for i, t in enumerate(turns):
    o = m.ob if i == 0 else m.ob.copy()
    if i == 0:
        o.parent = None
        for mod in list(o.modifiers):
            o.modifiers.remove(mod)
    else:
        sc.collection.objects.link(o)
    o.rotation_euler.z = math.radians(t)
    o.location.x = (i - (len(turns) - 1) / 2) * gap
bpy.ops.mesh.primitive_plane_add(size=60, location=(0, 0, lo.z))
w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True
bg = w.node_tree.nodes.get("Background") or w.node_tree.nodes.new("ShaderNodeBackground")
bg.inputs[0].default_value = (.78, .86, 1, 1); bg.inputs[1].default_value = .85
s = bpy.data.objects.new("sun", bpy.data.lights.new("sun", "SUN")); s.data.energy = 2.2; s.data.color = (1, .95, .84); s.data.angle = .5; s.rotation_euler = (.75, .1, -.5); sc.collection.objects.link(s)
cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); sc.collection.objects.link(cam); sc.camera = cam
span = max(gap * len(turns), (hi.z - lo.z) * 1.5)
cam.data.lens = 60
cam.location = (0, -span * 1.75, mid.z + span * .22)
cam.rotation_euler = (Vector((0, 0, mid.z)) - cam.location).to_track_quat("-Z", "Y").to_euler()
sc.render.engine = "CYCLES"; sc.cycles.samples = 16; sc.cycles.device = "CPU"; sc.cycles.use_denoising = False
sc.render.resolution_x, sc.render.resolution_y = 1100, 700
sc.view_settings.view_transform = "Standard"
sc.render.filepath = out
bpy.ops.render.render(write_still=True)
