"""Project the same rigid spear from the final gripped pose for free flight."""
from bake import *
from props import model
def render_prop(mesh,F=np.eye(3),ppm=210):
 v,t,c=mesh
 v=np.ascontiguousarray(v@F.T,'f')
 t=np.ascontiguousarray(t,'i');c=np.ascontiguousarray(c,'uint8')
 dim=np.zeros((6,4),'i')
 space=np.empty((6,1250,1250,4),'uint8')
 lib.render(ptr(v),len(v),ptr(t),len(t),None,0,ptr(c),None,1,1,ptr(cams),C.c_float(ppm*2),1250,0,ptr(dim),ptr(space),0,C.c_float(1),None,0)
 for d,(w,h,x,y) in enumerate(dim):
  assert 1<w<=1250 and 1<h<=1250
  im=Image.fromarray(space[d].reshape(-1,4)[:w*h].reshape(h,w,4)).resize((w//2,h//2),Image.Resampling.LANCZOS)
  yield im,int(x/2),int(y/2)
def flight():
 from arms import length
 data=json.loads((O/'Vault-motion.json').read_text())
 F=A(data['spear/Throw'][4]['prop'][3:]).reshape(3,3)
 slab=Image.new('RGBA',(1800,270))
 rows=[]
 for i,(im,x,y) in enumerate(render_prop(model('spear'),F,127.5)):
  tip=project[i]@F[:,1]*length['spear']*127.5
  assert im.width<296 and im.height<264
  slab.paste(im,(i*300+2,2))
  rows.append([i*300+2,2,*im.size,round(x+tip[0],3),round(y+tip[1],3)])
 slab.save('art/human/flight.webp',lossless=True)
 return rows
if __name__=='__main__':print(flight())
