"""Update a verified offline comparison with the full equipped responses.

Use the traced impact or single-shot times directly. The alternate directions share
the event and sample times of that encounter, identified in the viewer.
"""
import argparse
from pathlib import Path
from review_bank import Book, FAMILY, HEADINGS, Installed, log_pair, ticks, tidy
from review_hands import read, publish


def expand(candidate, old, output, pairs):
    book=read(old/'Book.js')
    if output.exists() or book['direction']!=HEADINGS:
        raise ValueError('Expected the verified input and a new output folder')
    live=Installed(candidate,True)
    cache=Book(output)
    offset=len(book['regions'])
    single=all(op=='fire' for op,_,_ in pairs)
    compared=set()
    for move,left,right in pairs:
        for op,x,y in log_pair(Path(left),Path(right),move):
            item=y['id']
            code=item+'-'+op
            if code not in book['actions']:
                continue
            skin=y['actor']
            if (code,skin) in compared or not (code=='smg10-fire' if single else op in ('hit1','hit2')):
                raise ValueError('Unexpected trial')
            compared.add((code,skin))
            span,marks,before,after=ticks(x,y,None,skin,y['d'],op,item)
            hit=marks[0][0]
            start=0 if single or op=='hit1' else 5
            clip='@smg10/SnapHigh:' if single else '@'+FAMILY.get(item,item)+'/Reel:'
            want=[clip+str(i) for i in range(start,start+5)]
            if [k for _,k in after if str(k).startswith(clip)]!=want:
                raise ValueError('Unverified armed response')
            for d,v in enumerate(book['actions'][code]['views'][skin]):
                # Reuse only records with an unchanged actor, heading, and
                # pose. Every new cell is read from the installed stage.
                def same(seq, record):
                    by_pose={k:(body,shadow) for _,k,body,shadow in record}
                    return [[tidy(t),k,*by_pose[k]] for t,k in seq]

                def current(t,k):
                    if k not in want:
                        return same([(t,k)],v['after'])[0]
                    body,shadow=live.region(skin,d,k)
                    return [tidy(t),k,offset+cache.add(body),offset+cache.add(shadow)]

                prior=same(before,v['before'])
                updated=[current(t,k) for t,k in after]
                if single:
                    if tidy(hit)!=tidy(v['events'][0][0]) or tidy(span)!=v['span']:
                        raise ValueError('Changed reference interval')
                else:
                    for j,row in enumerate(v['source']):
                        row[0]=tidy(hit+min(400,span-hit)*j/len(v['source']))
                v.update(before=prior,after=updated,hz=y['hz'],span=tidy(span),
                         events=marks,observed=y['d'],change=True,
                         timing=[r[0] for r in prior]!=[r[0] for r in updated])
    if len(compared)!=(5 if single else 56):
        raise ValueError('Missing source or fit')
    pages=publish(book,old,output,cache)
    print(len(compared),'paired responses',6*len(compared),'views',pages,'new pages')


if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    for arg in ('candidate','old','output'):
        p.add_argument(arg,type=Path)
    p.add_argument('--pairs',nargs=3,action='append',required=True)
    expand(**vars(p.parse_args()))
