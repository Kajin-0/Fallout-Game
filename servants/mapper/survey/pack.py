"""Bin local indexed sprites by family so a street loads in tens of requests."""
import json
from pathlib import Path
from PIL import Image
from collections import defaultdict
from hashlib import sha256


def pack(output):
    pieces = json.loads((output/'pieces.json').read_text())
    sources=defaultdict(list)
    for p in pieces:
        if p['art'].startswith('survey/ink/'):
            sources[p['art']].append(p)
    sheets=output/'banks'
    sheets.mkdir(exist_ok=True)
    jobs=sorted(sources.values(),key=lambda pp: (pp[0]['layer'],int(pp[0]['id'].split('-')[1][1:]),pp[0]['id']))
    maxside=1024
    x=y=height=0
    row=[]
    def emit():
        if not row:return
        im=Image.new('P',(maxside,y+height))
        for i,(left,top,refs) in enumerate(row):
            with Image.open(output/refs[0]['art'].removeprefix('survey/')) as img:
                if not i:im.putpalette(img.getpalette())
                im.paste(img,(left,top))
        key=sha256(im.tobytes()+bytes(im.getpalette())).hexdigest()[:20]+'.png'
        if not (sheets/key).is_file():im.save(sheets/key,transparency=0)
        for left,top,refs in row:
            for p in refs:p['sheet']=[key,left,top]
    for refs in jobs:
        w,h=refs[0]['pixels']
        if w>maxside or h>maxside:continue
        if x+w>maxside:
            y+=height
            height=x=0
        if y+h>maxside:
            emit()
            row=[]
            height=y=x=0
        row.append((x,y,refs))
        height=max(height,h)
        x+=w
    emit()
    (output/'pieces.json').write_text(json.dumps(pieces,separators=(',',':')))
    print(len(sources),'indexed frames',len({p['sheet'][0] for p in pieces if 'sheet' in p}),'banks')


if __name__=='__main__':
    import sys
    pack(Path(sys.argv[1]))
