"""Measure 48 placements. Reads RGBA and Rig 01 data. Only writes offsets.json.

python -B measure_offsets.py PATH_TO_RGBA_PNG PATH_TO_CHECKOUT
Needs NumPy, SciPy, Pillow and the original rig/rig01/score.py in this checkout.
The fitted overlap is in-sample. This calculation measures 2D placement,
not animation quality, independently reproduced motion or original timings.
"""
from pathlib import Path
import json
import sys
import numpy as np
from PIL import Image
from scipy import ndimage, signal

HERE = Path(__file__).resolve().parent
SCALE = 202/317
R = 8
HEADINGS = ['NE', 'E', 'SE', 'SW', 'W', 'NW']
DELTA = np.array([(dx,dy) for dy in range(-R,R+1) for dx in range(-R,R+1)])
ZERO = len(DELTA)//2
Y,X = np.indices((272,320)) + .5


def measure(alpha, box, c, target):
    # v9 source rectangles use inclusive right/bottom, hence the +1 term.
    l,t,r,b = c['source']
    x = c['left'] + c['wide']/2 - (l+r+1)*SCALE/2
    y = c['top'] + c['tall']/2 - (t+b+1)*SCALE/2
    # Sample original alpha numerically at each destination pixel center.
    # A two-pixel margin preserves soft edges around the isolated component.
    l,t,r,b = box
    tile = alpha[t:b,l:r]
    uv = ((Y-y)/SCALE - .5 - t, (X-x)/SCALE - .5 - l)
    mask = ndimage.map_coordinates(tile,uv,order=1,mode='grid-constant') >= 128
    my,mx = np.where(mask)
    tx,ty = DELTA.T
    inside = ((tx+mx.min() >= 0) & (tx+mx.max() < 320) &
              (ty+my.min() >= 0) & (ty+my.max() < 272))
    assert inside[ZERO]
    # Exact count by integer translation, rounded to remove FFT noise.
    overlap = signal.fftconvolve(target.astype(float),mask[::-1,::-1].astype(float))
    inter = np.rint(overlap[271+DELTA[:,1],319+DELTA[:,0]])
    return (x,y), np.where(inside,inter/(mask.sum()+target.sum()-inter),-np.inf)


def cyclic_fit(scores):
    # Jointly maximize all eight IoUs with soft penalties for large offsets
    # and changes between adjacent offsets, including the 8 -> 1 loop seam.
    cost = -scores + .00010 * (DELTA**2).sum(axis=1)
    cost[scores < scores[:,[ZERO]]] = np.inf  # preserve or improve every frame
    smooth = .00015 * ((DELTA[:,None]-DELTA[None,:])**2).sum(axis=2)
    best = np.inf
    for first in np.flatnonzero(np.isfinite(cost[0])):
        dp = np.full(len(DELTA),np.inf)
        dp[first] = cost[0,first]
        back = []
        for frame in cost[1:]:
            matrix = dp[:,None] + smooth
            back.append(matrix.argmin(axis=0))
            dp = matrix.min(axis=0) + frame
        dp += smooth[:,first]
        last = dp.argmin()
        if dp[last] < best:
            best = dp[last]
            path = [last]
            for row in reversed(back):
                path.append(row[path[-1]])
            selected = path[::-1]
    return selected


def main(png,checkout):
    sys.path.insert(0,str(checkout/'rig/rig01'))
    import score
    manifest = json.loads((checkout/'rig/manifest-v9.json').read_text())
    assert score.HEAD == HEADINGS
    alpha = np.asarray(Image.open(png))[:,:,3]
    assert alpha.shape == (2048,2048)
    # Isolate the 48 original subjects independently of the v9 matte.
    labels,n = ndimage.label(alpha>=128,structure=np.ones((3,3)))
    assert n == 48
    boxes = [(max(0,x.start-2),max(0,y.start-2),x.stop+2,y.stop+2)
             for y,x in ndimage.find_objects(labels)]
    boxes.sort(key=lambda b: ((b[1]+b[3])*3//2048,b[0]))
    frames = []
    for j,d in enumerate(HEADINGS):
        cells = manifest['directions'][d.lower()]['cells']
        coordinates,scores = zip(*(measure(alpha,boxes[8*j+i],cells[i+1],
                                score.mask(score.walk(d,i)[0])) for i in range(8)))
        chosen = cyclic_fit(np.array(scores))
        for (x,y),s,z in zip(coordinates,scores,chosen):
            dx,dy=map(int,DELTA[z])
            frames.append(dict(x=x,y=y,dx=dx,dy=dy,before=float(s[ZERO]),after=float(s[z])))
        print(d,[(f['dx'],f['dy']) for f in frames[-8:]])
    result = dict(headings=HEADINGS,scale=SCALE,frames=frames,
                  meanBefore=float(np.mean([f['before'] for f in frames])),
                  meanAfter=float(np.mean([f['after'] for f in frames])))
    print(result['meanBefore'],result['meanAfter'])
    (HERE/'offsets.json').write_text(json.dumps(result,indent=1)+'\n')


if __name__ == '__main__':
    main(Path(sys.argv[1]), Path(sys.argv[2]).resolve())
