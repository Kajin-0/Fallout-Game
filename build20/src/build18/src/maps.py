import bpy
s=bpy.context.scene
print('view',s.view_settings.view_transform,s.view_settings.look,s.cycles.use_denoising,s.cycles.samples)
for ob in s.objects:
 if ob.type!='MESH':continue
 print(ob.name,len(ob.data.vertices),ob.hide_render)
 for m in ob.data.materials:
  if m and m.use_nodes:
   print(m.name)
   for n in m.node_tree.nodes:
    if n.type=='TEX_IMAGE':
     im=n.image;print(n.name,im.name,list(im.size),im.colorspace_settings.name,bool(im.packed_file),[(l.to_node.name,l.to_socket.name) for l in n.outputs[0].links])
    elif n.type=='BSDF_PRINCIPLED':print('input',[(i.name,i.links[0].from_node.name) for i in n.inputs if i.is_linked])

for n in bpy.data.materials['Material_0'].node_tree.nodes:
 print(n.name,[(i.name,i.links[0].from_socket.name if i.is_linked else i.default_value) for i in n.inputs if i.type in ('RGBA','VALUE')][:6])
