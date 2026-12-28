"""Measure boot and panel sound arrival and audibility in the real file demo.
The original project clip is the reference, before Opus and mix coloration.
"""
from listen import *
from scipy.signal import correlate, butter, sosfilt
import re

MID=butter(4,[700,4000],btype='bandpass',fs=48000,output='sos')
def transient(w):
    y=sosfilt(MID,w[:round(.055*48000)])
    return db(y)

def locate(clip,speed,expected,pcm):
    # The head of each clip contains the attack and first layers. Stop before
    # the concrete reflection at +132 ms when measuring player audibility.
    sr=48000;step=speed/sr
    x=np.arange(0,min(len(clip)-1,round(.118*speed)),step)
    wave=np.interp(x,np.arange(len(clip)),clip)
    n=len(wave);i=round(expected*sr)
    begin=max(0,i-4800);end=min(len(pcm),i+n+4800)
    section=pcm[begin:end].astype(float)
    if len(section)<n:return None
    corr=correlate(section,wave,mode='valid',method='fft')
    pos=int(np.argmax(corr))
    raw=section[pos:pos+n];peak=corr[pos]
    strength=float(peak/(np.linalg.norm(raw)*np.linalg.norm(wave)+1e-10))
    fit=wave*(peak/(wave@wave+1e-10));residual=raw-fit
    return dict(delayMs=round(1000*(begin+pos-i)/sr,4),correlation=round(strength,5),
       levelDBFS=db(raw),matchedDBFS=db(fit),otherDBFS=db(residual),directOverResidualDB=round(db(fit)-db(residual),2),
       midAttackOverResidualDB=round(transient(fit)-transient(residual),2))

def panel(data,rows):
    # Pointer release activates the inventory and End Turn controls. Combat
    # entry and the ready signal happen inside the game's animation frame.
    presses=[r for r in data['inputs'] if r['type']=='pointerup']
    controls=[r for r in rows if r['cue'] in ('ui','engage','turn','ready')]
    assert [r['cue'] for r in controls]==['ui','ui','engage','turn','ready']
    events=[]
    for hit,event,target in zip(controls,['inventory','close','detection','endTurn','newTurn'],['pack','inv-done',None,'next',None]):
        dry,out=hit['mix'],hit['out']
        assert dry is not None and out is not None and dry['correlation']>.35,hit
        at=hit['at']
        frame=next(z for z in data['frames'] if z[0]>=at)
        if target:
            press=next(r for r in presses if target in r['target'])
            latency=round(at-press['at'],4)
        else:latency=None
        assert frame[9]==(event=='inventory'),(hit,frame)
        assert frame[8] in {'inventory':['free'],'close':['free'],'detection':['player'],'endTurn':['enemy'],'newTurn':['player']}[event]
        events.append(dict(event=event,voice=hit['cue'],pointerToCueMs=latency,
            cueToFirstObservedFrameMs=round(frame[0]-at,4),phase=frame[8],AP=frame[7],
            dryMatch=dry['correlation'],speakerMatch=out['correlation'],recordingDelayMs=out['delayMs'],
            fullBandDB=out['directOverResidualDB'],midAttackDB=out['midAttackOverResidualDB']))
    return events

def audit(dest,tag):
    folder=dest/'checks'
    data=read(folder/(tag+'.json'));templates=np.load(folder/(tag+'-templates.npz'))
    tracks={k:samples(folder/(tag+'-'+k+'.webm')) for k in ('mix','out')}
    rows=[];steps=[]
    for e in data['sounds']:
        rec=dict(cue=e['id'],action=e['action'],mapped=e.get('mapped'),at=e['at'])
        rows.append(rec)
        if 'source' not in e:continue
        s=e['source'];event=s['at']-data['start']['sample']
        for k,pcm in tracks.items():
            rec[k]=locate(templates[s['id']],s['sampleRate']*s['pitch'],event,pcm)
        if e['id']=='step':
            expect='stepAlt' if e['action']=='R' else 'step'
            assert s['id']==expect and e['mapped']==expect
            frame=next(q for q in data['frames'] if q[0]>=e['at'])
            rec.update(selected=frame[-1],visibleAtMs=round(frame[0]-e['at'],3),
              simulationLagMs=round((e['phase']-(.25 if e['action']=='R' else .75))*640,4))
            if frame[-1] and not frame[-1].startswith('v9/'):
                info=re.search(r'/[swr][0-9]{5}([01])@(\d+)',frame[-1])
                assert info,frame
                rec['newHeel']='L' if info.group(1)=='1' else 'R'
                rec['plateLagMs']=int(info.group(2))-160
                assert e['action']==rec['newHeel'],rec
            steps.append(rec)
    assert ''.join(e['action'] for e in steps)=='RLRLRLRLR'
    assert len({e['at'] for e in steps})==len(steps)
    summary={}
    for k in ['mix','out']:
        hits=[e[k] for e in steps]
        assert all(hits) and min(e['correlation'] for e in hits)>.3,hits
        a=np.array([e['delayMs'] for e in hits])
        summary[k]=dict(offsetMs=stats(list(a)),minCorrelation=min(e['correlation'] for e in hits),
             maxAbsoluteMs=float(abs(a).max()),maxDeviationFromMedianMs=float(abs(a-np.median(a)).max()),
             directOverResidualDB=stats([e['directOverResidualDB'] for e in hits]),
             quietestDirectDBFS=min(e['matchedDBFS'] for e in hits))
    summary.update(steps=len(steps),events=len(rows),sampled=sum(1 for e in rows if 'mix' in e),simulationLagMs=stats([e['simulationLagMs'] for e in steps]),
       declaredSource='Actual built-in project Soundscape clips at the playback pitch observed by Chromium. No custom effect assignments.',
       method='Real-time Opus capture of effects and speaker buses. Match the leading 118 ms within ±100 ms of the event audio clock. Positive offsets mean late on the recording. The measured offset includes each MediaRecorder’s fixed start and codec latency. Direct-over-residual is the energy of the least-squares matched source relative to everything else in that window, including other cues and codec error. It is a masking proxy. Synth voices without a cached clip are checked by event and level in the separate audio log.',
       signals=rows)
    summary['panel']=panel(data,rows)
    summary['panelMethod']='Five panel cues in order, including the first observed state after each event. Measure pointer release to cue when caused by a button. For bright mechanical transients also compare the direct onset with the residual over the first 55 ms between 700 Hz and 4 kHz using the same full-band fit. These measurements test masking. They do not predict perceived loudness.'
    if steps[0].get('plateLagMs') is not None:summary['plateLagMs']=stats([e['plateLagMs'] for e in steps])
    save(folder/(tag+'-alignment.json'),summary)
    print(tag,len(steps),'steps, delay, min r, matched / residual',summary['out'])
    return summary
if __name__=='__main__':
    for tag in sys.argv[2:]:audit(Path(sys.argv[1]),tag)
