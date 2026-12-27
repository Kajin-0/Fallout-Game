"""Preview the supplied adult scorpion sheets without inventing missing views."""
import numpy as np
from source_panes import physical
from review_bank import source


def attach_rad(db,a,folder):
    # Six unambiguous sets. The NW-only strips are reviewed separately.
    pairs={'free/Walk':(153,list(range(8))),'free/Strike':(152,list(range(11))),
           'free/Hit':(147,list(range(6))),'free/Dodge':(150,[0,1,2,3,4,3,2,1,0]),
           'free/Claw':(150,[0,1,2,4,3,2,1,0]),'body/Pool':(149,[0]),'body/Supine':(151,[0])}
    walk=db.rows('Radscorpion','free/Walk','pre')
    ref=a.sheets[153]
    widths=[]
    offsets=[]
    for d in range(6):
        original=[]
        game=[]
        for i in range(8):
            im,x,y,ppm=db.frame(walk[i][d])
            l,t,r,b=im.getchannel('A').point(lambda v:255 if v>=96 else 0).getbbox()
            game.append([(r-l)/ppm,((l+r)/2-x)/ppm,(b-y)/ppm])
            cell,ax,ay=a.high(153,i,d)
            l,t,r,b=cell.getchannel('A').point(lambda v:255 if v>=96 else 0).getbbox()
            original.append([r-l,(l+r-cell.width)/2,b-cell.height])
        widths.append(np.median(original,axis=0)[0]/np.median(game,axis=0)[0])
        offsets.append((np.median(original,axis=0)[1:],np.median(game,axis=0)[1:]))
    scale=float(np.median(widths))
    pivots=[old-scale*baseline for old,baseline in offsets]
    meta=dict(scale=scale,offset=[v.tolist() for v in pivots],
              basis='Same six Walk origins, median width ratio. Other sheet densities inferred from per-frame width.',
              timing='Build 33 controls, incoming source timing unknown.')
    entries={}
    for key,(sheet,picks) in pairs.items():
        data=a.sheets[sheet]
        if data['views']!=6 or len(picks)!=len(db.tracks['Radscorpion',key]['frames']):
            raise ValueError('Missing registered view')
        file=physical(a,sheet,folder)
        ratio=(data['x'][-1]/data['cols'])/(ref['x'][-1]/ref['cols'])
        rows=[]
        for i in picks:
            cells=[]
            for d in range(6):
                row,col=a.indices(data,i,d)
                x,x2=data['x'][col:col+2]
                y,y2=data['y'][row:row+2]
                ox,oy=pivots[d]*ratio
                cells.append(source([file,x,y,x2-x,y2-y,(x2-x)*.5+ox,y2-y+oy,scale*ratio]))
            rows.append(cells)
        entries[key]=dict(note='Sheet '+str(sheet)+' · inferred headings and density · visual comparison only',high=rows)
    return entries,meta
