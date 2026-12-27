"""Compare deterministic encounters after synchronizing the game clock."""
import json
from pathlib import Path
import sys


def compare(control,trial):
    a,b=[json.loads(f.read_bytes()) for f in (control,trial)]
    assert a['complete'] and b['complete'] and not a['candidate'] and b['candidate']
    assert not (a['errors']+b['errors']+a['external']+b['external'])
    seen=set()
    rows=[]
    for x,y in zip(a['rows'],b['rows'],strict=True):
        tag=(x['route'],x['d'],x['hz'])
        assert tag not in seen
        seen.add(tag)
        before=x.pop('draws')
        after=y.pop('draws')
        assert len(before)==len(after)==len(x['states']) and not any(before)
        assert x==y,(tag,[k for k in x if x[k]!=y.get(k)])
        changed=tag[0] in ('dogBack','ratDodge','workerDodge','workerHit','workerRear','workerHeldHit','workerHeldRear','workerHeldDodge')
        assert any(after)==changed
        if tag[0]=='dogBack':assert y['restore']
        rows.append(dict(case=tag,ticks=len(before),impact=x['impact'],
                         new_draws=sum(bool(v) for v in after),saved=x.get('restore')))
    return dict(cases=len(rows),ticks=sum(r['ticks'] for r in rows),
                saved=sum(bool(r['saved']) for r in rows),changes=sum(r['new_draws']>0 for r in rows),rows=rows)


if __name__=='__main__':
    print(json.dumps(compare(*map(Path,sys.argv[1:]))))
