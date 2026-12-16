"""Sample the raised claw image under the right glove at the contact key."""
import bpy
from bpy_extras.object_utils import world_to_camera_view
from math import floor
from pathlib import Path


def check(scene, west, fists):
    image = bpy.data.images.load(str(Path(__file__).resolve().parents[2] /
                                    'dist/art/scorpion.png'), check_existing=True)
    # Cell five is the raised-claws reaction in motion.js. Use the same crop
    # and transparent safety border as splitFrames.
    width, height = image.size
    buf = image.pixels[:]
    opaque = {(x, y) for y in range(round(height/3), round(2*height/3))
              for x in range(round(width/4), round(width/2))
              if buf[((height-1-y)*width+x)*4+3] >= 170.5/255}
    left, right = min(x for x, _ in opaque), max(x for x, _ in opaque)
    bottom = max(y for _, y in opaque)
    hand = [o for o in fists if o.parent.name == 'fistR'
            and ('Knuckle' in o.name or 'Curled digit' in o.name)]
    for ob in hand:
        ob.hide_viewport = False
    frame = 129 if west else 91
    scene.frame_set(frame)
    samples = []
    for ob in hand:
        for v in ob.data.vertices:
            uv = world_to_camera_view(scene, scene.camera, ob.matrix_world @ v.co)
            samples.append(((448*uv.x - 224) * (-1 if west else 1), 336*(1-uv.y) - 273))
    for obj in hand:
        obj.hide_viewport = True
    for h in (96, 148, 214):
        zoom = h*.79/315
        # Adjacent diagonal centers are 42 by 40 world pixels apart.
        # unit() rounds the player's translated x before drawing, whereas
        # scorpion() keeps the fractional coordinate on the other side.
        sign = -1 if west else 1
        offset = (.35*h-42)/2
        snap = sign*floor(-sign*offset+.5)+offset
        def hits(lift, rounding):
            count = 0
            for x, y in samples:
                sx = round((left+right)/2 + (.34*h-rounding-x*h/222)/zoom)
                sy = round(bottom+2.5+(y*h/222-40*.77-9+lift)/zoom)
                count += (sx,sy) in opaque
            return count
        print(f'Frame {frame}, {h}px, glove samples over claw / {len(samples)} '
              '(extra lift, ideal, snapped)',
              [(lift, hits(lift, 0), hits(lift, snap)) for lift in range(0, 18, 2)])
        assert hits(40*.2, snap) > 0, f'Missed raised claw at {h}px in frame {frame}'
