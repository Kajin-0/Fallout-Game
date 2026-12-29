"""Compile verified game views and ground plates outside the repository."""
import hashlib
import json
from pathlib import Path
import sys

from PIL import Image
from shelves import pack

# Projection units, independent of atlas resolution. Dog uses the native
# stride. The registered gecko is approximately 31 old pixels per metre.
GROUPS={
    'Dog':(104,1.,[[('bite','Bite',5,11)]]),
    'Gecko':(115,31/186,[
        [('idle','Idle',0,16),('walk','Walk',1,15)],
        [('attack','Bite',8,12),('run','Run',9,11),('fall','Back',10,3)],
        [('hit','Hit',5,8),('rear','RearHit',6,8),('dodge','Dodge',4,16),('rise','Rise',22,12)]
    ])
}


def load(path):
    return json.loads(path.read_bytes())


def bake(a01,renders,out):
    out.mkdir(exist_ok=True,parents=True)
    old=a01/'bakes/gecko-v7/Gecko'
    v7=load(old/'report.json')
    result={}
    audit={}
    for name,(actor,unit,groups) in GROUPS.items():
        model=load(a01/'masters/originals'/(name+'.json'))['sha256']
        assert hashlib.file_digest((a01/'masters/originals'/(name+'.blend')).open('rb'),'sha256').hexdigest()==model
        if actor==115:
            assert v7['source']==model
            assert v7['ppm']==186 and v7['actor']==name
        # 124 px/m is above the largest ordinary 197-unit presentation.
        # Keep the full masters for review, with subpixel origins scaled
        # alongside the private game pages. Dog matches its existing atlas.
        factor=2/3 if actor==115 else 1.
        entry=result[name]=dict(actor=actor,order='NE E SE SW W NW',pages=[],clips={})
        for page,bundle in enumerate(groups):
            samples=[]
            for action,source,block,count in bundle:
                folder=renders/name
                if name=='Gecko' and source in v7['clips']:
                    folder=old
                    assert v7['cues'][source]['block']==block
                    frames=v7['clips'][source]
                else:
                    items=load(folder/(source+'.json'))
                    frames=[items[str(j)] for j in range(count)]
                assert len(frames)==count
                clip=entry['clips'][action]=dict(block=block,unit=unit/factor,keys=[])
                if action in ('attack','bite'):
                    clip['contact']=5
                for frame in frames:
                    assert len(frame['views'])==6
                    assert not any(frame.get('crossings',{}).values())
                    views=[]
                    for pair in frame['views']:
                        layers=[]
                        for file,w,h,ox,oy in pair:
                            im=Image.open(folder/file).convert('RGBA')
                            assert im.size==(w,h)
                            if factor!=1:
                                im=im.resize((round(w*factor),round(h*factor)),Image.Resampling.LANCZOS)
                            info=dict(origin=(round(ox*factor,3),round(oy*factor,3)))
                            samples.append((info,im))
                            layers.append(info)
                        assert len(layers)==2
                        views.append(layers)
                    clip['keys'].append(views)
            output=out/f'{actor}-{page}.webp'
            audit[output.name]=pack(output,samples,width=3584)
            audit[output.name]['model']=model
            entry['pages'].append(output.name)
            for action,*_ in bundle:
                row=entry['clips'][action]
                row['keys']=[[[[page,*cell['rect'],*cell['origin']] for cell in pair]
                              for pair in directions] for directions in row['keys']]
            print(name,output.name,audit[output.name]['size'],output.stat().st_size,flush=True)
        if name=='Gecko':
            # Same grounded pose at 115/10 key 2 and 115/24. Reuse both
            # layers by reference. No blood pool or second shadow.
            entry['clips']['down']=dict(block=24,unit=unit/factor,keys=[entry['clips']['fall']['keys'][-1]])
    (out/'manifest.json').write_text(json.dumps(result,separators=(',',':')))
    (out/'audit.json').write_text(json.dumps(audit,indent=2))


if __name__=='__main__':
    bake(*map(Path,sys.argv[1:]))

