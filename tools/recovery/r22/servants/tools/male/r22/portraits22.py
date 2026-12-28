"""Assemble the high-sample Cycles portraits. Verify both female controls and the
original masked character against the exact decoded parent before installation."""
import io,subprocess,os,hashlib
from PIL import Image,ImageDraw
from motion22 import *
from render22 import font
from faces22 import stats,sculpt,prior

def donor():
    raw=subprocess.check_output(['git','-C',str(W),'show',os.environ['PIN']+':servants/art/shift-faces.webp'])
    im=Image.open(io.BytesIO(raw)).convert('RGBA')
    assert im.size==(3360,528)
    return [im.crop((480*j,0,480*(j+1),528)) for j in range(7)]
def tile(out,img,x,y,w,h,title):
    if img is not None:
        a=img.resize((w,h),Image.Resampling.LANCZOS)
        out.paste(a,(x,y+34),a)
    d=ImageDraw.Draw(out)
    d.rectangle((x,y,x+w-1,y+33),'#212526')
    d.text((x+12,y+5),title,fill='#e8d7b8',font=font(18,True))
def sheet(tag='ps11',extra=()):
    prev=donor()
    cells=prev+[None]
    ids=[1,4,5,6,7]
    src=[Image.open(O/f'{tag}-{i}-f.png').convert('RGBA') for i in range(5)]
    for j,k in enumerate(ids):
        assert src[j].size==(960,1056)
        cells[k]=src[j].resize((480,528),Image.Resampling.LANCZOS)
    for route,file in extra:
        cells.append(Image.open(file).convert('RGBA').resize((480,528),Image.Resampling.LANCZOS))
    dest=art/'shift-faces.webp'
    out=Image.new('RGBA',(len(cells)*480,528))
    for j,im in enumerate(cells):out.paste(im,(j*480,0))
    out.save(dest,lossless=True,method=5,exact=True)
    test=Image.open(dest).convert('RGBA')
    assert test.tobytes()==out.tobytes()
    digest=lambda image:hashlib.sha256(image.tobytes()).hexdigest()
    before=[digest(a) for a in prev]
    after=[digest(test.crop((480*i,0,480*(i+1),528))) for i in range(len(cells))]
    assert [i for i in range(7) if before[i]==after[i]]==[0,2,3]
    folder=F/'faces'
    folder.mkdir(parents=True,exist_ok=True)
    frame=Image.new('RGB',(480*5,562*2),'#534f49')
    names=['Original','A','B','C','D']
    for j,k in enumerate(ids):
        tile(frame,prev[k] if k<7 else None,480*j,0,480,528,'Parent  ·  '+names[j]+('    absent' if k==7 else ''))
        tile(frame,cells[k],480*j,562,480,528,'R22  ·  '+names[j])
    frame.save(folder/'portraits.jpg',quality=96,subsampling=0)
    frame=Image.new('RGB',(448*4,501*2),'#4b4b49')
    for j in range(8):
        if j<5:
            a=src[j].crop((259,118,707,585));title='R22  ·  '+names[j]
        elif j<7:a=prev[j-3].crop((132,69,356,303));title=['Vest','Skirt'][j-5]+'   unchanged'
        else:a=prev[1].crop((134,16,358,250));title='Parent  ·  Original'
        tile(frame,a,j%4*448,j//4*501,448,467,title)
    frame.save(folder/'details.jpg',quality=97,subsampling=0)
    if (O/'pscan-0-b.png').exists():
        frame=Image.new('RGB',(384*5,456*2),'#59554e')
        for row,j in enumerate([0,3]):
            for col,(key,label) in enumerate(zip('oclbF',['Parent control','Camera only','Light only','Both','R22 final'])):
                a=src[j] if col==4 else Image.open(O/f'pscan-{j}-{key}.png').convert('RGBA')
                tile(frame,a,col*384,row*456,384,422,label)
        frame.save(folder/'controls.jpg',quality=95,subsampling=0)
    save(folder/'portrait-checks.json',dict(parent=before,decoded=after,unchanged=[0,2,3],
            labels=['Enclave','Original','Vest','Skirt','A','B','C','D']+[r for r,f in extra],
            models={x:{'before':stats(i,prior.sculpt(i)),'after':stats(i,sculpt(i))}for i,x in enumerate('ABCD')}))
    print('verified',len(after),dest.stat().st_size)
if __name__=='__main__':sheet(sys.argv[1] if len(sys.argv)>1 else 'ps11')
