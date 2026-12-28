"""Read-only gate for returned paintings. Run with Python, Pillow and numpy.
The gate never patches or replaces an atlas. Only exact framing and matte
are eligible for a separately reviewed repaint. Output is an evidence folder.
"""
from pathlib import Path
import numpy as np,hashlib,sys,json
from PIL import Image
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def overlap(a,b):return float((a&b).sum()/(a|b).sum())
def color(im):
    return np.asarray(im,dtype=float)[...,:3]@np.array([.2126,.7152,.0722])
def alpha(im):return np.asarray(im)[...,3]
def measure(kit,pose,candidate,out):
    kit=kit.resolve();p=kit/pose
    pairs=json.loads((kit/'pairs.json').read_text());pair=pairs[pose]
    assert all(sha(p/k)==v for k,v in pair['hashes'].items()),'control hash mismatch'
    src=Image.open(p/'beauty.png');img=Image.open(candidate);mode=img.mode
    a=src.convert('RGBA');b=img.convert('RGBA')
    report=dict(key=pose,file=candidate.name,sha256=sha(candidate),target=sha(p/'beauty.png'),
        mode=mode,size=list(b.size),expected=list(a.size),hasAlpha='A' in mode,exactSize=b.size==a.size)
    # Compare whole canvases at their common pixel pitch. Preserve aspect
    # ratio, no bbox matching, no crop, no corrections to the returned art.
    def preview(im):
        s=min(320/im.width,272/im.height);w,h=round(im.width*s),round(im.height*s)
        u=Image.new('RGBA',(320,272));u.paste(im.resize((w,h),Image.Resampling.BOX),((320-w)//2,(272-h)//2))
        return u
    report['exactAlpha']=b.size==a.size and np.array_equal(alpha(a),alpha(b))
    if b.size==a.size:
        report['alphaChanges']=int(np.count_nonzero(alpha(a)!=alpha(b)))
        report['matteIoU4x']=overlap(alpha(a)>=128,alpha(b)>=128)
    a,b=preview(a),preview(b)
    ma,mb=alpha(a)>=128,alpha(b)>=128
    common=ma&mb
    report.update(beautyIoU=overlap(ma,mb),newOutside=int((mb&~ma).sum()),missing=int((ma&~mb).sum()),
        originalAlphaBox=a.getbbox(),newAlphaBox=b.getbbox(),meanLightDelta=float(abs(color(a)-color(b))[common].mean()) if np.any(common) else None)
    report['gates']={'rgba':mode=='RGBA','dimensions':report['exactSize'],'unchangedAlpha':report['exactAlpha'],
                     'lightingScreen':report['meanLightDelta'] is not None and report['meanLightDelta']<13}
    report['verdict']='MANUAL REVIEW' if all(report['gates'].values()) else 'REJECT'
    if out.resolve() in [p,kit] or (out/'verdict.json').exists():raise ValueError('Use a new review directory')
    out.mkdir(parents=True,exist_ok=True)
    (out/'verdict.json').write_text(json.dumps(report,indent=2)+'\n')
    b.save(out/'unadjusted-preview.png')
    print(report['verdict'],pose,report['beautyIoU'])
    return report
if __name__=='__main__':
    if len(sys.argv)!=5:sys.exit('Usage  python import_pose.py ai-pilot E3 returned.png review-dir')
    measure(Path(sys.argv[1]),sys.argv[2],Path(sys.argv[3]),Path(sys.argv[4]))
