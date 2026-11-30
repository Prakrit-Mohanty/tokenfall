# The station's walk-in carriage, step 1 of 2 (run by tools/carriage-pack.mjs, or by hand):
#   Blender -b hogwarts_express_carriage.blend --python tools/carriage-export.py -- <out.glb>
# Leaves out the .blend's scenery (the ground, the sixty hills, the rails and sleepers) and its lights, then joins the carriage's ~980 objects
# into one mesh per material within four groups, named "<group>.<material>", so the game can treat the groups differently:
#   roof       the roof, its vents and gables, the ceilings, ribs and lamps: hidden in the walk-in view, so you look down into the carriage
#   near       the corridor side's outer wall (its skin, windows, blinds, doors, sills, the corridor handrail): hidden in the walk-in view too,
#              it faces the camera (like the stairwell's missing front wall)
#   partition  the glazed mahogany wall between the corridor and the compartments: kept, and faded by the game when it hides you
#   body       everything else: the far wall, the ends, floors, benches, tables, luggage, the underframe and wheels
import bpy, sys
from collections import defaultdict

out = sys.argv[sys.argv.index('--') + 1]
SCENERY = {'Ground', 'Hills', 'RailSteel'}
ROOF = ('Roof', 'Vent', 'ArchCeiling', 'CompCeiling', 'Rib', 'CorrLamp', 'GableFront', 'GableRear')
PARTITION = ('P0_', 'P1_', 'P2_', 'PartitionFront', 'PartitionVestibule', 'PostLast')

def mats(o): return {m.name for m in o.data.materials if m}
def group(o):
    n = o.name
    if n.startswith(ROOF) or n.endswith('_lamp'): return 'roof'
    if n.startswith(PARTITION): return 'partition'
    xs = [(o.matrix_world @ v.co).x for v in o.data.vertices]
    if xs and min(xs) > 1.0: return 'near'   # the corridor side's outer wall stands at x 1.04 to 1.28
    return 'body'

for o in list(bpy.data.objects):
    if o.type != 'MESH' or (mats(o) & SCENERY) or o.name.startswith('Sleeper'): bpy.data.objects.remove(o, do_unlink=True)

buckets = defaultdict(list)
for o in bpy.data.objects:
    m = o.data.materials[0].name if o.data.materials and o.data.materials[0] else 'none'
    buckets[(group(o), m)].append(o)
for (g, m), objs in buckets.items():
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:
        if o.data.users > 1: o.data = o.data.copy()   # shared meshes (the repeated bench slats) must be made single-user to join
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1: bpy.ops.object.join()
    j = bpy.context.view_layer.objects.active; j.name = f'{g}.{m}'; j.data.name = j.name
print('CARRIAGE', len(bpy.data.objects), 'meshes', sorted(o.name for o in bpy.data.objects))
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_apply=True, export_lights=False, export_cameras=False)
