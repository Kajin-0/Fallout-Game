"""Add independently calibrated original character sheets to the private desk.

The whole walk sets one scale in its native atlas and one fixed pivot per
direction. Other sequences inherit them. A facing strip has only one pose.
No correspondence is inferred by minimizing per-key silhouette differences.
"""
import argparse
from collections import defaultdict
import json
from pathlib import Path
import numpy as np
from registered_views import Archive
from review_io import Reader
from review_bank import source,compact,write_js
from source_panes import indices,original,physical
from catalog import VAULT

SHEETS={'Dog':104,'Rat':120,'VaultFemale':133,'Combat':134,'Leather':135,'Jacket':137,
        'Metal':138,'Peasant':139,'Enclave':143,'Primitive':141,'PrimitiveFemale':130,'Gecko':115}
NATIVE={'VaultFemale':{'free/Walk':(1,17),'free/Punch':(8,15),
                'free/Dodge':(5,None),'free/Hit':(6,None),'free/Hit2':(7,None)},
        'Rat':{'free/Dodge':(2,None),'free/Idle':(0,157),'free/Walk':(1,159),'free/Hit':(3,156),
               'free/Bite':(4,155),'body/Pool':(23,158)},
        'Dog':{'free/Walk':(1,6),'free/Run':(6,5),'free/Dodge':(2,None),
               'free/Hit':(3,None),'free/Hit2':(4,None),'free/Lunge':(5,None)},
        'Gecko':{'free/Idle':(0,None),'body/Back':(10,None),'body/Prone':(25,None),
                 'free/Walk':(1,28),'free/Run':(9,27),'free/Bite':(8,23),
                 'free/Claw':(7,24),'body/Pool':(33,25)}}


def mapping(archive,actor):
    if actor in NATIVE:return NATIVE[actor]
    names=defaultdict(list)
    for i,b in enumerate(archive.blocks[str(SHEETS[actor])]):
        names[b['label']].append(i)
    result={}
    for i,(rem,key) in VAULT.items():
        matches=names[archive.blocks['142'][i]['label']]
        if len(matches)==1:
            result[key]=(matches[0],64 if key=='free/Walk' and actor=='Peasant' else None)
    if 'free/Idle' in result:result['free/Survey']=result['free/Idle']
    for key,alias in [('spear/Throw','spear/Cast'),('smg10/Idle','smg10/Inspect')]:
        if key in result:result[alias]=result[key]
    return result


def measurements(im,x,y,ppm,threshold=100):
    a,b,c,d=im.getchannel('A').point(lambda t:255 if t>=threshold else 0).getbbox()
    return np.array([(a+c)*.5-x,d-y,d-b])/ppm


def registration(db,a,actor):
    number=SHEETS[actor]
    rows=db.rows(actor,'free/Walk','pre') or db.rows(actor,'free/Walk','new')
    low=[]
    targets=[]
    for d in range(6):
        base=[]
        for i in range(a.blocks[str(number)][1]['cols']):
            im=a.low(number,1,i,d)
            base.append(measurements(im,im.width/2,im.height,1))
        low.append(base)
        targets.append([measurements(*db.frame(row[d])) for row in rows])
    low=np.array(low)
    targets=np.array(targets)
    ppm=float(np.median(low[:,:,2])/np.median(targets[:,:,2]))
    offset=np.median(low[:,:,:2],axis=1)-ppm*np.median(targets[:,:,:2],axis=1)
    return dict(sheet=number,units=ppm,offset=offset.tolist(),
                calibration='Walk cycle median height. Six fixed pivots relative to cell centre bottom.',
                basis='Pre-A01' if db.rows(actor,'free/Walk','pre') else 'Review only',
                inferred_headings='NE E SE SW W NW')


