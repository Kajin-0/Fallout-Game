"""Compare isolated district encounters. Read two qa_district traces.

Check the state at every tick including the impact, actor position,
poison, guard, ammo and sound. Compare the real projected pivot even
when a pose uses canvas translation and the control uses explicit XY.
"""
import argparse
import json
import math
from pathlib import Path


def beam_error(run):
    if not run.get('beams'):
        return None
    n=run['impacts'][0][0]
    x,y=next(v[1:] for v in run['marks'] if v[0]==n)
    return max(math.hypot(px-x,py-y) for _,px,py,*rest in run['beams'])


def pair(before,after,route):
    key=(after['id'],after['skin'],after['d'],after['hz'])
    graphics={'motion','poses','lights','marks','beams','sources'}
    for k in (before.keys() | after.keys())-graphics:
        assert before[k]==after[k],(key,k)
    plated=after['skin']=='T51b' and after['weapon'] in ('huntingRifle','laserRifle','combatShotgun')
    civilian=after['skin']=='Peasant' and after['weapon'] in (None,'huntingRifle')
    for n,(old,new) in enumerate(zip(before['poses'],after['poses'],strict=True)):
        if route=='target' and civilian and str(new[0]).startswith('@'):
            # F04 jitter is in screen space only. Verify the old offset
            # and require a stationary target throughout the new impact.
            u=after['states'][n][12]
            assert u>0 and old[1]==new[1] and old[3:]==new[3:]
            assert new[2:4]==after['poses'][0][2:4]
            assert abs(old[2]-new[2]-4*math.sin(55*u))<.0001,(key,n,old,new,u)
        elif route=='floor' and after['states'][n][5]=='npcMove' and '/Walk:' in str(new[0]):
            # On returning to patrol, the existing armed renderer snaps
            # its shared shadow and gun to the drawCast integer anchor.
            # The physical NPC must still be at the exact same coordinates.
            state=after['states'][n]
            assert not state[28] and n>after['passed']
            assert old[1]==new[1] and old[4:]==new[4:]
            anchor=[math.floor(v+.5) for v in state[14:16]]
            assert old[2:4]==state[14:16] and new[2:4]==anchor,(key,n,old,new)
        elif route not in ('kill','topple'):
            assert old[1:]==new[1:],(key,old,new)
        else:
            # Build 33 supplies the NW drop and its registered NE reflection.
            assert old[2:4]==new[2:4] and old[5]==new[5] and abs(old[4])==abs(new[4])
            strip=new[0].split('/')[0] in ('bleed','fall')
            if strip:
                assert old[1] in (0,5) and new[1]==0
                assert (new[4]<0)==(old[1]==0)
            else:
                assert old[1:]==new[1:]
    for x,y in zip(before.get('beams',[]),after.get('beams',[]),strict=True):
        assert x[0]==y[0] and x[3:]==y[3:],(key,'Beam timing, type, endpoint or outcome')
    result=dict(key=key,ticks=len(after['states']),impacts=len(after['impacts']),
                before=[r[1] for r in before['motion']],after=[r[1] for r in after['motion']])
    if route=='floor':
        j=after['impacts'][0][0]
        front=after['states'][j][30]
        down='body/Prone:0' if front else 'body/Supine:0'
        fall='body/Forward:' if front else 'body/Back:'
        keys=[fall+str(i) for i in range(6 if front else 10)]
        assert before['poses'][j][0]==down and after['poses'][j][0]==keys[0]
        settled=next(i for i,v in enumerate(after['poses']) if v[0]==down)
        assert [v[1] for v in after['motion'] if j<=v[0]<settled]==keys
        assert all(v[0]==down for v in before['poses'][j:settled])
        for i in range(settled,len(after['states'])):
            if after['states'][i][28]:
                assert after['poses'][i]==before['poses'][i]
                assert after['sources'][i]==before['sources'][i]
        result.update(impact=j,hold=settled,front=front,fall=len(keys))
    elif route=='armedEvade':
        changes=[q[0] for q in after['motion'] if '/Dodge:' in str(q[1])]
        if civilian or plated or after['skin'] in ('Vault','Metal','Jacket','Leather','Combat'):
            assert changes and changes[0]<after['impacts'][0][0]<changes[-1]
        else:
            assert not changes
        result.update(item=after['weapon'],style=after['style'],evaded_at=changes)
    elif route=='target':
        changes=[q[0] for q in after['motion'] if str(q[1]).startswith('@') and '/React:' in str(q[1])]
        if civilian or plated or after['skin'] in ('Vault','Metal','Jacket','Leather'):
            assert changes and changes[0]==after['impacts'][0][0]
        else:
            assert not changes
        result.update(item=after['weapon'],style=after['style'],retained_at=changes)
    elif route=='gun':
        assert after['weapon']==before['weapon'] and after['rounds']==before['rounds']
        result.update(item=after['weapon'],style=after['style'],old_px=beam_error(before),
                      new_px=beam_error(after),flash_ticks=[v[0] for v in after['lights']])
        if result['new_px'] is not None:
            assert result['new_px']<.01
        if after['skin']=='Combat':
            assert before['poses']==after['poses']
        else:
            assert len(result['after'])>len(result['before'])
    else:
        assert result['before']!=result['after'],key
    return result


def compare(a,b):
    assert a['complete'] and b['complete'] and b['candidate'] and not a['candidate']
    assert not a['errors']+a['external']+b['errors']+b['external']
    for k in (a.keys() | b.keys())-{'rows','candidate'}:
        assert a[k]==b[k],k
    route=a['route']
    cases=[pair(x,y,route) for x,y in zip(a['rows'],b['rows'],strict=True)]
    assert cases
    return dict(route=route,cases=cases,matched=len(cases),
                ticks=sum(x['ticks'] for x in cases),impacts=sum(x['impacts'] for x in cases))


if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    for key in ('control','candidate','out'):
        p.add_argument(key,type=Path)
    args=p.parse_args()
    data=compare(*(json.loads((d/'trace.json').read_bytes()) for d in (args.control,args.candidate)))
    with args.out.open('x') as f:
        json.dump(data,f,indent=1)
        f.write('\n')
    print(data['route'],data['matched'],'paired encounters',data['ticks'],'ticks',data['impacts'],'impacts')
