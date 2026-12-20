"""Keep world pivots while opening the existing gutters for wider poses."""
import json
import os
from pathlib import Path
import sys
import time
import numpy as np
from PIL import Image
import banks

out = Path('engine/frames.js')
logs = banks.logs


def compact(v):
    return json.dumps(v, separators=(',', ':'))


class Padded(banks.Plates):
    def __init__(self, bank):
        super().__init__(bank)
        self.boxes = {}
        self.changes = []
        self.reused = {}
        self.peak = self.cut = 0

    def store(self, views, row, bank):
        adjusted = []
        for (image, x, y), rect in zip(views, row):
            p, l, t, w, h, ox, oy = rect[:7]
            path = (banks.roads if bank.startswith('run-') else banks.files)[p]
            raw = image.getchannel('A')
            old = banks.align(image,x,y,w,h,ox,oy)
            alpha = np.asarray(old)[:,:,3]
            border = int(max(alpha[[0,-1]].max(),alpha[:,[0,-1]].max()))
            cropped = int(np.asarray(raw).sum())-int(alpha.sum())
            self.peak = max(self.peak,border)
            self.cut += cropped
            extra = [0]*4
            if cropped or border > 24:
                x0,y0,x1,y1 = raw.getbbox()
                extra = [max(0,int(n)) for n in (1+x-ox-x0,1+y-oy-y0,
                                                   1+x1+ox-x-w,1+y1+oy-y-h)]
            if bank.startswith('run-'):
                # Run pages reserve a four-pixel outer margin. Do not
                # spend that margin on redundant transparent samples.
                width,height=Image.open(banks.base/path).size
                room=(l-4,t-4,width-l-w-4,height-t-h-4)
                assert min(room)>=0
                extra=[min(a,b) for a,b in zip(extra,room)]
            a,b,c,d = extra
            new = [p,l-a,t-b,w+a+c,h+b+d,ox+a,oy+b,*rect[7:]]
            assert new[1]+new[5]==l+ox and new[2]+new[6]==t+oy
            token = (path,l,t)
            if token in self.reused:
                assert new==self.reused[token]
            else:
                self.reused[token]=new
                self.boxes.setdefault(path,[]).append(new[:7])
            if any(extra):
                self.changes.append([rect.copy(),new.copy()])
            adjusted.append(new)
        super().store(views,adjusted,bank)

    def save(self):
        for path, boxes in self.boxes.items():
            w,h = self.sheets[path].size
            for j,(_,x,y,a,b,*_) in enumerate(boxes):
                assert x>=0 and y>=0 and x+a<=w and y+b<=h,(path,boxes[j],w,h)
                for _,l,t,r,s,*_ in boxes[:j]:
                    assert x+a<=l or y+b<=t or l+r<=x or t+s<=y,(path,boxes[j],l,t,r,s)
        assert self.discard==0 and self.border<=24
        data=super().save()
        data.update(beforeEdge=self.peak,beforeLost=self.cut,changes=self.changes)
        return data


def update():
    text=banks.src
    # Preserve formatting and all clocks, world pivots, extra fields and other actors.
    for field in ('humanFrames','runCells','humanLayers'):
        start=text.index('const '+field+'=')
        end=text.index(';',start)
        chunk=text[start:end]
        edits={}
        for file in sorted(logs.glob('*-render.json')):
            target='humanLayers' if '-layers-' in file.name else 'runCells' if '-run-' in file.name else 'humanFrames'
            if target!=field:
                continue
            for old,new in json.loads(file.read_text())['changes']:
                assert old[0]==new[0] and old[7:]==new[7:]
                assert old[1]+old[5]==new[1]+new[5] and old[2]+old[6]==new[2]+new[6]
                edits[compact(old)] = compact(new)
        for before,after in edits.items():
            assert before in chunk,(field,before)
            chunk=chunk.replace(before,after)
        text=text[:start]+chunk+text[end:]
    out.write_text(text)


if __name__=='__main__':
    banks.Plates=Padded
    banks.start=time.time()
    banks.configure(sys.argv[1])
    for bank in [*banks.weapons,'body',*['run-'+k for k in banks.carries],'layers']:
        banks.one(bank)
    update()
