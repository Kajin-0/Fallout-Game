"""Ground poses, blood and rises on the independent canine and rodent rigs.

The side-lying dog pose is the approved A02 rigid-head body. All four-limb
curves below are authored keys. Do not run an inverted fall as a recovery.
"""
import argparse, sys, time
from pathlib import Path
import numpy as np
from native_reactions import Body
from native_export import save
from animal_motion import REST
from native_body import TILT
from action_bake import pack
from tracks import file_hash,digest,encode
from banks_io import HEADINGS

sys.path.append(str(Path(__file__).resolve().parents[1]/'male'/'deaths'))
from fracture import pool,assemble

# Sheet / block / authored key interval. A still has no intrinsic duration.
DOG={'RiseChest':(7,9,77),'RiseBack':(8,10,77),'Prone':(11,1,950),
     'PoolBack':(17,1,950),'PoolChest':(18,1,950)}
RAT={'BleedBack':(12,5,89),'RiseChest':(13,5,87),'RiseBack':(14,5,87),
     'PoolBack':(23,1,950)}
# Separate planted elbow, knee, spine load, lifted collar and tail.
CHEST=[(1,1,1,0,1),(1,.94,.95,5,.88),(.92,.93,.91,14,.86),
       (.83,.84,.86,22,.79),(.59,.77,.71,33,.61),(.38,.64,.40,29,.53),
       (.25,.48,.26,17,.42),(.09,.18,.11,6,.2),(0,0,0,0,0)]
# Ground roll, bracing feet, chest lead and final forepaw placement.
BACK=[(90,0,0,1),(90,0,0,1),(89,0,1,1),(83,.21,6,.95),(64,.58,12,.81),
      (43,.9,16,.70),(21,.87,18,.50),(5,.52,15,.32),(0,.2,5,.18),(0,0,0,0)]


def brace(r,f,h,b,head,tail):
    dog=r.actor=='Dog'
    trunk='thorax' if dog else 'chest'
    r.turn(trunk,[-6*b+head*.44,-4*b,3*b])
    r.turn('neck',[1.6*b+head*.35,2*b,-7*b])
    for side,k in (('R',1),('L',-1)):
        for j,val in enumerate((28+k*1,49+k*2,-69)):
            r.turn('fore'+side+str(j),[val*f,-k*[21,10,0][j]*f,k*[14,-33,9][j]*f])
        for j,val in enumerate((-72-k*3,40+k*3,-38,37)):
            r.turn('hind'+side+str(j),[val*h,-k*[29,-3,0,0][j]*h,k*[9,-9,-3,0][j]*h])
    for j in range(6 if dog else 10):
        r.turn('tail'+str(j),[(-34 if j==0 else (1 if j>2 else -8))*tail,
                              -3*tail,(-7+j)*tail])


def canine(r,k,i):
    if k in ('Prone','PoolChest','RiseChest'):
        brace(r,*CHEST[i])
    else:
        roll,u,lift,a=BACK[i]
        for name,angle in REST:
            if name=='pelvis':continue
            r.turn(name,np.array(angle)*a)
        if u:brace(r,u*.65,u*.84,u,lift,u*.21)
        r.turn('pelvis',[0,roll,-3*a])
        r.m[:,:3,3]+=np.array([.128*a,0,0])
    return r.m


def rat(r,k,i):
    # The registered fall is already present. The tail is part of the
    # torso rig and the mouth is never re-articulated on these copies.
    if k in ('BleedBack','PoolBack') or (k=='RiseBack' and i==0):
        poses=np.stack([r.native.clips['Fall'][-1,r.native.names.index(j)] for j in r.names])
        # Some controls in the old fall translate a tail joint relative
        # to its parent. Use the observed direction at its native length.
        world=(poses @ r.axes)[:,:3,3]
        reset=world.copy()
        for j in r.descendants('hips')[1:]:
            p=r.names.index(r.parent[r.names[j]])
            v=world[j]-world[p]
            reset[j]=reset[p]+v*np.linalg.norm(r.rest[j]-r.rest[p])/np.linalg.norm(v)
        poses[:,:3,3]+=reset-world
        return poses
    if k=='RiseChest':brace(r,*CHEST[[0,2,4,6,8][i]])
    else:
        for j in range(10):
            r.turn('tail'+str(j),[0,0,[0,16,8,5,0][i]])
        brace(r,*CHEST[[0,1,3,6,8][i]])
        r.turn('hips',[0,[0,58,26,7,0][i],0])
    return r.m


