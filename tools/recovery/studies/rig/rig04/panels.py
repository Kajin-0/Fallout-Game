"""Typographic plates. Preserve registration, full bodies and original source pixels."""
from standing import *
import os
LATO=str(Path(os.environ.get('RIG04_FONT_DIR','/usr/share/fonts/truetype/lato'))/'Lato-{}.ttf')
def font(size,weight='Regular'):return ImageFont.truetype(LATO.format(weight),size)
BG=(43,44,48);TEXT=(235,231,220);ACC=(219,179,115);MID=(182,182,179)
def board(dst,columns,rows,claim,z=3):
    w,h=224*z,368*z
    ax=76;g=18;sy=150;line=58
    W=ax*2+(w+g)*len(columns)-g;H=sy+len(rows)*(h+line)+74
    sheet=Image.new('RGB',(W,H),(27,28,31));d=ImageDraw.Draw(sheet)
    d.text((ax,37),'T-51b    /    '+claim,font=font(44,'Bold'),fill=TEXT)
    d.text((W-ax,54),'LAST DRAW      /      RIG 04',font=font(23,'Heavy'),fill=ACC,anchor='rm')
    for i,(k,label) in enumerate(columns):
        x=ax+i*(w+g)
        d.text((x,110),k+'     '+label,font=font(26,'Semibold'),fill=MID)
    for j,(tag,title,folder) in enumerate(rows):
        y=sy+j*(h+line)
        d.line((ax,y,W-ax,y),fill=(78,78,78),width=2)
        d.text((ax,y+13),tag,font=font(24,'Heavy'),fill=ACC)
        d.text((ax+59,y+13),title,font=font(25,'Regular'),fill=TEXT)
        for i,(k,label) in enumerate(columns):
            x=ax+i*(w+g);box=(48,0,272,368)
            if folder is None:im=art(k)[0].crop(box).resize((w,h),Image.Resampling.NEAREST)
            else:
                fg=Image.open(Path(folder)/(k+'.png')).convert('RGBA')
                ratio=fg.width/320
                fg=fg.crop(tuple(round(t*ratio) for t in box))
                if fg.size!=(w,h):fg=fg.resize((w,h),Image.Resampling.LANCZOS)
                im=Image.new('RGB',(w,h),BG);im.paste(fg,(0,0),fg)
            sheet.paste(im,(x,y+line))
    d.text((ax,H-52),'Fixed 22.5° elevation     /     Same scale and floor registration in every row     /     Source includes its original shadow',font=font(23),fill=MID)
    sheet.save(dst,compress_level=6)
views=[('NE','Rear right'),('E','Right'),('SE','Front right'),('SW','Front left'),('W','Left'),('NW','Rear left')]
if __name__=='__main__':
    if sys.argv[1]=='first':
        board(sys.argv[2],[views[i] for i in (2,1,0)],[('01','Supplied turnaround',None),('02','First 3D reconstruction',sys.argv[3])],'First look')
    if sys.argv[1]=='final':
        board(sys.argv[2],views,[('01','Supplied turnaround',None),('02','Original motion study',sys.argv[3]),('03','Rig 04',sys.argv[4])],'Six views',int(sys.argv[5]))
