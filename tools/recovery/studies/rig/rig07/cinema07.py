"""Silent 1080p50 study. All triptychs resolve three independent registered images."""
from review07 import *
import hashlib,subprocess,struct,shutil
from ground import stats
canvas=(1920,1080)
centers=[344,960,1576];top=94;low=966;clipwidth=600;path=C/'Last_Draw_Rig07.mp4'
audit=[]
def title(title,note):
 pic=Image.new('RGB',canvas,ink)
 label(pic,46,47,'LAST DRAW    /    07',23,warm,'Heavy')
 hairline(pic,279,28,279,66,border,2)
 label(pic,310,46,title,30,paper,'Heavy')
 label(pic,1875,46,note,22,quiet,'Bold','rm')
 return pic
def box(x):return (x-clipwidth//2,top,x+clipwidth//2,low)
def draw(pic,q,x,y,fac,pivot,rect):
 # Place the complete exposure and verify its alpha bounds before compositing.
 origin=(round(x-pivot[0]*fac),round(y-pivot[1]*fac))
 result=q.resize(tuple(round(t*fac) for t in q.size),Image.Resampling.LANCZOS)
 l,t,r,h=q.getbbox()
 margin=min(origin[0]+l*fac-rect[0],origin[1]+t*fac-rect[1],rect[2]-origin[0]-r*fac,rect[3]-origin[1]-h*fac)
 assert margin>1,(rect,q.size,(l,t,r,h),margin)
 audit.append(margin);tile(pic,*origin,result)
def cap(p,j,x,txt=''):
 color=warm if j==2 else paper
 label(p,x,1009,headings[j]+txt,28,color,'Heavy','mm')
def ruler(p,i):
 for n in range(8):
    x=850+28*n
    slab(p,(x,43,x+20,49),warm if n==i else border)
notes={
 'SW4':'The trailing left heel sits high. Its mark is still 22.4 px away.',
 'NW6':'Both toe marks sit about 10–12 px high.',
 'NW8':'The near ankle is set in from the supplied contour.',
 'NE4':'Check the light between the legs and the rear boot.',
 'NE2':'The forward toe and knee overlap differently.',
 'NW3':'The weakest outline. Compare the shoulder and rear foot.',
 'W8':'The right knee trails its mark in profile.',
 'W6':'The right knee remains about 19 px from its mark.',
 'NW1':'The outside edge of this source cell is uncertain.',
 'NW2':'The outside edge of this source cell is uncertain.'}
@lru_cache(30)
def triple(k,mode):
 d=k if k in dirs else k[:-1]
 i=int(k[-1])-1 if k not in dirs else 0
 walk=k not in dirs;slow=mode=='inspect';gray=mode=='clay'
 name=dict(walk='Walk',inspect='Hold',clay='Clay',standing='Standing')[mode]
 note='80 ms per drawing   /   normal speed' if mode=='walk' else ('640 ms inspection hold' if slow else 'Standing   /   170 px per unit' if gray else 'Neutral pose   /   full color')
 p=title(name+'     •     '+k,note)
 if walk:ruler(p,i)
 for j,x in enumerate(centers):
    rect=box(x);slab(p,rect,body)
    if j==2:hairline(p,rect[0],top,rect[2],top,warm,3)
    if walk:q=frame(k,j,True)
    elif gray and j==1:q=png(old/'clay/human'/(d+'.png'))
    else:q=still(d,j,gray,True)
    if q.width==896:
        ppm=416;pivot=(448,816)
    else:
        scale=q.width/320;pivot=(scale*160,scale*326);ppm=(179 if walk else 170)*scale
    fac=(408 if walk else 420)/ppm
    y=862 if walk else 858
    hairline(p,x-279,y,x-240,y,border,2);hairline(p,x+240,y,x+279,y,border,2)
    draw(p,q,x,y,fac,pivot,rect)
    cap(p,j,x,'   /   clay' if j and gray else '')
 if slow:footer=notes[k]
 elif walk:footer='Drawing %d of 8      •      %03d ms      •      640 ms loop     /     assumed timing'%(i+1,80*i)
 elif gray:footer='Look for the jaw, shoulder slope, finger curl and cuff clearance.'
 else:footer='Same ground origin, elevation and scale across the six bearings.'
 label(p,960,1050,footer,20,quiet,'Bold','mm')
 return p
@lru_cache(8)
def targetsize(i):
 p=title('Game size','148 px convention    /    normal speed')
 ruler(p,i);ppm=104*148/202
 for j,x in enumerate(centers):
    slab(p,box(x),body);cap(p,j,x)
    for a,d in enumerate(dirs):
        xx=x+(-132 if a%2==0 else 132);y=302+274*(a//2)
        q=frame(d+str(i+1),j)
        draw(p,q,xx,y,ppm/179,(160,326),box(x))
        label(p,xx,y+56,d,20,quiet,'Bold','mm')
 label(p,960,1049,f'Six simultaneous views     /     {ppm:.2f} px per unit',20,quiet,'Bold','mm')
 return p
@lru_cache(1)
def passage():
 q=np.load(master/'human/D.npz')
 return q['M'][::8].copy(),q['root'][::8,1].copy()
def floor(i):
 ms,roots=passage();ppm=201;start=180;y=792;x=start+ppm*roots[i]
 phase='Entry' if i<32 else 'Travel' if i<136 else 'Settle'
 p=title('Fixed floor     •     E','Normal speed    /    50 fps')
 rect=44,top,1876,low
 slab(p,rect,body)
 label(p,95,167,'RIG 07     /     CURVED PASSAGE',22,warm,'Heavy')
 label(p,95,222,phase,44,paper,'Black')
 label(p,1825,219,'%.2f s'%(i/50),30,quiet,'Bold','rm')
 # The perspective and all ticks are fixed throughout the shot.
 for n in range(-4,5):
    yy=round(y+ppm*.5*n*np.sin(np.pi/8))
    hairline(p,46,yy,1873,yy,'#525c5f' if n==0 else '#353d42',2 if n==0 else 1)
 for n in range(-1,17):
    xx=round(start+n*ppm*.5)
    hairline(p,xx,y-154,xx,y+154,'#374044')
    hairline(p,xx,y-6,xx,y+6,'#687173',2)
    if n%2==0:label(p,xx,y+111,'%02d'%(n//2),17,quiet,'Bold','mm')
 k=i if i<64 or i>136 else 32+(i-32)%32
 q=png(T/'output/travel'/('%03d.png'%k))
 fac=ppm/179
 sm=shadow(ms[i],'E')
 tile(p,round(x-160*fac),round(y-326*fac),sm,tuple(round(m*fac) for m in sm.size))
 draw(p,q,x,y,fac,(160,326),rect)
 label(p,960,1013,'Entry, three full loops and a return to rest',26,paper,'Bold','mm')
 label(p,960,1051,'Ground bone travel     /     7.707 scene units',20,quiet,'Bold','mm')
 return p
def timeline():
 for d in ['SE','E','NE','NW','W','SW']:
    yield 'Walk '+d,triple,[(d+str(i//4%8+1),'walk') for i in range(64)]
 for d in ['SE','SW','W','NW','NE','E']:
    yield 'Rest '+d,triple,[(d,'standing')]*72
 yield 'Game size',targetsize,[(i//4%8,) for i in range(128)]
 yield 'Fixed floor',floor,[(i,) for i in range(169)]
 for d in ['SE','W','NW']:
    yield 'Clay '+d,triple,[(d,'clay')]*65
 for k in ['NE2','NE4','SW4','NW1','NW2','NW3','NW6','NW8','W6','W8']:
    yield 'Slow '+k,triple,[(k,'inspect')]*32
 yield 'Walk SE reprise',triple,[('SE'+str(i//4%8+1),'walk') for i in range(64)]
def encode():
 ff=os.environ['FF'];temp=T/'movie.mp4'
 args=[ff,'-nostdin','-hide_banner','-loglevel','error','-xerror','-y','-f','rawvideo','-pixel_format','rgb24','-video_size','1920x1080','-framerate','50','-i','pipe:0','-filter_threads','1','-vf','scale=in_range=full:out_color_matrix=bt709:out_range=tv,format=yuv420p','-c:v','libx264','-threads','3','-x264-params','lookahead_threads=1:sync-lookahead=0','-preset','fast','-crf','15','-g','100','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-an','-sn','-movflags','+faststart','-metadata','title=Last Draw  /  Rig 07','-f','mp4',str(temp)]
 proc=subprocess.Popen(args,stdin=subprocess.PIPE)
 cuts=[];small=[]
 try:
    for name,fn,frames in timeline():
        n=len(small);last=None;finger=[]
        print(n,name,flush=True)
        test=name.startswith('Walk ') or name=='Game size'
        for key in frames:
            if key!=last:
                im=fn(*key);last=key
                raw=im.tobytes()
                lowres=np.asarray(im.resize((192,108),Image.Resampling.BOX))
                if test:dig=[hashlib.sha256(im.crop(box(x)).tobytes()).hexdigest() for x in centers]
            if test:finger.append(dig)
            proc.stdin.write(raw);small.append(lowres)
        if test:
            for col in zip(*finger):
                assert len(set(col))==8 and all(v==col[i%32//4*4] for i,v in enumerate(col))
        cuts.append(dict(shot=name,start=n,frames=len(frames),seconds=n/50,checkCadence=test))
 finally:
    proc.stdin.close();rc=proc.wait()
 assert rc==0
 np.save(T/'thumbs.npy',np.stack(small));shutil.copyfile(temp,path)
 save(T/'cuts.json',dict(timeline=cuts,minimumPlateMarginPx=min(audit)))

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
 meta=timing(path);info=read(T/'cuts.json');count=meta['frames']
 refs=np.load(T/'thumbs.npy',mmap_mode='r')
 assert count==len(refs)==sum(len(draws) for _,_,draws in timeline())
 args=[os.environ['FF'],'-nostdin','-hide_banner','-loglevel','error','-xerror','-threads','2','-i',str(path),'-filter_threads','1','-vf','scale=192:108:in_color_matrix=bt709:out_range=full:flags=area,format=rgb24','-threads','1','-fps_mode','passthrough','-f','rawvideo','pipe:1']
 p=subprocess.Popen(args,stdout=subprocess.PIPE)
 values=[];h=hashlib.sha256();errors=[]
 for i in range(count):
    raw=p.stdout.read(192*108*3);assert len(raw)==192*108*3
    h.update(raw);v=np.frombuffer(raw,'u1').reshape(108,192,3)
    errors.append(np.abs(np.subtract(v,refs[i],dtype='i2')).mean());values.append(v)
 assert p.stdout.read(1)==b'' and p.wait()==0 and max(errors)<4
 samples=np.stack(values)
 cadence={}
 for cut in info['timeline']:
    if not cut['checkCadence']:continue
    i=cut['start'];n=cut['frames'];section=samples[i:i+n]
    perPanel=[]
    for cx in centers:
        pixels=section[ :,10:96,(cx-295)//10:(cx+295)//10].astype(float)
        phase=np.abs(np.diff(pixels,axis=0)).mean((1,2,3))
        advance=np.arange(1,n)%4==0
        assert phase[advance].min()>phase[~advance].max(),(cut['shot'],cx,phase)
        perPanel.append([float(phase[advance].min()),float(phase[~advance].max())])
    cadence[cut['shot']]=perPanel
 info.update(fileSha256=hashlib.sha256(path.read_bytes()).hexdigest(),stream=meta,decodedFrames=count,thumbnailSHA256=h.hexdigest(),
    absolute8BitError=stats(errors),decodedCadence=cadence,
    check='All frames decoded with fatal errors. 192 by 108 area samples compared with source RGB thumbnails. Each panel shows minimum drawing change and maximum within-hold change in that order. Period 32 ticks, four ticks per drawing.')
 save(M/'movie.json',info)
 print('Verified',meta,'worst frame MAE',max(errors))
 selected=[v['start']+8 for v in info['timeline']]+[next(q['start'] for q in info['timeline'] if q['shot']=='Fixed floor')+88,count-1]
 expr='+'.join('eq(n\\,%d)'%i for i in sorted(set(selected)))
 subprocess.run([os.environ['FF'],'-nostdin','-hide_banner','-loglevel','error','-xerror','-y','-threads','2','-i',str(path),'-filter_threads','1','-vf','select='+expr+',scale=384:216,tile=4x8','-frames:v','1','-threads','1',str(T/'decoded.png')],check=True)
def preview():
 seen=[]
 for name,fn,frames in timeline():
    if name.startswith('Walk ') or name=='Game size' or name=='Fixed floor' or name.startswith('Slow '):
        if name not in ['Walk SE','Game size','Fixed floor','Slow SW4']:continue
    elif name not in ['Rest NW','Clay SE']:continue
    q=fn(*frames[len(frames)//2]);q.save(T/(name+'.png'));seen.append(q.resize((576,324)))
 grid([row(seen[i:i+2]) for i in range(0,len(seen),2)]).save(T/'preview.png')
if __name__=='__main__':
 if 'preview' in sys.argv:preview()
 elif 'decode' in sys.argv:decode()
 else:encode();decode()
