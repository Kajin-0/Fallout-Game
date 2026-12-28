"""Read printed numeric labels on the local contact sheets.

Templates are learned from a small privately annotated index, never saved
in the project. A read number is only a candidate. The typed .lst, prototype,
and the pixels at that position must agree before we can change live art.
"""
import argparse
import json
from pathlib import Path
from zipfile import ZipFile

import numpy as np
from PIL import Image


def load(pack, path):
    with pack.open(path) as f, Image.open(f) as im:
        return np.asarray(im.convert('L'))


def windows(a):
    # The small bitmap font is separated by dark leading and gutters.
    # Limit the floating point pass to plausible isolated glyphs.
    h, w = a.shape
    v = a > 68
    rows = np.logical_or.reduce([v[i:i+h-7] for i in range(8)])
    good = (~rows[:, :-6]) & rows[:, 1:-5] & (~rows[:, 6:])
    before = np.zeros_like(v)
    after = np.zeros_like(v)
    for dx in range(1,6):
        before[:, :-6] |= v[:, dx:dx+w-6]
        after[:, :-6] |= v[:, dx:dx+w-6]
    good[0] = False
    good[-1] = False
    good[1:-1] &= (~before[:-9,:-6] & ~after[9:,:-6] &
                   before[1:-8,:-6] & after[8:-1,:-6])
    y,x = np.nonzero(good)
    return y,x+1


def matrix(image, y, x):
    # Include the antialiased ends of narrow numbers.
    raw=np.lib.stride_tricks.sliding_window_view(image,(8,7))[y,x-1]
    v=raw.reshape(-1,56).astype('f')
    return v/np.maximum(np.linalg.norm(v,axis=1,keepdims=True),1)


def read_page(a,samples):
    y,x=windows(a)
    # Take the better of two alignments for narrow anti-aliased stems.
    choices=np.array([n for n,_ in samples])
    ref=np.stack([m for _,m in samples]).T
    quality=matrix(a,y,x)@ref
    for dx in (-1,1):
        other=matrix(a,y,np.clip(x+dx,1,a.shape[1]-6))@ref
        np.maximum(quality,other,out=quality)
    score=quality.max(axis=1)
    result={}
    for row,col,n,q in zip(y,x,choices[quality.argmax(axis=1)],score):
        if q<.81:continue
        result.setdefault(int(row),[]).append((int(col),'/' if n==10 else str(n),round(float(q),3)))
    records=[]
    for row,chars in result.items():
        line=[]
        for item in chars+[(100000,None,0)]:
            if line and not 5<=item[0]-line[-1][0]<=9:
                digits=''.join(c[1] for c in line)
                a0=line[0][0]
                if not digits.startswith('/') and not digits.endswith('/'):
                    records.append([a0,row,line[-1][0]+5,digits,min(c[2] for c in line)])
                line=[]
            line.append(item)
    return records


def chains(a, samples, labels):
    """Recover wide fours and slash-separated ranges on printed rows.

    The narrow separator test deliberately misses some antialiased edges.
    Search only established baselines. A row score is never art approval.
    """
    ref = np.stack([m for _,m in samples]).T
    cols = np.arange(1,a.shape[1]-5)
    known = {(row, text, left+d) for left,row,_,text,_ in labels for d in [-1,0,1]}
    for y in sorted({row for _,row,_,_,_ in labels}):
        score = matrix(a,y,cols) @ ref
        best = score.max(axis=1)
        local = np.where((best > .87) & (best == np.maximum.reduce(
            [np.roll(best,d) for d in (-2,-1,0,1,2)])))[0]
        line = []
        for i in [*local,None]:
            if line and (i is None or not 5 <= cols[i]-line[-1][0] <= 9):
                text = ''.join(g[1] for g in line)
                parts = text.split('/')
                x = line[0][0]
                if ((y,text,x) not in known and len(parts) <= 2 and
                        all(3 <= len(v) <= 5 for v in parts)):
                    yield [x,y,line[-1][0]+5,text,min(g[2] for g in line)]
                line = []
            if i is not None:
                n = samples[score[i].argmax()][0]
                line.append((int(cols[i]),str(n) if n != 10 else '/',round(float(best[i]),3)))


def main():
    ap=argparse.ArgumentParser(description=__doc__)
    for k in ['archive','kit','annotations','output']:
        ap.add_argument(k,type=Path)
    ap.add_argument('--chains',action='store_true',help='Add wider glyphs and grouped printed ranges')
    args=ap.parse_args()
    catalog=json.loads((args.kit/'catalog.json').read_bytes())
    src=catalog['sources']
    examples=json.loads(args.annotations.read_bytes())['samples']
    records={}
    with ZipFile(args.archive) as pack:
        glyphs=[]
        for i in sorted({t[0] for t in examples}):
            a=load(pack,src[i]['reference'])
            for key,row,n,col in examples:
                if key==i:
                    glyphs.append((n,matrix(a,row,col)[0]))
        for path in sorted(set(g['reference'] for g in src if g['file'].startswith('Map/'))):
            a=load(pack,path)
            records[path]=read_page(a,glyphs)
            if args.chains:
                records[path]+=list(chains(a,glyphs,records[path]))
            print(path,len(records[path]),sum(len(x[3])>=3 for x in records[path]),flush=True)
    args.output.write_text(json.dumps(records))


if __name__=='__main__':
    main()
