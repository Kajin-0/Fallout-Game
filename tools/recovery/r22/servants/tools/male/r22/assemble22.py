"""Join approved stage packs without duplicating visual families.
Use the pinned registry for unrelated media and floor contact effects.
"""
import base64,io,re,shutil,subprocess
from pages22 import *
from live22 import plan_names
from clock22 import clock,THRUST
from hits22 import fist
from bank22 import cache_dir,readhead,H,PPM
import weapons22

ENGINE=art.parent/'engine'
SOURCE=Path(__file__).parent
def baseline(k):
    return subprocess.check_output(['git','-C',str(W),'show',os.environ['PIN']+':servants/'+k]).decode()
def extract(s,k):
    return json.JSONDecoder().raw_decode(s.split('const '+k+'=')[1].lstrip())[0]
def text(x):return json.dumps(x,allow_nan=False,separators=(',',':'))
def line(k,x):return 'const '+k+'='+text(x)+';\n'
def pages(n):
    x=read(stage(n)/'manifest.json')
    assert stamp(stage(n)/'library.npz')==x['recipe']['library.npz'],n
    for name,stats in x['files'].items():assert stamp(art.parent/name)==stats['sha'],name
    return x
def fill_alias(table):
    for k,row in list(table.items()):
        if str(k).split('/')[0]=='pistol':
            for item in ['pistol223','plasmaPistol']:table[item+k[6:]]=row
def makeup(n,x,sheets,run,spans):
    for group,urls in (('human',sheets),('run',run)):
        delta=len(urls)
        urls.extend(x['paths'][group])
        for frames in x[group].values():
            for f in frames:
                for r in f:r[0]+=delta
        fill_alias(x[group])
        if group=='human':
            for m in x['layers'].values():
                for rows in m.values():
                    for row in rows:row[0]+=delta
                fill_alias(m)
    masks=x['masks']
    if n!='T51b':
        under=stage(n)/'spans.bin'
        base=len(spans)
        assert under.stat().st_size==x['spanBytes']
        spans+=under.read_bytes()
        for k,record in masks.items():
            assert len(record)==12 and max(record[1::2])<x['spanBytes']
            for j in range(1,12,2):record[j]+=base
        fill_alias(masks)
        for i,(k,j) in enumerate(GUN):masks[str(i+300)]=masks[k+':'+str(j)]
        if n!='Vault':
            for k in ('109','118'):
                if k not in masks:masks[k]=masks['0']
    return x