def attach(a,actor,key,block,remaster,reg,output,count):
    number=reg['sheet']
    b=a.blocks[str(number)][block]
    facing=b['kind']=='facing'
    if not (facing and b['cols']==6 or b['rows']==6):return None
    n=1 if facing else b['cols']
    picks,rule=indices('free/Idle' if key=='free/Survey' else key,n,count)
    if all(i is None for i in picks):return None
    file=original(a,number,output)
    rx,ry,r,t=b['box']
    width=(r-rx)/b['cols']
    height=(t-ry)/b['rows']
    unit=reg['units']
    lo=[]
    hi=[]
    if remaster:
        sheet=a.sheets[remaster]
        assert sheet['old_block']==block and sheet['frames']==n and sheet['views']==6
        new=physical(a,remaster,output)
        sx=sheet['x'][-1]/(width*b['cols'])
        sy=sheet['y'][-1]/(height*b['rows'])
    for i in picks:
        if i is None:
            lo.append(None);hi.append(None);continue
        ll=[]
        hh=[]
        for d in range(6):
            row,col=a.indices(b,i,d)
            x,y=round(rx+col*width),round(ry+row*height)
            w,h=round(rx+(col+1)*width)-x,round(ry+(row+1)*height)-y
            u,v=reg['offset'][d]
            ox,oy=w/2+u,h+v
            ll.append(source([file,x,y,w,h,ox,oy,unit]))
            if remaster:
                yy,xx=a.indices(sheet,i,d)
                l,r=sheet['x'][xx:xx+2]
                c,t=sheet['y'][yy:yy+2]
                hh.append(source([new,l,c,r-l,t-c,(col*width+ox)*sx-l,(row*height+oy)*sy-c,unit*sy]))
        lo.append(ll)
        hi.append(hh)
    result=dict(note=f'Original {number} · block {block} · {rule} · inferred headings',low=lo)
    if remaster:
        result['note']+=' · sheet '+str(remaster)
        result['high']=hi
    return result


def build(root,archive,dest):
    db=Reader(dest)
    a=Archive(root/'reference',archive)
    reg={}
    entries=db.refs
    folder=dest/'reference'
    folder.mkdir(parents=True,exist_ok=True)
    for actor in SHEETS:
        if (actor,'free/Walk') not in db.tracks:continue
        r=reg[actor]=registration(db,a,actor)
        matches={}
        for k,(block,number) in mapping(a,actor).items():
            if (actor,k) not in db.tracks:continue
            c=db.tracks[actor,k]
            frames=attach(a,actor,k,block,number,r,folder,len(c['frames']))
            if frames:matches[k]=frames
        if (actor,'free/Plant') in db.tracks:
            n=len(db.tracks[actor,'free/Plant']['frames'])
            walk=matches['free/Walk']
            matches['free/Plant']={k:([value[i*8//n] for i in range(n)] if k in ('low','high')
                                            else value+' · eight key comparison') for k,value in walk.items()}
        for clip in db.actors[actor]['clips']:
            previous=matches.get(clip.get('compare'))
            if previous:
                # Same exposure indices. This is another rendering of the
                # same performance, not a further independent observation.
                if any(len(row)!=len(clip['ms']) for tag,row in previous.items() if tag in ('low','high') and row):
                    raise ValueError('Independent study correspondence')
                matches[clip['id']]=dict(previous)
        entries[actor]=matches
        print(actor,len(matches),'tracks',round(r['units'],3),'px/m',flush=True)
    if 'Radscorpion' in db.actors:
        from rad_panes import attach_rad
        entries['Radscorpion'],reg['Radscorpion']=attach_rad(db,a,folder)
    (dest/'registrations.json').write_text(json.dumps(reg,indent=1)+'\n')
    (dest/'matched.json').write_text(compact(entries))
    write_js(dest/'references.js','A01_REFERENCE',entries)


if __name__=='__main__':
    p=argparse.ArgumentParser()
    for field in ('root','archive','dest'):p.add_argument(field,type=Path)
    build(**vars(p.parse_args()))
