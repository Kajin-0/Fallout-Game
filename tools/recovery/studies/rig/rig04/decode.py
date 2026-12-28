"""Independent MP4 sample table and full video decode. Compare a color probe
of every decoded frame with its expected composition before compression."""
from pathlib import Path
import subprocess,os,re,struct,sys,hashlib
import numpy as np
from PIL import Image,ImageDraw
from evidence import read,save,sha,R,BEARINGS
from panels import font
from review_film import timeline,SIZE,Edit
def boxes(blob,start=0):
    i=start
    while i<len(blob):
        n,code=struct.unpack_from('>I4s',blob,i)
        assert n>=8 and i+n<=len(blob)
        yield code.decode('latin1'),blob[i+8:i+n]
        i+=n
def get(data,path):
    for field in path.split('/'):
        data=next(v for k,v in boxes(data) if k==field)
    return data
def sample_table(file):
    data=memoryview(file.read_bytes());top=[b for b,p in boxes(data)]
    assert top.index('moov')<top.index('mdat')
    moov=get(data,'moov')
    streams=[get(p,'mdia/hdlr')[8:12].tobytes().decode() for b,p in boxes(moov) if b=='trak']
    assert streams==['vide']
    mdia=get(moov,'trak/mdia')
    header=get(mdia,'mdhd')
    assert header[0]==0
    hz,total=struct.unpack_from('>II',header,12)
    table=get(mdia,'minf/stbl')
    stts=get(table,'stts')
    assert struct.unpack_from('>I',stts,4)[0]==1
    count,delta=struct.unpack_from('>II',stts,8)
    assert count*delta==total and hz==50*delta
    assert struct.unpack_from('>I',get(table,'stsz'),8)[0]==count
    kind,v=next(boxes(get(table,'stsd'),8))
    dims=struct.unpack_from('>HH',v,24)
    assert kind=='avc1' and dims==SIZE
    key=get(table,'stss')
    sync=[x[0]-1 for x in struct.iter_unpack('>I',key[8:])]
    return dict(streams=streams,codec=kind,size=dims,count=count,ticksPerSecond=hz,deltaTicks=delta,
        fps=hz/delta,seconds=total/hz,framesWithRandomAccess=sync,fastStart=top)
