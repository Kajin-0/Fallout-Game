"""Compare historical image references with every uncompressed ZIP member.

SHA-256 of each exposure uses straight RGBA including RGB in transparent pixels.
Low-resolution comparisons only find candidates. Order evidence compares all
corresponding cells using the same normalized full-sheet grid, without per-cell
alignment. It never establishes byte or decoded identity.
"""
import hashlib
import io
import json
from pathlib import Path
import time
import zipfile

import numpy as np
from PIL import Image, ImageSequence


def digest(b):
    return hashlib.sha256(b).hexdigest()


def signature(buf):
    with Image.open(io.BytesIO(buf)) as im:
        rgba, ms, thumb = [], [], None
        for frame in ImageSequence.Iterator(im):
            frame.load()
            ms.append(frame.info.get('duration'))
            raw = frame.convert('RGBA')
            rgba.append(digest(raw.tobytes()))
            if thumb is None:
                thumb = compact(raw, (112,112))
            del raw
        return dict(bytes=len(buf), sha256=digest(buf), format=im.format,
                    size=list(im.size), frames=len(ms), frame_ms=ms,
                    loop=im.info.get('loop'), rgba=rgba), thumb


def compact(rgba, size):
    return np.asarray(rgba.convert('RGBa').resize(size, Image.Resampling.BOX))


def sequence(buf, other, grid):
    """Use cell index order of the supplied sheet. Never reorder headings."""
    with Image.open(io.BytesIO(buf)) as im, Image.open(io.BytesIO(other)) as old:
        w,h = im.size
        def vectors(frame):
            result=[]
            sx,sy=frame.width/w,frame.height/h
            for a,b in zip(grid['y'],grid['y'][1:]):
                for l,r in zip(grid['x'],grid['x'][1:]):
                    crop=frame.crop(tuple(round(x) for x in [l*sx,a*sy,r*sx,b*sy]))
                    result.append(compact(crop.convert('RGBA'), (36,48)))
            return np.stack(result).astype('f')/255
        left,right=vectors(im),vectors(old)
        n=len(left)
        a,b=[v.reshape(n,-1) for v in (left,right)]
        sqdist=np.maximum((a*a).mean(1)[:,None]+(b*b).mean(1)[None,:]-2*(a@b.T)/a.shape[1],0)
        self_err=np.sqrt(np.diag(sqdist))
        off=sqdist+np.eye(n)*10
        gaps=np.sqrt(off.min(axis=1))-self_err
        return dict(rows=grid['rows'],cols=grid['cols'], cells=n,
                    same_index_best=int((gaps>=0).sum()),
                    near_ties=np.where(np.abs(gaps)<.002)[0].tolist(),
                    different_best=[[int(k),int(off[k].argmin())] for k in np.where(gaps<0)[0]],
                    max_rms=float(self_err.max()),median_rms=float(np.median(self_err)),
                    order='row-major physical cells, uniform relative sheet registration')


def scan(archive, root, references, target):
    tic=time.monotonic()
    inv=json.loads((target/'inventory.json').read_text())
    grids={e['id']:e for e in json.loads((target/'sheets.json').read_text())}
    archive_rows, pool, historical = [], {}, {}
    with zipfile.ZipFile(archive) as z:
        for entry in inv['entries']:
            if 'size' not in entry:continue
            i=entry['id']
            blob=z.read(entry['member'])
            data, t=signature(blob)
            assert data['sha256']==entry['sha256'] and data['bytes']==entry['bytes']
            archive_rows.append(dict(id=i,**data))
            pool[i]=t
            if len(pool)%20==0:print('Read',len(pool),round(time.monotonic()-tic,1),flush=True)
        ids=np.array(list(pool))
        thumbs=np.stack(list(pool.values())).astype('f')/255
        aspect=np.array([r['size'][0]/r['size'][1] for r in archive_rows])
        for path in sorted(set(references)):
            blob=path.read_bytes()
            sha=digest(blob)
            if sha in historical:
                historical[sha]['files'].append(str(path.relative_to(root)))
                continue
            desc,t=signature(blob)
            ratio=desc['size'][0]/desc['size'][1]
            mse=np.mean(np.square(thumbs-t.astype('f')/255),axis=(1,2,3))
            errors=np.sqrt(mse)+.4*np.abs(np.log(aspect/ratio))
            rank=np.argsort(errors)[:3]
            matches=[]
            for row in archive_rows:
                if row['bytes']==desc['bytes'] and row['sha256']==sha:
                    assert z.read(inv['entries'][row['id']]['member'])==blob
                    matches.append([row['id'],'identical bytes'])
                elif row['rgba']==desc['rgba'] and row['size']==desc['size']:
                    same=(desc['frame_ms'],desc['loop'])==(row['frame_ms'],row['loop'])
                    matches.append([row['id'],'identical RGBA and timing metadata' if same else 'identical RGBA, timing differs'])
            top=int(ids[rank[0]])
            compare=archive_rows[rank[0]]
            result=dict(files=[str(path.relative_to(root))],**desc,
                        matches=matches,closest=[[int(ids[i]),float(errors[i])] for i in rank],
                        nearest_size=compare['size'],nearest_frame_ms=compare['frame_ms'],
                        same_size=desc['size']==compare['size'],
                        same_frames=desc['frames']==compare['frames'],
                        identical_rgba=desc['rgba']==compare['rgba'])
            if (errors[rank[0]]<.13 or 'default' in path.stem.lower()) and top in grids:
                result['sequence']=sequence(z.read(inv['entries'][top]['member']),blob,grids[top])
            historical[sha]=result
            print(path.name,top,round(errors[rank[0]],5),matches,flush=True)
    out=dict(archive=inv['sha256'],decoded_members=archive_rows,
             historical=list(historical.values()),elapsed_s=time.monotonic()-tic)
    (target/'aliases.json').write_text(json.dumps(out,indent=1)+'\n')
