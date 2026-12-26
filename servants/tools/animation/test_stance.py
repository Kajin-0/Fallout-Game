"""Recalculate the production curves and gate all 66 recorded routes."""
import argparse
import json
from pathlib import Path
import re
import numpy as np

from sole_roll import Crown,calibrate
from stance import compare,traces


def matches(js,name,curve):
    m=re.search(r'const '+name+r'=(\[.*?\n  \])',js,re.S)
    assert m,name
    x,y=json.loads(m[1])
    assert x==curve['lateral'] and y==curve['offset']
    assert abs(sum(x))<.01 and abs(sum(y))<.01
    assert max(np.hypot(x,y))<2


def verify(root,before,after):
    bank=Crown(root)
    sample=traces(before,60)['cases']
    names=('walk','run')
    markers=json.loads((root/'mapper/sole-marks.json').read_text())
    source=(root/'engine/male.js').read_text()
    for name in names:
        curve=calibrate(bank,sample,markers,name=='run')
        matches(source,'rear'+name.title(),curve)
    total=keyed=changed=measured=0
    for fps in (25,60,120):
        r=compare(root,before,after,fps)
        tick=sum(case['n'] for case in r['routes'])
        edits=sum(case['changed'] for case in r['routes'])
        assert 0<edits<tick
        assert max(case['max_delta'] for case in r['routes'])<2
        pairs=zip(traces(before,fps)['cases'],traces(after,fps)['cases'],strict=True)
        for (a,b),case in zip(pairs,r['routes'],strict=True):
            total+=1
            assert all(x['ax']==y['ax'] and x['ay']==y['ay']
                       for x,y in zip(a['rows'],b['rows'],strict=True)
                       if x['row'] not in (0,5) or not x['moving'])
            if a['tag']!='straight':continue
            if a['d'] not in (0,5):
                assert case['changed']==0
                continue
            assert case['changed']>0
            p=bank.audit(a);q=bank.audit(b)
            assert q['adjacent_step_change_rms']<p['adjacent_step_change_rms']
            assert q['step'][1]<p['step'][1]
        for key,out in r['straight'].items():
            a,b=out['before'],out['after']
            measured+=b['n']
            for k in ('n','arcs','short','unmarked','H'):assert a[k]==b[k]
            assert b['over_1_5']==0
            if key.endswith((' NE',' NW')):
                assert b['drift'][0]<a['drift'][0]
                assert b['drift'][2]<a['drift'][2]
            else:assert a==b
        keyed+=tick;changed+=edits
    print('PASS calibrated tables, routes',total,'rows',keyed,'support edits',changed,
          'measured',measured,'observations at 25/60/120 Hz')


if __name__=='__main__':
    p=argparse.ArgumentParser()
    for key in ('root','before','after'):p.add_argument(key,type=Path)
    a=p.parse_args()
    verify(a.root,a.before,a.after)
