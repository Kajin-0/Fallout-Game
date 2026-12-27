"""Compare two qa_party runs, with the actual turn and inventory intact."""
import argparse
import json
from pathlib import Path


def compare(baseline,candidate):
    before,after=[json.loads(p.read_text()) for p in (baseline,candidate)]
    assert before['complete'] and after['complete'] and not before['candidate'] and after['candidate']
    assert before['external']==after['external']==before['errors']==after['errors']==[]
    samples=changed=lit=already=0
    for a,b in zip(before['rows'],after['rows'],strict=True):
        assert a.keys()==b.keys()
        for k in a:
            if k not in {'poses','lights'}:
                assert a[k]==b[k],(k,a['actor'],a['id'],a['d'],a['hz'])
        for x,y in zip(a['poses'],b['poses'],strict=True):
            assert x[:2]+x[3:]==y[:2]+y[3:]
            samples+=1
        n,weapon,d,own,shots=b['strikes'][0]
        assert a['d']==d and b['initial']-b['left']==shots
        standard=b['skin'] in ('Vault','Jacket','Metal','Combat','Leather','T51b','Peasant')
        if not standard:
            assert a['poses']==b['poses'] and not b['lights']
            continue
        if own:
            assert a['poses']==b['poses']
            already+=1
        else:
            assert a['poses'][n][2]!=b['poses'][n][2]
            changed+=1
        if weapon is None:
            assert a['id']=='empty' and shots==0 and not b['lights']
            assert a['poses'][n][2]==0 and b['poses'][n][2]==113
            assert all(z[2]==0 for z in a['poses'][n:])
        elif weapon in ('ripper','spear','sharpenedSpear'):
            assert shots==0 and not b['lights']
            assert a['poses'][n][2]==(0 if weapon=='ripper' else 'spear/Ready:0')
            assert b['poses'][n][2].endswith(':4' if weapon=='ripper' else ':3')
        elif weapon in ('flamer','m60','rocketLauncher','vindicatorMinigun'):
            # The heavy strip carries its own illuminated cells and
            # exhaust, independent of the native rifle's flash clock.
            assert b['lights'] and b['lights'][0][0]==n
            cells={'vindicatorMinigun':[0,2,4,6,8],'m60':[0,2,4],'flamer':[0,1,2],'rocketLauncher':[1,2,3,4,5]}[weapon]
            indices=[]
            for step,actor,face,pose,drawn,x,y,w,h in b['lights']:
                assert actor==b['skin'] and face==d and drawn and w>0 and h>0
                assert 0<=step-n<.41*b['hz'] and b['poses'][step][2]==pose
                index=int(pose.split(':')[1])
                if not indices or indices[-1]!=index:
                    indices.append(index)
            assert indices==cells,(weapon,indices)
            lit+=1
        elif weapon in ('laserRifle','plasmaPistol'):
            assert not b['lights']
        else:
            assert b['lights'] and b['lights'][0][0]==n
            assert all(0<=k-n<=.08*b['hz']+1e-5 and contact and layer
                       for k,_,_,_,contact,layer in b['lights'])
            lit+=1
    assert samples
    return dict(pairs=len(before['rows']),ticks=samples,changed=changed,lit=lit,dedicated=already,
                matched=['turn','HP','AP','hit','cues','direction','appearance','rounds'])


if __name__=='__main__':
    p=argparse.ArgumentParser()
    for key in ['before','after','out']:
        p.add_argument(key,type=Path)
    args=p.parse_args()
    result=compare(args.before,args.after)
    print(result)
    args.out.write_text(json.dumps(result,indent=1)+'\n')
