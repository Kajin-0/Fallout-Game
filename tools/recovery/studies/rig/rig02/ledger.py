"""Reconstruct the fit search from retained trials and sum measured costs.
No new optimization runs are needed to verify this history.
"""
import copy, re
from collections import Counter
from datetime import datetime
from common import *
from library import orders

def history(dest):
    seen=set();experiments=[];channels=Counter()
    root=dest/'checks'
    for step in ('fit1/search-result','fit2/search-result','variants/neutral-search'):
        data=read(root/(step+'.json'))
        cur=copy.deepcopy(data['base']);groups=[];trial_ids=set()
        cursor=0
        for batch in data['groups']:
            n=1+batch['n']+len(batch.get('manual',[]))
            cells=data['trials'][cursor:cursor+n]
            assert len(cells)==n and not cells[0]['delta']
            for row in cells:
                assert row['ix']==cursor and row['reason']==batch['reason']
                cursor+=1
                spec=copy.deepcopy(cur);spec[row['channel']].update(row['delta'])
                val=json.dumps(spec,sort_keys=True)
                seen.add(val);trial_ids.add(val);channels[row['channel']]+=1
            best=max(cells,key=lambda e:e['score'])
            cur[best['channel']].update(best['delta'])
            groups.append(dict(name=batch['reason'],calls=n,winnerIndex=best['ix'],channel=best['channel'],applied=best['delta'],
               startScore=cells[0]['score'],endScore=best['score'],worstTrial=min(e['score'] for e in cells)))
        assert cur==data['best'] and cursor==len(data['trials'])
        experiments.append(dict(history=step+'.json',seed=data['seed'],calls=cursor,distinctSettings=len(trial_ids),seconds=data['seconds'],groups=groups))
    def score(k,p):
        a=read(p/'scores.json');m=a['splits']
        return dict(candidate=k,fit=m['fit']['meanIoU'],diagnostic=m['seenDiagnostic']['meanIoU'],mean=m['all']['meanIoU'],
            worst=m['all']['worst'],west1=a['walk']['W'][0]['iou'],visibleMean=m['all']['visibleMean'],
            neutral={tag:v['iou'] for tag,v in a['neutral'].items()})
    runs=[score(k,root/k) for k in ('seed','fit1','fit2','fit3','final-unlit')]
    results=dict(seed=161207,calls=sum(channels.values()),objectiveCalls=dict(channels),distinctSettings=len(seen),experiments=experiments,
        seconds=sum(v['seconds'] for v in experiments),unlit=runs,shaded=score('delivery',dest/'evidence'),previous=score('Rig 01',root/'locked01'),
        method='Reconstruct the parameter dictionary at each trial, including group baselines and manual probes. The first maximum wins ties. Count distinct complete parameter dictionaries, separately from measured objective calls. The unlit table replays the saved settings in the resolved evaluator with the current geometry. It is not a claim that the historical proxy scores equal the final image scores.')
    save(root/'search-summary.json',results);return results

def timer(file):
    log=file.read_text()
    def find(pattern):
        m=re.search(pattern,log)
        return m.group(1) if m else None
    take=r'([0-9.]+)'
    start=find(r'^STAGE \S+ (\S+)');end=find(r'PACKED (\S+)')
    elapsed=find('ELAPSED '+take);user=find('USER '+take);system=find('SYS '+take)
    if not (elapsed and user and system):return None
    r=dict(job=file.stem,elapsed=float(elapsed),user=float(user),sys=float(system),cpu=float(user)+float(system),peakRSSKiB=int(find(r'RSS_KIB (\d+)')),
       interrupted='Command terminated by signal' in log)
    if start:r['start']=start
    if end:
        r['end']=end;r['includingPackSeconds']=(datetime.fromisoformat(end)-datetime.fromisoformat(start)).total_seconds()
        r['estimatedPackingSeconds']=r['includingPackSeconds']-r['elapsed']
    counts=re.findall(r'PROGRESS .*?count (\d+) ',log)
    if counts:r['completed']=int(counts[-1])
    return r

def times(dest,final=True):
    checks=dest/'checks'
    def group(path,names):
        jobs=[timer(path/(name+'.log')) for name in names if (path/(name+'.log')).is_file()]
        jobs=[r for r in jobs if r is not None]
        return dict(jobs=jobs,wallSumSec=sum(j['elapsed'] for j in jobs),cpuSumSec=sum(j['cpu'] for j in jobs),
            completed=sum(j.get('completed',0) for j in jobs),peakRSSKiB=max([0]+[j['peakRSSKiB'] for j in jobs]))
    active=group(checks/'production',orders())
    old=group(checks/'rejected/production',('yard','base','profile','balance','turn148','start148','recover'))
    if final:
        assert len(active['jobs'])==len(orders()) and active['completed']==24108 and all('end' in j for j in active['jobs'])
    if active['jobs']:
        first,last=active['jobs'][0],active['jobs'][-1]
        active['wallIncludingPackSec']=(datetime.fromisoformat(last['end'])-datetime.fromisoformat(first['start'])).total_seconds()
        active['estimatedPackingSec']=sum(j['estimatedPackingSeconds'] for j in active['jobs'])
    audits=[]
    if (checks/'controls.log').exists():
        for tag,(count,wall,cpu) in zip(['seed','fit1','fit2','fit3','final-unlit','original','contour','patina','sun','quiet','final'],
            re.findall(r'TOTAL (\d+) sec ([0-9.]+) cpu ([0-9.]+)',(checks/'controls.log').read_text())):
            audits.append(dict(variant=tag,placements=int(count),seconds=float(wall),cpu=float(cpu)))
    return dict(accepted=active,rejected=old,finalControls=audits,
        note='ELAPSED, USER and SYS are GNU time values for each Blender process. CPU is user plus system. Accepted stages are sequential. Packing is estimated from stage timestamps to the nearest second. Rejected stage totals include two interrupted processes and overlap in wall time. Timed Blender jobs are separate from local checks, authoring and browser work. Unmetered development renders are excluded. Controls use process and wall clocks inside Blender.')
def collisions(dest):
    tests={}
    for p in sorted((dest/'checks/mesh').glob('*.json')):
        raw=read(p)
        if 'tested' not in raw:continue
        results={}
        for suit,data in raw['tested'].items():
            hit=[label for label,x in data.items() if x['overlaps']]
            floor=min((z,k,foot) for k,x in data.items() for foot,z in x['floor'].items())
            results[suit]=dict(samples=len(data),overlaps=len(hit),firstFailure=hit[0] if hit else None,
               lowestBootM=floor[0],lowestWhere=floor[1:])
        tests[p.stem]=dict(looks=results,seconds=raw.get('seconds'),handsOnly=bool(raw['plan'].get('hands')))
    for k in ('final','full-arm','second-click'):
        assert not any(x['overlaps'] for x in tests[k]['looks'].values())
    return tests
if __name__=='__main__':
    d=Path(sys.argv[1]);h=history(d)
    print('SEARCH',h['calls'],h['distinctSettings'],h['objectiveCalls'],h['seconds'])
    timing=times(d,'--partial' not in sys.argv)
    print('COST',timing['accepted']['completed'],timing['accepted']['wallIncludingPackSec'],timing['rejected']['cpuSumSec'])
    save(d/'checks/render-cost.json',timing)
    save(d/'checks/mesh-summary.json',collisions(d))
