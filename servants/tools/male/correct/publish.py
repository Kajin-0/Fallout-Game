"""Repack changed sheets from prepared performances. Preserve unrelated records."""
from pages import *
from collections import defaultdict
import registry,inspect

def group(n,w,raw):
    out={};pages=defaultdict(list);dups={}
    for (k,i),v in raw.items():
        run=k.endswith('/Run')
        if run and k!='free/Run':raise ValueError(k)
        paths=roads if run else files
        rows=runsets[n][w] if run else human[n][k]
        for d,(im,x,y,extra) in enumerate(v[3]):
            old=rows[i][d]
            if n=='Peasant':extra=old[7:]
            assert len(extra)==len(old)-7,(n,k,i,d,old,extra)
            path=paths[old[0]]
            key=path,x,y,tuple(extra),sha256(im.tobytes()).digest()
            if key not in dups:
                r=dups[key]=[]
                pages[path].append((r,im,x,y,extra))
            rows[i][d]=dups[key]
        out[k+':'+str(i)]=v
    for path,records in pages.items():
        replate.dest=Path(path).parent
        replate.arrange(records,n,w,Path(path).name)
        for r,*_ in records:r[0]=(roads if path.startswith('art/run/') else files).index(path)
    return out

def record(n,w):
    return pickle.load(open(O/f'{n}-{w}.pkl','rb'))

