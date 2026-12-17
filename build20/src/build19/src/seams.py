mesh=o.data;faces=np.load('rigs/Peasant-faces.npy')
uv=np.empty(len(mesh.loops)*2,'f');mesh.uv_layers.active.data.foreach_get('uv',uv)
n=len(mesh.polygons)
m=bpy.data.meshes.new('Peasant | tailored sleeves');m.from_pydata(p.tolist(),[],faces.tolist())
m.update();m.materials.append(mesh.materials[0])
mat=bpy.data.materials.new('Jacket | inside');mat.use_nodes=True
mat.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.105,.054,.025,1)
m.materials.append(mat)
pant=bpy.data.materials.new('Trousers | mended cloth');pant.use_nodes=True
bs=pant.node_tree.nodes['Principled BSDF'];bs.inputs['Base Color'].default_value=(.099,.060,.044,1)
bs.inputs['Roughness'].default_value=.85
m.materials.append(pant)
centres=p[faces].mean(1)
patch=(abs(centres[:,0])>.172)&(abs(centres[:,0])<.264)&(centres[:,2]>.759)&(centres[:,2]<.943)&(abs(centres[:,1])<.108)
indices=np.zeros(len(faces),'i');indices[n:]=1;indices[patch]=2
m.polygons.foreach_set('material_index',indices)
m.uv_layers.new(name='UVMap').data.foreach_set('uv',np.pad(uv,(0,len(m.loops)*2-len(uv))))
m.polygons.foreach_set('use_smooth',np.ones(len(faces),dtype=bool))
o.data=m
bpy.data.meshes.remove(mesh)
