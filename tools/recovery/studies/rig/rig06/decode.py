"""Full decode and source-to-frame comparison. Uses only the installed
FFmpeg binary. Read ISO BMFF timing independently of FFmpeg's log."""
from movie import *
import struct
from ground import stats
def boxes(data):
    off=0
    while off<len(data):
        n,key=struct.unpack_from('>I4s',data,off);header=8
        if n==1:n=struct.unpack_from('>Q',data,off+8)[0];header=16
        if n==0:n=len(data)-off
        assert n>=header and off+n<=len(data)
        yield key,data[off+header:off+n]
        off+=n
def only(d,name):
    match,=[v for k,v in boxes(d) if k==name]
    return match
def timing(path):
    full=memoryview(path.read_bytes())
    moov=only(full,b'moov')
    tracks=[v for k,v in boxes(moov) if k==b'trak']
    assert len(tracks)==1
    data=only(tracks[0],b'mdia')
    assert only(data,b'hdlr')[8:12]==b'vide'
    time=only(data,b'mdhd')
    timescale,ticks=struct.unpack_from('>IQ' if time[0] else '>II',time,20 if time[0] else 12)
    table=only(only(data,b'minf'),b'stbl')
    n,count,dt=struct.unpack_from('>III',only(table,b'stts'),4)
    assert n==1 and count*dt==ticks and timescale==50*dt
    assert struct.unpack_from('>I',only(table,b'stsz'),8)[0]==count
    desc=only(table,b'stsd')
    assert desc[12:16]==b'avc1'
    dims=list(struct.unpack_from('>HH',desc,40))
    assert dims==list(canvas),dims
    return dict(dimensions=dims,codec='H.264',frames=count,seconds=ticks/timescale,constantFPS=timescale/dt,videoTracks=1,audioTracks=0)
def decode():
    ff=os.environ['FF']
    path=out/'Last_Draw_Rig06.mp4';container=timing(path)
    count=container['frames'];assert count==length()[0]
    refs=np.load(T/'fingerprints.npy',mmap_mode='r')
    options=[ff,'-nostdin','-hide_banner','-loglevel','error','-xerror','-threads','2','-i',str(path),
        '-map','0:v:0','-filter_threads','1','-vf','scale=192:108:in_color_matrix=bt709:out_range=full:flags=area,format=rgb24',
        '-threads','1','-fps_mode','passthrough','-f','rawvideo','pipe:1']
    proc=subprocess.Popen(options,stdout=subprocess.PIPE)
    digest=hashlib.sha256();errs=[]
    result=read(T/'layout.json')
    comparisons={r['shot']:r['heldTicks'] for r in result['uncompressedPanelChecks']}
    scheduleAt={row['firstFrame']+dt:(row['name'],dt) for row in result['timeline'] if row['name'] in comparisons for dt in range(row['frames'])}
    changes={name:[dict(held=[],advance=[]) for _ in C3] for name in comparisons}
    while True:
        q=proc.stdout.read(192*108*3)
        if not q:break
        digest.update(q)
        sample=np.frombuffer(q,'u1').reshape(108,192,3).astype(float)
        if len(errs) in scheduleAt:
            name,dt=scheduleAt[len(errs)]
            if dt:
                dif=np.abs(sample-prev)
                for j,x in enumerate(C3):
                    score=dif[9:99,(x-300)//10:(x+300)//10].mean()
                    changes[name][j]['held' if dt%comparisons[name][j] else 'advance'].append(float(score))
            prev=sample
        delta=sample-refs[len(errs)]
        errs.append(float(np.abs(delta).mean()))
    assert proc.wait()==0 and len(errs)==count and max(errs)<4.,(len(errs),max(errs))
    cadence={}
    for name,groups in changes.items():
        cadence[name]=[]
        for d in groups:
            # The least visible true phase change must exceed even the
            # largest apparent change during an encoded hold.
            assert min(d['advance'])>max(d['held']),(name,d)
            cadence[name].append(dict(largestHeld=max(d['held']),smallestAdvance=min(d['advance']),
                advancing=len(d['advance']),holding=len(d['held'])))
    result['decodedCadence']=cadence
    result['decodedCadenceUnits']='Mean absolute 8-bit RGB change in each panel interior at 192 × 108 on successive decoded ticks, excluding cuts. All 16 two-cycle clips, including 8 to 1. Columns from left to right.'
    result.update(fileSha256=digest_file(path),stream=container,decoded=len(errs),decoded192x108rgbSha256=digest.hexdigest(),
          meanAbsErrorPerFrame8bit=stats(errs),maxErrorFrame=int(np.argmax(errs)),
          validation='MP4 duration and equal sample intervals verified against frame tables. Decoded every frame with fatal errors enabled, compared each 192 × 108 area sample against the corresponding unencoded RGB composition.')
    frames_at=[]
    for row in result['timeline']:
        n=row['firstFrame'];last=n+row['frames']-1;name=row['name']
        if name.startswith('Slow'):frames_at.extend(range(n+8,last+1,32))
        elif name=='Shaded rotation':frames_at.extend(range(n,last+1,30))
        elif name=='Fixed floor':frames_at.extend([n,n+35,n+74,n+132,n+166,last])
        elif name.startswith('Secondary'):frames_at.extend([n+8,n+10])
        elif row['frames']==64:frames_at.extend([n,n+12,n+24,n+31])
        else:frames_at.append(n+8)
    frames_at=sorted(set(frames_at+[count-1]))
    expr='+'.join('eq(n\\,%d)'%p for p in frames_at)
    check=T/'decoded';check.mkdir(exist_ok=True)
    subprocess.run([ff,'-nostdin','-hide_banner','-loglevel','error','-xerror','-y','-threads','2','-i',str(path),
        '-filter_threads','1','-vf','select='+expr,'-fps_mode','passthrough','-threads','1',str(check/'%03d.png')],check=True)
    nx=4;ny=math.ceil(len(frames_at)/nx)
    g=Image.new('RGB',(nx*498+22,ny*309+16),ink)
    for i,n in enumerate(frames_at):
        im=Image.open(check/('%03d.png'%(i+1)));assert im.size==canvas
        x=17+(i%nx)*498;y=12+(i//nx)*309
        tile(g,x,y,im,(486,273))
        label(g,x,y+289,'%.2f s   ·   %04d'%(n/50,n),16,soft)
    g.save(artdir/'decoded.jpg',quality=94,subsampling=0)
    result['sampledFrames']=frames_at
    save(artdir/'film.json',result)
    print('Decoded',container,len(errs),result['meanAbsErrorPerFrame8bit'])
def digest_file(path):return hashlib.sha256(path.read_bytes()).hexdigest()
if __name__=='__main__':decode()
