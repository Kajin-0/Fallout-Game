"""Local export of the reviewed Git objects and their minimal study inputs.
Archives are checked after extraction. No network, checkout or ref changes."""
import zipfile,sys,os,json,hashlib,shutil,subprocess,stat,tempfile
from pathlib import Path
from datetime import datetime,timezone
HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[1]
BASE='56259b3874da2f9d7afeff7b5f310cbd9be36d94'
BRANCH='feature/last-draw-rig-04-20261216'
ASSETS=['references/actors/walk-detail.webp',
 'rig/rig01/project.py','rig/rig01/score.py','rig/rig01/static.json','rig/rig01/walk-annotations.json',
 'rig/rig03/surface.py','rig/rig03/surface.cpp','rig/rig03/input/Male_t51b_walk_trans.png',
 'rig/t51b-motion-study/T51b_Motion.blend','rig/t51b-motion-study/T51b_ref.webp','rig/t51b-motion-study/views.json']
def digest(p):
    with p.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
def git(*args):
    return subprocess.check_output(['git','-C',str(ROOT),*args]).decode().strip()
def save(p,obj):p.write_text(json.dumps(obj,indent=1,ensure_ascii=False)+'\n')
def read(p):return json.loads(p.read_text())
def checksums(where):
    return ''.join(digest(p)+'  '+p.relative_to(where).as_posix()+'\n' for p in sorted(where.rglob('*'),key=lambda p:p.relative_to(where).as_posix()) if p.is_file() and p!=where/'SHA256SUMS')
def provenance():
    h=git('rev-parse','HEAD')
    assert git('branch','--show-current')==BRANCH and not git('status','--porcelain','--untracked-files=all')
    git('merge-base','--is-ancestor',BASE,h)
    assert not git('diff','--name-only',BASE,h,'--','.',':!rig/rig04')
    files=git('ls-tree','-r','--name-only',h,'--','rig/rig04',*ASSETS).splitlines()
    assert set(ASSETS)<=set(files) and all(f.startswith('rig/rig04/') or f in ASSETS for f in files)
    return files,dict(branch=BRANCH,base=BASE,commit=h,tree=git('rev-parse',h+':rig/rig04'),priorProjectDiff=[],
        trackedCount=len(files),localStages=git('log','--reverse','--format=%h %s',BASE+'..'+h).splitlines())
