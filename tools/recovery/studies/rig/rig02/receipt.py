"""Replay both builds and exercise a freshly extracted kit without writing into it.

Run from the extracted source with Python and the rebuild dependencies.
The evidence folder must be outside the portable kit.
"""
from common import *
from datetime import datetime,timezone
import shutil,re

def now():return datetime.now(timezone.utc).isoformat(timespec='seconds')
def run(label,args,logs,cwd=HERE,timeout=220):
    logs.mkdir(exist_ok=True,parents=True)
    out=logs/(label+'.txt')
    print('Checking',label,flush=True)
    ts=time.perf_counter()
    with out.open('w') as report:
        proc=subprocess.run(list(map(str,args)),cwd=cwd,stdout=report,stderr=subprocess.STDOUT,
            env={**os.environ,'PY':sys.executable},timeout=timeout)
    if proc.returncode:
        print(out.read_text()[-780:])
        raise RuntimeError(label+' returned '+str(proc.returncode))
    return round(time.perf_counter()-ts,3)
def builds(kit,logs,base=None,old=None):
    times={}
    for action,args in [('test',['npm','test']),('build',['npm','run','build']),('web',['npm','run','build:web'])]:
        times[action]=run('final-'+action,args,logs,ROOT)
    marks=kit/'checks/default.sha256'
    times['verify']=run('verified-build',['sha256sum','-c',marks],logs,ROOT)
    n=(logs/'verified-build.txt').read_text().count(': OK')
    assert n==32
    if base:
        times['baseCheck']=run('verified-base',['sha256sum','-c',marks],logs,base)
        assert (logs/'verified-base.txt').read_text()==(logs/'verified-build.txt').read_text()
    if old:
        times['priorCheck']=run('rig01-verified',['sha256sum','-c','SHA256SUMS'],logs,old)
        assert (logs/'rig01-verified.txt').read_text().count(': OK')==138
    report=(logs/'final-test.txt').read_text()
    failed=int(re.search(r'^# fail (\d+)',report,re.M)[1])
    passed=int(re.search(r'^# pass (\d+)',report,re.M)[1])
    assert passed>=155 and not failed
    result=dict(node=subprocess.check_output(['node','-v'],text=True).strip(),passed=passed,failed=failed,
         checks=n,html=sha(ROOT/'release/Last_Draw_v9.html'),seconds=times,utc=now())
    save(logs/'build-receipt.json',result)
    print('Builds',result,flush=True)
    return result

def compare_pages(kit,work,logs):
    dest=work/'pages';dest.mkdir(exist_ok=True,parents=True)
    (dest/'checks').mkdir(exist_ok=True)
    if not (dest/'atlases').exists():(dest/'atlases').symlink_to(kit/'atlases',target_is_directory=True)
    shutil.copyfile(kit/'checks/matrix.json',dest/'checks/matrix.json')
    times={}
    times['legacy']=run('recreate-baselines',[sys.executable,'legacy.py',work,ROOT/'inputs/rig01'],logs)
    files={}
    for name,cmd in [('comparison',['node','lab.cjs',dest,work]),('playable',['node','sandbox.cjs',dest])]:
        times[name]=run('recreate-'+name,cmd,logs)
        x=dest/(name+'.html')
        assert sha(x)==sha(kit/x.name),name
        files[name]=dict(bytes=x.stat().st_size,sha256=sha(x))
    return dict(elapsed=times,pages=files)
def extracted(kit,work,logs):
    assert kit not in logs.parents and kit not in work.parents and kit not in [work,logs]
    logs.mkdir(parents=True,exist_ok=True);work.mkdir(parents=True,exist_ok=True)
    start=time.perf_counter();res=dict(utc=now(),artifacts={})
    res['revision']=(ROOT/'REVISION').read_text().strip()
    assert res['revision']==(kit/'checks/REVISION').read_text().strip()
    res['builds']=builds(kit,logs)
    res['recreated']=compare_pages(kit,work,logs)
    res['pagesSeconds']=run('browser',[sys.executable,'browser.py',kit,logs,'extracted'],logs,timeout=280)
    smoke=read(logs/'browser.json')
    for k in ['comparison','playable']:
        a=smoke[k];first,again=a['opens']
        assert not a['errors'] and not a['externalRequests']
        assert a['sha256']==res['recreated']['pages'][k]['sha256']
        res['artifacts'][k]=dict(sha256=a['sha256'],firstSec=first['secondsReady'],secondSec=again['secondsReady'],
            cache=first['final']['cache'],errors=a['errors'],external=a['externalRequests'])
    res['movieSeconds']=run('movie',[sys.executable,'verify_movie.py',kit,logs/'decoded.json','--extracted'],logs)
    res['artifacts']['movie']=read(logs/'decoded.json')
    probe=work/'pages'
    shutil.copyfile(kit/'character.blend',probe/'character.blend')
    res['editSeconds']=run('reopened',['bash','proof.sh',work/'edit',probe],logs,timeout=400)
    fresh=read(probe/'checks/proof.json');old=read(kit/'checks/proof.json')
    assert fresh['sourceSha256']==old['sourceSha256'] and fresh['bones']==old['bones']
    assert fresh['restoredMaxMatrixDelta']<1e-5 and len(fresh['rebake'])==12
    shutil.copyfile(probe/'checks/proof.json',logs/'reopened.json')
    res['artifacts']['scene']=dict(sha256=fresh['sourceSha256'],restoration=fresh['restoredMaxMatrixDelta'],
        rebakes=len(fresh['rebake']),samples=len(fresh['sampleFrames']))
    res['recheckSeconds']=run('verified-kit',[sys.executable,kit/'verify.py'],logs)
    res['seconds']=time.perf_counter()-start
    res['done']=now()
    save(logs/'extracted.json',res)
    print('Rebuilt both HTML files exactly. Both open without network. Movie decoded. Edit and restore passed.',flush=True)

if __name__=='__main__':
    op=sys.argv[1];args=list(map(lambda x:Path(x).resolve(),sys.argv[2:]))
    if op=='builds':
        kit,base,prior=args
        builds(kit,kit/'checks',base,prior)
    elif op=='extracted':extracted(*args)
    else:raise SystemExit('Choose builds or extracted')
