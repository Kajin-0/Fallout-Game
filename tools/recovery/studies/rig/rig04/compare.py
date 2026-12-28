"""Offline side-by-side inspection of stills at their locked registration."""
from standing import *
def preview(folder,output,views,crop=(50,0,270,360),scale=2):
    folder=Path(folder)
    w,h=crop[2]-crop[0],crop[3]-crop[1]
    board=Image.new('RGB',(w*len(views),h*2),'#2b2c30')
    for i,d in enumerate(views):
        ref,m=art(d);im=Image.open(folder/(d+'.png')).convert('RGBA')
        if im.width!=320:im=im.resize((320,368),Image.Resampling.LANCZOS)
        board.paste(ref.crop(crop),(w*i,0))
        q=im.crop(crop);board.paste(q,(i*w,h),q)
    board.resize((int(board.width*scale),int(board.height*scale)),Image.Resampling.NEAREST).save(output)
if __name__=='__main__':preview(*sys.argv[1:3],sys.argv[3:] or directions)