def classic(n,out,rects):
    sheets={}
    records=record(n,'classic')
    for key,m,meta,ppm,rows in registry.frames(n):
        if not key.isdigit() or int(key)>=400 or key=='204':continue
        path,x,y,w,h,*_=rows[0]
        if path not in sheets:sheets[path]=Image.open(base/'art'/path).convert('RGBA')
        val=records[path.split('-')[0],x//w]
        for d,(im,*_) in enumerate(val[3]):sheets[path].paste(im,(x,d*h))
        out[key]=val;rects[key]=rows
    for path,page in sheets.items():page.save('art/'+path,quality=92,method=4,alpha_quality=100)

def relight(n,poses):
    # Use the same emission shader and reach as layers5 on corrected held
    # meshes. Death shadows remain registered to the existing death sheets.
    import layers5
    code=inspect.getsource(layers5.bake_layers)
    draw=code[code.index(' def draw'):code.index(' for k in ')]
    import textwrap
    records=[];lit={};q=Rig(n);b=Baker(q)
    if n=='Combat':
        import combat
        combat.plates(q)
    elif n in transfer.CLEAR:q.v=apply(q.v,np.load(Path(os.environ['R20'])/'review'/f'{n}-cpu.npz'))
    for label,rows in layers[n]['lights'].items():
        path,i=label.split(':');w,a=path.split('/');i=int(i)
        if n!='Combat' and w not in ('pistol','pistol223'):continue
        m,meta,*_=poses[label.replace('pistol223/','pistol/')]
        q.rest();q.tag='emit';q.done=True
        q.d=m[:,:3,:3]@q.zero[:,:3,:3].transpose(0,2,1);q.p=m[:,:3,3].copy()
        for j,kind in zip([5,9],meta['hands']):
            q.mount(j,q.d[j+2]@rot(-90-np.degrees(hands.spec(n,1 if j==5 else -1,kind)[2])),kind)
        t=A(meta['prop']);q.prop=w,t[:3],t[3:].reshape(3,3)
        b.lock=0.
        if w in ('pistol','pistol223'):
            q.notes={'muzzle':t[:3]+q.prop[2]@[0,.311,.148],'grip':t[:3]}
            reach={'pistol':[.186,.164],'pistol223':[.201,.182]}[w][a=='Low']
        else:
            q.notes={key:A(point) for key,point in meta['markers'].items()}
            reach=({1:.27,3:.264,5:.239} if w=='smg10' else {0:.32,2:.293,4:.317})[i]
        ns=dict(vars(layers5),b=b,pose=label,reach=reach,name=n,records=records)
        exec(textwrap.dedent(draw),ns)
        lit[label]=render_at(b,ns['draw'])
    # Pack untouched overlays from their decoded cells.
    for kind in ['lights','shadows']:
        for key,rows in layers[n][kind].items():
            if key in lit:continue
            for row in rows:
                idx,x,y,w,h,ox,oy,s=row
                if 'old' not in locals():old=Image.open(base/files[idx]).convert('RGBA')
                records.append((row,old.crop((x,y,x+w,y+h)),ox,oy,[s]))
    layers[n]['lights'].update(lit)
    replate.dest=Path('art/human')
    path=n+'-layers-0.webp'
    replate.arrange(records,n,'layers',path)
    for row,*_ in records:row[0]=files.index('art/human/'+path)

def rebuild(n):
    poses={};rects={}
    for w in (['pistol','huntingRifle','smg10','spear','free'] if n=='Combat' else ['pistol']):
        raw=record(n,w)
        if n in ('Peasant','Combat'):poses.update(group(n,w,raw))
        else:poses.update({k+':'+str(i):v for (k,i),v in raw.items()})
    relight(n,poses)
    if n=='Combat':
        for key in poses:
            k,j=key.split(':');w,a=k.split('/')
            run=a=='Run'
            rows=(runsets[n][w] if run else human[n][k])[int(j)]
            rects[key]=[[(roads if run else files)[r[0]][4:],*r[1:7]] for r in rows]
        classic(n,poses,rects)
        stencils(n,poses,rects)
    json.dump([human[n],runsets[n],layers[n]],open(O/(n+'-index.json'),'w'))

def install():
    # Alias files are independently addressed by historical release tooling.
    # Both paths and active records must use the identical approved exposure.
    engine=base/'engine'
    orig=vis.readrows
    vis.readrows=lambda s:orig(s)[:4]
    cat,data=vis.read_index(engine)
    for n in human:
        if n!='Vault':
            human[n],runsets[n],layers[n]=json.load(open(O/(n+'-index.json')))
            if n in transfer.CLEAR:data[n].update(pickle.load(open(O/(n+'-spans.bin'),'rb')))
        for alias in aliases:
            for paths,clips in [(files,human[n])]:
                for path in paths:
                    if '/'+n+'-pistol-' in path:
                        target=path.replace('-pistol-','-'+alias+'-')
                        assert target in paths
                        shutil.copyfile(path,target)
                for k,rows in clips.items():
                    if k.split('/')[0]!=alias:continue
                    for j,row in enumerate(clips[k.replace(alias,'pistol')]):
                        for d,r in enumerate(row):
                            p=paths[r[0]].replace('-pistol-','-'+alias+'-')
                            rows[j][d]=[paths.index(p),*r[1:]]
            for k in data.get(n,{}):
                if k.startswith(alias+'/'):
                    standard=k.replace(alias+'/','pistol/')
                    data[n][k]=data[n][standard];cat[2][n][k]=cat[2][n][standard]
    _,held,spans=pickle.load(open(O/'reactions.bin','rb'))
    files.insert(-2,'art/human/Combat-recovery-0.webp')
    human['Combat'].update(held)
    data['Combat'].update(spans)
    for key in spans:
        i=int(key.split(':')[-1])
        cat[2]['Combat'][key]=cat[2]['Combat'][str(200+i+(i>=4))]
    blob=bytearray();ids={};index={}
    for n,clips in data.items():
        index[n]={}
        for k,rows in clips.items():
            target=index[n][k]=[]
            for angle,span in zip(cat[2][n][k],rows):
                if span not in ids:ids[span]=len(blob);blob+=span
                target.extend([angle,ids[span]])
    def replace(text,name,obj):
        start=text.index('const '+name+'=')+len(name)+7
        end=start+json.JSONDecoder().raw_decode(text[start:])[1]
        value=compact(obj)
        if name=='humanFrames':value='{\n'+',\n'.join(compact(k)+':'+compact(v) for k,v in obj.items())+'\n}'
        return text[:start]+value+text[end:]
    s=(engine/'identity-data.js').read_text()
    s=replace(replace(s,'identityIndex',index),'identitySpans',base64.b64encode(zlib.compress(blob,8)).decode())
    Path('engine/identity-data.js').write_text(s)
    assert vis.read_index(Path('engine'))==(cat,data)
    s=(engine/'frames.js').read_text()
    for k,row in [('humanSheets',files),('humanFrames',human),('runCells',runsets),('humanLayers',layers)]:s=replace(s,k,row)
    s=''.join(x for x in s.splitlines(True) if not x.startswith('  "gun-'))
    Path('engine/frames.js').write_text(s)

if __name__=='__main__':
    for n in sys.argv[1:]:
        if n=='install':install()
        else:rebuild(n)
