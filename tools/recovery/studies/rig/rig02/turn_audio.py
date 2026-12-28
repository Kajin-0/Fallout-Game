"""Does the end-of-turn ratchet read against the original score?

Use exactly the same project events, music start, noise seed and timing on
both sides. Control with real v9 release code, then read the packaged yard.
"""
from common import *
from film_audio import make
from mixcheck import locate
from listen import db
import numpy as np
import wave
def sample(pg,work,plan):
    work.mkdir(exist_ok=True,parents=True)
    raw=make(pg,plan,work)
    assert len(raw['report'])==len(plan['events'])
    audio=np.fromfile(work/'mix.f32',dtype='<f4').reshape(-1,2)
    pcm=audio.mean(axis=1)
    rows=[]
    for event in raw['report']:
        if event['id'] not in ['turn','ready','ui','step','engage']:continue
        src=np.fromfile(work/('tone-'+str(event['source'])+'.f32'),dtype='<f4')
        obs=locate(src,event['sourceRate']*event['speed'],event['scheduled'],pcm)
        rows.append(dict(id=event['id'],frame=event['frame'],**obs))
    return dict(peak=float(np.max(np.abs(audio))),rows=rows),audio
def test(dest,work):
    c=dest/'checks'
    source=read(HERE/'turn-timing.json')
    plan=source['plan'];events=plan['events']
    if (dest/source['control']).exists():
        assert sha(dest/source['control'])==source['sha256']
        marks=read(dest/source['control'])['sounds']
        assert events==[dict(frame=round(e['at']*.06),time=round(e['at']*.06)/60,id=e['id'],action=e.get('action')) for e in marks]
    result=dict(method='Replay the real v9 route cue times rounded to 60 Hz. Both stereo passes use the same embedded soundtrack and project Soundscape in Chromium OfflineAudioContext at 48 kHz, including wind, room delay and original pitches with seed 161207. Only the two built-in ratchets change. The WAV contains the end of the same turn twice, first original, then sandbox, at a shared gain with a half-second gap. Independent live Opus captures are reported separately.',plan=plan,dbChange=20*math.log10(1.5))
    waves=[]
    with chromium() as b:
        for tag,game in [('v9',ROOT/'release/Last_Draw_v9.html'),('sandbox',dest/'playable.html')]:
            with page(b,game,timeout=90000) as pg:
                result[tag],signal=sample(pg,work/tag,plan)
                waves.append(signal)
                print(tag,[(q['id'],q['matchedDBFS'],q['directOverResidualDB'],q['midAttackOverResidualDB']) for q in result[tag]['rows'] if q['id'] in ['ready','turn']])
    # Keep the same musical bed and earlier gameplay to sample accuracy.
    start=next(e['frame'] for e in events if e['id']=='turn')*800
    result['earlierMaxDelta']=float(abs(waves[0][:start]-waves[1][:start]).max())
    assert result['earlierMaxDelta']<1e-6 and result['sandbox']['peak']<1
    diffs={}
    for a,b in zip(result['v9']['rows'],result['sandbox']['rows']):
        assert (a['id'],a['frame'])==(b['id'],b['frame'])
        key=a['id']
        delta=b['matchedDBFS']-a['matchedDBFS']
        if key in ('ready','turn'):
            assert 2.7<delta<4.4 and b['matchedDBFS']<-26
            diffs[key]=dict(directDB=delta,attackDB=b['midAttackOverResidualDB']-a['midAttackOverResidualDB'])
        else:assert abs(delta)<.01
    result['gains']=diffs
    assert set(diffs)=={'ready','turn'}
    parts=[w[start-24000:] for w in waves]
    for part in parts:
        part[:480]*=np.linspace(0,1,480)[:,None]
        part[-480:]*=np.linspace(1,0,480)[:,None]
    seq=np.concatenate([parts[0],np.zeros((24000,2)),parts[1]])
    with wave.open(str(dest/'evidence/turn-audio.wav'),'wb') as f:
        f.setparams((2,2,48000,0,'NONE','NONE'))
        f.writeframes(np.round(seq*32767).astype('<i2').tobytes())
    result['sandboxStartSecond']=(len(parts[0])+24000)/48000
    save(c/'turn-audio.json',result)
if __name__=='__main__':test(Path(sys.argv[1]),Path(sys.argv[2]))
