"""Body keys for the opt-in hammer and short stick demonstrations.

Columns refer to original sheet 142, zero based. Keep all the existing
exposures, ready and recovery bookends and per-suit overrides. Both hands
solve on the same rigid handle. No inventory id or gameplay event.
"""
import argparse
from copy import deepcopy
import json
from pathlib import Path

import numpy as np

from counterarm import apply,plan,twist
from melee import generate
from tracks import LockedRig,load_takes,write_takes,revision,encode,SCHEMA
from gestures import collect

ACTORS=('Vault','Combat','Metal','Leather','Jacket')
PROFILES={'hammer':('edits-actions-v9','melee.json'), 'stick':('edits-baton-v2','baton.json')}
BLOCKS={'hammer/Slash':50,'hammer/Thrust':49,'stick/Slash':43,'stick/Thrust':42}


def keys(key,r):
    if key=='hammer/Slash':
        # E and W, #50 columns 5–7. Tilt the haft past vertical on the
        # outside of the head. The next exposure is already on the way down.
        r['implement'][3:8]=[
            [-.032,.356,1.415,35,-101,7],
            [.049,.086,1.902,-28,-150,6],
            [-.161,.568,1.225,69,-52,3],
            [-.078,.61,1.02,7,-16,0],
            [-.078,.613,.899,-36,7,0]]
        r['body'][3:8]=[
            [.054,-.048,.095,1,-30,6,1,-14],
            [.071,-.122,.109,-18,-35,9,6,-18],
            [.011,.042,.122,18,-4,2,-1,1],
            [-.043,.137,.146,31,22,-9,-8,13],
            [-.081,.17,.183,42,36,-15,-13,21]]
        for i in range(4,11):
            rear=(.213,-.302,0,0,-16)
            lead=(-.209,.364,0,0,6)
            if i==4:lead=(-.228,.211,.116,-9,9)
            if i==5:lead=(-.204,.337,.028,-6,8)
            if i in (6,7,8,9):rear=(.203,-.315,.091,-31,-13)
            r['ankles'][i]=[*rear,*lead]
        r['events']={'4':'load','8':'impact','9':'follow-through','14':'ready'}
    elif key=='hammer/Thrust':
        # Draw the rear grip behind the belt before a right-boot lunge.
        r['implement'][1:7]=[
            [-.281,.033,.961,10,-62,1],
            [-.194,.411,1.046,6,-14,2],
            [-.106,.626,1.114,14,-3,4],
            [-.125,.555,1.042,11,-7,3],
            [-.172,.448,.963,12,-22,2],
            [-.156,.378,.984,13,-34,1]]
        r['body'][1]=[.022,-.137,.119,11,26,-5,-6,13]
        r['body'][3]=[.059,-.148,.257,26,39,5,-4,25]
        r['body'][4]=[.053,-.137,.266,27,35,4,-5,24]
        r['body'][5]=[.042,-.157,.249,26,31,2,-6,22]
        for i in (3,4,5):
            r['ankles'][i]=[.182,.338,0,0,4,-.167,-.689,.122,-44,16]
        r['choke'][2:7]=[.155,.269,.243,.205,.148]
    elif key=='stick/Slash':
        # #43. The leading leg comes up as the free arm drops. The
        # support foot is planted behind the body through the blow.
        r['implement'][3:9]=[
            [.523,-.273,1.084,49,-151,8],
            [.431,.065,1.521,75,-144,29],
            [.353,.202,1.694,34,-166,41],
            [.297,.434,1.556,36,-163,38],
            [.151,.849,1.054,2,1,32],
            [.115,.659,.659,-33,6,32]]
        r['other'][3:9]=[[-.481,.357,1.07],[-.503,.18,1.046],
            [-.405,-.134,.857],[-.36,-.286,.795],[-.364,-.521,.771],[-.439,-.312,.807]]
        r['body'][5]=[.099,-.151,.097,-11,-14,-9,5,-6]
        r['body'][7]=[-.019,.042,.255,22,39,-7,-3,18]
        for i,(y,lift,pitch) in enumerate(((.024,0,0),(.15,.118,-17),(.224,.333,-42),
                                            (.31,.136,-23),(.41,0,0),(.41,0,0)),3):
            r['ankles'][i]=[.188,-.48,0,0,-12,-.162,y,lift,pitch,7]
    elif key=='stick/Thrust':
        # #42. Both feet are already wide when the arm is loaded.
        r['implement'][3:7]=[[.309,-.095,.838,4,3,14],[.122,.842,1.019,0,3,39],
                              [.11,.785,.928,3,4,37],[.175,.528,.864,19,5,21]]
        for i in (3,4,5):
            r['ankles'][i]=[.175,-.468,0,0,-15,-.161,.427,0,0,8]
        r['body'][3]=[.048,-.051,.182,18,-18,-4,-4,-11]
        r['other'][4]=[-.352,-.599,1.018]
        r['other'][5]=[-.361,-.526,1.067]
    return r


