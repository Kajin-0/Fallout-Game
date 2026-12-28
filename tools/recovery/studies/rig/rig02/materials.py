"""Test variants under a fixed camera. Keep the dim parts of the yard legible."""
from plan import *
from copy import deepcopy
def plans(folder):
    initial=read(HERE/'config.json')
    # Five approved comparisons, always viewed in the existing game's light.
    common=[clip('idle',d,d,0,looks=suits) for d,suits in [(2,['armor']),(3,['blue','armor']),(0,['blue','armor']),(4,['armor','blue'])]]
    common+=[clip('walk',d,d,i,214,times=[t]) for d,i,t in [(0,0,160),(4,0,160),(1,1,80)]]
    save(folder/'material-samples.json',dict(clips=common,denoise=True,samples=20))
    save(folder/'inspect.json',dict(clips=common[:4],denoise=True,samples=24,percent=240))
    save(folder/'untouched.json',initial)
    new=deepcopy(initial)
    new['blue'].update(waist=.98,tailored=True,capInset=.029,trouser=1.065,hair=.004)
    new['armor'].update(remodel=True,shellHeight=.074,shellRadius=[.865,1.07,.98],hipScale=[1.023,1.045,.803],
       shellX=.307,cuissard=1.139,greave=1.025,armClearance=.088,headScale=1.062,helmetForward=.045)
    save(folder/'contour.json',new)
    patina=deepcopy(new);patina['weather']=True
    save(folder/'patina.json',patina)
    key=deepcopy(patina)
    key['lighting'].update(key=460,fill=69,rear=199,rim=63,world=.089,size=1.69,look='AgX - High Contrast')
    save(folder/'sun.json',key)
if __name__=='__main__':plans(Path(sys.argv[1]))

def board(variants,dest):
    import evaluate as E
    from PIL import Image,ImageDraw
    report={}
    scenes=[('armor',2,None),('blue',3,None),('blue',0,None),('armor',0,None),('armor',4,None),('armor',4,('w214440',160)),('blue',4,('w214440',160))]
    grid=Image.new('RGB',(158*len(scenes),40+230*len(variants)),'#1d2021');draw=ImageDraw.Draw(grid)
    draw.text((10,9),'PUMP 07    /    SAME ORTHOGRAPHIC CAMERA     ·     20 SPP     ·     FIRST THREE AT FIXED REGISTRATION',fill='#ecd19b',font_size=17)
    for j,(title,folder) in enumerate(variants.items()):
        report[title]={}
        for i,(s,d,t) in enumerate(scenes):
            if t:im=Image.open(folder/'images'/s/t[0]/f'{t[1]:03}.png').convert('RGBA')
            else:im,_=E.get(folder,s,HEAD[d])
            key=s+'-'+HEAD[d]+('-stride' if t else '')
            r=E.brightness(im)
            if key in E.STATIC:
                ref,land=E.ref(key,None);pt=E.get(folder,s,HEAD[d])[1]
                score=E.E.score(ref,im,land,pt['features'])
                r.update(iou=score['iou'],visibleMean=score['visibleMean'],shape=E.E.dimensions(im))
            report[title][key]=r
            x=i*158;y=j*230+40
            bg=['#413931','#656051','#343134','#594f46','#322a27','#9b8267','#b08b6c'][i]
            draw.rectangle((x,y+18,x+157,y+229),fill=bg)
            box=im.crop((81,51,239,263));grid.paste(box,(x,y+18),box)
            draw.text((x+4,y+2),title+'   '+('/'.join(str(round(v)) for v in r['quantiles'])),font_size=13,fill='#d8dbbd')
        print(title,[(k,round(v['iou'],4),v['shape']['shoulderBand'],v['quantiles']) for k,v in report[title].items() if 'iou' in v])
    grid.save(dest/'evidence/materials.png')
    save(dest/'checks/materials.json',report)

def quiet(folder):
    cfg=read(folder/'sun.json')
    cfg['lighting'].update(key=419,fill=93,rear=193,rim=61,world=.118,size=1.89,clamp=6.0)
    cfg['armor'].update(shellX=.296,headScale=1.055,helmetForward=.047)
    cfg['blue'].update(gusset=.035,capInset=.025,hair=.009)
    cfg['neutral'].update(armOut=19,offset=1.3,armBack=16.8,retract=4.1,elbow=29,curl=8.5,footAdvance=.009)
    save(folder/'quiet.json',cfg)
