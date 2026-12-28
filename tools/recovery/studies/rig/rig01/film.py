"""Deterministic 60 Hz offline review capture. Same page, sprites and clock."""
import json,sys,os,subprocess,base64,math,time
from pathlib import Path
from browser import browser
from project import HERE,ROOT
import imageio_ffmpeg
from PIL import Image
import io
FPS=60
def chapters():
    result=[]
    def add(heading,title,note,count,**extra):
        state=dict(d='NE E SE SW W NW'.split().index(heading),mode='route',t=0,h=148,suit='both',camera='yard',
                   speed=1,method='bounded',contacts=False,outline=False,joints=False,grid=True)
        state.update(extra)
        result.append(dict(state=state,title=title,note=note,frames=count))
    for heading in ['E','SE','NW','NE','SW','W']:
        add(heading,'01    /    Real time    ·    Three hexes and a turn',
            'Both v9 lanes use the shipped T-51b. The two rig lanes share one action. Watch the feet as the actor stops.',115)
    for heading in ['SE','NW']:
        add(heading,'02    /    One stance    ·    Two outfits',
            'Neutral is the same in and out of combat. The ribbed plate stays on the wearer’s left.',66,mode='idle',camera='close')
    for heading in ['E','SE','NW']:
        add(heading,'03    /    Fixed pivot    ·    Two cycles',
            'The cyan and amber markers identify the right and left support boots. The v9 sole points are hand estimates.',77,
            mode='cycle',camera='close',contacts=True,grid=False)
    add('E','04    /    Exposure lock    ·    Rejected',
        'With eight drawings the body jumps a quarter hex at a time. Freezing the foot during each hold shifts the error to the body.',115,
        method='lock',contacts=True)
    add('E','05    /    Same curves    ·    Sampling test',
        'Straight east only. The 32-sample probe reduces each root step from 21 px to 5.25 px. The base export retains eight walk poses.',154,
        method='lock',camera='close',contacts=True)
    add('SE','06    /    Single key    ·    Edit and revert',
        'One right-arm key moves both meshes. Restoring the original value restores both renderings. The marker tracks the wrist.',118,
        mode='idle',grid=False)
    add('NW','07    /    Quarter speed    ·    Turn and stop',
        'Watch the planted foot at the turn. The rig still misses the two-pixel target. No pose crossfades or retiming.',368,
        speed=.25,camera='close',contacts=True)
    return result
PROBE="""async frames=>{
const rig=lanes[2],copy={...rig,canvas:lanes[3].canvas,el:lanes[3].el,pose:lanes[3].pose,state:lanes[3].state};
const baseRow=rows.get('armor-E');
const imgs=await Promise.all(frames.map(async url=>{const x=new Image();x.src=url;await x.decode();return x}));
function title(l,name,caption){l.el.querySelector('h2').textContent=name;l.el.querySelector('.head small').textContent=caption}
title(lanes[0],'v9 original','Continuous root');title(lanes[1],'v9 calibrated','Exposure lock');
title(rig,'Rig · 8 samples','80 ms per pose');title(copy,'Rig · 32 samples','20 ms per sample');
window.probe=t=>{
 const tick=Math.floor(t/20+1e-7),k=tick%32,leg=k>=8&&k<24?'R':'L';
 const p=(k+8)%16,role=p<4?'heel':p<8?'flat':'toe';
 const sim=t*84/320;
 const pos=j=>Math.floor(t/j+1e-7)*j*84/320;
 const vs=[Math.round(sim),pos(80),pos(80),pos(20)];
 for(const [idx,l] of lanes.entries()){
   const cv=l.canvas,g=cv.getContext('2d'),w=cv.width,h=cv.height;
   const z=148/202,zoom=2.25;
   g.setTransform(1,0,0,1,0,0);g.fillStyle='#292824';g.fillRect(0,0,w,h);
   g.save();g.translate(w/2,h/2+147);g.scale(zoom,zoom);
   g.translate(-sim-621,-551);g.drawImage(images.get('yard-NE'),0,0);
   g.fillStyle='#14130526';g.fillRect(0,0,1672,941);
   for(let y=2;y<=9;y++)for(let x=1;x<18;x++)hex(g,75+84*x+(y%2)*42,351+y*40,'#fffbea51',.64);
   g.translate(621+vs[idx],551);hex(g,0,0,'#f74d38',1);
   g.scale(z,z);g.translate(-160,-261+202*.055);
   const cell=1+Math.floor(k/4);
   if(idx===3)g.drawImage(imgs[k],0,0);
   else g.drawImage(images.get(idx===2?'armor-E':'v9-E'),cell*320,0,320,272,0,0,320,272);
   g.restore();
   l.pose.textContent='E / '+(idx===3?k+1:cell);l.state.textContent=leg+' · '+(idx===3?role:A.roll(cell-1));
 }
 $('time').max=2559;$('time').value=t;$('readout').textContent=Math.floor(t)+' / 2560 ms';$('status').textContent='Straight · 148 px';
}
}"""
PROOF="""async url=>{
 document.querySelector('#stage').style.display='block';
 $('stage').innerHTML='<div style="height:584px;display:flex;justify-content:center;background:#171e1b"><img id="proof" style="height:100%;width:auto"></div>';
 $('proof').src=url;await $('proof').decode();$('timeline').style.visibility='hidden';
 $('status').textContent='Edit propagation';$('spec').textContent='E   /   frame 13';
}"""
def uri(p):return 'data:image/png;base64,'+base64.b64encode(p.read_bytes()).decode()
def schedule(cs):
    frame=0;events=[]
    for q in cs:
        st=q['state'];q['start']=frame
        n=0
        while st['mode']!='idle':
            stamp=160+320*n
            if st['mode']=='route' and not q['title'].startswith('05') and stamp>=1280:break
            if stamp/(1000*st['speed'])>=q['frames']/FPS:break
            events.append(dict(time=frame/FPS+stamp/(1000*st['speed']),id='step',action='RL'[n%2]))
            n+=1
        frame+=q['frames']
    assert all(b['time']-a['time']>.14 for a,b in zip(events,events[1:]))
    return dict(fps=FPS,frames=frame,seconds=frame/FPS,events=events,chapters=cs)
