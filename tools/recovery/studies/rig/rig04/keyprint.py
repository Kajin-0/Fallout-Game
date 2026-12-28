"""One high-resolution contact sheet of all 48 final held photographs."""
from review_film import Edit,BEARINGS,Path,Image,ImageDraw,TOP,SAND,QUIET,font,sys,R
def print_keys(work,proof=False):
    field=Edit(work,False)
    w,h=4224,622
    # A low-key field across one continuous row, same scale at every position.
    base=field.neutral.crop((124,62,1796,1018)).resize((w,h))
    xs=[382+499*i for i in range(8)]
    headings=BEARINGS if not proof else ['E','SE']
    board=Image.new('RGB',(w,196+h*len(headings)),(26,28,30))
    draw=ImageDraw.Draw(board)
    def label(x,y,msg,sz,color,align='lm',style='Semibold'):
        draw.text((x,y),msg,font=font(sz,style),anchor=align,fill=color)
    label(58,60,'T-51b    /    Eight poses',44,TOP,style='Bold')
    label(w-56,60,'LAST DRAW     /     RIG 04',23,SAND,'rm','Heavy')
    for i,x in enumerate(xs):label(x,141,'%02d     /     %d ms'%(i+1,i*80),27,QUIET,'mm')
    for j,d in enumerate(headings):
        plate=base.copy()
        for i,x in enumerate(xs):
            box=field.place(plate,d,i*2,x,538,262.)
            assert min(box[0]-x+250,x+250-box[2],box[1],h-box[3])>2,(d,i,box)
        board.paste(plate,(0,181+h*j))
        label(61,181+h*j+h//2,d,31,SAND,'lm','Bold')
        draw.line((0,181+h*j,w,181+h*j),width=3,fill=(29,31,33))
    if not proof:board.save(R/'review/stills/Eight-poses.png')
    board.thumbnail((1640,1620),Image.Resampling.LANCZOS);board.save(work/'key-print.png')
if __name__=='__main__':print_keys(Path(sys.argv[1]),'--proof' in sys.argv)
