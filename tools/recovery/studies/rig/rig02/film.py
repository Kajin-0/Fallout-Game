"""Record the local yard, then the offline synchronized viewer. No server.
Movie duration is in exact 60 Hz frames, independent of screenshot speed.
"""
from capture import *
from film_audio import make,match,samples
import imageio_ffmpeg as ff
import numpy as np
from contextlib import contextmanager
def shots(focus):
    def clip(name,title,note,start=0,end=1840,d=4,suit='armor',h=214,z=1.5,speed=1,**kw):
        patch=dict(clip=name,d=d,suit=suit,h=h,zoom=z,speed=speed,soles=False,joints=False,grid=False,t=start)
        patch.update(kw)
        return dict(type='comparison',title=title,note=note,selection=patch,start=start,end=end,frames=math.ceil((end-start)*FPS/(speed*1000)))
    keeper=clip('keeper','The keeper approach','Same hexes, same clock. The original armor is always on the left.',end=2480,d=0,z=1)
    if not focus:return [keeper]
    def worst(id,title,note):
        data=focus[id];n=0 if data['kind']=='start' else 3 if data['side'] else 2
        t=n*320;foot='right' if data['side'] else 'left'
        line=HEAD[data['a']]+' to '+HEAD[data['b']]+'    /    '+foot+' boot'
        return clip(id,title+'    /    '+line,note,max(0,t-260),t+370,data['a'],data['suit'],data['h'],3.5,.125 if id!='toe' else .25,soles=True,to=data['b'])
    return [keeper,
      clip('line','West profile','The right plate, ribbed left shoulder and hoses turn with the body.',d=4,z=2,speed=.5),
      clip('line','Front three-quarter','The walk crosses four southeast hexes at full speed.',d=2,h=148,z=2),
      clip('line','Blue 13    /    Rear three-quarter','Rig 01 and Rig 02 wear the jumpsuit. The original v9 walk is armor only.',d=0,suit='blue',z=2,speed=.5),
      clip('line','Blue 13    /    West profile','The sleeve, trouser and boot share the armor’s walk keys.',d=4,suit='blue',z=1.5),
      clip('left','Left turn    /    East to northeast','The next step carries the body around the loaded left foot.',d=1,z=1.5,speed=.5),
      clip('right','Right turn    /    East to southeast','The same movement, seen in the blue jumpsuit.',d=1,suit='blue',z=1.5,speed=.5),
      clip('reverse','About-face','A reversal still costs one step for each hex traveled.',d=4,suit='armor',z=1.5,speed=.5),
      clip('interrupt','Encounter stop','Detection clears the route. The passing leg comes down before the other foot gathers.',end=880,d=3,suit='blue',z=2,speed=.25),
      clip('old','East to southeast    /    E4 to SE5','At 960 ms, watch the difference between a row change and a continuous turn.',200,1690,d=1,h=148,z=2,speed=.5),
      clip('old','E4 to SE5    /    Right boot','The dashed print stays on the ground. The solid line joins the current heel and toe. v9 marks are estimates.',695,1330,d=1,h=148,z=3.5,speed=.125,soles=True),
      worst('flat','Largest 148 px turn','The readout measures distance from the fixed print. The report measures the whole contact interval.'),
      worst('toe','Largest toe drift','Reducing the actor alone leaves the yard step unchanged. The small rig reaches its limit here.'),
      clip('line','One action    /    Blue 13','The hip, knee and ankle controls follow the same rig beneath both outfits.',d=3,suit='blue',z=2,speed=.5,joints=True),
      clip('keeper','Pump Station 07','Full speed. Six hexes to the keeper, then a return to the relaxed stance.',end=2480,d=0,z=1,suit='blue')]
@contextmanager
def encode(work):
    cmd=[ff.get_ffmpeg_exe(),'-y','-nostdin','-hide_banner','-loglevel','error','-threads','1','-f','image2pipe',
       '-framerate',str(FPS),'-vcodec','mjpeg','-i','pipe:0','-an','-filter_threads','1',
       '-vf','scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p','-c:v','libx264',
       '-threads',os.environ.get('ENCODE_THREADS','2'),'-preset','veryfast','-crf','16','-g','120',
       '-metadata','title=Last Draw · Pump Station 07','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',str(work/'video.mp4')]
    with subprocess.Popen(cmd,stdin=subprocess.PIPE) as encoder:
        try:yield encoder.stdin.write
        finally:
            encoder.stdin.close()
            rc=encoder.wait(timeout=60)
            if rc:raise RuntimeError('Encoder returned '+str(rc))
def add(plan,item,events):
    item['first']=plan['frames'];plan['chapters'].append(item)
    for e in events:
        frame=e['frame']+item['first'];assert item['first']<=frame<item['first']+item['frames']
        plan['events'].append(dict(e,frame=frame,time=frame/FPS,chapter=len(plan['chapters'])-1))
    plan['frames']+=item['frames'];plan['seconds']=plan['frames']/FPS
