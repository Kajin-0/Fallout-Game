"""Add independently checked animal recoveries to the private actor manifest."""
import hashlib
from io import BytesIO
import json
from pathlib import Path
import sys
import zipfile

from PIL import Image
from road_inventory import raw
from shelves import pack

# Name, action, source strip, keys. Terminal holds reference the landing.
TAKES={
    'Gecko':(115, [('Forward','fallFront',11,3),('RiseChest','riseFront',21,12)]),
    'Dog':(104, [('RiseChest','riseFront',7,9),('RiseBack','rise',8,10)]),
    'Rat':(120, [('Rise','rise',14,5)])
}
# The Rat rise is printed twice on the original sheet.
SOURCE={
    104:('68550829a8f2b822f33bc98d51364635ade18d2b060dd25ec36d8d75ab2ef692',
         {'riseFront':(0,1446,46,36),'rise':(0,1672,46,36)}),
    120:('a80750075e34c7f156858c7e0c77e9353b655d27ed581964306fd99f1c6eef0a',{'rise':(0,932,42,31)})
}


def fallback(z,sid,clips):
    expected,regions=SOURCE[sid]
    for p in z.namelist():
        if p.startswith('characters/Old_Character/') and p.endswith('.gif'):
            data=z.read(p)
            if hashlib.sha256(data).hexdigest()==expected:
                break
    else:
        raise ValueError('Missing original '+str(sid))
    sheet=Image.open(BytesIO(data))
    assert sheet.mode=='P' and sheet.getpalette()[:6]==[11,0,11,255,0,255]
    for name,(x,y,w,h) in regions.items():
        row=clips[name]
        for i,views in enumerate(row['keys']):
            for d in range(6):
                u,v=x+i*w,y+d*h
                t=sheet.crop((u,v,u+w,v+h))
                if sid==120:
                    assert t.tobytes()==sheet.crop((u+200,v-196,u+w+200,v+h-196)).tobytes()
                alpha=t.point(lambda j:255 if j>=2 else 0,mode='L')
                assert alpha.getbbox()
                im=t.convert('RGBA')
                im.putalpha(alpha)
                clean=Image.new('RGBA',im.size)
                clean.paste(im,(0,0),alpha)
                yield name,i,d,dict(origin=[w//2,h-(4 if sid==104 else 3)]),clean


def extend(work,approved,kit,archive,out):
    out.mkdir(parents=True,exist_ok=True)
    load=lambda p:json.loads(p.read_bytes())
    actors=load(approved/'manifest.json')
    audit={}
    for name,(sid,actions) in TAKES.items():
        folder=work/('renders' if sid==115 else name)
        bind=load(folder/'bind.json')
        assert bind['actor']==name and bind['protected']>0
        prior=load(approved/'audit.json')
        bank=actors.setdefault(name,dict(actor=sid,order='NE E SE SW W NW',pages=[],clips={}))
        assert bank['actor']==sid
        page=len(bank['pages'])
        factor=2/3 if sid==115 else 1
        unit=.25 if sid==115 else 1
        samples=[]
        clips=bank['clips']
        for take,key,block,count in actions:
            rows=load(folder/(take+'.json'))
            assert len(rows)==count and key not in clips
            clip=clips[key]=dict(block=block,unit=unit,keys=[])
            for i in range(count):
                row=rows[str(i)]
                assert row['local']<1e-10 and abs(row['floor'])<1e-6 and row['border']<1e-9
                assert not any(row['crossings'].values()) and len(row['views'])==6
                views=[]
                for direction in row['views']:
                    pair=[]
                    for file,w,h,ox,oy in direction:
                        im=Image.open(folder/file).convert('RGBA')
                        assert im.size==(w,h)
                        if factor!=1:
                            im=im.resize((round(w*factor),round(h*factor)),Image.Resampling.LANCZOS)
                        cell=dict(origin=[round(ox*factor,3),round(oy*factor,3)])
                        samples.append((cell,im))
                        pair.append(cell)
                    assert len(pair)==2
                    views.append(pair)
                clip['keys'].append(views)
        file=f'{sid}-{page}.webp'
        bank['pages'].append(file)
        audit[file]=pack(out/file,samples,width=3584)
        audit[file]['model']=bind['source']
        print(name,bind['protected'],file,audit[file]['size'],flush=True)
        for _,key,_,_ in actions:
            clip=clips[key]
            clip['keys']=[[[[page,*cell['rect'],*cell['origin']] for cell in pair]
                           for pair in views] for views in clip['keys']]
        if sid==115:
            assert prior['115-0.webp']['model']==bind['source']
            assert clips['fallFront']['keys'][-1]==clips['riseFront']['keys'][0]
            clips['downFront']=dict(block=25,unit=unit,keys=[clips['fallFront']['keys'][-1]])
            continue
        # Load this lossless, single-layer standby only on an optional page miss.
        alt=bank['standby']=dict(file=f'{sid}-recover.webp',clips={})
        with zipfile.ZipFile(archive) as z:
            cells=list(fallback(z,sid,clips))
        audit[alt['file']]=pack(out/alt['file'],[(c,im) for _,_,_,c,im in cells],width=1024)
        for key,i,d,cell,_ in cells:
            item=alt['clips'].setdefault(key,dict(block=clips[key]['block'],unit=160/22 if sid==104 else 154/22,
                keys=[[None]*6 for _ in clips[key]['keys']]))
            item['keys'][i][d]=[[page,*cell['rect'],*cell['origin']]]
        if sid==104:
            for group in (clips,alt['clips']):
                r=group['riseFront']
                group['downFront']=dict(block=11,unit=r['unit'],keys=[r['keys'][0]])
            # Reference the installed native reactions without repackaging them.
            trail=raw(kit/'servants/engine/male.js','window.fieldMotion=fieldClips(')['trail']
            assert trail['ppm']==160 and trail['src']=='art/takes/Dog/Trail.webp'
            index=len(bank['pages'])
            bank['pages'].append('../takes/Dog/Trail.webp')
            for n,key,block in [('Dodge','dodge',2),('Hit','hit',3),('Hit2','rear',4)]:
                frames=trail['rows'][n]
                assert len(frames)==6 and all(len(f)==6 for f in frames)
                clips[key]=dict(block=block,unit=1,keys=[[[[index,*c] for c in pair] for pair in f] for f in frames])
    (out/'manifest.json').write_text(json.dumps(actors,separators=(',',':')))
    (out/'audit.json').write_text(json.dumps(audit,indent=2))


if __name__=='__main__':
    extend(*map(Path,sys.argv[1:]))
