"""Exercise a fast second command in real time and save the frames either side."""
from common import *
from PIL import Image,ImageDraw
import base64,io
from experience import begin,finish
# This tap uses the same navigation function as a fresh pointer click, on a
# real display frame after arrival. Read-only sampling of the game's canvas.
CHECK="""()=>{
const a={events:[],images:[],start:performance.now()};globalThis.secondTap=a;
function capture(){
 const q=PumpRig.current(),v=PumpRig.snapshot();
 const isNew=a.restart!=null;
 const mark={id:v.id,ms:q.ms,side:q.side,mode:q.mode,pos:[player.x,player.y],age:performance.now()-a.start};
 a.events.push(mark);
 if((q.mode==='e'&&!isNew&&q.ms>42)||(isNew&&player.moving&&q.ms<=120)){
   const c=document.createElement('canvas');c.width=185;c.height=254;
   const g=c.getContext('2d');g.drawImage(canvas,528,411,c.width,c.height,0,0,c.width,c.height);
   a.images.push([mark,c]);
 }
 if(!isNew&&!player.moving&&player.cell.x===621&&q.ms>=98){
   a.restart=q.ms;navigate(nearest(705,631));
 }
 if(isNew&&player.cell.x===705&&q.mode==='i'){a.done=true;return}
 if(performance.now()-a.start>5000){a.error=true;return}
 requestAnimationFrame(capture)
}
requestAnimationFrame(capture);
}"""
def run(file,dest,tag):
    (dest/'checks').mkdir(exist_ok=True,parents=True)
    (dest/'evidence').mkdir(exist_ok=True,parents=True)
    board=Image.new('RGB',(1130,590),'#171a18')
    d=ImageDraw.Draw(board)
    map=Image.open(ROOT/'dist/art/station.png').convert('RGBA').crop((528,411,713,665))
    out={}
    with chromium() as b:
        for i,look in enumerate(['armor','blue']):
            with page(b,file) as pg:
                if i:
                    pg.keyboard.press('3');pg.wait_for_function("PumpRig.snapshot().chosen==='blue'")
                begin(pg);pg.evaluate(CHECK);click(pg,621,631)
                pg.wait_for_function("secondTap.done||secondTap.error",timeout=10000)
                data=pg.evaluate('''()=>{const a=secondTap;return {...a,images:a.images.map(([m,c])=>[m,c.toDataURL().split(',')[1]]),stats:PumpRig.stats}}''')
                trace=finish(pg,dest/'checks',tag+'-'+look)
                pictures=data.pop('images')
                data['eventsRaw']=trace['sounds']
                assert 'error' not in data and data['stats']['misses']==0,(look,data.get('restart'),data['stats'])
                cues=[e['action'] for e in trace['sounds'] if e['id']=='step']
                assert cues==['R','R'],cues
                picks=[a for a in pictures if a[0]['mode']=='e'][-1:]+[a for a in pictures if a[0]['mode']!='e'][:5]
                assert 60<=data['restart']<=210 and any(x['mode']=='r' for x in data['events'])
                out[look]=data
                print(look,round(data['restart']),cues,[x['id'] for x,p in picks],flush=True)
                for j,(label,body) in enumerate(picks):
                    shot=Image.open(io.BytesIO(base64.b64decode(body))).convert('RGBA')
                    x=j*187+5;y=295*i
                    d.text((x+2,y+7),label['id'],font_size=14,fill='#ebc887')
                    board.paste(Image.alpha_composite(map,shot),(x,y+30))
    board.save(dest/'evidence'/(tag+'.jpg'),quality=96)
    save(dest/'checks'/(tag+'.json'),out)
if __name__=='__main__':run(Path(sys.argv[1]),Path(sys.argv[2]),sys.argv[3])
