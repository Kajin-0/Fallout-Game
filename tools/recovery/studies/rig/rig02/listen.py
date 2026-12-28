"""Analyse real offline Chrome bus recordings against game events."""
from common import *
import imageio_ffmpeg as ff
import numpy as np
def samples(p):
    b=subprocess.check_output([ff.get_ffmpeg_exe(),'-nostdin','-v','error','-threads','1','-i',str(p),'-ac','1','-ar','48000','-f','f32le','-'],timeout=30)
    return np.frombuffer(b,'<f4')
def db(x):return round(float(20*np.log10(max(1e-7,np.sqrt(np.mean(x*x))))),2)
def stats(v):return dict(zip(('p50','p95','max'),map(float,np.percentile(v,[50,95,100]))))
def analysis(out,name):
    d=out/'checks';trace=read(d/(name+'.json'))
    mix=samples(d/(name+'-mix.webm'));wet=samples(d/(name+'-out.webm'))
    events=[]
    for e in trace['sounds']:
        t=e['sample']-trace['start']['sample']
        start=max(0,round((t-.005)*48000));end=start+round(48000*.118)
        entry=dict(id=e['id'],mapped=e.get('mapped'),action=e['action'],audioSeconds=t,
            dryDB=db(mix[start:end]),speakerDB=db(wet[start:end]))
        if e['id']=='step':
            entry['lagSimMs']=(e['phase']-(.25 if e['action']=='R' else .75))*640
        events.append(entry)
    steps=[e for e in events if e['id']=='step']
    frames=trace['frames']
    delta=[b[0]-a[0] for a,b in zip(frames,frames[1:]) if a[6] and b[6] and not a[9]]
    res=dict(events=events,footfalls=len(steps),stepDryDB=stats([e['dryDB'] for e in steps]),
        simLagMs=stats([e['lagSimMs'] for e in steps]),movingFrameIntervalMs=stats(delta),
        loadSeconds=trace['loadSeconds'],peakMono=float(np.abs(wet).max()),duration=len(wet)/48000,
        method='MediaRecorder, independent stereo Opus taps on Soundscape.mix and Soundscape.out, mono decoded at 48 kHz. RMS in first 118 ms. Codec and callback latency make window levels approximate.',
        trackReady=trace['story']['neutral']['music'])
    save(d/(name+'-audio.json'),res)
    print({k:v for k,v in res.items() if k not in ('events','method')})
    print([(e['mapped'],e['dryDB'],e['speakerDB']) for e in events])
    return res
if __name__=='__main__':analysis(Path(sys.argv[1]),sys.argv[2])
