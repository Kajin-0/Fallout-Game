"""Contact sheets of true trial renders; include the legacy and unmodified score."""
from evidence import *
def compare(folder,path,selection):
    n=len(selection);w,h=158,232
    canvas=Image.new('RGB',(w*4*n//2,h*2),(46,46,48))
    for i,k in enumerate(selection):
        if not (folder/(k+'.png')).is_file():continue
        actual=Image.open(folder/(k+'.png')).convert('RGBA')
        fg=[ref(k)[0],frame('rig',k),actual,locked.blend(ref(k)[0],actual)]
        for j,pic in enumerate(fg):
            pic=pic.crop((81,36,239,268))
            pt=((i%(n//2)*4+j)*w,i//(n//2)*h)
            canvas.paste(pic,pt,pic if pic.mode=='RGBA' else None)
            d=ImageDraw.Draw(canvas)
            d.text(pt,[k,'03','04','%.2f'%(100*locked.iou(actual,ref(k)[0]))][j],fill=(232,222,179))
    canvas.save(path)
if __name__=='__main__':compare(Path(sys.argv[1]),Path(sys.argv[2]),sys.argv[3:])
