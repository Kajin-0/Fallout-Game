"""Gauntlet and belt articulation on the T51b. The powered suit uses its
own stance and measured reach with the item-class handles. 143 supplies an
armored analogy for sequence length, not a replacement rig or a timing map.
Only the registered Ripper thrust is eligible as a blade strike in play.
"""
from pathlib import Path
from copy import deepcopy
import argparse,json
import numpy as np
from counterarm import plan,twist,apply
from melee import generate
from tracks import LockedRig,load_takes,revision,write_takes,encode,file_hash
from worker_kit import registration
from yard_motion import keys

SETS={'knife':(23,'edits-actions-v9/melee.json'),'stick':(31,'edits-baton-v2/baton.json'),
      'hammer':(38,'edits-actions-v9/melee.json')}
OFF={'elbow':.742,'chest':.81,'space':.082,'reach':.033,'roll':3.8,'report_contact':True}
NAMES=('Idle','Walk','Equip','Unequip','Dodge','Thrust','Slash','Throw')


def score(k,r):
    row=registration(k,keys(k,r))
    if k=='stick/Dodge':
        # A ninth key in 143-35. The arm has already dropped below the
        # visor. The boot still points outward on this exposure.
        for name in ('body','ankles','other','implement','brace','ms'):
            row[name].insert(7,deepcopy(row[name][6]))
        row['implement'][7]=[.238,.232,.982,14,79,9]
        row['body'][7]=[.003,-.021,.04,4,2,-1,-4,2]
        row['ankles'][7][4]=9
        row['arrive']=[8];row['events']={1:'lift',3:'block',8:'ready'}
    # Offset the belt and breast plate in metres. Preserve reach at
    # extension by moving the trunk over its own forward boot.
    for i,(grip,other,body,boots) in enumerate(zip(
             row['implement'],row['other'],row['body'],row['ankles'],strict=True)):
        grip[2]+=.105 if grip[2]<1.32 else .062
        other[2]+=.102
        other[0]+=-.022 if other[0]<0 else .022
        boots[0]+=.029
        boots[5]-=.029
        body[2]*=.87
        if k=='knife/Thrust' and i in (3,4,5):
            body[1]+=.058
            body[4]+=5
            if i==4:grip[:3]=[.211,.716,1.207]
        if k=='knife/Slash' and i in (4,5,6):body[1]+=.044
        if str(i) in row.get('flight',{}):row['flight'][str(i)][2]+=.096
    return row


def build(a):
    q=LockedRig(a.root,'T51b')
    bank=load_takes(a.root/'heavy-v5'/q.name)
    refs=json.loads(a.refs.read_bytes())['blocks']
    controls=json.loads(a.controls.read_bytes()) if a.controls else {}
    result={};records={}
    for family in a.families:
        start,file=SETS[family]
        book=a.root/file
        cues=json.loads(book.read_bytes())['actions']
        for index,act in enumerate(NAMES):
            name=family+'/'+act
            if name not in cues:continue
            row=score(name,deepcopy(cues[name]))
            for key,edit in controls.get(name,{}).items():
                if key not in ('body','implement','ankles','other'):raise ValueError(key)
                for i,v in edit.items():row[key][int(i)]=v
            profile=OFF if family=='knife' else dict(OFF,space=.053,reach=.081)
            t=generate(q,bank,name,row,profile)
            if row.get('ease'):t=apply(t,plan(q,t),twist(q,t))
            block=refs['143-'+str(index+start)]
            assert len(t)==block['cols']
            t.source='T51b analog 143-'+str(start+index)
            gaps=[]
            for i,frame in enumerate(t.meta):
                if frame['prop'] and str(i) not in row.get('flight',{}):
                    points=frame['points']
                    if 'mount' in points:
                        gaps.append(float(np.linalg.norm(np.subtract(points['support'],points['mount']))))
                    if 'grip' in points:
                        gaps.append(float(np.linalg.norm(np.subtract(points['palm_contact'],points['grip']))))
                    assert 'mount' in points or 'grip' in points
            result[name]=t
            records[name]=dict(mode='plated close',revision=revision(t),original=[143,start+index],
                 clock=dict(ms=row['ms'],events=row['events'],reference_ms=None),
                 maximum_offset=max(gaps,default=0.),profile=profile,score=row,control=file_hash(book))
            print(q.name,name,len(t),round(max(gaps,default=0)*1000,3),'mm to grip',flush=True)
    out=a.out/q.name
    if out.exists():raise FileExistsError(out)
    write_takes(out,result)
    (out/'manifest.json').write_text(encode(dict(actor=q.name,entries=records))+'\n')


if __name__=='__main__':
    p=argparse.ArgumentParser()
    for k in ('root','out','refs'):p.add_argument(k,type=Path)
    p.add_argument('families',nargs='+',choices=list(SETS))
    p.add_argument('--controls',type=Path)
    build(p.parse_args())
