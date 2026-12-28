"""Decode the entire MP4 and compare selected decoded frames to their inputs.
Run again on the extracted archive with --extracted to audit playback.
"""
from common import *
import re,shutil
from PIL import Image,ImageDraw
import imageio_ffmpeg as ff
import numpy as np
from capture import SHOTS,FPS,FULL
from film_audio import samples,match
from listen import db

def picks(plan):
    for i,ch in enumerate(plan['chapters']):
        start=ch['first']
        if ch['type']=='game':
            for frame,label in SHOTS.items():
                if frame<ch['frames']:
                    yield start+frame,ch['look']+'-'+label,label.replace('pack','inventory')+'   /   '+ch['look']
        else:
            yield start+ch['frames']//2,'comparison-%02d'%(i-sum(e['type']=='game' for e in plan['chapters'])),ch['title'].split('    /')[0]

def decode(file,plan,out):
    before=time.perf_counter();fn=ff.get_ffmpeg_exe()
    select=list(picks(plan)) if out else []
    proc=[fn,'-nostdin','-hide_banner','-nostats','-loglevel','info','-xerror','-threads','2','-filter_threads','1','-i',str(file),
       '-map','0:v:0','-an']
    if out:
        out.mkdir(exist_ok=True,parents=True)
        expr='+'.join('eq(n\\,%d)'%v[0] for v in select)
        proc+=['-y','-vf','showinfo,select='+expr,'-fps_mode','passthrough','-threads','1','-compression_level','2','-start_number','0',str(out/'check-%03d.png')]
    else:proc+=['-vf','showinfo','-f','null','-']
    ret=subprocess.run(proc,timeout=240,capture_output=True,text=True)
    if ret.returncode:raise RuntimeError(ret.stderr[-1300:])
    info=ret.stderr.split('Output #0')[0]
    video=next(line for line in info.splitlines() if ' Video: ' in line)
    audio=next(line for line in info.splitlines() if ' Audio: ' in line)
    assert all(v in video for v in ['h264','yuv420p','1600x900','60 fps']) and all(v in audio for v in ['aac','48000 Hz','stereo']),(video,audio)
    clock=int(re.search(r'(\d+) tbn',video).group(1))
    chs=re.findall(r'Chapter #0:\d+: start ([.0-9]+), end ([.0-9]+)',info)
    assert len(chs)==len(plan['chapters'])
    for (a,b),ch in zip(chs,plan['chapters']):
        assert abs(float(a)-ch['first']/FPS)<.001 and abs(float(b)-(ch['first']+ch['frames'])/FPS)<.001
    stamps=re.findall(r'\bn:\s*(\d+) pts:\s*(\d+) pts_time:.*? duration:\s*(\d+).*? checksum:([A-F0-9]+)',ret.stderr)
    assert len(stamps)==plan['frames'],(len(stamps),plan['frames'])
    assert all(j==int(k) and int(t)*FPS==clock*j and int(d)*FPS==clock for j,(k,t,d,h) in enumerate(stamps))
    raw=samples(file)
    assert abs(len(raw)-round(plan['seconds']*48000))<=1024
    active=raw[int((plan['events'][0]['time']+.1)*48000):-48000]
    windows=len(active)//4800
    levels=[db(q) for q in np.split(active[:windows*4800],windows)]
    assert max(abs(raw))<1 and min(levels)>-80
    d=dict(sha256=sha(file),bytes=file.stat().st_size,frames=len(stamps),seconds=len(stamps)/FPS,video=video.strip(),audio=audio.strip(),
       timebase=clock,stepTicks=clock//FPS,frameTimingErrors=0,fps=FPS,chapters=len(chs),audioSamples=len(raw),
       monoPeak=float(max(abs(raw))),quietest100msDBFS=min(levels),loudest100msDBFS=max(levels),decodedSeconds=time.perf_counter()-before,
       identicalAdjacentChecksums=sum(a[3]==b[3] for a,b in zip(stamps,stamps[1:])),
       method='FFmpeg full H.264 decode with -xerror. Read every frame checksum, PTS and duration. AAC decoded at 48 kHz, mono downmix. 100 ms RMS windows begin 100 ms after first UI cue and finish before the final one-second fade. Adjacent checksum matches include stills.')
    print('MOVIE',len(stamps),'frames',d['seconds'],'seconds',len(chs),'chapters',len(raw),'audio samples',round(d['decodedSeconds'],2),'s decode')
    return d,raw

