"""Private source panes. Never alter, replace or deduplicate the original files."""
import argparse
import hashlib
import json
from pathlib import Path
import shutil

import numpy as np
from PIL import Image
from catalog import pairing
from registered_views import Archive,VaultRegistration
from banks_io import Runtime
from review_bank import compact,source,load


def physical(archive,id,dest):
    """The remaster page is copied byte for byte, including its alpha."""
    item=archive.entries[id]
    file=dest/('%03d'%id+Path(item['member']).suffix.lower())
    if file.exists() and file.stat().st_size==item['bytes']:
        with file.open('rb') as f:
            if hashlib.file_digest(f,'sha256').hexdigest()==item['sha256']:
                return 'reference/'+file.name
    temp=file.with_suffix('.part')
    with archive.zip.open(item['member']) as src,temp.open('wb') as out:
        shutil.copyfileobj(src,out,length=1<<20)
    with temp.open('rb') as f:
        assert hashlib.file_digest(f,'sha256').hexdigest()==item['sha256']
    temp.replace(file)
    return 'reference/'+file.name


def original(archive,id,dest):
    """Keep one native, indexed preview with the sheet background transparent."""
    file=dest/f'{id}-sheet.png'
    if file.exists():
        return 'reference/'+file.name
    im,mask=archive.original(id)
    temp=file.with_suffix('.part.png')
    im.save(temp,format='PNG',compress_level=2,transparency=bytes(mask.astype('uint8')*255))
    with Image.open(temp) as check:
        assert check.size==im.size and check.tobytes()==im.tobytes()
        assert check.getpalette()==im.getpalette()
    temp.replace(file)
    return 'reference/'+file.name


def indices(action,n_source,n_target):
    # Contact and recovery inferred by comparing visible silhouettes. An
    # unmatched settling key stays empty. Never resample the ground truth.
    lookup={('free/Punch',11,10):([None]+list(range(9)),'inferred windup offset · impact 04 to 05'),
            ('free/Kick',17,16):(list(range(16)),'inferred · final hold omitted'),
            ('huntingRifle/Lower',6,5):(list(range(5)),'inferred · final hold omitted')}
    if (action,n_source,n_target) in lookup:return lookup[action,n_source,n_target]
    picks,rule=pairing(action,n_source,n_target)
    pairs=[None]*n_target
    for i,j in enumerate(picks):
        if j is not None:pairs[j]=i
    if rule=='direct half keys':
        for i in range(n_source):pairs[2*i+1]=i
        rule='original exposures held for two playback keys'
    return pairs,rule


def align(output,atlas,full):
    references={}
    aliases={'huntingRifle/Seat':'huntingRifle/Equip','spear/Drive':'spear/Thrust',
             'free/Survey':'free/Idle','smg10/Inspect':'smg10/Idle',
             'spear/Cast':'spear/Throw',
             'smg10/Snap':'smg10/Single','huntingRifle/Draw':'huntingRifle/Equip'}
    for key,r in full.items():
        original=aliases.get(key,key)
        if original not in atlas:continue
        item=atlas[original]
        m=r['samples']
        picks,rule=indices(original,len(item['low']),m)
        if all(x is None for x in picks):continue
        aligned={'note':item['note']+' · '+rule}
        if original=='knife/Idle':
            aligned['note']+=' · W key 08 displaced in source'
        for layer in ('low','high'):
            if layer in item:
                aligned[layer]=[item[layer][i] if i is not None else None for i in picks]
        references[key]=aligned
    (output/'matched.json').write_text(compact(dict(Vault=references)))
    print(len(references),'paired,',len(atlas),'physical blocks',flush=True)


def pane(game,root,archive,output,versions,relink=False):
    full={}
    for version in versions:
        path=root/'masters'/version/'Vault/manifest.json'
        if path.is_file():full.update(load(path)['entries'])
    if relink:
        align(output,load(output/'reference-index.json'),full)
        return
    a=Archive(root/'reference',archive)
    reg=VaultRegistration(a,game,root/'masters')
    base=output/'reference'
    base.mkdir(parents=True,exist_ok=True)
    old=original(a,142,base)
    atlas={}
    for key,record in a.clips.items():
        n=record['count']
        block=a.blocks['142'][record['original']]
        remaster=record['remaster']
        high=physical(a,remaster,base) if remaster else None
        frames=[[],[]]
        for i in range(n):
            lowrow=[];highrow=[]
            for d in range(6):
                lo=reg.old(key,i,d)
                if not lo:
                    lowrow.append(None);highrow.append(None);continue
                im,ox,oy,unit=lo
                row,col=a.indices(block,i,d)
                x,y,right,bottom=block['box']
                xx=round(x+(right-x)*col/block['cols'])
                yy=round(y+(bottom-y)*row/block['rows'])
                lowrow.append(source([old,xx,yy,*im.size,ox,oy,unit]))
                hi=reg.remastered(key,i,d)
                if not hi:
                    highrow.append(None);continue
                im,ox,oy,unit=hi
                sheet=a.sheets[remaster]
                row,col=a.indices(sheet,i,d)
                x=sheet['x'][col];y=sheet['y'][row]
                file=high
                if a.owners[str(remaster)]['steps']:
                    # Preserve immutable native pixels on either side of the
                    # one non-rectangular foreground seam. No image fitting.
                    separate=base/f'isolated-{remaster}-{row}-{col}.png'
                    if not separate.is_file():im.save(separate,compress_level=2)
                    file='reference/'+separate.name;x=y=0
                highrow.append(source([file,x,y,*im.size,ox,oy,unit]))
            frames[0].append(lowrow)
            frames[1].append(highrow)
        info='Original block '+str(record['original'])+(' / sheet '+str(remaster) if high else '')
        if record['views']==1:info+=' · NW inferred only'
        if remaster in (69,90):info+=' · strip padding uncertain'
        item=dict(note=info,low=frames[0])
        if high:item['high']=frames[1]
        atlas[key]=item
    (output/'reference-index.json').write_text(compact(atlas))
    align(output,atlas,full)


if __name__=='__main__':
    p=argparse.ArgumentParser()
    for field in ['servants','root','archive','output']:
        p.add_argument(field,type=Path)
    p.add_argument('--versions',nargs='+',default=['actions-v4'])
    p.add_argument('--relink',action='store_true')
    args=p.parse_args()
    pane(Runtime(args.servants),args.root,args.archive,args.output,args.versions,args.relink)
