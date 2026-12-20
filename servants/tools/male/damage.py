"""Bind-space death alternatives. The wound wall shares the outer boundary
indices with the surviving shell. All new faces are driven by the same rig."""
from rig import *
from props import Geometry

def make(q,mode):
 chunk=mode=='Chunk'
 bind=np.linalg.inv(q.bind)
 v=q.v;w=q.w;f=q.faces
 x,y,z=v.T
 arm=w[:,5:8].sum(1)>.54
 trunk=(w[:,5:8].sum(1)<.48)&(w[:,9:12].sum(1)<.43)
 # Index from the belt and clavicle, allowing for the deeper power shell.
 center=1.307 if q.power else 1.268
 if chunk:
  arm=(w[:,5:8].sum(1)>.12)&(x>.19)
  trunk=~arm&(w[:,9:12].sum(1)<.43)
  breach=trunk&(x>-.078+.173*((z-center)/.165)**2)&(abs(z-center)<.169)
  sleeve=arm&(z<bind[6,2,3]+.04+.016*np.sin(y*115+x*81))
 else:
  a=.067 if mode=='Entry' else .123
  breach=trunk&(((x-.052)/a)**2+((z-center)/(a*1.13))**2<1)
  sleeve=np.zeros(len(v),bool)
 keep=~(breach|sleeve)[f].any(1)
 texture=q.uv[keep];faces=f[keep]
 # Split each cut edge from its discarded neighbour, never cap a pre-existing
 # opening (collar, cuffs or armor seams).
 def edges(fs):
  p=fs[:,[0,1,1,2,2,0]].reshape(-1,2)
  return p,np.min(p,1).astype('int64')*len(v)+np.max(p,1)
 lost,lc=edges(f[~keep])
 outer,oc=edges(faces)
 border=outer[np.isin(oc,lc)][:,::-1]
 assert len(border)
 extra=[];weights=[];tris=[];rgb=[]
 def vertex(a,b):
  extra.append(a);weights.append(b)
  return len(v)+len(extra)-1
 def face(a,b,c,color):
  tris.append((a,b,c));rgb.append(color)
 adjust=w.copy()
 for end in (False,True):
  ring=border[((v[border,0].mean(1)>.202)&(arm[border].sum(1)>0) if chunk else np.zeros(len(border),bool))==end]
  if not len(ring):continue
  ids=np.unique(ring)
  core=np.eye(20)[5 if end else 1]
  dst=v[ids].mean(0)+[0,0,.024] if end else A([-.046 if chunk else .038,-.021,center])
  hub=vertex(dst,core);wall={};lip={}
  for k in ids:
   u=.151+int(k)%5*.017
   # Preserve a folded section at the rim. Transport the armpit by the
   # torso, preventing its wall from following the stump around the joint.
   if chunk and not end:
    adjust[k]=blend(w[k],core,.87)
   lip[k]=vertex(blend(v[k],dst,u),blend(adjust[k] if chunk and not end else w[k],core,u))
   wall[k]=vertex(blend(v[k],dst,.39),blend(adjust[k] if chunk and not end else w[k],core,.39))
  for a,b in ring:
   color=(184,43,28,5) if a%4 else (124,21,14,4)
   face(a,b,lip[b],color);face(a,lip[b],lip[a],color)
   face(lip[a],lip[b],wall[b],(98,12,8,6));face(lip[a],wall[b],wall[a],(72,9,6,3))
   face(wall[a],wall[b],hub,(48,5,4,2))
 if chunk:
  g=Geometry()
  for j in range(3):
   lvl=center+.087-.054*j
   # Start each rib at a real cut vertex, sharing its bind influences.
   root=min(np.unique(border),key=lambda k:np.linalg.norm(v[k]-[-.074,-.119,lvl]))
   a=v[root]
   span=[.088,.104,.072][j]
   arc=A([a+[span*t,-.012*sin(t*np.pi)+.034*t*t,.015*sin(t*np.pi)-.034*t*t] for t in np.linspace(0,1,6)])
   count=len(g.v)
   for a,b in zip(arc[:-1],arc[1:]):
    g.tube((a+b)*.5,.010,np.linalg.norm(b-a)+.005,(192,137,99,8),7,.008,align(A([0.,1.,0.]),b-a))
   weights.extend(np.tile(adjust[root],(len(g.v)-count,1)))
  rv,rt,rc=g.mesh()
  tris.extend(rt+len(v)+len(extra));rgb.extend(rc);extra.extend(rv)

 faces=np.vstack((faces,A(tris,'i')))
 ids,idx=np.unique(faces,return_inverse=True)
 return dict(v=np.vstack((v,extra)).astype('f')[ids],w=np.vstack((adjust,weights)).astype('f')[ids],
             f=idx.reshape(faces.shape).astype('i'),uv=texture,c=A(rgb,'uint8'))
def apply(q,part):
 v,w=q.v,q.w
 try:
  q.v,q.w=part['v'],part['w']
  return q.skin()
 finally:q.v,q.w=v,w
