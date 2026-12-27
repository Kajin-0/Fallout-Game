"""Complete the three dense resident idle studies using separate donors.

The primitive woman's akimbo pose and both men's visor hand are distinct
performances. Use the same floor camera as their earlier landing studies.
The district display copies are not interchangeable with these sources.
"""
import argparse,json
from pathlib import Path
import numpy as np
from city_profiles import FEMALE,LABELS,Resident,SHEETS,inputs
from native_transfer import two,aligned,shift
from city_study import verify_pose
from tracks import load_takes,digest,encode,file_hash
from action_bake import pack
from banks_io import HEADINGS


def reach(c,base,i):
    # Preserve the left-handed reach of both men in the shorter rig.
    # The primitive woman keeps the native flared elbows.
    full,prop,m,record=base
    before=m.copy()
    u=c.params
    def at(j,b):return m[j,:3,:3] @ u[b]+m[j,:3,3]
    n,j=0,6
    gain=[0,0,.43,.88,1,1,1,1,1,.9,0,0][i]
    if gain:
        offset=[-.134,.201,.612]
        pivot=at(1,1)
        a=at(j,j);b=at(j+1,j+1);w=at(j+1,13+n)
        goal=pivot+m[1,:3,:3] @ offset
        mid,tip=two(a,b,w,w+(goal-w)*gain)
        m[j]=shift(a,aligned(m[j,:3,:3],u[j+1]-u[j],mid-a),u[j])
        m[j+1]=shift(mid,aligned(m[j+1,:3,:3],u[13+n]-u[j+1],tip-mid),u[j+1])
    assert np.array_equal(before[:3],m[:3])
    full=c.evaluate(m)
    proof=verify_pose(c.actor,full,m[2] @ c.base,c.seam)
    proof['links_m']=max(abs(np.linalg.norm(at(j+1,j+1)-at(j,j))-np.linalg.norm(u[j+1]-u[j]))
                         for j in (6,11))
    return full,prop,m,proof


def poses(a,c,k,grid):
    if k=='free/Survey':
        if c.label=='PrimitiveFemale':
            p=a.akimbo/'VaultFemale'
            book=json.loads((p/'bind.json').read_bytes())
            ix=[book['names'].index(n) for n in FEMALE]
            rest=np.asarray(book['axes'])[ix,:3,3]
            with np.load(p/'deltas.npz') as b:seq=b['Survey'][:,ix]
            for i,t in enumerate(seq):
                points=np.einsum('ijk,ik->ij',t[:,:3,:3],rest)+t[:,:3,3]
                yield i,c.fit(k,points,t[:,:3,:3],rest,{}),115,22.5
        else:
            book=load_takes(a.root/'collection-5/Vault')
            for i,rest,p,axes,row in inputs(a,c,k,book,grid):
                yield i,reach(c,c.fit(k,p,axes,rest,row),i),row.get('ms',115),22.5
        return
    fn='body-'+('Back' if k=='body/Supine' else 'Forward')
    prior=a.prior/c.label
    manifest=json.loads((prior/(fn+'.json')).read_bytes())
    assert manifest['costume']==c.reg and not manifest['partial']
    with np.load(prior/(fn+'.npz')) as data:
        assert np.array_equal(data['bind'],c.bind)
        pose=data['pose'][-1]
    full=c.evaluate(pose)
    proof=verify_pose(c.actor,full,pose[2] @ c.base,c.seam)
    yield 0,(full,None,pose,proof),850,28.


def build(a):
    source=json.loads(a.refs.read_bytes())['blocks']
    for actor in a.actors:
        c=Resident(a.root.parent,actor)
        master=a.out/actor
        folder=a.dest/actor
        for d in (master,folder):d.mkdir(parents=True,exist_ok=True)
        for key,block in [('free/Survey',0),('body/Supine',25),('body/Prone',26)]:
            if actor=='LongHair' and block:continue
            stem=key.replace('/','-')
            ref=str(SHEETS[actor])+'-'+str(block)
            ms=[];frames=[];textures=[];mats=[];samples=[]
            for i,(full,prop,mat,proof),delay,el in poses(a,c,key,source[ref]):
                assert prop is None and proof['local']<2.e-11 and proof['raster']<6.e-7
                assert proof.get('links_m',0)<2.e-10 and proof['border']<1e-10
                if a.pilot and not block and i not in (0,3,6,9,11):continue
                ms.append(delay)
                mats.append(mat)
                samples.append(dict(proof,source_key=i,tilt=el))
                cells=[]
                for j,((actor_image,x,y),(shade,u,v)) in enumerate(c.cam.render(full,el)):
                    shadow=dict(origin=[u,v],ppm=c.cam.ppm/2)
                    cell=dict(origin=[x,y],ppm=c.cam.ppm,view=HEADINGS[j],shadow=shadow)
                    cells.append(cell)
                    textures.extend([(cell,actor_image),(shadow,shade)])
                frames.append(cells)
            if not a.pilot:assert len(ms)==(1 if block else source[ref]['cols'])
            sig=digest([file_hash(Path(__file__)),c.reg,ref,np.stack(mats).tolist()])
            atlas=pack(folder/(stem+'-'+sig[:12]+'.webp'),textures,4096)
            data=dict(actor=actor,key=key,reference=ref,costume=c.reg,
                      revision=sig,guard=c.actor.manifest(),head_local=max(v['local'] for v in samples),
                      head_raster=max(v['raster'] for v in samples),minimum=min(v['floor'] for v in samples),
                      partial=a.pilot,samples=samples,clock=dict(ms=ms,events={},
                      source='Inferred. Dense native study.' if not block else 'Last registered fall pose.'))
            np.savez_compressed(master/(stem+'.npz'),pose=np.stack(mats),names=LABELS,bind=c.bind,base=c.base,
                                head=np.stack([s['matrix'] for s in samples]))
            (master/(stem+'.json')).write_text(encode(data)+'\n')
            (folder/(stem+'.json')).write_text(encode(dict(data,frames=frames,atlas=atlas))+'\n')
            print(actor,key,len(frames),round(data['head_raster']*1.e6,4),'microns',flush=True)
        c.actor.assert_intact()


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    for name in ('root','dest','out','refs','prior','akimbo'):parser.add_argument(name,type=Path)
    parser.add_argument('actors',nargs='+',choices=list(SHEETS))
    parser.add_argument('--pilot',action='store_true')
    build(parser.parse_args())
