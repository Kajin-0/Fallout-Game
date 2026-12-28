"""Portable handoff verifier. Run python3 verify.py from the extracted kit.
Standard library only. This check neither opens the browser nor edits the kit.
"""
from pathlib import Path
import json,base64,hashlib,sys,zipfile,re

def require(truth,reason):
    if not truth:raise ValueError(reason)
def sha(path):
    h=hashlib.sha256()
    with path.open('rb') as f:
        for z in iter(lambda:f.read(4<<20),b''):h.update(z)
    return h.hexdigest()
def verified_hashes(folder):
    rows=(folder/'SHA256SUMS').read_text(encoding='utf8').splitlines()
    names=set()
    for line in rows:
        hexdigest,filename=line.split('  ',1)
        p=folder/filename
        require(p.resolve().is_relative_to(folder.resolve()) and filename not in names,filename)
        require(p.is_file() and not p.is_symlink() and sha(p)==hexdigest,'Changed or missing '+filename)
        names.add(filename)
    for k in ('README.md','REPORT.md','MISSION.md','playable.html','comparison.html','walkthrough.mp4','character.blend','source.zip','metrics.json','atlases/manifest.json','verify.py'):
        require(k in names,k)
    return len(names)
def read(p):return json.loads(p.read_text(encoding='utf8'))
def page(path,library):
    # Assets are embedded one per line. Decode and hash their actual contents.
    seen=set()
    with path.open('rb') as f:
        for line in f:
            if line.rstrip().endswith(b'const rigArt={'):break
        else:raise ValueError('Inline library missing in '+path.name)
        for line in f:
            if line.startswith(b'};'):break
            m=re.fullmatch(rb'"((?:armor|blue)/[wiser][0-9]{6})":"([A-Za-z0-9+/=]+)",',line.rstrip())
            require(m,line[:60])
            k=m[1].decode('ascii')
            require(k in library and k not in seen,k)
            require(hashlib.sha256(base64.b64decode(m[2],validate=True)).hexdigest()==library[k]['sha256'],k)
            seen.add(k)
    require(seen,'No embedded images in '+path.name)
    return seen
def verify(dest):
    checks=dest/'checks';a=dest/'atlases'
    n=verified_hashes(dest)
    print(n,'SHA-256 matches',flush=True)
    m=read(a/'manifest.json');lib=m['strips']
    require(len(m['base'])==len(set(map(tuple,m['base'])))==396,'Incorrect canonical placement count')
    require(m['tile']==[320,320] and m['pivot']==[160,261],'Projection changed')
    require(len(lib)==1116 and sum(len(v['ms']) for v in lib.values())==24108,'Strip coverage')
    for key,v in lib.items():
        require(v['file']==key+'.webp' and v['alphaMaxError']==0,key)
        require(sha(a/v['file'])==v['sha256'],key)
        if key.startswith('armor/'):
            other=lib['blue/'+key.split('/')[1]]
            require(v['ms']==other['ms'] and v['clip']==other['clip'],key)
    for look,key,t in m['base']:require(t in lib[look+'/'+key]['ms'],key)
    yard=page(dest/'playable.html',lib);lab=page(dest/'comparison.html',lib)
    require(yard==set(lib),'Missing field art')
    require({k for k in lib if k.split('/')[1][0] in 'wei'}<=lab<=yard,'Missing comparison art')
    print(len(yard),'field strips,',len(lab),'comparison strips verified',flush=True)
    proof=read(checks/'proof.json');geo=read(checks/'geometry.json')
    require(sha(dest/'character.blend')==proof['sourceSha256']==geo['source'],'Source disagreement')
    require(len(proof['rebake'])==12 and proof['restoredMaxMatrixDelta']<1e-5,'Restoration')
    require(geo['checked']==24108 and geo['silhouette']['tested']==1116,'Silhouette checks incomplete')
    require(geo['manifest']==sha(a/'manifest.json'),'Mixed atlas evidence')
    matrix=read(checks/'matrix.json')
    require(matrix['main']['all']['n']==1296,'Incomplete motion matrix')
    require(read(checks/'pickup-matrix.json')['summary']['n']==432,'Incomplete pickups')
    movie=read(checks/'movie/verified-video.json')
    require(movie['sha256']==sha(dest/'walkthrough.mp4') and movie['fps']==60 and 45<=movie['seconds']<=90,'Movie mismatch')
    require(movie['frames']==round(60*movie['seconds']) and movie['frameTimingErrors']==0,'Movie cadence')
    browser=read(checks/'browser.json')
    optical=read(checks/'raster.json')
    parity=optical['pages']
    require(set(optical['cases'])==set(parity['identical'])|{'overall148'},'Inconsistent raster cases')
    for key,nframes in parity['identical'].items():
        require(nframes==optical['cases'][key]['count'] and nframes>0,key)
    for k in ('playable','comparison'):
        r=browser[k]
        require(sha(dest/(k+'.html'))==r['sha256']==parity[k+'Sha256'] and len(r['opens'])==2 and not (r['errors'] or r['externalRequests']),k)
    revision=read(checks/'revision.json')
    with zipfile.ZipFile(dest/'source.zip') as z:
        require(z.testzip() is None,'Source CRC')
        require(hashlib.sha256(z.read('Last-Draw/rig/rig02/config.json')).hexdigest()==m['rigSha256'],'Fit source')
        require(z.read('Last-Draw/REVISION').decode().strip()==revision['feature'],'Wrong source revision')
    print('Rig, matrix, movie, browser and source evidence agree.')
if __name__=='__main__':verify(Path(sys.argv[1]).resolve() if len(sys.argv)>1 else Path(__file__).resolve().parent)
