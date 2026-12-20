"""Bounded independent Vault atlas bakes with an explicit join."""
import atlas as at
import numpy as np,json,sys
root=at.O
groups=[['pistol','pistol223','plasmaPistol'],['huntingRifle','smg10'],['spear'],['body']]
def part(i):
 out=root/str(i)
 out.mkdir(exist_ok=True)
 if not (out/"Vault.npz").exists():(out/"Vault.npz").symlink_to(root/"Vault.npz")
 at.O=out
 at.weapons=groups[i] if i!=3 else []
 if i!=3:at.clips={}
 at.bake('Vault')
def join():
 keys={};tables={};moves={};metrics=[]
 for i,group in enumerate(groups):
  out=root/str(i)
  keys.update(dict(np.load(out/'Vault-keys.npz')))
  for suffix,target in [('motion',moves),('table',tables)]:
   data=json.loads((out/('Vault-'+suffix+'.json')).read_text())
   assert not target.keys()&data.keys()
   target.update(data)
  metrics.append(json.loads((out/'Vault-metrics.json').read_text()))
  if i==3:
   for name in ['Vault-Entry.npz','Vault-Chest.npz','Vault-Chunk.npz','Vault-skin.npz','basis.npy']:
    (out/name).replace(root/name)
 assert len(tables)==96 and list(tables)==list(moves)
 for name,obj in [('table',tables),('motion',moves)]:
  (root/('Vault-'+name+'.json')).write_text(json.dumps(obj,separators=(',',':')))
 totals={k:f(t[k] for t in metrics) for k,f in zip(['keys','cells','edges','maxGrip','minSole','maxSole'],[sum,sum,sum,max,min,max])}
 assert totals['cells']==3432 and totals['edges']==0
 (root/'Vault-metrics.json').write_text(json.dumps(totals))
 np.savez(root/'Vault-keys.npz',**keys)
 print(totals)
if __name__=='__main__':
 if sys.argv[1]=='join':join()
 else:part(int(sys.argv[1]))
