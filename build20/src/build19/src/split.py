# Disambiguate small fused areas by attachment, then split the connected arm faces
# as far as the armpit. Keep the shoulder ring welded.
for value in (0,1,0):
 t=tri[seam==value];i=t.ravel();j=np.roll(t,1,axis=1).ravel()
 _,lab=connected_components(graph(i,j),directed=False)
 cut=(np.bincount(lab)[lab]<240)
 seam[(seam==value)&cut[tri].all(1)]=1-value
sleeve=seam.astype(bool)
shared=np.intersect1d(tri[sleeve],tri[~sleeve])
dupe=shared[z[shared]<1.266]
mapping=np.arange(len(p));mapping[dupe]=len(p)+np.arange(len(dupe))
tri[sleeve]=mapping[tri[sleeve]]
p=np.concatenate([p,p[dupe]])
a=np.zeros(len(p),bool);a[tri[sleeve].ravel()]=True
x,y,z=p.T.copy();side=np.sign(x);r=abs(x)
u,v=tri.ravel(),np.roll(tri,1,axis=1).ravel()
cross=ramp(z,1.232,1.358)
arm=a*(1-cross)+ramp(r,.16,.225)*cross
# Add recessed lining inside each opening, with the boundary's interpolated skin weights.
edge=set(zip(u.tolist(),v.tolist()))
boundary=np.array([(i,j) for i,j in sorted(edge) if (j,i) not in edge])
_,lab=connected_components(graph(*boundary.T),directed=False)
holes=[]
for code in np.unique(lab[boundary]):
 loop=boundary[lab[boundary[:,0]]==code]
 if len(loop)<130:
  holes.append(loop);continue
 # The top two anchor vertices are shared. Close each sleeve independently from the jacket.
 for cut in (True,False):
  ts=tri[sleeve==cut]
  el=set(zip(ts.ravel().tolist(),np.roll(ts,1,axis=1).ravel().tolist()))
  sub=np.array([(i,j) for i,j in loop if (i,j) in el])
  start=np.setdiff1d(sub[:,0],sub[:,1]);end=np.setdiff1d(sub[:,1],sub[:,0])
  assert len(start)==len(end)==1
  holes.append(np.vstack((sub,[end[0],start[0]])))
print('Dupes, boundary loops',len(dupe),list(map(len,holes)))
