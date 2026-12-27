"""Build a private, file-safe equipment yard from proven body and shadow layers."""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import shutil

from PIL import Image

from review_bank import ACTORS, HEADINGS, Source

HERE=Path(__file__).resolve().parent
ORDER=('Idle','Walk','Equip','Unequip','Dodge','Thrust','Slash')
BASE={'hammer':('actions-v9',44),'stick':('baton-v2',37)}
HIGH={44:71,45:73,46:68,47:72,48:70}


def load(p):
    return json.loads(p.read_bytes())


def digest(p):
    return sha256(p.read_bytes()).hexdigest()


def files(spec):
    return [*spec['rect'],*spec['origin'],spec['ppm']]


def supply(out,source,block):
    refs={}
    for high in (False,True):
        if high and block not in HIGH:continue
        cells=[[source.cell(block,i,d,high) for d in range(6)] for i in range(source.count(block))]
        if any(not v for r in cells for v in r):raise ValueError('Missing source cell')
        paths={v[0] for r in cells for v in r}
        if len(paths)!=1:raise ValueError('Mixed sheet origins')
        original=paths.pop()
        x=min(v[1][0] for r in cells for v in r)
        y=min(v[1][1] for r in cells for v in r)
        x1=max(v[1][2] for r in cells for v in r)
        y1=max(v[1][3] for r in cells for v in r)
        name=('detail' if high else 'original')+'-'+str(block)+'.png'
        dst=out/'Pages'/name
        with Image.open(original) as im:
            if min(x,y)<0 or x1>im.width or y1>im.height:raise ValueError('Source bounds')
            region=im.crop((x,y,x1,y1)).convert('RGBA')
            region.save(dst,compress_level=4)
        with Image.open(dst) as im:
            if im.tobytes()!=region.tobytes():raise ValueError('Reference changed')
        frames=[[[[a-x,b-y,c-a,d-b,u,v,m]] for _,(a,b,c,d),u,v,m in row] for row in cells]
        refs['high' if high else 'low']=dict(page=name,frames=frames,sheet=HIGH[block] if high else 142)
    return refs


def plate(out,folder,k,actor,entry,gate,common):
    path=folder/actor/(k.replace('/','-')+'.json')
    data=load(path)
    stamp=data['verification']
    spec=data['atlas']
    page=path.with_name(spec['file'])
    if (page.parent!=path.parent or page.suffix!='.webp' or data['actor']!=actor or data['key']!=k or
        data['revision']!=entry['revision'] or data.get('partial') or digest(page)!=spec['sha256'] or
        data['clock']['ms']!=entry['clock']['ms'] or len(data['frames'])!=len(entry['clock']['ms'])):
        raise ValueError('Unmatched study page '+str(path.name))
    if (not all(gate[a]==b for a,b in stamp['source'].items()) or gate['body_weights']!=stamp['weights'] or
        gate['protected']<=0 or data['head_local']>1e-8 or data['head_raster']>1e-5 or data['minimum']<-.005 or
        any(data['head_'+z]<max(r[z] for r in data['samples']) for z in ('local','raster'))):
        raise ValueError('Face, fit or floor gate')
    if common.setdefault(actor,stamp['texture'])!=stamp['texture']:raise ValueError('Texture divergence')
    frame=[]
    for views in data['frames']:
        if [q['view'] for q in views]!=list(HEADINGS):raise ValueError('Direction order')
        lines=[]
        for q in views:
            lines.append([files(q['shadow']),files(q)])
            for a,b,w,h,u,v,m in lines[-1]:
                if min(a,b)<0 or min(w,h,m)<=0 or a+w>spec['size'][0] or b+h>spec['size'][1]:
                    raise ValueError('Invalid projected bounds')
        frame.append(lines)
    filename=spec['sha256'][:24]+'.webp'
    copy=out/'Pages'/filename
    if not copy.exists():shutil.copyfile(page,copy)
    if digest(copy)!=spec['sha256']:raise ValueError('Page integrity')
    return dict(page=filename,frames=frame),dict(sha256=spec['sha256'],revision=data['revision'],
        frameCount=len(frame),headLocal=data['head_local'],headFloat=data['head_raster'],floor=data['minimum'])


