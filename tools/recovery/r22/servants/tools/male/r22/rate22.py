"""Angular branch and velocity audit in rig space.
dt is the unpaused presentation clock per outgoing plate. The moving cases
use an 84 px horizontal cell at scale 148. Handoffs condition on a
stop from the preceding registered frame. Velocities are finite differences,
not simulation or tissue speeds. Rates exclude map translation and camera.
"""
from motion22 import *
from arcs22 import dial,up,phase,project,axis
from live22 import PLANS,displayed
from library22 import load,stage
from joints22 import stats
import csv,gzip

def seconds(q,k,keys,cadence):
    m=len(keys)
    if k=='classic/shift/loop' or k.endswith('/Walk') or k.endswith('/Run'):
        width=148./232.5*(123. if q.power else 127.5*.94)
        if k.endswith('/Run'):
            return [width*(.279225 if q.power else .255)*.5*.18/84.]*(m-1)
        if not cadence:return [.64/(m-1)]*(m-1)
        w='free' if k.startswith('classic')else k.split('/')[0]
        # Poses are selected around the nearest registered travel value.
        a=np.diff(cadence[w])
        return .5*(np.roll(a,1)+a)*width*.32/84.
    if '/Stop' in k:return [.24/(m-2)]*(m-2)+[.06 if m==6 else .03]
    if k=='pistol/Idle':return [1.155/(m-1)if cadence else .105]*(m-1)
    if k=='classic/punch':
        if m<=10:return [1/15]*(m-1)
        from clock22 import DRIVE_TIMES
        return np.diff(DRIVE_TIMES if m==14 else DRIVE_TIMES[1:-1])/15
    if k.startswith('classic/interact'):
        return [1/11/(2 if m>11 and (a.k!=b.k)else 1)for a,b in zip(keys,keys[1:])]
    if k=='classic/kick':return [1/16]*(m-1)
    if k.startswith('classic/react'):return [1/(16 if m==8 else 15)]*(m-1)
    if k.endswith(('RunR','RunL')):return [.06]*(m-1)
    if k in ('spear/Thrust','spear/Near','spear/Low') and cadence:
        from clock22 import THRUST
        times=np.diff(THRUST)
    elif k=='spear/Throw':times=[.09]*5+[.15]*4
    elif k=='pistol/High':times=[.105,.110,.140,.085,.100,.145,.120,.105,.100]
    elif k=='pistol/Low':times=[.115,.175,.085,.110,.160,.125,.105]
    elif '/Fire' in k:
        # Three-pulse firing series at nominal pulse widths. These action
        # slots need not all be shown in a single shot.
        times=[.068,.066,.099,.066,.099,.066,.154,1/12,1/12] if k.startswith('smg10/')else [.066,.064,.066,.064,.066,.064,.11,.11]
    else:
        step=.095 if k.startswith('body/') else .080 if k.endswith('Equip') else .115 if k.endswith('Idle') else .085 if k.endswith('RaiseHigh') else .076 if k.endswith('Raise') else .10
        times=[step]*m
    if not cadence or k not in PLANS:return times[:m-1]
    seq=PLANS[k]
    i=[j for j,(t,_) in enumerate(seq)if t==k]
    return [times[o]/(b-a) for o,(a,b) in enumerate(zip(i,i[1:]))for _ in range(b-a)]

def measure(q,b,label):
    rates=[]
    cadence=read(stage(q.name)/'cadence.json')if label!='parent' else {}
    for k,take in displayed(unique(b)):
        if len(take)<2:continue
        dt=seconds(q,k,take,cadence)
        assert len(dt)==len(take)-1,(q.name,k,len(dt),len(take))
        for j in (5,9,12,16):
            for a,x,t in zip(take,take[1:],dt):
                labelkey=a.label+' → '+x.label+' '+NAMES[j]
                swing=mag(x.p-a.p)
                roll=degrees(x.d@T(a.d))
                fore=up(x,j+1)
                twist=abs(phase(project(x,j+1),align(axis(x,j),fore)@x.d[j+2,:,0],fore))if j<12 else 0.
                co=np.array([t*1.e3,abs(dial(q,x,j)),abs(dial(q,x,j+1)),twist,
                        roll[j]/t,roll[j+1]/t,roll[j+2]/t,swing[0]/t,swing[j+1]/t,swing[j+2]/t])
                rates.append([k,NAMES[j],labelkey,*co])
    fields=['ms','proxTwist','midTwist','wristTwist','proxDps','midDps','distDps','originMps','jointMps','endMps']
    base=Q/'logs'/f'rate-{q.name}-{label}'
    with gzip.open(str(base)+'.csv.gz','wt')as fp:
        writer=csv.writer(fp);writer.writerow(['clip','role','key',*fields])
        for k,j,name,*vals in rates:writer.writerow([k,j,name,*np.round(vals,5)])
    report={}
    for group,a in [('arm',True),('leg',False),('armed',True),('catch',True)]:
        sub=[r for r in rates if r[1].startswith('arm')==a and (group!='armed' or r[0].split('/')[0] not in ('classic','body','free'))and(group!='catch' or r[0].startswith('huntingRifle/Stop'))]
        rep=report[group]={}
        for i,f in enumerate(fields):
            if not a and f=='wristTwist':continue
            rep[f]=stats([x[i+3]for x in sub],[x[2]for x in sub])
    save(base.with_suffix('.json'),report)
    print(q.name,label,len(rates),[(j,round(report['arm'][j]['max'],1),report['arm'][j]['at'])for j in ['midTwist','endMps']],flush=True)

if __name__=='__main__':
    for n in sys.argv[1:]:
        q=actor(n)
        measure(q,original(q),'parent')
        measure(*load(n),'candidate')