def film(dest,work):
    cs=chapters();plan=schedule(cs);print('Movie',plan['frames'],plan['seconds'],len(plan['events']),flush=True)
    scheduleFile=dest/'checks'/'movie.json';scheduleFile.write_text(json.dumps(plan,indent=1))
    ff=imageio_ffmpeg.get_ffmpeg_exe();video=work/'silent.mp4';pcm=work/'steps.f32'
    subprocess.run(['node',str(HERE/'boots.cjs'),str(scheduleFile),str(pcm)],check=True,timeout=25)
    args=[ff,'-v','error','-y','-threads','1','-f','image2pipe','-vcodec','mjpeg','-framerate','60','-i','pipe:0',
          '-an','-filter_threads','1','-vf','scale=out_color_matrix=bt709:out_range=tv','-pix_fmt','yuv420p','-c:v','libx264',
          '-threads','2','-preset','veryfast','-crf','16','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',str(video)]
    with browser(dest/'comparison.html',1600,900) as pg:
        proc=subprocess.Popen(args,stdin=subprocess.PIPE)
        try:
            for n,q in enumerate(cs):
                print('Capturing',n,q['title'],q['state']['d'],flush=True)
                pg.evaluate('args=>review.film(...args)',[q['state'],q['title'],q['note']])
                probe=q['title'].startswith('05');proof=q['title'].startswith('06')
                if probe:pg.evaluate(PROBE,[uri(work/'probe'/f'{i:02d}.png') for i in range(32)])
                if proof:pg.evaluate(PROOF,uri(dest/'evidence'/'shared-key.png'))
                for f in range(q['frames']):
                    if proof and f:proc.stdin.write(buf);continue
                    t=f/FPS*1000*q['state']['speed']
                    if q['state']['mode'] in ('cycle','idle'):t=t%640
                    if not proof:pg.evaluate('t=>probe(t)' if probe else 't=>review.seek(t)',t)
                    buf=pg.screenshot(type='jpeg',quality=96,animations='disabled')
                    if f==0: (work/('chapter-%02d.jpg'%n)).write_bytes(buf)
                    proc.stdin.write(buf)
                if proof:
                    pg.evaluate("()=>{$('timeline').style.visibility='';$('stage').removeAttribute('style');lanes=[]}")
        finally:
            proc.stdin.close()
            if proc.wait(timeout=60):raise RuntimeError('Video encoding failed')
    mux(dest,work,plan)

def mux(dest,work,plan):
    ff=imageio_ffmpeg.get_ffmpeg_exe();video=work/'silent.mp4';pcm=work/'steps.f32'
    mix=f"[1:a]aformat=channel_layouts=stereo[boots];[2:a]volume=0.12,afade=t=in:d=0.28,afade=t=out:st={plan['seconds']-1.2}:d=1.2[score];[boots][score]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.95:level=false:latency=true[mix]"
    subprocess.run([ff,'-y','-v','error','-filter_complex_threads','1','-i',str(video),'-f','f32le','-ar','48000','-ac','1','-i',str(pcm),
        '-ss','20','-i',str(ROOT/'dist/audio/gold-slouch.mp3'),'-filter_complex',mix,'-map','0:v','-map','[mix]',
        '-c:v','copy','-c:a','aac','-b:a','192k','-movflags','+faststart','-metadata','title=Last Draw · Rig 01',
        '-t',str(plan['seconds']),str(dest/'walkthrough.mp4')],timeout=90,check=True)
    print('Encoded',dest/'walkthrough.mp4')
if __name__=='__main__':film(*map(Path,sys.argv[1:3]))
