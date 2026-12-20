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
  breach=trunk&(x>-.056+.164*((z-center)/.165)**2)&(abs(z-center)<.174)
  sleeve=arm&(z<bind[6,2,3]+.042)
 else:
  a=.065 if mode=='Entry' else .089
  breach=trunk&(((x-.038)/a)**2+((z-center)/(a*1.25))**2<1)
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
 for end in (False,True):
  ring=border[(arm[border].sum(1)>0 if chunk else np.zeros(len(border),bool))==end]
  if not len(ring):continue
  ids=np.unique(ring)
  core=np.eye(20)[5 if end else 1]
  dst=v[ids].mean(0) if end else A([-.043 if chunk else .038,-.021,center])
  hub=vertex(dst,core);wall={};lip={}
  for k in ids:
   u=.10+int(k)%5*.013
   lip[k]=vertex(blend(v[k],dst,u),blend(w[k],core,u))
   wall[k]=vertex(blend(v[k],dst,.39),blend(w[k],core,.39))
  for a,b in ring:
   color=(136,35,23,5) if a%3 else (84,14,10,4)
   face(a,b,lip[b],color);face(a,lip[b],lip[a],color)
   face(lip[a],lip[b],wall[b],(98,12,8,6));face(lip[a],wall[b],wall[a],(72,9,6,3))
   face(wall[a],wall[b],hub,(48,5,4,2))
 if chunk:
  g=Geometry()
  for j in range(3):
   lvl=center+.09-.053*j
   arc=A([[-.063,-.096,lvl],[.023,-.096,lvl+.006],[.073+.013*j,-.067,lvl-.006],[.111+.014*j,-.013,lvl-.023]])
   for a,b in zip(arc[:-1],arc[1:]):
    g.tube((a+b)*.5,.012,np.linalg.norm(b-a)+.005,(171,125,93,8),7,.009,align(A([0.,1.,0.]),b-a))
  rv,rt,rc=g.mesh()
  tris.extend(rt+len(v)+len(extra));rgb.extend(rc);extra.extend(rv)
  weights.extend(np.tile(np.eye(20)[1],(len(rv),1)))
 faces=np.vstack((faces,A(tris,'i')))
 ids,idx=np.unique(faces,return_inverse=True)
 return dict(v=np.vstack((v,extra)).astype('f')[ids],w=np.vstack((w,weights)).astype('f')[ids],
             f=idx.reshape(faces.shape).astype('i'),uv=texture,c=A(rgb,'uint8'))
def apply(q,part):
 v,w=q.v,q.w
 try:
  q.v,q.w=part['v'],part['w']
  return q.skin()
 finally:q.v,q.w=v,w
