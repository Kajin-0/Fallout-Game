from base03 import *
def board(work,out,stem,custom=None):
    data=read(work/'baked.json')
    sel=custom or [p.split('/')[1] for p in data['frames'] if p.startswith('rig/')]
    g=Image.new('RGB',(6*173+20,len(sel)*246+36),'#333939')
    p0=Image.open(out/'atlases/played.png')
    for i,s in enumerate(['Source','Played','Rig 02','Snapshot','Mask','Blue 13']):label(g,10+i*173,5,s,18)
    for j,k in enumerate(sel):
        d,i=k[:-1],int(k[-1])-1;src=ref(k)[0]
        rig=Image.open(work/'rig'/(k+'.png'));blue=Image.open(work/'blue'/(k+'.png'))
        old=Image.open(out/'atlases/rig02.png') if (out/'atlases/rig02.png').is_file() else None
        old=tile(old,d,i) if old else old02(Path(os.environ['BASE']),d,i)[0]
        print(k,round(iou(mask(src),mask(rig)),4),rig.getbbox(),round(locked.score(src,rig,ref(k)[1],data['frames']['rig/'+k]['features'])['visibleMean'],2))
        for l,img in enumerate([src,tile(p0,d,i),old,rig,locked.blend(src,rig),blue]):
            paste(g,img.crop((74,32,246,272)),10+l*173,34+j*246)
        label(g,12,38+j*246,k)
    g.save(out/'evidence'/(stem+'.png'))
if __name__=='__main__':board(Path(sys.argv[1]),Path(sys.argv[2]),sys.argv[3])