def face(i):
    a=readhead(i)
    nx=len(np.load(cache_dir()/'views.npy'))
    assert len(a)>=nx
    pages=Shelf(4096,10000,2)
    lookup=[]
    for j,frame in enumerate(a[:nx]):
        im=Image.fromarray(frame[:,:,:4])
        l,t,r,b=im.getchannel('A').getbbox()
        crop=im.crop((l,t,r,b))
        slot=pages.add(crop,'view'+str(j))
        lookup.append((slot,H//2-l,H//2-t))
    job,=pages.jobs('art/identity/'+'ABCD'[i]+'.webp',96,expected=1,lossless=True)
    name,entry,seen=encode(job)
    print('head',name,nx,entry,flush=True)
    return name,[[*t.crop()[1:],x,y]for t,x,y in lookup]
def flight_page():
    from flight import render_prop
    b=track(stage('Vault')/'library.npz')
    F=b['spear/Throw'][4].prop[3:].reshape(3,3)
    rows=[];slab=Image.new('RGBA',(1800,270))
    for i,(im,x,y)in enumerate(render_prop(weapons22.model('spear'),F,127.5)):
        tip=basis(22.5)[1][i]@F[:,1]*length['spear']*127.5
        assert im.width<296 and im.height<264
        slab.paste(im,(i*300+2,2))
        rows.append([i*300+2,2,*im.size,round(x+tip[0],3),round(y+tip[1],3)])
    slab.save(art/'human/flight.webp',lossless=True)
    return rows
def stale(parent,keep):
    # Only generated character files listed in the pinned registry may be
    # retired. Never enumerate or delete unrelated or untracked artwork.
    files=set(extract(parent,'humanSheets')+extract(parent,'runSheets'))
    files.update(re.findall(r'"(art/gun-[a-zA-Z0-9]+.webp)"',parent))
    retired=sorted(files-set(keep))
    for name in retired:
        p=art.parent/name
        assert p.parent in (art,art/'human',art/'run') and p.suffix=='.webp' and not p.is_symlink()
        if not p.exists():continue
        raw=subprocess.check_output(['git','-C',str(W),'show',os.environ['PIN']+':servants/'+name])
        assert raw==p.read_bytes(),name
        with open(Q/'logs'/'cleanup.tsv','a')as f:f.write('retired from isolated R22 index\t'+stamp(p)+'\t'+name+'\n')
        p.unlink()
    return retired
def motion(records):
    original=baseline('engine/frames.js')
    front=original[:original.index('// Standard Human Male')]
    m=re.search(r'const lastDrawFrames\s*=\s*(\{.*?\});',front,re.S)
    static=json.loads(m[1])
    static={k:v for k,v in static.items() if not k.startswith('gun-')}
    for x in records.values():
        for loc in x['paths']['classic'].values():static[loc.split('/')[-1]]=loc
    front=front[:m.start(1)]+json.dumps(static,indent=2)+front[m.end(1):]
    sheets=[];run=[];spans=bytearray()
    for n,x in records.items():makeup(n,x,sheets,run,spans)
    sheets+=extract(original,'humanSheets')[-2:]
    collect=lambda item:{n:r[item] for n,r in records.items()}
    labels={'humanSheets':sheets,'spearFlight':flight_page(),'humanLayers':collect('layers'),
        'humanGround':extract(original,'humanGround'),'humanPlants':extract(original,'humanPlants'),
        'humanFrames':collect('human'),'runSheets':run,'runCells':collect('run'),
        'runPace':extract(original,'runPace'),'walkArc22':{n:read(stage(n)/'cadence.json')for n in records},
        'knuckles22':{n:fist(n)for n in records},
        'punchClock22':clock(True),'thrustClock22':THRUST,'phases22':plan_names(),'gunSlots22':[k+':'+str(i) for k,i in GUN],
        'classic22':{n:{key:v for key,v in r['classic'].items() if int(key)>=109}for n,r in records.items()}}
    (ENGINE/'frames.js').write_text(front+'// Standard Human Male · tools/male/r22/assemble22.py\n'+''.join(line(k,v)for k,v in labels.items()))
    retired=stale(original,sheets+run)
    print('named',len(sheets),'run',len(run),'retired',len(retired),flush=True)
    return labels,spans
def identities(records,spans):
    with get_context('fork').Pool(3)as jobs:
        images,table=zip(*jobs.map(face,range(4)))
    for n,x in records.items():
        for index in x['masks'].values():
            assert 0<=min(index[0::2])<=max(index[0::2])<len(table[0])
    rows={'identitySources':images,'identityRects':table,'identityPixelsPerMeter':PPM,
          'identityUnderlays':{n:x['paths']['identity']for n,x in records.items() if x['paths']['identity']},
          'identityIndex':{n:x['masks']for n,x in records.items()if x['masks']},
          'identitySpans':base64.b64encode(zlib.compress(spans,9)).decode()}
    (ENGINE/'identity-data.js').write_text(''.join(line(k,v)for k,v in rows.items()))
    backup=Q/'checkpoints'/'head-angles'
    backup.mkdir(parents=True,exist_ok=True)
    for name in ['views.npy','nod.npy',*[n+'.json'for n in records if records[n]['paths']['identity']]]:
        shutil.copy2(cache_dir()/name,backup/name)
    print('look bytes',len(spans),len(rows['identitySpans']),len(table[0]),flush=True)
    return rows
def join():
    records={n:pages(n)for n in SKINS}
    labels,spans=motion(records)
    heads=identities(records,spans)
    from verification22 import provenance
    provenance(records,labels,heads)
if __name__=='__main__':join()
