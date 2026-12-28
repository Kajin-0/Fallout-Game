"""Reopen all delivered files. Decode the movie in full and extract review frames."""
import hashlib,json,os,sys,subprocess,re,math
from pathlib import Path
import imageio_ffmpeg
from PIL import Image
import numpy as np
from project import HEAD,hashfile
from score import read,save
def verify(out):
    manifest=read(out/'atlases/manifest.json')
    assert len(manifest['atlas'])==12 and len(manifest['placements'])==108
    unique=set()
    for img in manifest['atlas']:
        f=out/'atlases'/img['file']
        assert hashfile(f)==img['sha256']
        sheet=Image.open(f).convert('RGBA');assert sheet.size==(2880,272)
        assert sheet.getextrema()[3]==(0,255)
        entries=[p for p in manifest['placements'] if p['image']==img['file']]
        assert [e['pose'] for e in entries]==list(range(9))
        assert sum(e['durationMs'] or 0 for e in entries)==640
        assert [e['eventIDs'][0] for e in entries if e['eventIDs']]==['stepAlt','step']
        for p in entries:
            x,y,w,h=p['rect'];box=sheet.crop((x,y,x+w,y+h)).getbbox()
            unique.add(hashlib.sha256(sheet.crop((x,y,x+w,y+h)).tobytes()).digest())
            assert list(box)==p['alphaBounds'] and x==p['pose']*320
            assert p['pivot']==[160,261] and box[0]>0 and box[1]>0 and box[2]<320 and box[3]<272
    assert len(unique)==108
    scene=read(out/'checks/propagation.json')
    assert scene['sourceSha256']==hashfile(out/'character.blend')
    assert all(v['revertedPixelDifference']==0 and v['changedPixels']>150 for v in scene['collections'].values())
    sched=read(out/'checks/movie.json');film=out/'walkthrough.mp4'
    ff=imageio_ffmpeg.get_ffmpeg_exe()
    proc=subprocess.run([ff,'-nostdin','-hide_banner','-threads','2','-i',str(film),'-filter_threads','1','-map','0:v:0','-map','0:a:0','-xerror','-f','null','-'],stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True,check=True,timeout=100)
    raw=proc.stderr
    (out/'checks'/'decode.txt').write_text(raw)
    assert '1600x900' in raw and '60 fps' in raw and 'h264' in raw and 'aac' in raw
    count=int(re.findall(r'frame=\s*(\d+)',raw)[-1])
    assert count==sched['frames'],(count,sched['frames'])
    frames=[q['start']+min(24,q['frames']//2) for q in sched['chapters']]
    montage=out/'evidence'/'movie-strip.jpg'
    select='+'.join('eq(n\\,%d)'%f for f in frames)
    vf=f'select={select},scale=480:270,tile=3x5'
    subprocess.run([ff,'-nostdin','-v','error','-y','-threads','2','-i',str(film),'-filter_threads','1','-vf',vf,'-frames:v','1','-q:v','2',str(montage)],timeout=90,check=True)
    assert np.asarray(Image.open(montage)).std()>20
    meta=dict(codec='H.264',audio='AAC',fps=60,width=1600,height=900,decodedFrames=count,durationSeconds=count/60,
        footageBytes=film.stat().st_size,footfallCount=len(sched['events']),allFramesDecoded=True)
    # Check that each scheduled footfall survives the mix and AAC encode.
    cmd=[ff,'-v','error','-nostdin','-threads','2','-i',str(film),'-filter_threads','1']
    audio=np.frombuffer(subprocess.check_output([*cmd,'-vn','-f','f32le','-ac','1','-ar','48000','-'],timeout=20),'<f4')
    boots=np.frombuffer(subprocess.check_output(['node',str(Path(__file__).with_name('boots.cjs')),str(out/'checks/movie.json'),'-'],timeout=20),'<f4')
    assert abs(len(audio)-len(boots))<2048
    correlations=[]
    for event in sched['events']:
        k=round(event['time']*48000)
        correlations.append(float(np.corrcoef(boots[k:k+8000],audio[k:k+8000])[0,1]))
    assert np.isfinite(correlations).all() and min(correlations)>.5
    meta.update(uniqueTiles=len(unique),footfallCheck='Pearson correlation of each 8000-sample window in mono decoded AAC with v9 cue-only mix at 48 kHz',
                minCorrelation=min(correlations),meanCorrelation=float(np.mean(correlations)),peakMono=float(np.max(np.abs(audio))))
    frames=[37,42,47,52,57,58,63,68,73,76,77,95]
    select='+'.join('eq(n\\,%d)'%n for n in frames)
    subprocess.run([*cmd,'-vf',f'select={select},crop=382:440:804:222,scale=313:360,tile=4x3','-frames:v','1','-y',str(out/'evidence/movie-turn.png')],check=True,timeout=20)
    save(out/'checks'/'verified.json',meta)
    print(meta)
if __name__=='__main__':verify(Path(sys.argv[1]))