def archive(dst,trial):
    files,meta=provenance()
    review=HERE/'review'
    if not trial:
        assert (review/'checks/movie.json').exists()
        assert read(review/'checks/movie.json')['sha256']==digest(review/'T51b_Rig04_Review.mp4')
        assert len(read(review/'plates/manifest.json')['files'])==136
    folder='T51b_Rig04/'
    intro='''# Last Draw · Rig 04

[Watch the review](rig/rig04/review/T51b_Rig04_Review.mp4) · [Open the stills](rig/rig04/review/stills/) · [Read the results](rig/rig04/review/REPORT.md)

The packed Blender file is [T51b_Rig04.blend](rig/rig04/review/T51b_Rig04.blend). The ordered images and their [manifest](rig/rig04/review/plates/manifest.json) are under rig/rig04/review/plates. To reproduce the work, see the [source notes](rig/rig04/README.md). The supplied inputs are included at their original relative paths. All files are local.

Run `sha256sum -c SHA256SUMS` in this folder to verify the contents.
'''
    packed=[]
    def add(z,name,content,mode=0o644):
        dt=datetime.fromtimestamp(int(meta['unixTime']),timezone.utc)
        record=zipfile.ZipInfo(folder+name,tuple(dt.timetuple()[:6]))
        record.create_system=3;record.external_attr=(stat.S_IFREG|mode)<<16
        record.compress_type=zipfile.ZIP_STORED if name.endswith(('.jpg','.webp','.mp4','.npz','.blend','.png')) else zipfile.ZIP_DEFLATED
        z.writestr(record,content)
        packed.append(hashlib.sha256(content).hexdigest()+'  '+name+'\n')
    meta['unixTime']=int(git('log','-1','--format=%ct'))
    name='trial.zip' if trial else 'T51b_Rig04.zip'
    file=dst/name
    with zipfile.ZipFile(file,'w',allowZip64=True) as z:
        add(z,'README.md',intro.encode())
        add(z,'PROVENANCE.json',(json.dumps(meta,indent=1)+'\n').encode())
        for source in files:
            path=ROOT/source
            assert path.is_file() and not path.is_symlink()
            blob=path.read_bytes()
            obj=git('rev-parse','HEAD:'+source)
            assert hashlib.sha1(('blob %d'%len(blob)).encode()+bytes([0])+blob).hexdigest()==obj
            add(z,source,blob,0o755 if source.endswith(('/runbl','/rebuild.sh')) else 0o644)
        add(z,'SHA256SUMS',''.join(sorted(packed,key=lambda s:s[66:])).encode())
    temp=Path(tempfile.mkdtemp(prefix='rig04_unpack_'))
    with zipfile.ZipFile(file) as z:
        assert z.testzip() is None and len(set(z.namelist()))==len(z.namelist())
        assert all(a.startswith(folder) and '..' not in Path(a).parts for a in z.namelist())
        z.extractall(temp)
        for member in z.infolist():
            if member.external_attr>>16&0o100:(temp/member.filename).chmod(0o755)
    root=temp/folder;tree=root/'rig/rig04'
    assert checksums(root)==(root/'SHA256SUMS').read_text()
    env=dict(os.environ,PYTHONDONTWRITEBYTECODE='1')
    with (temp/'cold.log').open('wb') as f:
        subprocess.run(['./runbl','review/T51b_Rig04.blend','cold.py',str(temp/'cold')],env=env,cwd=tree,stdout=f,stderr=f,check=True)
    probe=read(temp/'cold/cold.json')
    assert not probe['external'] and not probe['rebuilt']
    from PIL import Image
    import numpy as np
    plate=Image.open(tree/'review/checks/native.png')
    check={}
    for key,col,row in [('SE3',2,2),('NE1',0,0)]:
        actual=np.array(Image.open(temp/'cold'/(key+'.png')))
        expected=np.array(plate.crop((col*320,row*272,(col+1)*320,(row+1)*272)))
        check[key]=int(np.count_nonzero((actual!=expected).any(axis=2)))
        assert check[key]==0
    if not trial:
        # Check every filename and its checksum again against the relocated tree.
        img=tree/'review/plates';manifest=read(img/'manifest.json')
        for n,q in manifest['files'].items():
            assert digest(img/n)==q['sha256']
            with Image.open(img/n) as im:im.verify()
        assert digest(tree/'review/T51b_Rig04_Review.mp4')==read(tree/'review/checks/movie.json')['sha256']
        assert read(tree/'review/checks/reopened.json')['source']==probe['source']
    results=dict(**meta,archive=name,archiveSha256=digest(file),bytes=file.stat().st_size,
      numberOfMembers=len(files)+3,verifiedChecksums=len(files)+2,allCrcPassed=True,extracted=True,
      blenderColdCheck=probe,differentPixels=check,verifiedPngCount=0 if trial else len(manifest['files']))
    save(dst/('trial.json' if trial else 'archive.json'),results)
    print('CHECKED',file,digest(file),len(files)+3,check,'TEMP',temp,flush=True)
def deliver(dst):
    dst.mkdir(exist_ok=True,parents=True);(dst/'checks').mkdir(exist_ok=True)
    for p in (HERE/'review').rglob('*'):
        if p.is_file():
            target=dst/p.relative_to(HERE/'review')
            target.parent.mkdir(exist_ok=True,parents=True)
            if not target.exists() or digest(target)!=digest(p):shutil.copyfile(p,target)
    shutil.copyfile(HERE/'README.md',dst/'SOURCE.md')
    archive(dst,False)
    (dst/'SHA256SUMS').write_text(checksums(dst))
    assert checksums(dst)==(dst/'SHA256SUMS').read_text()
if __name__=='__main__':
    dst=Path(sys.argv[2]).resolve()
    if sys.argv[1]=='trial':archive(dst,True)
    elif sys.argv[1]=='deliver':deliver(dst)
    else:raise ValueError('Use trial or deliver')