def make(base,controls,rendered,out,receipt):
    for p in (out,receipt):
        if p.exists() or p.resolve().is_relative_to(HERE.parents[2]):raise ValueError('Use fresh private output')
    (out/'Pages').mkdir(parents=True)
    shutil.copyfile(HERE.parents[1]/'art/vc_processing_gate.webp',out/'Pages/gate.webp')
    source=Source(base)
    actors={};clips={};audit={};common={};shapes=None
    for actor in ACTORS:
        prior=load(base/'masters/collection-5'/actor/'manifest.json')['entries']
        master=load(controls/actor/'manifest.json')
        gate=master['face_gate']
        if master['verified']!=148 or master['actions']!=14 or master['keys']!=148:raise ValueError('Coverage')
        if shapes is None:shapes=master['profile']['geometry']
        if shapes!=master['profile']['geometry'] or set(shapes)!=set(BASE):raise ValueError('Private prop override')
        reopened=load(controls/'blender'/(actor+'.json'))
        actors[actor]={};audit[actor]={}
        for family,(folder,start) in BASE.items():
            for i,action in enumerate(ORDER):
                k=family+'/'+action
                entry=master['entries'][k]
                changed=entry['revision']!=prior[k]['revision']
                if changed!=(action in ('Slash','Thrust')):raise ValueError('Unreviewed replacement')
                if (reopened[k]['keys']!=entry['samples'] or reopened[k]['max_component']>2e-5 or
                        reopened[k]['guide_component']>2e-5):raise ValueError('Mismatched editor sample')
                block=start+i
                clock=entry['clock']
                if len(clock['ms'])!=source.count(block):raise ValueError('Reference length')
                if k not in clips:
                    clips[k]=dict(ms=clock['ms'],cues=clock['events'],block=block,changed=changed,
                                  **supply(out,source,block))
                if clips[k]['ms']!=clock['ms'] or clips[k]['cues']!=clock['events']:raise ValueError('Fit timing')
                # The retained baton pages and all current renders use one
                # equipment evaluator. Only compare old hammer pixels after
                # re-evaluating the original controls with that evaluator.
                default=base/'bakes'/folder
                old,info=plate(out,default,k,actor,prior[k],gate,common)
                selected=default
                if changed:
                    selected=rendered/('initial' if actor=='Vault' and k!='hammer/Slash' else 'strikes')
                elif family=='hammer':selected=rendered/'handling'
                latest=load(selected/actor/(k.replace('/','-')+'.json'))
                if latest['verification']['evaluator']['melee_props.py']!=digest(HERE.parent/'animation/melee_props.py'):
                    raise ValueError('Unexpected held geometry evaluator')
                new,after=plate(out,selected,k,actor,entry,gate,common)
                if (new!=old)!=changed:raise ValueError('Unexpected unchanged or different plate')
                actors[actor][k]=dict(current=new,**({'previous':old} if changed else {}))
                audit[actor][k]=dict(before=info,after=after,changed=changed,columns=source.count(block))
        print(actor,len(actors[actor]),'strips verified',flush=True)
    data=dict(actors=actors,clips=clips,headings=list(HEADINGS))
    (out/'bank.js').write_text('window.yardBank='+json.dumps(data,separators=(',',':'))+';\n')
    pages={p.name:digest(p) for p in sorted((out/'Pages').iterdir())}
    report=dict(actors=audit,props=shapes,textures=common,pages=pages,bank=digest(out/'bank.js'))
    receipt.write_text(json.dumps(report,indent=1)+'\n')
    print(len(pages),'assets',sum(p.stat().st_size for p in (out/'Pages').iterdir()),'bytes')


if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    for arg in ('base','controls','rendered','out','receipt'):p.add_argument(arg,type=Path)
    make(**vars(p.parse_args()))
