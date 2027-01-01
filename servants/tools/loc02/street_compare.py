"""Native-axis P06 road comparison. Prints aggregate results only."""
import argparse
import csv
import json
import sys
from pathlib import Path
import numpy as np
from scipy import ndimage as nd
from source import n, Corpus
from survey import bends, corridor, stroke_width, median


def measures(road, curbs, open_ground):
    lanes = n.tilemask(road | curbs) & open_ground
    span = corridor(lanes)
    mat = road.reshape(100, 100)
    a = nd.binary_opening(mat, structure=np.ones((9, 1)))
    b = nd.binary_opening(mat, structure=np.ones((1, 9)))
    label, count = nd.label(a & b)
    # A direction counts when the arm continues at least three squares
    # beyond the junction. Require a continuous run on one row or column.
    def arms(rows, cols):
        def reaches(m, indices, cross):
            lo, hi = min(indices), max(indices)
            return int(lo >= 3 and m[lo-3:lo, cross].all(0).any()) + int(
                hi+3 < len(m) and m[hi+1:hi+4, cross].all(0).any())
        return reaches(a, rows, cols) + reaches(b.T, cols, rows)
    degree = [arms(*np.nonzero(label == i+1)) for i in range(count)]
    return dict(roadHex=int(lanes.sum()), span=len(span)-1 if span else None,
                turns=bends(span) if span else None, junctions=count,
                laneWidth=median(stroke_width(road)),
                medianArms=median(degree), fourWay=degree.count(4))


def main():
    cli=argparse.ArgumentParser(description=__doc__)
    for flag in ('dat','ce','env','sites'):
        cli.add_argument('--'+flag,type=Path,required=True)
    cli.add_argument('references',nargs='+',help='survey keys such as denbus1.0')
    args=cli.parse_args()
    a=Corpus(args.dat,args.ce,args.env,args.sites)
    out=[]
    for ref in args.references:
        k,z=ref.split('.')
        level=a.page(k)['floors'][int(z)]
        surfaces=[a.bank.tiles[t&4095] for t in level['tiles']]
        road,curbs=[np.array([s.startswith(p) for s in surfaces]) for p in ('road','curb')]
        out.append(dict(ref=ref,source=a.split(ref),
                        **measures(road,curbs,a.masks(ref,level)['reachable'])))
    for line in sys.stdin:
        item=json.loads(line)
        printmask=np.zeros(10000,dtype=np.uint8)
        for j,v in item['tiles']:
            if not 0<=j<10000:
                raise ValueError('Road outside native support')
            printmask[j]=v
        out.append(dict(ref=item['ref'],source='generated',
                        **measures(printmask==1,printmask==2,n.vector(item['lanes']))))
    writer=csv.DictWriter(sys.stdout,fieldnames=list(out[0]))
    writer.writeheader()
    writer.writerows(out)


if __name__=='__main__':
    main()