def board(work,plan,path):
    selected=list(picks(plan));columns=3;rw=512;rh=324
    height=math.ceil(len(selected)/columns)*rh+84
    sheet=Image.new('RGB',(3*rw+20,height),'#141a17');g=ImageDraw.Draw(sheet)
    g.text((22,20),'LAST DRAW     /     PUMP STATION 07       +       PLAYBACK CHECK     /     60 FPS',fill='#eabe80',font_size=23)
    g.line((22,59,rw*3-2,59),fill='#535f51')
    delta=[]
    for j,(frame,key,title) in enumerate(selected):
        decoded=Image.open(work/'decoded'/('check-%03d.png'%j)).convert('RGB')
        original=Image.open(work/(key+'.jpg')).convert('RGB')
        diff=np.array(decoded,dtype='f4')-np.array(original,dtype='f4')
        delta.append(dict(frame=frame,name=key,mae=float(np.abs(diff).mean()),psnr=float(-10*np.log10((diff**2).mean()/255**2))))
        assert delta[-1]['mae']<9,delta[-1]
        x=20+(j%columns)*rw;y=73+(j//columns)*rh
        g.text((x,y),'%05.2f s    %04d    /    %s'%(frame/FPS,frame,title),fill='#dedecd',font_size=17)
        sheet.paste(decoded.resize((496,279),Image.Resampling.LANCZOS),(x,y+27))
    sheet.save(path,quality=95,subsampling=0)
    return delta

def audit(dest,work,short=False):
    file=(work/'pilot.mp4') if short else dest/'walkthrough.mp4'
    out=(work/'review') if short else dest/'checks/movie';out.mkdir(exist_ok=True,parents=True)
    plan=read(work/'plan.json');assert plan['fps']==FPS
    if not short:
        assert 45<=plan['seconds']<=90 and plan['chapters'][0]['frames']==FULL
        assert [ch['look'] for ch in plan['chapters'][:2]]==['armor','blue']
    summary,raw=decode(file,plan,work/'decoded')
    cues=match(raw,work)
    assert len(cues['events'])==len(plan['events'])
    assert all(a['id']==b['id'] and a['frame']==b['frame'] for a,b in zip(cues['events'],plan['events']))
    summary['sync']=dict(events=len(plan['events']),maxMs=cues['allOffsetsMs']['max'],bootMaxMs=cues['bootOffsetsMs']['max'],
          steps=sum(e['id']=='step' for e in cues['events']),minCorrelation=min(e['correlation'] for e in cues['events']))
    assert summary['sync']['bootMaxMs']<=1000/FPS and summary['sync']['maxMs']<=1000/FPS,summary['sync']
    a=read(work/'armor-capture.json')
    assert [e['id'] for e in a['events']]==[e['id'] for e in plan['events'] if e['chapter']==0]
    summary['game']=dict(events=len(a['events']),steps=sum(e['id']=='step' for e in a['events']),
        gestureFrames=[e['frame'] for e in a['inputs'] if e['name']=='pointerup'],fallbackFrames=[e[0] for e in a['story'] if e[6]])
    summary['frameComparisons']=board(work,plan,out/'frames.jpg' if short else dest/'evidence/movie.jpg')
    for f in ['chapters.txt','plan.json','mix.json','render.json','armor-capture.json']+([] if short else ['blue-capture.json']):
        shutil.copyfile(work/f,out/f)
    save(out/'verified-audio.json',cues)
    save(out/'verified-video.json',summary)
    print('Compared',len(summary['frameComparisons']),'frames. Worst MAE',max(r['mae'] for r in summary['frameComparisons']))
    return summary
if __name__=='__main__':
    dest,work=map(Path,sys.argv[1:3])
    if '--extracted' in sys.argv:
        d,_=decode(dest/'walkthrough.mp4',read(dest/'checks/movie/plan.json'),None)
        assert d['sha256']==read(dest/'checks/movie/verified-video.json')['sha256']
        save(work,d)
    else:audit(dest,work,'--short' in sys.argv)
