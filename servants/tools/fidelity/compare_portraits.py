"""Compare real pack visits and the hand gate against the unmodified control."""
import argparse
import json
from pathlib import Path


def read(path):
    payload=json.loads((path/'views.json').read_bytes())
    assert payload['complete'] and not payload['errors'] and not payload['outside']
    out={}
    for record in payload['rows']:
        key=tuple(record[k] for k in ('skin','look','id'))
        assert key not in out and record['done']
        out[key]=record
    return out


def compare(first,last):
    assert first.keys()==last.keys()
    shown={'ripper','m60','flamer','rocketLauncher'}
    result=[]
    for (skin,look,item),a in first.items():
        b=last[skin,look,item]
        for k in 'before chosen after icon duration done'.split():
            assert a[k]==b[k],(skin,item,k)
        for old,new in zip(a['sample'],b['sample'],strict=True):
            assert old['draw'][1:3]==new['draw'][1:3]
            assert old['draw'][4:6]==new['draw'][4:6]==[220,605]
            assert old['draw'][-1]==new['draw'][-1]==look
            if item in shown:
                assert old['draw'][3]==306 and new['draw'][3].startswith('@')
                assert new['pixels']!=old['pixels']
                assert new['draw'][6]==414
            elif item=='pistol':
                assert old['pixels']==new['pixels'],(skin,item,old['draw'][2])
        opening=b['gate'][0][0]
        result.append(dict(skin=skin,look=look,item=item,old=a['sample'][0]['draw'][3],
            new=b['sample'][0]['draw'][3],opening=opening,ms=b['duration'],
            dropped=b['views'][1][0],ready=b['sample'][0]['draw'][0],
            views=len(b['sample']),minMargin=min(min(x,y,s['width']-x1-1,s['height']-y1-1)
                for s in b['sample'] for x,y,x1,y1,_ in [s['rect']])))
    return result


if __name__=='__main__':
    ap=argparse.ArgumentParser(description=__doc__)
    for n in ('control','candidate','report'):
        ap.add_argument(n,type=Path)
    a=ap.parse_args()
    r=compare(read(a.control),read(a.candidate))
    a.report.write_text(json.dumps(r,indent=1)+'\n')
    print(len(r),'pairs,',sum(v['views'] for v in r),'angles,',
          sum(v['old']==306 for v in r),'incorrect pistols addressed,',
          min(v['minMargin'] for v in r),'px narrowest outer margin')
