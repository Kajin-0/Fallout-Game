"""Review actual surfaces and depth IDs, independently of attachment metadata."""
from bake import *
from arms import weapon,weapon_clips,weapons
from props import equipment,model
def depth(v,t,points):
 p=np.ascontiguousarray(points,'f');v=np.ascontiguousarray(v,'f');t=np.ascontiguousarray(t,'i')
 out=np.empty((len(p),3),'f')
 lib.inside(ptr(v),len(v),ptr(t),len(t),ptr(p),len(p),ptr(out))
 # Require every ray to agree, including the two near-axial exits.
 return np.min(out,axis=1)*1000
def visible(v,t,h,ht,m,mt):
 full=np.ascontiguousarray(np.vstack([v,h,m]),'f')
 tri=np.ascontiguousarray(np.vstack([t,ht+len(v),mt+len(v)+len(h)]),'i')
 counts=np.empty((6,3),'i')
 lib.exposure(ptr(full),len(full),ptr(tri),len(t),len(t)+len(ht),len(tri),ptr(cams),ptr(counts))
 return counts.tolist()
def metrics(q):
 v=q.deform();m,mt,_=equipment(q)
 h,ht,_=hands.combine(q)
 w,p,F=q.prop

 # Subsample duplicate faces, retain extrema and triangle centroids.
 samples=np.vstack([m[::5],m[mt[::6]].mean(1)])
 dist=depth(v,q.faces,samples)
 deep=int(np.argmax(dist))
 result={'actorMm':round(float(dist[deep]),2),'actorSamplesOver10':int(sum(dist>10)),'samples':len(dist),
         'localAtMax':np.round((samples[deep]-p)@F,3).tolist(),
         'coverage':visible(v,q.faces,h,ht,m,mt)}
 for j,c in [(5,'R'),(9,'L')]:
  a,_,_,g=hands.posed(q,j)
  d=depth(m,mt,a)
  result[c+'Over10']=int(sum(d>10))
  result[c]=[round(float(max(d[g==k])),2) for k in range(6)]
  # Is the cylinder within the curl? Sample actual phalanges and thumb.
  kind=q.shapes[j]
  if j in q.sockets and (j==5 or 'support' in q.notes):
   u=(a-q.sockets[j])@q.frames[j]
   r=hands.spec(q.name,1 if j==5 else -1,kind)[0]
   dr=(np.linalg.norm(u[:,:2],axis=1)-r)*1000
   result[c+'Cylinder']=[round(float(dr[g==k].min()),2) for k in range(6)]
 return result
if __name__=='__main__':
 for name in sys.argv[1:]:
  q=Rig(name);data={}
  for w in os.environ.get('CHECK',' '.join(weapons)).split():
   for clip,n in weapon_clips(w).items():
    arr=[]
    for i in range(n):
     weapon(q,w,clip,i);q.settle()
     if not q.prop:continue
     a=metrics(q);a['key']=i
     arr.append(a)
    data[w+'/'+clip]=arr
    worst=max(arr,key=lambda x:x['actorMm'])
    print(name,w,clip,worst['key'],worst['actorMm'],worst['actorSamplesOver10'],worst['localAtMax'],max(max(a['R']+a['L']) for a in arr),flush=True)
  (R/'proof'/(name+'-contacts.json')).write_text(json.dumps(data))
