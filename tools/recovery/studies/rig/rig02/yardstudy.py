"""Side-by-side native-size crops of unmodified yard screenshots."""
from common import *
from PIL import Image,ImageDraw
def study(dest,opts,keys=('entry','diagonal','pivot','keeper','combat','neutral'),width=278,height=284):
    out=Image.new('RGB',(width*len(opts),height*len(keys)),'#140f0c')
    for j,(root,stem,label) in enumerate(opts):
        s=read(root/'checks'/(stem+'.json'))['story']
        for i,k in enumerate(keys):
            p=s[k];im=Image.open(root/'evidence'/f'{stem}-{k}.jpg')
            x=round(800+(p['x']-836)*1600/1672);y=round(-111.201+p['y']*1600/1672)
            # frameDuel centres the actor and foe.
            if k=='neutral':x+=27
            a=x-width//2;b=y-height+57
            out.paste(im.crop((a,b,a+width,b+height)),(j*width,i*height))
            draw=ImageDraw.Draw(out);left,top=j*width,i*height
            draw.rectangle((left,top,left+width,top+22),fill='#161716')
            draw.text((left+6,top+4),label+'   /   '+k,fill='#efdbad',font_size=13)
    out.save(dest,quality=96)
if __name__=='__main__':
    args=sys.argv[2:];opts=[(Path(a),b,c) for a,b,c in zip(args[::3],args[1::3],args[2::3])]
    study(sys.argv[1],opts)
