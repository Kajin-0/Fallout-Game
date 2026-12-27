"""Independent creature previews. Keep unobserved directions out of the atlas."""
import json
import re
from pathlib import Path
from native_desk import layout


def gecko(bank,stage):
    folder=bank.root/'bakes'/stage/'Gecko'
    data=json.loads((folder/'report.json').read_text())
    file,rect=layout(folder,data)
    page=bank.copy(folder,'studies/Gecko',file.name)
    clips=[]
    for k,rows in data['clips'].items():
        c=data['cues'][k]
        if len(rows)!=c['keys']:raise ValueError('Incomplete sequence')
        frames=[]
        for r in rows:
            if (r['local']>1e-11 or r['raster']>5e-7 or r['border']>1e-10 or
                    r['floor']<-.005 or any(r['crossings'].values())):
                raise ValueError('Hold gecko '+k+' '+str(r['key']))
            desc=[]
            for d,(image,shadow) in enumerate(r['views']):
                layer=None
                if 'pool' in r:
                    filename,w,h,x,y=r['pool'][d]
                    path=bank.copy(folder,'studies/Gecko',filename)
                    layer=[path,0,0,w,h,x,y,data['ppm']]
                desc.append([page,*rect[image[0]],data['ppm'],
                             [page,*rect[shadow[0]],data['ppm']/2],{},layer])
            if len(desc)!=6:raise ValueError('Incomplete view')
            frames.append(desc)
        events={str(c['impact']):'Inferred contact'} if 'impact' in c else {}
        key=('body/' if k in ('Pool','Prone','Back') else 'free/')+k
        note='Independent gecko rig. Original sequence order, inferred timing and phasing.'
        if k=='Bite':note='The bite follows original block 8, captioned Kick. Jaw and frills stay rigid.'
        if k=='Claw':note='The claw follows original block 7, captioned Punch. The right hand leads.'
        if k=='Back':note='Three poses. The tail sweeps to the side before the back settles.'
        clips.append(dict(id=key,title={'Pool':'On back · pool','Back':'Backward fall'}.get(k,k),
                    group='Gecko',label='Rig study',status='new',live=False,study=True,note=note,
                    frames=frames,ms=[c['period']]*len(frames),clock='Authored preview rhythm',events=events,
                    cycle=len(frames)))
    bank.catalog['actors'].append(dict(id='Gecko',title='Gecko',note='No current spawn. Display scale estimated.',
                                       ppm148=74,clips=clips))


def rad(bank):
    folder=bank.root/'masters/rad-history'
    page=bank.copy(bank.game.root/'art','plates/Radscorpion','rad-adult.webp')
    entries=[]
    frames=json.loads((folder/'frames.json').read_text())
    prior=json.loads((folder/'sting_tips.json').read_text())
    code=(bank.game.root/'engine/modules.js').read_text().split('function stingPoint31(c){',1)[1]
    tips=json.loads(re.search(r'const \[x,y\]=(.*)\[p[.]row\];',code).group(1))
    ppm=105*.98
    # Timings below are consecutive atlas exposures from the actual clock.
    # The defensive duck and claw use the same dodge bank in different orders.
    style=[
        ('walk','Walk',range(8),[77.5]*8,{},'Two four-key steps at 310 ms per hex.'),
        ('strike','Strike',range(11),[250/3]*3+[75]+[55]*7,{'3':'Contact · 250 ms'},'The markers show the six game tip sockets.'),
        ('dodge','Dodge',[0,1,2,3,4,3,2,1,0],[145/4]*4+[57]*5,{},'Duck and recover on a miss.'),
        ('dodge','Claw',[0,1,2,4,3,2,1,0],[160/3]*3+[460/7]*4+[460*3/7],{'3':'Contact · 160 ms'},'Original claw route reuses defensive plates.'),
        ('hit','Hit',range(6),[61]*6,{},'The last hit cell doubles as the standing hold.'),
        ('back','Supine',[0],[1200],{},'Settled pose. The eight falling frames are NW only.'),
        ('pool','Pool',[0],[1200],{},'The live shell and pool share their original pivot.')]
    for k,title,sequence,timing,events,note in style:
        rows=[]
        for i in sequence:
            headings=[]
            for d in range(6):
                marks={'tip':tips[d]} if k=='strike' and i==3 else {}
                headings.append([page,*frames[k][d][i],ppm,None,marks,None])
            rows.append(headings)
        key=('body/' if k in ('pool','back') else 'free/')+title
        entries.append(dict(id=key,title={'Strike':'Tail strike','Supine':'On back','Pool':'Settled pool'}.get(title,title),
                       group='Carapace',label='Game bank',status='same',live=False,study=False,
                       note=note,frames=rows,ms=timing,events=events,cycle=len(rows),
                       clock='Review hold' if len(rows)==1 else 'Original combat clock'))
        if k=='strike' and prior!=tips:
            old=[[list(c) for c in r] for r in rows]
            for d in range(6):old[3][d][9]={'tip':prior[d]}
            entries[-1].update(status='fixed',label='In game',pre=old,
                  note='Enable sockets at contact to compare the particle anchor. Same game plate, clock and reach.')
    bank.catalog['actors'].append(dict(id='Radscorpion',title='Adult radscorpion',
        note='Build 33 · verified game page. Combat travel and projected shadow omitted.',
        ppm148=ppm*148*.94*1.5/(310*.8),clips=entries))