def sequence(browser,file,work,plan,emit,short):
    with page(browser,file,ready='window.walkLab?.available()',timeout=100000) as pg:
        session=pg.context.new_cdp_session(pg)
        focus=None if short else pg.evaluate('reference.focus')
        for i,item in enumerate(shots(focus)):
            patch=item['selection'];start=item['start'];speed=patch['speed']
            first=pg.evaluate('p=>walkLab.cut(...p)',[patch,item['title'],item['note']])
            assert first['duration']>=item['end'] and not first['busy'],first['duration']
            assert pg.evaluate('document.querySelector("#filmNote").getBoundingClientRect().bottom<=innerHeight-12')
            events=[];thumb=item['frames']//2
            for k in range(len(first['cells'])):
                t=k*320+160;f=math.ceil((t-start)*FPS/(1000*speed)-1e-9)
                if 0<=f<item['frames']:events.append(dict(frame=f,id='step',action='R' if k%2==0 else 'L',phaseOnRoute=t))
            tic=time.perf_counter()
            for j in range(item['frames']):
                t=start+j*1000*speed/FPS
                state=pg.evaluate('t=>{const a=walkLab.seek(t);return a.selection.map(r=>r.id)}',t)
                assert state[0].startswith('v9/') and all(z.startswith(patch['suit']+'/') for z in state[1:])
                data=base64.b64decode(session.send('Page.captureScreenshot',PARAMS)['data'])
                emit(data)
                if j==thumb:
                    item['shownAtMidpoint']=state
                    (work/('comparison-%02d.jpg'%i)).write_bytes(data)
            add(plan,item,events)
            print('Sequence',i,item['title'],item['frames'],round(time.perf_counter()-tic,2),flush=True)
        plan['comparisonStats']=pg.evaluate('walkLab.snapshot().stats')
        assert not plan['comparisonStats']['misses'] and not plan['comparisonStats']['failed']
        save(work/'plan.json',plan)
        make(pg,plan,work)
def mux(work,file):
    plan=read(work/'plan.json')
    meta=[';FFMETADATA1']
    for ch in plan['chapters']:
        title=' '.join(ch['title'].split())
        meta.extend(['[CHAPTER]',f'TIMEBASE=1/{FPS}',f"START={ch['first']}",f"END={ch['first']+ch['frames']}",f'title={title}'])
    (work/'chapters.txt').write_text('\n'.join(meta)+'\n')
    pcm=np.memmap(work/'mix.f32',mode='r',dtype='<f4')
    gain=min(1.,.89/float(np.max(abs(pcm))))
    cmd=[ff.get_ffmpeg_exe(),'-y','-nostdin','-v','error','-i',str(work/'video.mp4'),'-f','f32le','-ar','48000','-ac','2','-i',str(work/'mix.f32'),
       '-f','ffmetadata','-i',str(work/'chapters.txt'),'-map','0:v:0','-map','1:a:0','-map_chapters','2',
       '-t','%.9f'%plan['seconds'],'-c:v','copy','-af','volume=%.7f'%gain,'-c:a','aac','-b:a','224k','-movflags','+faststart',
       '-metadata','title=Last Draw · Pump Station 07  |  Rig 02','-metadata','comment=Local yard and synchronized comparison. 60 fps. Original project soundtrack and cues.',str(file)]
    subprocess.run(cmd,timeout=180,check=True)
def record(dest,work,short=False):
    t0=time.perf_counter();work.mkdir(exist_ok=True,parents=True)
    plan=dict(fps=FPS,seconds=0,chapters=[],frames=0,events=[])
    with chromium() as b,encode(work) as emit:
        for look,frame in ([('armor',268)] if short else [('armor',FULL),('blue',265)]):
            log=capture(b,dest/'playable.html',work,look,emit,total=frame)
            add(plan,dict(type='game',look=look,frames=frame,title='Pump Station 07    /    '+('T-51b' if look=='armor' else 'Blue 13')),log['events'])
        sequence(b,dest/'comparison.html',work,plan,emit,short)
    file=work/'pilot.mp4' if short else dest/'walkthrough.mp4'
    mux(work,file)
    print('CAPTURED',plan['frames'],plan['seconds'],file.stat().st_size,'elapsed',round(time.perf_counter()-t0,2))
    save(work/'render.json',dict(elapsedSeconds=time.perf_counter()-t0,byteCount=file.stat().st_size))
    data=match(samples(file),work)
    save(work/'verified-audio.json',data)
    return plan
if __name__=='__main__':record(Path(sys.argv[1]),Path(sys.argv[2]),'--short' in sys.argv)
