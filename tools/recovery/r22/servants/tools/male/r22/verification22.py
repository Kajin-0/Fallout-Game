"""Publish only digests in the source tree. Keep actor and paint ledgers private."""
from library22 import *
import gzip,weapons22
from live22 import EXTRAS
def compact(a):
    return json.dumps(a,ensure_ascii=True,allow_nan=False,separators=(',',':'))
def signature(table):
    # Text with integer sub-pixels makes cross-language checks unambiguous.
    rows=[]
    for k in sorted(table):
        for i,angles in enumerate(table[k]):
            assert len(angles)==6,k
            for d,row in enumerate(angles):
                rows.append(k+':'+str(i)+'.'+str(d)+' '+','.join((a if isinstance(a,str) else str(round(a*10000)))for a in row))
    return hashlib.sha256(('\n'.join(rows)+'\n').encode()).hexdigest()

def slots(table,run,w):
    group={k:take for k,take in table.items()if k.startswith(w+'/')}
    if w in run:group[w+'/Run']=run[w]
    return group
def check_actor(n,record,labels):
    raw=json.load(gzip.open(stage(n)/'crops.json.gz'))
    t,r=labels['humanFrames'][n],labels['runCells'][n]
    plan=track(stage(n)/'library.npz')
    assert set(raw)==set(x.label for x in ordered(plan))
    frames={}
    for w in ['body','free','pistol','huntingRifle','smg10','spear']:
        group=slots(t,r,w)
        total=armed=0;rigid=0
        for k,take in group.items():
            for i,rows in enumerate(take):
                label=k+':'+str(i)
                meta=raw[label]
                item=meta['prop']
                if item is not None:
                    assert item['visual']==w and tuple(item['hash'])==weapons22.fingerprints(weapons22.model(w)),label
                    armed+=6;rigid=max(rigid,item['rigidError'])
                    assert item['rigidError']<.000002
                total+=6
                for row,v in zip(rows,meta['views']):
                    sl=labels['runSheets' if k.endswith('/Run') else 'humanSheets']
                    assert sl[row[0]]==v['file'] and row[1:7]==v['crop'] and row[7:]==v['marks'],(n,label,v,row)
        assert total>0
        if w not in ('free','body'):assert armed>0
        frames[w]=dict(rows=total,visibleSource=armed,stream=signature(group),maxLocalM=rigid)
    for alias in ['pistol223','plasmaPistol']:
        assert t[alias+'/Equip']==t['pistol/Equip'] and r[alias]==r['pistol']
        for k,take in t.items():
            if k.startswith('pistol/'):assert t[alias+k[6:]]==take
    if n!='T51b':
        m=record['masks']
        assert all(m[str(300+i)]==m[f'{k}:{j}']for i,(k,j)in enumerate(GUN))
    local={k:row for k,row in record['classic'].items()}
    count=len(raw)*6
    assert sum(a['rows']for a in frames.values())+len(local)*6==count
    print(n,count,'rectangles',sum(z['visibleSource']for z in frames.values()),'prop cells')
    return dict(frames=frames,total=count,numeric=len(local),classic=signature({k:[v]for k,v in local.items()if int(k)>=109}))
def provenance(records,labels,heads):
    bank={key:dict(hashes=weapons22.fingerprints(weapons22.model(key)),triangles=len(weapons22.model(key)[1]))
           for key in weapons22.EXPECTED}
    family=weapons22.FAMILY
    encoded=lambda name:stamp(art.parent/name)
    files=lambda keys:[encoded(k)for k in keys]
    classic=sorted(k for r in records.values()for k in r['paths']['classic'].values())
    hashes=dict(human=files(labels['humanSheets']),run=files(labels['runSheets']),
                classic={k.split('/')[-1]:encoded(k)for k in classic+['art/shift-faces.webp']},
                looks=files(heads['identitySources']),back={k:files(v)for k,v in heads['identityUnderlays'].items()})
    meta={n:check_actor(n,x,labels)for n,x in records.items()}
    # The single airborne plate inherits the last mounted spear's local
    # orientation. Check both endpoints for all seven uniforms and cameras.
    from produce22 import world
    flight=labels['spearFlight']
    f=track(stage('Vault')/'library.npz')['spear/Throw'][4]
    R=f.prop[3:].reshape(3,3)
    span=basis(f.elev)[1]@R[:,1]*(length['spear']+back['spear'])
    assert f.elev==22.5 and len(flight)==6
    for n,row in records.items():
        a=track(stage(n)/'library.npz')['spear/Throw'][4]
        assert a.elev==f.elev and np.max(abs(a.prop[3:].reshape(3,3)-R))<1.e-6,n
        view=np.array([r[7:11]for r in labels['humanFrames'][n]['spear/Throw'][4]])
        assert abs(view[:,:2]-view[:,2:]-world(n)*span).max()<.00011,n
    meta_file=Path(__file__).with_name('registry22.json')
    save(meta_file,dict(models=bank,aliases=family,hashes=hashes,actors=meta,
         slots=labels['gunSlots22'],phases=labels['phases22'],knuckles=labels['knuckles22'],
         throw=flight,shaft=(span*world('Vault')).round(5).tolist(),thrust=labels['thrustClock22'],
         punch=labels['punchClock22'],stride=labels['walkArc22']))
    save(Q/'logs'/'runtime-index.json',dict(human=labels['humanSheets'],run=labels['runSheets'],identity=heads['identitySources'],under=heads['identityUnderlays']))
    print('source-ledger',stamp(meta_file),flush=True)
