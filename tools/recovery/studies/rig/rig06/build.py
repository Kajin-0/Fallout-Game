"""Rebuild the fitted geometry from source with optional unpigmented checks."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from binding import *
from kinematics import SIDES
HUMAN={'10','11','12','13'}
SHELL={'20','21','22','30','31','32','40','41','42','50','51','52'}
def clay():
    a=bpy.data.materials.new('Matte • gray')
    a.use_nodes=True
    n=a.node_tree.nodes.get('Principled BSDF')
    n.inputs['Base Color'].default_value=(.325,.318,.305,1)
    n.inputs['Roughness'].default_value=.72
    return a
def show(look):
    keys=HUMAN if look=='human' else SHELL
    for c in sc.collection.children:
        tag=c.name.split()[0]
        if tag in ('00','01'):continue
        if tag.isnumeric():c.hide_render=c.hide_viewport=tag not in keys
    bpy.context.view_layer.update()
