"""Pair an F04 district visit with one or more disjoint sets of A02 visits.

The control must have identical choices, state including XP, approach and
heading. Allow the classic draw/stow sounds and hand-action time only.
"""
import argparse
import json
from pathlib import Path


def load(src,live):
    r=json.loads((src/'trace.json').read_text())
    assert r['complete'] and r['live']==live and not r['network'] and not r['errors']
    approach=r.get('approach',False)
    for row in r['rows']:
        k=tuple(row[f] for f in ('id','skin','item','hz','look'))+(approach,)
        assert len(row['calls'])==1 and row['calls'][0][1:3]==[row['id'],row['zone']],k
        assert row['modal'] and row['finished'],k
        yield k,row


def grouped(sources,live):
    rows={}
    for p in sources:
        for k,v in load(p,live):
            assert k not in rows,k
            rows[k]=v
    return rows


def compare(control,changes):
    rows=[]
    assert control.keys()==changes.keys()
    for k,before in control.items():
        after=changes[k]
        assert not before['motion']
        for key in ('point','anchor','zone','heading','height','before','after','choices','save','at','walking'):
            assert before.get(key)==after.get(key),(k,key)
        cues=lambda row:[c for _,c in row['audio'] if c not in ('holster18','draw18')]
        assert cues(before)==cues(after),(k,cues(before),cues(after))
        if after['motion']:
            assert before['opened']<after['opened'],k
            assert after['calls'][0][3] in (404,414) and after['calls'][0][4],k
            if k[-1]:
                assert before['opened']==after['start'] and after['busySave'] is False,k
        else:
            assert before['opened']==after['opened'] and before['calls']==after['calls'],k
        rows.append(dict(case=k,motion=after['motion'],heading=after['heading'],
            xp=after['after']['xp']-after['before']['xp'],at=after['calls'][0][0],
            choices=len(after['choices']),prior=before['opened'],open=after['opened']))
    return rows


if __name__=='__main__':
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('control',type=Path)
    ap.add_argument('changes',type=Path,nargs='+')
    ap.add_argument('-o',type=Path,required=True)
    a=ap.parse_args()
    rows=compare(grouped([a.control],False),grouped(a.changes,True))
    a.o.write_text(json.dumps(rows,indent=1)+'\n')
    print(len(rows),'pairs',sum(bool(v['motion']) for v in rows),'reaches',
          sum(v['xp']!=0 for v in rows),'reward cases')