def edit(q,source,actor,master,key,changes):
    family=key.split('/')[0]
    folder,file=PROFILES[family]
    edits=master/folder
    score=json.loads((edits/file).read_bytes())
    profile=json.loads((edits/'profiles'/(actor+'.json')).read_bytes())
    assert score['schema']==profile['schema']==SCHEMA and profile['actor']==actor
    cue=keys(key,deepcopy(score['actions'][key]))
    for overrides in (profile['overrides'],changes):
        for field,mods in overrides.get(key,{}).items():
            for i,v in mods.items():
                if field=='poles':cue.setdefault(field,{})[str(i)]=v
                elif field in ('body','other','ankles','implement'):cue[field][int(i)]=v
                else:raise ValueError(field)
    track=generate(q,source,key,cue,profile['controls'])
    if cue.get('ease'):
        a,b=plan(q,track),twist(q,track)
        for i,v in profile.get('pole_angles',{}).get(key,{}).items():a[int(i)]=v
        track=apply(track,a,b)
    before=source[key]
    assert len(track)==len(before)
    for i in (0,len(track)-1):
        if not np.allclose(track[i][0],before[i][0],atol=1e-5,rtol=0):
            raise ValueError((key,i,'bookend mismatch'))
    out=collect([before[i] if i in (0,len(track)-1) else track[i] for i in range(len(track))],
                'Original 142 block '+str(BLOCKS[key])+' yard study')
    return out,cue,profile


def solve(master,dest,actor,selection,changes):
    q=LockedRig(master,actor)
    source=master/'collection-5'/actor
    originals=load_takes(source)
    manifest=json.loads((source/'manifest.json').read_bytes())['entries']
    output={};entries={}
    for key in selection:
        before=manifest[key]
        if revision(originals[key])!=before['revision']:raise ValueError('Unexpected parent')
        take,cue,profile=edit(q,originals,actor,master,key,changes)
        clock=deepcopy(before['clock'])
        assert clock['ms']==cue['ms']
        clock['events']=cue['events']
        entries[key]=dict(mode='equipment yard only',parent=before['revision'],revision=revision(take),
                          original=[142,BLOCKS[key]],clock=clock,controls=cue,profile=profile)
        output[key]=take
        print(actor,key,len(take),'keys',flush=True)
    folder=dest/actor
    if folder.exists():raise FileExistsError(folder)
    write_takes(folder,output)
    (folder/'manifest.json').write_text(encode(dict(actor=actor,entries=entries))+'\n')


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('master',type=Path)
    parser.add_argument('out',type=Path)
    parser.add_argument('actors',nargs='+',choices=ACTORS)
    parser.add_argument('--keys',nargs='+',choices=BLOCKS,default=list(BLOCKS))
    parser.add_argument('--overrides',type=Path)
    args=parser.parse_args()
    config=json.loads(args.overrides.read_bytes()) if args.overrides else {}
    for actor in args.actors:solve(args.master,args.out,actor,args.keys,config.get(actor,{}))
