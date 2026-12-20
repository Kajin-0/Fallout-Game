"""Inspect the deformed suit, hands, props, socket and rolling sole."""
from fit10 import *
from contacts import depth,metrics
def check(skin):
 q=Rig(skin)
 table={}
 for w in carries:
  rows=[]
  for i in range(20):
   run(q,i/2,w)
   r=metrics(q) if w!='free' else {}
   if w!='free':
    r['socketMm']=round(np.linalg.norm(q.sockets[5]-q.notes['grip'])*1000,5)
   v=q.skin()
   margins=[]
   for j in [5,9]:
    a,_,_,g=hands.posed(q,j)
    # Ignore the cuff and attachment, test the fingers against the torso and limbs.
    margins.append(round(float(np.max(depth(v,q.faces,a[g>0][::3]))),2))
   r['handInSuitMm']=margins
   rows.append(r)
  table[w]=rows
  print(skin,w,'suit',max(r.get('actorMm',0) for r in rows),'grip',max(max(r.get('R',[0])) for r in rows),'hands',np.max([r['handInSuitMm'] for r in rows],axis=0),flush=True)
 (F/(skin+'-surface.json')).write_text(json.dumps(table,separators=(',',':')))
if __name__=='__main__':
 for name in sys.argv[1:] or skins:check(name)
