"""50 fps, hard cuts. Browser to synced lab to held comparisons to shared rig."""
from base03 import *
from shoot03 import TOTAL,FPS
import film_audio,subprocess,time,shutil
import imageio_ffmpeg as ff
BG='#141c1d';BOX='#202b2b';INK='#e9eee3';ACC='#f1be75';SKY='#78c5bf';QUIET='#a3b4af'
chapters=[('yard',TOTAL),('directions',384),('SE3',146),('NE3',146),('SE6-7',134),
          ('layers',150),('detect',134),('switch',126),('reuse',192)]
TIMES={};DURATION=0
for tag,n in chapters:TIMES[tag]=DURATION;DURATION+=n
def letter(im,x,y,msg,size=24,color=INK,anchor='lt'):
    draw=ImageDraw.Draw(im)
    bbox=draw.textbbox((x,y),msg,font=font(size),anchor=anchor)
    assert bbox[0]>=-1 and bbox[1]>=-1 and bbox[2]<=1600 and bbox[3]<=900,(bbox,msg)
    draw.text((x,y),msg,font=font(size),anchor=anchor,fill=color)
def panel(title,sub,num):
    g=Image.new('RGB',(1600,900),BG);dr=ImageDraw.Draw(g)
    letter(g,68,49,'LAST DRAW     /     PUMP STATION 07     ·     RIG 03',21,ACC)
    letter(g,1532,49,'STUDY    '+str(num).zfill(2)+'    /    08',21,QUIET,'rt')
    dr.line((68,99,1532,99),fill='#485250',width=2)
    letter(g,68,129,title,51)
    letter(g,68,204,sub,27,QUIET)
    return g
def note(g,left,right):
    dr=ImageDraw.Draw(g);dr.line((68,777,1532,777),fill='#485250',width=2)
    letter(g,68,812,left,26,ACC)
    letter(g,1532,812,right,24,QUIET,'rt')
def mat(im,zoom=2,box=(72,34,248,271),back=BOX):
    f=im.crop(box);t=Image.new('RGB',f.size,back);paste(t,f,0,0)
    return t.resize((f.width*zoom,f.height*zoom),Image.Resampling.NEAREST)
