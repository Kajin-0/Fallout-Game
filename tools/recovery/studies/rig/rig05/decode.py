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
    path=out/'Last_Draw_Rig05.mp4';container=timing(path)
    count=container['frames'];assert count==length()[0]
    refs=np.load(T/'fingerprints.npy',mmap_mode='r')
    options=[ff,'-nostdin','-hide_banner','-loglevel','error','-xerror','-threads','2','-i',str(path),
        '-map','0:v:0','-filter_threads','1','-vf','scale=192:108:in_color_matrix=bt709:out_range=full:flags=area,format=rgb24',
        '-threads','1','-fps_mode','passthrough','-f','rawvideo','pipe:1']
    proc=subprocess.Popen(options,stdout=subprocess.PIPE)
    digest=hashlib.sha256();errs=[]
    while True:
        q=proc.stdout.read(192*108*3)
        if not q:break
        digest.update(q)
        delta=np.frombuffer(q,'u1').reshape(108,192,3).astype(float)-refs[len(errs)]
        errs.append(float(np.abs(delta).mean()))
    assert proc.wait()==0 and len(errs)==count and max(errs)<4.,(len(errs),max(errs))
    result=read(T/'layout.json')
    result.update(fileSha256=digest_file(path),stream=container,decoded=len(errs),decoded192x108rgbSha256=digest.hexdigest(),
          meanAbsErrorPerFrame8bit=stats(errs),maxErrorFrame=int(np.argmax(errs)),
          validation='MP4 duration and equal sample intervals verified against frame tables. Decoded every frame with fatal errors enabled, compared each 192 × 108 area sample against the corresponding unencoded RGB composition.')
    frames_at=[r['firstFrame']+min(8,r['frames']-1) for r in result['timeline']]
    frames_at+=list(range(650,890,30))+[906,971,1036,1100,1162,1229,1284,1309,1346,1382,1421,1469,1508,1604,1700,1796,1859]
    frames_at=sorted(set(frames_at))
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
