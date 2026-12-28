"""Local evidence and portable archive. No servers, remote writes or boot jobs."""
from common import *
import zipfile,shutil,re
from datetime import datetime,timezone
from verify import verify
V9='4b8c287d4999d261ea429065ee00d5b0579c8a21'
OLD='6bad4045dd5d035082643f650c4e9afb84f38617'
OFFLINE='34f42cb0d72cb6ab3131b8326e10987a5ae9204ed4818224463b6a4ef9f5c060'
BRANCH='feature/last-draw-rig-02-20261216'
KIT='Last-Draw-Rig-02'
def git(*args,root=ROOT):
    return subprocess.check_output(['git',*args],cwd=root,text=True,timeout=70).strip()
def stamp():return datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
def portable(paths):
    seen=set()
    for v in paths:
        p=Path(v);assert not p.is_absolute() and '..' not in p.parts and not re.search(r'[<>:"|?*\\]|[\0-\x1f]',v),v
        assert v.casefold() not in seen,v
        seen.add(v.casefold())
def write(file,items):
    start=time.perf_counter()
    portable(items.keys())
    with zipfile.ZipFile(file,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=4) as z:
        for k,p in sorted(items.items()):
            assert not p.is_symlink() and p.is_file()
            kind=zipfile.ZIP_STORED if p.suffix.lower() in ['.mp4','.webm','.zip','.png','.jpeg','.jpg','.webp','.npz','.mp3'] else zipfile.ZIP_DEFLATED
            z.write(p,k,compress_type=kind)
    return dict(artifact=file.name,entries=len(items),bytes=file.stat().st_size,seconds=time.perf_counter()-start,sha256=sha(file))
def revision(dest,base,prior):
    c=dest/'checks';head=git('rev-parse','HEAD')
    assert git('branch','--show-current')==BRANCH and git('rev-parse',BRANCH)==head
    assert git('rev-parse','HEAD',root=base)==V9 and git('rev-parse','HEAD',root=prior)==OLD
    assert git('merge-base',OLD,head)==OLD and git('merge-base',V9,OLD)==V9
    files=git('diff','--name-only',OLD,head).splitlines()
    assert all(k.startswith('rig/rig02/') or k=='test/rig02.test.cjs' for k in files)
    status={k:git('status','--porcelain=v1','--untracked-files=all',root=r) for k,r in [('feature',ROOT),('main',base),('rig01',prior)]}
    assert not status['feature'],status
    seen=git('status','--short','--ignored')
    for key,args in {'diffstat':['diff','--stat',OLD,head],'changes':['diff','--name-status',OLD,head],
                     'commits':['log','--format=%H  %aI  %s',OLD+'..'+head],
                     'worktrees':['worktree','list','--porcelain']}.items():
        (c/(key+'.txt')).write_text(git(*args)+'\n')
    assert sha(ROOT/'release/Last_Draw_v9.html')==OFFLINE
    proof=dict(feature=head,branch=BRANCH,rig01=OLD,v9=V9,reachable=True,paths=files,utc=stamp(),defaultSha256=OFFLINE,
        status=status,ignoredAtBuild=seen,summary=git('diff','--shortstat',OLD,head),root=str(ROOT))
    save(c/'revision.json',proof)
    return proof
def sources(dest,prior,base,priorRepo):
    c=dest/'checks';mission=dest.parent
    revisionData=revision(dest,base,priorRepo)
    refs=dest/'references';refs.mkdir(exist_ok=True)
    for k in ('Armor-West.png','Blue-13.png'):shutil.copyfile(mission/'references'/k,refs/k)
    shutil.copyfile(mission/'MISSION.md',dest/'MISSION.md')
    shutil.copyfile(mission/'MISSION.original.md',c/'MISSION.original.md')
    shutil.copyfile(HERE/'verify.py',dest/'verify.py')
    shutil.copyfile(HERE/'GUIDE.md',dest/'README.md')
    shutil.copyfile(HERE/'PROVENANCE.md',refs/'PROVENANCE.md')
    (c/'REVISION').write_text(revisionData['feature']+'\n')
    paths={'Last-Draw/'+k:ROOT/k for k in git('ls-files').splitlines()}
    for k in ('REPORT.md','metrics.json','character.blend','checks/routes.json','evidence/scores.json','checks/projection.json'):
        paths['Last-Draw/inputs/rig01/'+k]=prior/k
    for p in (prior/'atlases').glob('*'):
        if p.is_file():paths['Last-Draw/inputs/rig01/atlases/'+p.name]=p
    paths['Last-Draw/REVISION']=c/'REVISION'
    src=write(dest/'source.zip',paths)
    save(c/'source.json',src);print('SOURCE',src)
def archive(dest):
    mission=dest.parent
    files=sorted((p for p in dest.rglob('*') if p.is_file() and p!=dest/'SHA256SUMS'))
    assert not any(p.suffix in ['.tmp','.blend1','.pyc'] for p in files)
    (dest/'SHA256SUMS').write_text(''.join(sha(p)+'  '+p.relative_to(dest).as_posix()+'\n' for p in files))
    verify(dest)
    filename=mission/(KIT+'.zip')
    stats=write(filename,{KIT+'/'+p.relative_to(dest).as_posix():p for p in files+[dest/'SHA256SUMS']})
    (mission/(KIT+'.zip.sha256')).write_text(stats['sha256']+'  '+filename.name+'\n')
    stats['utc']=stamp();save(mission/'ARCHIVE.json',stats);print('ARCHIVE',stats)
def extract(source,dest):
    assert not dest.exists() or not any(dest.iterdir()),'Choose a fresh extraction directory'
    start=time.perf_counter();container=source.parent/(KIT+'.zip')
    meta=read(source.parent/'ARCHIVE.json')
    assert meta['sha256']==sha(container)
    with zipfile.ZipFile(container) as z:
        portable(z.namelist());assert all(n.startswith(KIT+'/') for n in z.namelist())
        assert len(z.namelist())==meta['entries'] and z.testzip() is None
        z.extractall(dest)
    verify(dest/KIT)
    with zipfile.ZipFile(dest/KIT/'source.zip') as z:
        portable(z.namelist());z.extractall(dest)
    save(dest/'verified.json',dict(zip=meta['sha256'],checks=meta['entries']-1,utc=stamp(),seconds=time.perf_counter()-start))
    print('EXTRACT',dest,round(time.perf_counter()-start,2))
if __name__=='__main__':
    op=sys.argv[1];paths=[Path(p).resolve() for p in sys.argv[2:]]
    {'sources':sources,'archive':archive,'extract':extract}[op](*paths)
