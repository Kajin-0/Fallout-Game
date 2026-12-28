"""Re-decode all presentation timestamps, chapter pictures, audio and strikes."""
from base03 import *
from film03 import DURATION,TIMES,FPS,ff
from film_audio import match,samples
from listen import analysis
import subprocess,re
def verify(out,work):
    target=out/'walkthrough.mp4';stats=work/'verify.log'
    plan=read(out/'checks/film-plan.json')
    assert len(plan['events'])==48 and plan['fps']==FPS
    checkpoints=sorted(int(f.stem) for f in (work/'verify').glob('*.png'))
    sel='+'.join('eq(n\\,'+str(i)+')' for i in checkpoints)
    cmd=[ff.get_ffmpeg_exe(),'-nostdin','-v','info','-xerror','-filter_threads','1','-threads','2','-i',str(target),
          '-map','0:v','-vf','showinfo,select='+sel+',scale=in_color_matrix=bt709:out_range=full,format=rgb24','-fps_mode','passthrough',
          '-threads','1','-f','rawvideo','-']
    grid=Image.new('RGB',(4*400,math.ceil(len(checkpoints)/4)*252),'#192020');pictures={}
    with open(stats,'wb') as log,subprocess.Popen(cmd,stdout=subprocess.PIPE,stderr=log) as p:
        for i,n in enumerate(checkpoints):
            raw=p.stdout.read(1600*900*3)
            assert len(raw)==1600*900*3,(n,len(raw))
            im=Image.frombytes('RGB',(1600,900),raw)
            a=np.asarray(im,dtype=np.int16)
            b=np.asarray(Image.open(work/'verify'/f'{n}.png'),dtype=np.int16)
            err=float(np.mean(abs(a-b)))
            assert err<10,(n,err)
            pictures[n]=dict(seconds=n/FPS,rgbMAE=err)
            x=i%4*400;y=i//4*252;label(grid,x+8,y+2,'%.2f s   /   frame %d'%(n/FPS,n),16)
            grid.paste(im.resize((400,225),Image.Resampling.LANCZOS),(x,y+26))
        assert p.stdout.read(8)==b'' and p.wait()==0
    report=stats.read_text()
    pts=[(int(n),int(p),float(t)) for n,p,t in re.findall(r'\bn:\s*(\d+)\s+pts:\s*(-?\d+)\s+pts_time:([-+.\d]+)',report)]
    assert len(pts)==DURATION,len(pts)
    assert all(n==i and abs(t-n*.02)<1e-6 for i,(n,p,t) in enumerate(pts))
    assert '1600x900' in report and '50 fps' in report and '48000 Hz, stereo' in report
    assert len(set(np.diff([p for n,p,t in pts])))==1
    grid.save(out/'evidence/decoded-film.jpg',quality=95,subsampling=0)
    audio=match(samples(target),work)
    assert abs(audio['seconds']-DURATION/FPS)<.023
    assert len(audio['events'])==len(plan['events'])
    shots=read(out/'checks/shoot.json');loops=read(out/'checks/loop-capture.json')
    holds=0
    for begin,count in [(20,24),(264,8),(366,4)]:
        for j in range(count):
            block=shots['story'][begin+j*4:begin+j*4+4];holds+=1
            assert len(set(r[5] for r in block))==1 and all(r[4] and r[5].endswith('/'+str(j%8+1)) for r in block)
    for i,v in enumerate(loops):
        assert v['pose']==1+(i%32)//4 and v['dir']==HEAD[i//32]
    for e in plan['events']:
        if e['id']!='step':continue
        t=e['frame']
        phase=int(shots['story'][t][5].split('/')[-1]) if t<520 else (t-520)%32//4+1
        assert phase==(3 if e['action']=='R' else 7),(t,phase)
    analysis(out,'live')
    m=dict(file=target.name,bytes=target.stat().st_size,sha256=sha(target),frames=len(pts),fps=FPS,
         dimensions=[1600,900],duration=DURATION/FPS,first=pts[0][2],last=pts[-1][2],checks=pictures,
         gameplayHolds=holds,loopHolds=96,secondsPerFrame=.02,chapters=plan['chapters'],
         codec='H.264 progressive 4:2:0 BT.709 + AAC stereo 48 kHz',audio=audio)
    save(out/'checks/movie.json',m)
    print('Verified',m['duration'],m['frames'],m['bytes'],max(r['rgbMAE'] for r in pictures.values()))
if __name__=='__main__':verify(*map(Path,sys.argv[1:3]))
