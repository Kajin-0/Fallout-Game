"""Offline Web Audio mix using the bundled project code, with measured offsets."""
from common import *
import base64, numpy as np
from scipy.signal import correlate
from listen import db,stats,samples
def make(pg,plan,work):
    raw=pg.evaluate((HERE/'film_sound.js').read_text(),plan)
    assert raw['score'] and raw['sr']==48000
    assert raw['frames']==round(plan['seconds']*48000)
    with (work/'mix.f32').open('wb') as f:
        for t in range(0,raw['frames'],48000*4):
            f.write(base64.b64decode(pg.evaluate('t=>movieAudio(t,4*48000)',t)))
    for label,data in raw.pop('refs').items():(work/('tone-'+label+'.f32')).write_bytes(base64.b64decode(data))
    save(work/'mix.json',raw)
    pcm=np.memmap(work/'mix.f32',dtype='<f4',mode='r')
    assert len(pcm)==2*raw['frames']
    peak=float(np.abs(pcm).max())
    print(len(raw['report']),'events of',len(plan['events']),'peak',peak,flush=True)
    return raw
def match(decoded,work):
    mix=read(work/'mix.json');sr=mix['sr'];rows=[]
    for row in mix['report']:
        raw=np.fromfile(work/('tone-'+str(row['source'])+'.f32'),dtype='<f4')
        t=row['scheduled']
        ratio=row['speed']*row['sourceRate']/sr
        x=np.arange(0,min(len(raw)-1,int(sr*.15*ratio)),ratio)
        a=np.interp(x,np.arange(len(raw)),raw);n=len(a)
        i=round(t*sr);base=max(0,i-2400)
        b=decoded[base:i+2400+n].astype(float)
        if len(b)<n:raise ValueError('End of recording at '+str(row))
        corr=correlate(b,a,mode='valid',method='fft')
        j=int(np.argmax(corr))
        strength=float(corr[j]/(np.linalg.norm(b[j:j+n])*np.linalg.norm(a)+1e-10))
        rows.append(dict(row,detected=(j+base)/sr,offsetMs=round((j+base-i)/sr*1000,5),correlation=round(strength,5)))
    for tag in ('step','all'):
        pick=[e for e in rows if e['id']==tag or tag=='all']
        print(tag,len(pick),'offset',np.round(np.percentile([abs(e['offsetMs']) for e in pick],[50,95,100]),4),'min correlation',min(e['correlation'] for e in pick))
    return dict(samples=len(decoded),seconds=len(decoded)/sr,events=rows,
       bootOffsetsMs=stats([abs(e['offsetMs']) for e in rows if e['id']=='step']),
       allOffsetsMs=stats([abs(e['offsetMs']) for e in rows]),method='Cross-correlate the first 150 ms of each Soundscape buffer at its scheduled playback rate against the decoded mono mix within 50 ms. Positive offsets are late. Negative offsets are early. Report ambiguity where confidence is low.')
if __name__=='__main__':
    file=ROOT/'release/Last_Draw_v9.html'
    work=Path(sys.argv[1]);work.mkdir(exist_ok=True)
    tr=read(Path(sys.argv[2])/'checks/v9.json')
    events=[dict(frame=round(e['at']*.06),time=round(e['at']*.06)/60,id=e['id'],action=e.get('action')) for e in tr['sounds']]
    plan=dict(events=events,fps=60,seconds=math.ceil(events[-1]['time'])+1)
    with chromium() as b,page(b,file) as pg:make(pg,plan,work)
    data=match(np.fromfile(work/'mix.f32',dtype='<f4').reshape(-1,2).mean(axis=1),work)
    save(work/'match.json',data)