def grid4(g,pics,y=285):
    for j,(name,pic) in enumerate(pics):
        x=68+372*j
        if pic.width>348:pic=pic.crop(((pic.width-348)//2,0,(pic.width-348)//2+348,pic.height))
        letter(g,x,y,name,25,ACC if j==1 else INK)
        g.paste(pic,(x+(348-pic.width)//2,y+44))
def cycle(work,d,t):
    g=panel(d+'     /     Eight held drawings','One route and clock across four live canvas draws. Each drawing holds for four frames.',1)
    grid4(g,[(label0,Image.open(work/'desk'/f'{d}-{t:02}-{j}.png')) for j,label0 in enumerate(['Original strip','Direct 2D    ·    playing','Release v9','Shared rig'])],284)
    x=68
    for j in range(8):
        fill=ACC if j==t//4 else '#354242'
        ImageDraw.Draw(g).rectangle((x,713,x+161,724),fill)
        letter(g,x+81,742,'0'+str(j+1),19,ACC if j==t//4 else QUIET,'mt')
        x+=186
    note(g,'214 px     ·     '+d+' 0'+str(1+t//4),'80 ms per pose     /     640 ms per cycle')
    return g
class Boards:
    def __init__(self,out):
        self.out=out;self.atlases={n:Image.open(out/'atlases'/(n+'.png')) for n in ('source','played','raw','rig','blue')}
        self.layers=out/'evidence/layers'
        self.score=read(out/'checks/score.json')['byKey']
    def art(self,n,k):
        return tile(self.atlases[n],k[:-1],int(k[-1])-1)
    def actual(self,stem,j):
        x=j%4*304;y=j//4*294
        return Image.open(self.layers/(stem+'.png')).crop((x,y,x+304,y+294))
    def frame(self,k):
        se=k=='SE3'
        if se:
            g=panel('SE 03     /     The crossing stride','The lead leg hides the trailing boot in the PNG. Part of that boot remains visible on the rig.',2)
            pics=[('Original strip',self.art('source',k)),('Direct 2D     88.62%',self.art('played',k)),
                 ('Release v9     61.64%',locked.old('SE',3)),('Shared rig     76.60%',self.art('rig',k))]
            note(g,'The same PNG at v9 placement scores 60.34%.','Locked reference     /     2× detail')
        else:
            g=panel('NE 03     /     Lowest direct match','The old mask loses dark boot pixels. Both mask readings use the same drawing and placement.',3)
            pics=[('Original strip',self.art('source',k)),('Direct 2D     81.80%',self.art('played',k)),
                   ('Locked mask',locked.blend(ref(k)[0],self.art('played',k))),
                   ('Second mask     90.69%',locked.blend(self.art('source',k),self.art('played',k)))]
            note(g,'Amber     reference only          Cyan     direct only','First visible in the yard at 00:00.56')
        for j,(title,im) in enumerate(pics):
            x=68+j*372
            letter(g,x,256,title,25,ACC if j==1 else INK)
            g.paste(mat(im,2,(73,34,247,272)),(x,292))
        return g
    def bob(self):
        g=panel('SE 06 to 07     /     Keep the head lift','The raw crop dips 5 px. The reference crown rises 12 px. The played drawing rises 11 px.',4)
        for j,(n,cap) in enumerate([('source','Original     /     6 to 7'),('raw','Raw PNG     /     6 to 7'),('played','Direct 2D     /     6 to 7')]):
            x=70+j*496;letter(g,x,279,cap,26,ACC if j==2 else INK)
            for i in [0,1]:
                im=ref('SE'+str(6+i))[0] if n=='source' else self.art(n,'SE'+str(6+i))
                cut=mat(im,1,(75,36,245,269))
                g.paste(cut.resize((230,315),Image.Resampling.NEAREST),(x+i*231,338))
                y=338+round((np.where(mask(im))[0].min()-36)*315/233)
                u=x+i*231;ImageDraw.Draw(g).line((u,y,u+228,y),fill=ACC,width=2)
            letter(g,x+230,695,['71 to 59 px','65 to 70 px','71 to 60 px'][j],27,INK,'mt')
        note(g,'One scale throughout. Translation only.','Crown Y in the 320 × 272 atlas')
        return g
    def isolate(self):
        g=panel('NE 07     /     What moves around the armor','The cast follows the body. Step dust hangs behind it. The red outline marks the actor’s hex.',5)
        for i,n in enumerate(['Body only','Cast + contact','Step dust','Final field']):
            x=205+i*332;letter(g,x,264,n,24,INK)
            for j,ver in enumerate(['02','03']):
                y=307+j*226
                if i==0:letter(g,70,y+97,'Rig '+ver,28,ACC if j else QUIET)
                im=self.actual(ver+'-stride-214-6',i if i<3 else 5)
                if i<3:
                    c=read(self.out/'checks'/('additional-'+ver+'.json'))['NE214'][24]
                    a,b=round(c['x']),round(c['y'])
                    bg=Image.open(ROOT/'dist/art/station.png').convert('RGB').crop((a-124,b-248,a+180,b+46))
                    paste(bg,im,0,0);im=bg
                x0=x+23
                g.paste(im.resize((222,215),Image.Resampling.LANCZOS),(x0,y))
        note(g,'Same instant     /     500 ms after the click','Separate game layers     ·     no transition image')
        return g
    def detect(self):
        g=panel('Detection     /     One missing settle frame','In the 96 px retreat, Rig 02 briefly loaded idle. The direct walk cuts to a preloaded armor stance.',6)
        for j,ver in enumerate(['02','03']):
            y=315+j*219;letter(g,69,y+79,'Rig '+ver,28,ACC if j else QUIET)
            for i in range(3):
                x=262+i*430
                if j==0:letter(g,x+144,266,['620 ms','640 ms   ·   detection','660 ms'][i],24,ACC if i==1 else INK,'mt')
                im=self.actual(ver+'-detect-'+str(i+2),5)
                patch=im.crop((44,134,204,252)).resize((284,210),Image.Resampling.NEAREST)
                g.paste(patch,(x,y))
        note(g,'Rig 03     /     walk 8     /     idle     /     idle','96 px game actor     ·     magnified')
        return g
    def switch(self):
        g=panel('One outfit through the encounter','Rig 02 borrowed an armor reaction while Blue was selected. Blue stays in the pose lab in this build.',7)
        for j,(title,ver,index) in enumerate([('02   /   Blue','02-switch',4),('02   /   Reaction','02-switch',5),('03   /   Armor','03-action',1),('03   /   Reaction','03-action',2)]):
            x=68+j*372
            im=self.actual(ver+'-'+str(index),5)
            box=(25,20,225,266) if j<2 else (77,140,171,256)
            crop=im.crop(box).resize((346,426),Image.Resampling.NEAREST)
            letter(g,x,262,title,25,ACC if j>=2 else INK)
            g.paste(crop,(x,315))
        note(g,'A hard action cut was visible even with clean alpha.','Separate encounters     /     detail views')
        return g
    def reuse(self,j):
        g=panel('SE 03     /     One key, two outfits','A 29° edit to the right arm moves both wrists 18.73 px. Restoring the key restores every pixel.',8)
        tag=['saved','edit','restore'][j//64]
        for a,(s,name) in enumerate([('rig','T-51b'),('blue','Blue 13')]):
            x=145+a*461;im=Image.open(self.out/'evidence/control'/(tag+'-'+s+'.png'))
            letter(g,x,259,name,25,ACC if j%64<32 and a==0 or j%64>=32 and a==1 else INK)
            g.paste(mat(im,2,(78,34,242,272)),(x,292))
        x=1067
        letter(g,x,259,'Outfit switch     /     '+('T-51b' if j%64<32 else 'Blue 13'),25,ACC)
        im=Image.open(self.out/'evidence/control'/(tag+'-'+('rig' if j%64<32 else 'blue')+'.png'))
        g.paste(mat(im,2,(78,34,242,272),'#314343'),(x,292))
        note(g,['Saved pose','Right arm edited','Original key restored'][j//64],'Blender     /     27 bones     ·     1 action     ·     8 held keys')
        return g
def build_plan(out):
    capture=read(out/'checks/shoot.json');events=capture['events'].copy()
    for i in range(12):
        for f,side in [(8,'R'),(24,'L')]:
            n=TOTAL+32*i+f
            events.append(dict(frame=n,time=n/FPS,id='step',action=side,lab=True))
    return dict(events=events,seconds=DURATION/FPS,fps=FPS,chapters={n:dict(frame=t,seconds=t/FPS) for n,t in TIMES.items()})
def frames(out,work):
    for j in range(TOTAL):
        yield Image.open(work/'yard'/f'{j:04}.jpg').convert('RGB')
    for d in HEAD:
        segment=[cycle(work,d,t) for t in range(32)]
        yield from segment;yield from segment
    b=Boards(out)
    for tag,n in chapters[2:-1]:
        card=b.frame(tag) if tag in ('SE3','NE3') else {'SE6-7':b.bob,'layers':b.isolate,'switch':b.switch,'detect':b.detect}[tag]()
        for _ in range(n):yield card
    for t in range(0,192,32):
        g=b.reuse(t)
        for _ in range(32):yield g
def proofs(out,work):
    b=Boards(out);g=Image.new('RGB',(1200,1348),BG)
    cards=[cycle(work,'SE',8),b.frame('SE3'),b.frame('NE3'),b.bob(),b.isolate(),b.detect(),b.switch(),b.reuse(96)]
    for i,card in enumerate(cards):g.paste(card.resize((600,337),Image.Resampling.LANCZOS),(i%2*600,i//2*337))
    g.save(work/'proofs.jpg',quality=96)
def audio(out,work,plan):
    with chromium() as b,page(b,out/'playable.html',timeout=80000) as pg:film_audio.make(pg,plan,work)
def encode(out,work):
    cmd=[ff.get_ffmpeg_exe(),'-v','warning','-y','-nostdin','-filter_threads','1','-threads','1',
         '-f','rawvideo','-pix_fmt','rgb24','-s','1600x900','-framerate','50','-i','pipe:0',
         '-f','f32le','-ar','48000','-ac','2','-i',str(work/'mix.f32'),'-map','0:v','-map','1:a',
         '-c:v','libx264','-preset','fast','-threads:v','3','-x264-params','lookahead_threads=1',
         '-vf','scale=in_range=full:out_color_matrix=bt709,format=yuv420p','-color_primaries','bt709','-colorspace','bt709','-color_trc','bt709',
         '-crf','17','-maxrate','11M','-bufsize','17M','-g','100','-c:a','aac','-b:a','192k','-movflags','+faststart',
         '-metadata','title=Last Draw | Pump Station 07 | Eight exposures',str(work/'walkthrough.mp4')]
    want=set([0,20,27,28,63,99,100,115,116,200,294,485]+list(TIMES.values())+[TOTAL+i*64+8 for i in range(6)]+[DURATION-1])
    target=directory(work/'verify');start=time.perf_counter()
    with subprocess.Popen(cmd,stdin=subprocess.PIPE) as p:
        for t,im in enumerate(frames(out,work)):
            if t in want:im.save(target/f'{t}.png')
            if t%200==0:print('encode',t,round(time.perf_counter()-start,1),flush=True)
            assert im.mode=='RGB' and im.size==(1600,900);p.stdin.write(im.tobytes())
        p.stdin.close()
        assert p.wait()==0 and t+1==DURATION
    shutil.copyfile(work/'walkthrough.mp4',out/'walkthrough.mp4')
if __name__=='__main__':
    out,work=map(Path,sys.argv[1:3]);plan=build_plan(out)
    save(out/'checks/film-plan.json',plan)
    if 'proof' in sys.argv:proofs(out,work)
    if 'audio' in sys.argv:audio(out,work,plan)
    if 'encode' in sys.argv:encode(out,work)
