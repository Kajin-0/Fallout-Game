"""Exercise a master edit, independent profiles and regeneration on real rigs."""
import argparse
import copy
from pathlib import Path
import json
import numpy as np

from action_bake import bake
from bake import Baker
from catalog import observations
from control_audit import contacts
from tracks import LockedRig,edit_files,read_tracks,load_takes,revision,digest,file_hash
from melee import generate
from melee_props import equipment


def probes(q,k,t):
    errors=[]
    floors=[]
    for i,(m,r) in enumerate(t):
        q.restore(k,i,m,r)
        errors.extend(contacts(q,r).values())
        posed=q.deform()
        floors.append(float(np.min(posed[:,2])))
        if q.prop:
            floors.append(float(np.min(equipment(q)[0][:,2])))
        assert np.max(abs(q.matrices()-m))==0
    return dict(samples=len(t),peak_mm=max(errors or [0]),minimum_m=min(floors))


def verify_actor(masters,stage,actor,refs,render=True):
    folder=masters/stage/actor
    m=json.loads((folder/'manifest.json').read_text())
    q=LockedRig(masters,actor)
    old=read_tracks(masters,actor,masters/'previous')
    bank=load_takes(folder)
    edits=masters/('edits-'+stage)
    hashes={path.relative_to(edits).as_posix():file_hash(path) for path in (edits/'melee.json',edits/'profiles'/(actor+'.json'))}
    full,profile=edit_files(edits,actor)
    result={}
    checks={}
    # Keep a deep copy separate from the live score and from the override.
    controls=profile['controls']
    for key in full:
        take=bank[key]
        assert len(take)==refs[key]['count'] and refs[key]['views']==6
        samples=m['entries'][key]
        assert samples['mode']=='new review'
        assert len(samples['clock']['ms'])==len(take)
        assert all(t>0 for t in samples['clock']['ms'])
        result[key]=probes(q,key,take)
        assert result[key]['minimum_m']>=-.005,(actor,key,result[key])
        assert result[key]['peak_mm']<=10,(actor,key,result[key])
        turn_indices=[5,6,9,10,12,13,16,17]
        positions=take.pose[:,:,:3,3]
        actual=np.linalg.norm(positions[:,np.array(turn_indices)+1]-positions[:,turn_indices],axis=2)
        error=float(1000*np.max(np.abs(actual-q.L[turn_indices])))
        result[key]['segment_mm']=error
        assert error<.012,(actor,key,error)
        if key.endswith('/Walk'):
            # The selected support has already been placed in world space.
            diff=take.pose[:,12:,:2,3]-old['free/Walk'].pose[::2,12:,:2,3]
            assert np.max(abs(diff))<1.e-7
    checks['r10_unchanged']=[k for k,t in old.items() if t.source=='R10' and revision(t)==revision(bank[k])]
    assert len(checks['r10_unchanged'])==sum(t.source=='R10' for t in old.values())
    key='knife/Thrust'
    original=generate(q,old,key,full[key],controls)
    assert revision(original)==revision(bank[key])
    # Five degrees away from the centreline. No skeleton dimensions change.
    trial=copy.deepcopy(full[key])
    trial['implement'][4][4]+=5.
    one=generate(q,old,key,trial,controls)
    two=generate(q,old,key,trial,controls)
    assert revision(one)==revision(two)!=revision(original)
    p0=original.meta[4]['points'];p1=one.meta[4]['points']
    travel=float(np.linalg.norm(np.subtract(p1['tip'],p0['tip']))*1000)
    assert travel>10
    assert np.max(np.abs(original.pose[:,[0,1,2,3],:]-one.pose[:,[0,1,2,3],:]))==0
    for path,value in hashes.items():
        assert file_hash(edits/path)==value
    checks.update(source=revision(original),trial=revision(one),repeat=revision(two),file_hashes=hashes,
                  override=digest(profile),cue=trial['implement'][4],tip_shift_mm=travel,
                  trial_contacts=probes(q,key,one))
    if render:
        baker=Baker(q)
        a=[]
        for take in [original,one,two]:
            rec,imgs=bake(q,baker,key,take.part(4,5))
            a.append(digest([__import__('hashlib').sha256(im.tobytes()).hexdigest() for info,im in imgs]))
        assert a[1]==a[2]!=a[0],(actor,a)
        checks['pixels_and_shadows']=a
    # The grip releases during the toss. Only the unforced balance point
    # follows constant gravity. Do not require a locked hand during flight.
    t=bank['knife/Idle']
    centers=[]
    for i in range(3,8):
        r=t.meta[i]
        p=np.array(r['prop'])
        centers.append(p[:3]+p[3:].reshape(3,3)[:,1]*.059)
        assert ('grip' in r['points'])==(i in (3,7))
    delta=np.diff(centers,n=2,axis=0)/(.132**2)
    assert np.max(abs(delta-[0.,0.,-9.81]))<1.e-8
    checks['gravity']=np.mean(delta,axis=0).tolist()
    audit=q.audit()
    audit.pop('samples')
    return dict(actor=actor,checks=checks,actions=result,face=audit)


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('root',type=Path)
    parser.add_argument('stage')
    parser.add_argument('actors',nargs='+')
    args=parser.parse_args()
    out=args.root/'metrics'/('transfer-'+args.stage)
    out.mkdir(parents=True,exist_ok=True)
    refs=observations(args.root/'reference')
    profiles=[]
    for actor in args.actors:
        res=verify_actor(args.root/'masters',args.stage,actor,refs)
        profiles.append(res['checks']['override'])
        (out/(actor+'.json')).write_text(json.dumps(res,indent=1)+'\n')
        print(actor,'verified',len(res['actions']),'actions, 5 degree edit',
              round(res['checks']['tip_shift_mm'],3),'mm, 6 identical replay views',flush=True)
    assert len(set(profiles))==len(profiles)
