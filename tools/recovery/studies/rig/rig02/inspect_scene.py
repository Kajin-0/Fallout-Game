"""Confirm the reopened source, compare actual rebakes to delivery and show the edit."""
from common import *
import numpy as np,shutil
from PIL import Image,ImageDraw,ImageFont
from pack import get
def inspect(work,dest):
    out=dest/'evidence';out.mkdir(exist_ok=True)
    proof=out/'proof';proof.mkdir(exist_ok=True)
    log=read(work/'proof.json');assert log['sourceSha256']==sha(dest/'character.blend')
    assert log['restoredMaxMatrixDelta']<1e-5 and log['loopMatrixDelta']<1e-5
    log['rebake']=[]
    def pixels(im):return np.asarray(im.convert('RGBA'),dtype=np.int16)
    for path in sorted((work/'images').glob('*/*/done.json')):
        key=path.parent.name;suit=path.parent.parent.name
        for row in read(path)['frames']:
            t=row['time'];im,b=get(dest,suit,key,t)
            a=pixels(Image.open(path.parent/f'{t:03}.png'));p=pixels(im)
            alpha=int(np.max(abs(a[:,:,3]-p[:,:,3])))
            mae=float(abs(a-p)[a[:,:,3]>=128,:3].mean())
            err=max(math.dist(v,b['joints'][k]) for k,v in row['markers']['joints'].items())
            assert alpha==0 and mae<3 and err<.001,(suit,key,t,alpha,mae,err)
            log['rebake'].append(dict(look=suit,strip=key,time=t,sourceFrame=row['sourceFrame'],alphaMax=alpha,RGBmae=mae,jointMax=err))
    assert len(log['rebake'])==12
    sheet=Image.new('RGB',(964,663),'#151a18')
    d=ImageDraw.Draw(sheet)
    d.text((26,20),'PUMP 07    /    SAVED SCENE     +     ONE ACTION     /     FRAME 13     +     EAST',fill='#efbc80',font_size=19)
    d.line((26,63,938,63),fill='#677262')
    for j,title in enumerate(['Original key','Rotate right arm 32 degrees','Restore original key']):
        d.text((175+j*307,88),title,anchor='mm',font_size=18,fill='#efeddd')
    for i,suit in enumerate(['armor','blue']):
        images=[]
        for j,mode in enumerate(['before','edit','restored']):
            path=work/'proof'/f'{mode}-{suit}.png'
            im=Image.open(path).convert('RGBA');a=pixels(im)
            images.append(a)
            shutil.copyfile(path,proof/path.name)
            record=log['cases'][mode][suit]
            record['rgbaSha256']=hashlib.sha256(im.tobytes()).hexdigest()
            part=im.crop((20,15,300,267))
            x=35+307*j;y=99+252*i
            sheet.paste(part,(x,y),part)
            center=record['wrist'];u=x-20+center[0];v=y-15+center[1]
            d.ellipse((u-5,v-5,u+5,v+5),outline='#99f1d2',width=2)
        changed=int((abs(images[0]-images[1]).max(axis=2)>=16).sum())
        assert np.array_equal(images[0],images[2]) and changed>500
        r=log['cases']['edit'][suit]
        r['pixelChangeAt16']=changed
        r['wristDisplacement']=math.dist(r['wrist'],log['cases']['before'][suit]['wrist'])
        r['meshDisplacement']=math.dist(r['meshCenter'],log['cases']['before'][suit]['meshCenter'])
    d.line((26,608,938,608),fill='#677262')
    d.text((26,624),'Mint marks the wrist. Both moves measure %.2f px. Both restorations match every pixel.'%r['wristDisplacement'],fill='#c3dbcd',font_size=18)
    sheet.save(out/'shared-key.png')
    save(dest/'checks/proof.json',log)
    print('One key',len(log['sampleFrames']),'poses',len(log['rebake']),'rebakes, wrist',r['wristDisplacement'])
if __name__=='__main__':inspect(*map(Path,sys.argv[1:3]))