def stain(actor,k,i):
    if not k.startswith(('Pool','Bleed')):return None
    t=1.45 if k.startswith('Pool') else [.18,.41,.7,1.,1.45][i]
    chest=k.endswith('Chest')
    if actor=='Gecko':
        y=.18 if chest else -.156
        other=.49 if chest else -.451
        parts=pool(.02,y,.424,t,318)+pool(-.04,other,.33,t,628)
    elif actor=='Dog':
        parts=pool(.02,.36,.42,t,756)+pool(.04,-.25,.38,t,891)+pool(-.07,.7,.26,t,691)
    else:
        parts=pool(-.02,.145,.214,t,661)+pool(-.035,-.18,.181,t,818)
    if parts:
        layer=assemble(parts)
        return layer.v,layer.f,layer.c


def frame(camera,full,tilt,floor,images):
    row=[]
    for j,((im,x,y),(shade,u,v)) in enumerate(camera.render(full,tilt,floor)):
        sh=dict(origin=[u,v],ppm=camera.ppm/2)
        cell=dict(origin=[x,y],ppm=camera.ppm,view=HEADINGS[j],shadow=sh)
        images.extend([(cell,im),(sh,shade)])
        row.append(cell)
    assert len(row)==6
    return row


def publish(dest,name,k,cue,source,images,frames,audits,matrices,files,sheet,partial=False):
    block,length,ms=cue
    head=max(r['local'] for r in audits);raster=max(r['raster'] for r in audits)
    if head>1e-11 or raster>5e-7 or max(r['border'] for r in audits)>1e-10:
        raise ValueError('Unconfirmed rigid surface')
    scripts={s.name:file_hash(s) for s in files}
    dest.mkdir(parents=True,exist_ok=True)
    stem='body-'+k
    ref=f'{sheet}-{block}'
    revision=digest([source,ref,cue,scripts,digest(np.array(matrices).tolist())])
    clock=dict(ms=[ms]*len(frames),source='inferred preview' if length!=1 else 'static pose',
               events={})
    atlas=pack(dest/(stem+'-'+revision[:12]+'.webp'),images)
    doc=dict(actor=name,key='body/'+k,revision=revision,sheet=ref,frames=frames,guard=source,
             clock=clock,keys=[row['key'] for row in audits],samples=audits,partial=partial,
             minimum=min(row['floor'] for row in audits),head_local=head,head_raster=raster,
             scripts=scripts,atlas=atlas)
    (dest/(stem+'.json')).write_text(encode(doc)+'\n')
    print(name,k,len(audits),'max rigid error',raster,'m','floor',doc['minimum'],
          'crossings',sum(sum(row.get('crossings',{}).values()) for row in audits),flush=True)
    return clock['ms'],clock['events'],ref+' / '+clock['source']


def produce(root,out,controls,name,select,pilot):
    r=Body(root,name)
    q=r.native
    cam=q.camera()
    fn,clips,sheet=(canine,DOG,104) if name=='Dog' else (rat,RAT,120)
    turns={};cues={};dest=out/name
    for k,cue in clips.items():
        if select and k not in select:continue
        n=cue[1]
        samples=sorted({0,n//2,n-1}) if pilot else range(n)
        images=[];frames=[];audits=[];deltas=[]
        for i in samples:
            r.reset()
            m=fn(r,k,i)
            full,_=q.pose(m[r.restore])
            m[:,2,3]-=full[:,2].min()
            full,audit=r.sample(m)
            audit.update(key=i,tilt=TILT)
            frames.append(frame(cam,full,TILT,stain(name,k,i),images))
            audits.append(audit)
            deltas.append(m)
        turns[k]=np.stack(deltas)
        cues[k]=publish(dest,name,k,cue,q.manifest(),images,frames,audits,deltas,
                        [Path(__file__)],sheet,pilot and n>3)
    q.assert_intact()
    save(controls/name,name,r.parent,r.axes,turns,cues,q.controls['origin'],
         'Ground controls on the original rig. Rigid skull. Authored study timing.')


def main():
    p=argparse.ArgumentParser()
    for n in ('root','out','controls'):p.add_argument(n,type=Path)
    p.add_argument('actors',nargs='+',choices=['Dog','Rat'])
    p.add_argument('--select',nargs='+')
    p.add_argument('--pilot',action='store_true')
    a=p.parse_args()
    for actor in a.actors:produce(a.root,a.out,a.controls,actor,a.select,a.pilot)


if __name__=='__main__':main()
