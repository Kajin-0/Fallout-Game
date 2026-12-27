"""Check the registered adult release, crop overscan and pack eight keys."""
import argparse,json
from pathlib import Path
import numpy as np
from PIL import Image
from action_bake import pack
from tracks import digest,encode,file_hash
from rad_roll import SOURCE,HISTORY
from banks_io import HEADINGS

PAGE='81c095c29638099d13cc6d595cac0f8159a62a7120341d02dfef7bfb8181cb8b'
HERE=Path(__file__).resolve().parent


def build(controls,frames,accepted):
    assert file_hash(accepted)==PAGE
    info=json.loads((controls/'fall.json').read_bytes())
    assert info['source']['sha256']==SOURCE and info['history']==HISTORY
    assert info['script']==file_hash(HERE/'rad_roll.py') and info['region']>8000
    stamp=file_hash(HERE/'rad_render.py')
    tiles=[];manifest=[];proof=[];heads=[]
    for i in range(8):
        state=info['states'][str(i)]
        assert state['head_local']<1e-10 and state['head_raster']<5e-7
        assert file_hash(controls/(str(i)+'.npz'))==state['sha256']
        row=[]
        for d in range(6):
            base=frames/f'{i}-{d}'
            p=json.loads(base.with_suffix('.json').read_text())
            assert p['control']==state['sha256'] and p['code']==stamp and p['source']==SOURCE
            assert p['head_local']<5e-7 and p['protected']==info['region']
            assert p['key']==i and p['heading']==d and p['ppm']==105
            assert p['sha256']==file_hash(base.with_suffix('.png'))
            im=Image.open(base.with_suffix('.png')).convert('RGBA')
            assert list(im.size)==p['size']==[464,400]
            # Preserve the original packing pivot and uniform .98 raster
            # scale. There is no independent correction for a limb or view.
            x,y=p['origin']
            l,t,r,b=im.getchannel('A').getbbox()
            assert min(l,t,im.width-r,im.height-b)>1,(i,d,l,t,r,b)
            image=im.crop((l,t,r,b)).resize((round(.98*(r-l)),round(.98*(b-t))),Image.Resampling.LANCZOS)
            cell=dict(origin=[round((x-l)*.98),round((y-t)*.98)],ppm=102.9,view=HEADINGS[d])
            row.append(cell);tiles.append((cell,image))
            proof.append(p['sha256']);heads.append(p['head_local'])
        manifest.append(row)
    sig=digest([info,proof,stamp,PAGE,file_hash(Path(__file__))])
    result=pack(frames/('Roll-'+sig[:12]+'.webp'),tiles,2048)
    doc=dict(actor='Radscorpion',key='body/Back',frames=manifest,atlas=result,revision=sig,
             source=SOURCE,accepted=PAGE,source_heading='NW',retain=['NE','NW'],
             guard=info['guard'],head_local=max(heads),keys=list(range(8)),inputs=proof,
             clock={'ms':[50]*8,'prone':[40]*8,'source':'existing game clock'})
    (frames/'body-Back.json').write_text(encode(doc)+'\n')
    print(sig,result['size'],result['bytes'],max(heads))


if __name__=='__main__':
    p=argparse.ArgumentParser()
    for k in ('controls','frames','accepted'):p.add_argument(k,type=Path)
    build(**vars(p.parse_args()))
