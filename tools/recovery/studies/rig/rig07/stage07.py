"""Read-only access to the frozen projection, weights and IK functions."""
from pathlib import Path
import sys,os
HOME=Path(__file__).resolve().parent
A=HOME.parent/'rig06';sys.path.insert(0,str(A))
from lens import *
from motion import Movement
from motion_data import target,points,vaultWalk,annot,project
import landmarks
from walkmarks import source_walk
from functools import lru_cache
base=T/'base';old=A/'review';C=Path(os.getenv('REVIEW07',HOME/'review'));data=HOME/'data'
keys=[d+str(i+1) for d in dirs for i in range(8)]
b=Bones(read(base/'bind.json'))
spec=config['human']
@lru_cache(1)
def original():return source_walk()
def src(k):
 d=k[:-1];i=int(k[-1])-1;l,t,r,h=walk[d][i]
 x,y=vaultWalk['origins'][k]
 im=Image.new('RGBA',(320,368));im.paste(original()[k][0],(l-x+160,t-y+326))
 assert np.array_equal(np.asarray(im.getchannel('A'))>=128,target(True,k))
 return im
def alpha(im):return np.asarray(im.getchannel('A'))>=128
def iou(a,b):return float((a&b).sum()/(a|b).sum())
def flat(im):
 t=Image.new('RGB',im.size,'#292c30');t.paste(im,(0,0),im if im.mode=='RGBA' else None);return t
def row(ims):return Image.fromarray(np.concatenate([np.asarray(flat(q)) for q in ims],axis=1))
def grid(ims):return Image.fromarray(np.concatenate([np.asarray(q) for q in ims]))
def standing(renders,marks):
 allmarks=[];deltas=[];results={};ns=0
 for d in dirs:
    a=mask(d,'human')[0];z=alpha(renders[d])
    shift=np.subtract(spec['floor'],spec['origins'][d])
    point=lambda p:{k:(np.array(v)+shift).tolist() for k,v in p.items()}
    art,pro=point(obs['art'][d]),point(marks[d])
    p,q=[landmarks.dimensions(x,d,k,'human') for x,k in [(a,art),(z,pro)]]
    assert set(q)==set(p)
    e={k:round(100*(q[k]-p[k])/p['height'],4) for k in q}
    ns+=len(e);deltas.extend([(d,k,r) for k,r in e.items() if abs(r)>=2])
    m={}
    for k in art:
        dx=np.subtract(pro[k],art[k]);r=round(float(np.linalg.norm(dx)),4)
        good=k not in obs['secondaryAll']+obs['secondaryByView'][d]
        f=round(r*100/p['height'],4)
        if good:allmarks.append(f)
        m[k]=dict(art=art[k],model=pro[k],delta=dx.tolist(),distance=r,percent=f,reliable=good)
    results[d]=dict(iou=iou(a,z)*100,points=m,art=p,model=q,error=e,bands=landmarks.bands(a,z,d,'human',p))
 return dict(mean=round(np.mean([q['iou'] for q in results.values()]),4),median=round(np.median(allmarks),4),n=len(allmarks),outside=deltas,dimensions=ns,views=results)
def score(plates,poses,mats=None):
 cells={};err=[];links=[];jpos=[]
 for i,r in enumerate(poses):
    sol=b.solve(r);M=sol[0];j=annot(True,b,sol)
    if mats is not None:
        # Evaluate the original local points on cold pose matrices
        for k,a in list(j.items()):
            bone='pelvis' if k=='belt' else 'head' if k.startswith('ear') else {'knee':'shin','ankle':'foot','toe':'toe','heel':'foot','shoulder':'arm','elbow':'forearm','wrist':'hand'}[k[:-1]]+'.'+k[-1]
            u=b.index[bone];mx=mats[i,u];j[k]=mx[:,:3]@M[u,:,:3].T@(a-M[u,:,3])+mx[:,3]
    jpos.append(j)
 for k in keys:
    d=k[:-1];i=int(k[-1])-1
    a=target(True,k);z=plates[k];z=alpha(z) if isinstance(z,Image.Image) else z
    p=project(True,d,jpos[i])
    vals={n:(p[n]-t[:2]).round(5).tolist() for n,t in points(True,k).items()}
    err.extend(np.linalg.norm(v) for v in vals.values())
    cells[k]=dict(iou=iou(a,z)*100,ms=i*80,offsets=vals,sourceTop=int(np.where(a)[0].min()),top=int(np.where(z)[0].min()))
 for k,f in cells.items():
    g=cells[k[:-1]+str(int(k[-1])%8+1)]['offsets']
    f['next']={n:np.subtract(g[n],v).round(5).tolist() for n,v in f['offsets'].items() if n in g}
    links.extend(np.linalg.norm(j) for j in f['next'].values())
 worst=min(cells,key=lambda k:cells[k]['iou'])
 return dict(mean=np.mean([j['iou'] for j in cells.values()]),minimum=cells[worst]['iou'],worst=worst,n=len(err),error=np.mean(err),links=len(links),motion=np.mean(links),cells=cells)
def baseline():
 m=old/'measurements'
 atlas=Image.open(m/'walk/human-native.png')
 check=read(m/'walk/human-cells.json')
 tiles={}
 for k in keys:
    x=320*(int(k[-1])-1);y=368*dirs.index(k[:-1])
    tiles[k]=atlas.crop((x,y,x+320,y+368))
    assert iou(alpha(tiles[k]),alpha(src(k)))==check[k]['iou']
    assert (old/'frames/human'/k[:-1]/('%02d.png'%(2*(int(k[-1])-1)))).is_file()
 w=score(tiles,Movement(True).key,np.load(base/'10.npy'))
 st=standing({d:Image.open(m/'native/human'/(d+'.png')) for d in dirs},read(A/'data/standing/human06.json'))
 assert abs(w['mean']-86.2086)<.0001 and abs(w['error']-5.696)<.0001 and w['n']==627 and abs(w['motion']-4.441)<.0006
 assert st['n']==44 and st['dimensions']==98 and st['median']==.7144 and abs(st['mean']-89.8483)<.0001
 print(st['mean'],st['median'],st['outside'],*[w[k] for k in ('mean','minimum','worst','error','motion')])
 save(data/'control.json',dict(standing=st,walk=w))
 grid([row([mask(d,'human')[1].crop((68,10,252,366)) for d in dirs]),row([Image.open(m/'native/human'/(d+'.png')).crop((68,10,252,366)) for d in dirs])]).save(T/'neutral.png')
 grid([row([tiles[d+str(i+1)].crop((36,4,284,368)).resize((131,192)) for i in range(8)]) for d in dirs]).save(T/'old.png')
if __name__=='__main__':baseline()