def order(ledger):
    """Second expression of exposure timing, in milliseconds."""
    assert ledger['frames']==len(ledger['sequence'])
    assert ledger['chapters']==timeline()
    for chapter in ledger['chapters']:
        k=chapter['id']
        for f in range(chapter['first'],chapter['exclusiveEnd']):
            tick=f-chapter['first'];t=tick*20
            name=ledger['sequence'][f];entry=ledger['compositions'][name];src=entry['sources']
            assert name.split('.')[0]==k
            if k in ('front','helmet','fan','backs'):
                assert src==[['hero',v] for v in (['SE','NW'] if k=='backs' else ['NW'] if k=='fan' else ['SE'])]
            elif k=='turn':assert src==[['turn',tick,30+tick]]
            elif k in ('eastward','westward'):
                lanes=BEARINGS[:3] if k=='eastward' else BEARINGS[3:]
                assert src==[['walk',d,(t%640)//40] for d in lanes]
            elif k=='native':
                assert src==[['native',d,(t%640)//step*(step//40)] for step in (80,40) for d in BEARINGS]
            elif k in ('slowSE','slowE','paired'):
                phase=t%640 if k=='paired' else (t//4+320)%640
                assert src==[['walk','E' if k=='slowE' else 'SE',phase//step*(step//40)] for step in (80,40)]
            elif k=='passage':
                tick=max(0,min(168,tick-30));exp=tick//2
                plate=['walk','E',(exp-16)%16] if 16<=exp<=68 else ['travel','E',exp]
                assert src[0]==plate and src[1][1]==tick
                if 24<=tick<=136:
                    assert abs(src[1][2]-84*202/(104*148)*(tick-18)/16.)<.00001
            elif k.startswith(('compare','read')):
                d=k[-2:];x=((t//80 if k.startswith('compare') else 0)+(2 if d=='SE' else 0))%8
                key=d+str(x+1)
                assert src==[['strip',key],['previous',key],['walk',d,2*x]]
            else:raise ValueError(k)
def command(src):
    return [os.environ.get('FF','ffmpeg'),'-hide_banner','-nostdin','-nostats','-xerror','-v','info','-threads',os.environ.get('VIDEO_THREADS','3'),
      '-filter_threads','1','-i',str(src),'-map','0:v:0','-an','-vf','showinfo,scale=in_color_matrix=bt709:in_range=tv:out_range=pc,format=rgb24',
      '-fps_mode','passthrough','-threads','1','-f','rawvideo','pipe:1']
def frames(log,expected):
    lines=log.read_text(errors='replace')
    match=re.search(r'config in time_base:\s*(\d+)/(\d+)',lines)
    assert match
    num,den=map(int,match.groups())
    pat=r'\bn:\s*(\d+)\s+pts:\s*(-?\d+).*?\bfmt:(\w+).*?\bs:(\d+x\d+)\s+i:(\w)'
    parsed=re.findall(pat,lines)
    assert len(parsed)==expected,(len(parsed),expected)
    for k,(n,pts,fmt,dims,interlace) in enumerate(parsed):
        assert int(n)==k and int(pts)*num*50==k*den,(n,k,pts)
        assert fmt=='yuv420p' and dims=='1920x1080' and interlace=='P'
    return dict(decoded=len(parsed),firstPTS=int(parsed[0][1]),lastPTS=int(parsed[-1][1]),timeBase=[num,den],frameMs=20,
         format='yuv420p',progressive=True,ptsInOrder=True)
def sample(pic):return np.asarray(pic.resize((160,90),Image.Resampling.BOX))
def adjacent(refs,indices,n,actual):
    # A frame is most easily misordered against a neighboring instant.
    # Compare only pixels that distinguish those instants.
    target=refs[indices[n]].astype('i2')
    for k in (n-1,n+1):
        if not 0<=k<len(indices) or indices[k]==indices[n]:continue
        other=refs[indices[k]].astype('i2')
        region=np.max(abs(target-other),axis=2)>4
        if not region.any():yield k,None;continue
        diff1=np.mean(abs(actual-target)[region]);diff2=np.mean(abs(actual-other)[region])
        yield k,float(diff2-diff1)
def validate(work,where):
    ck=where/'checks';src=where/'T51b_Rig04_Review.mp4'
    edit=read(ck/'edit.json')
    assert sha(src)==edit['sha256']
    info=sample_table(src)
    assert info['count']==edit['frames'] and edit['duration']==info['seconds']
    order(edit)
    print('SAMPLE TABLE',info,flush=True)
    proofs=work/'decoded';proofs.mkdir(exist_ok=True)
    archive=np.load(work/'probes.npz');refs=archive['samples'];indices=archive['order']
    assert len(indices)==edit['frames']
    dst=proofs/'ffmpeg.txt';errors=[];minimum=[];weak=[]
    details=[];production=None;cache={}
    def full_resolution(index):
        # Near rest, a small change of weight can be lost in a box average.
        # Recompose the original pixels and verify their exact pre-encode hash.
        nonlocal production
        label=edit['sequence'][index]
        if label not in cache:
            if production is None:production=Edit(work)
            name,k=label.split('.')
            pic,_=production.compose(name,int(k))
            assert hashlib.sha256(pic.tobytes()).hexdigest()==edit['compositions'][label]['sha256']
            if len(cache)>3:cache.clear()
            cache[label]=np.asarray(pic,dtype='i2')
        return cache[label]
    select={0,90,190,290,350,410,470,530,590,649,650,659,810,825,970,975,1130,1172,1184,1199,1260,1304,1335,1370,1379,1530,1554,1562,1578,1594,1658,1778,1786,1914,2014,2142,2242,2321}
    sheet=Image.new('RGB',(2560,1600),(24,25,26));draw=ImageDraw.Draw(sheet)
    pick={s['first']+(96 if s['id']=='passage' else 35 if s['id']=='turn' else 6):i for i,s in enumerate(edit['chapters'])}
    raw=hashlib.sha256();nbytes=1920*1080*3
    with dst.open('wb') as log,subprocess.Popen(command(src),stdout=subprocess.PIPE,stderr=log,bufsize=2*nbytes) as decoder:
        for i in range(info['count']):
            buf=decoder.stdout.read(nbytes)
            assert len(buf)==nbytes,(i,len(buf));raw.update(buf)
            im=Image.frombytes('RGB',SIZE,buf)
            if i in select:im.save(proofs/('%04d.png'%i),compress_level=2)
            if i in pick:
                j=pick[i];x=640*(j%4);y=400*(j//4)
                sheet.paste(im.resize((640,360),Image.Resampling.LANCZOS),(x,y))
                record=edit['chapters'][j]
                draw.text((x+16,y+370),'%05.2f s     %s'%(i/50.,record['title']),fill='#ebe7de',font=font(18))
            act=sample(im).astype('i2')
            expected=edit['compositions'][edit['sequence'][i]]['probe']
            assert expected==indices[i]
            e=abs(act-refs[expected])
            errors.append([float(e.mean()),int(e.max())])
            for k,v in adjacent(refs,indices,i,act):
                if v is None:
                    target=full_resolution(i);other=full_resolution(k)
                    region=np.max(abs(target-other),axis=2)>4
                    assert region.any(),(i,k)
                    area=np.asarray(im,dtype='i2')[region]
                    same=float(np.mean(abs(area-target[region])))
                    nearby=float(np.mean(abs(area-other[region])))
                    v=nearby-same
                    details.append(dict(frame=i,neighbor=k,pixels=int(region.sum()),ownMAE=same,neighborMAE=nearby))
                if v<=0:weak.append((i,v))
                else:minimum.append(v)
            if i%300==0:print('DECODE',i,errors[-1],flush=True)
        assert not decoder.stdout.read(1);assert decoder.wait()==0
    track=frames(dst,info['count'])
    arr=np.array(errors)
    comparisons=2*int(np.count_nonzero(np.diff(indices)))
    report=dict(sha256=edit['sha256'],byteCount=src.stat().st_size,container=info,frames=track,
              fullDecodedRgbSha256=raw.hexdigest(),distinctBeforeEncoding=len(refs),
              choreography='Validated independently in milliseconds, including every turn angle and ground tick, headings, both sample rates, 4x time and both comparison holds.',
              probe='160 x 90 area average of every 1920 x 1080 RGB frame against its intended pre-encode image. Neighbor check uses pixels that change by > 4 code values in any channel. If none qualify, use the full-size decoded image against hash-verified original compositions.',
              meanAbsoluteError=float(arr[:,0].mean()),worstMean=float(arr[:,0].max()),worstFrame=int(arr[:,0].argmax()),maxProbeChannelError=int(arr[:,1].max()),
              differentNeighborComparisons=comparisons,closerThanDifferentNeighbor=len(minimum),fullResolutionChecks=details,neighborIssues=weak,closestMargin=min(minimum),
              inspected=sorted(select))
    save(ck/'movie.json',report)
    sheet.save(ck/'Decoded.jpg',quality=94,subsampling=0)
    print('DECODED',track,'error',report['worstMean'],'full-size checks',len(details),'issues',weak[:10])
    assert report['worstMean']<4. and not weak and len(minimum)==comparisons
if __name__=='__main__':validate(Path(sys.argv[1]),R/'review')
