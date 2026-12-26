"""Compare complete offline draws, including the registered shadow and A-D."""
import argparse
import json
from pathlib import Path


def compare(prior,current,patch,dest):
    def load(f):return json.loads(f.read_text())
    pre=load(prior/'samples.json')
    now=load(current/'samples.json')
    expected={k+':'+str(i)+' '+str(d) for r in load(patch/'patch.json')['cells']
              for skin,k,i,d in r['aliases']}
    results=[]
    assert not pre['errors']+now['errors']+pre['requests']+now['requests']
    assert len(pre['tests'])==len(now['tests'])==10
    changes=same=0
    for a,b in zip(pre['tests'],now['tests'],strict=True):
        for k in ('registration','size','identity','index','hits','misses','stable'):
            assert a[k]==b[k],(a[k],b[k])
        assert a['stable'] and not a['errors']+b['errors']
        assert a['rows'].keys()==b['rows'].keys()
        moved={r for r in a['rows'] if a['rows'][r]!=b['rows'][r]}
        affected=expected.intersection(a['rows'])
        assert moved.issubset(affected),sorted(moved-affected)
        assert all('spear/Thrust:3 '+str(i) in moved for i in range(6))
        changes+=len(moved)
        same+=len(a['rows'])-len(moved)
        results.append(dict(size=a['size'],identity=a['identity'],changed=len(moved),
                     untouched=len(a['rows'])-len(affected),seen=len(a['rows']),
                     same_output=sorted(affected-moved),timing_and_sockets=a['index']))
    out=dict(compared=changes+same,changed=changes,identical=same,unrelated_changes=0,
             tests=results)
    dest.write_text(json.dumps(out,indent=1)+'\n')
    print(changes+same,'draws',changes,'selected differences',same,'identical')


if __name__=='__main__':
    p=argparse.ArgumentParser()
    for f in ('prior','current','patch','dest'):p.add_argument(f,type=Path)
    compare(**vars(p.parse_args()))
