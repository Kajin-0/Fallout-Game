"""Read surface landmarks at the reference camera. Source rulers do not
enter rendering. Projected points are recorded in the original sheet frame."""
from calibrate import *
def align(folder,name,out,scale=3):
 a=name=='suit';reg=config['turnaround' if a else 'human'];obs0=arm if a else obs
 for n in range(2):
    image=Image.new('RGB',(scale*194*3,scale*353),(42,44,47))
    for i,d in enumerate(dirs[n*3:n*3+3]):
        X,Y=reg['origins'][d];xoff,yoff=reg['floor'];x0=xoff-97;y0=yoff-310
        p=Image.open(Path(folder)/(d+'.png')).convert('RGBA')
        f=p.width/320
        tile=p.crop([round(q*f) for q in (x0,y0,x0+194,y0+353)]).resize((scale*194,scale*353))
        image.paste(tile,(i*194*scale,0),tile)
        g=ImageDraw.Draw(image,"RGBA")
        for u in range(194):
            if not (X-97+u)%10:
                x=(i*194+u)*scale
                g.line((x,0,x,353*scale),fill=(255,255,192,44))
                if not (X-97+u)%20:
                    for y in (0,165*scale,353*scale-19):
                        g.text((x+1,y),str(X-97+u),font=font(11),fill=(249,180,113,213))
        for v in range(353):
            if (Y-310+v)%10==0:
                y=v*scale
                g.line((194*i*scale,y,194*(i+1)*scale,y),fill=(255,255,192,44))
                for x in (194*i*scale+2,194*(i+1)*scale-27):
                    g.text((x,y+1),str(Y-310+v),font=font(11),fill='orange')
        for k,val in obs0['art'][d].items():
            if k in ('shoulder','waist','helmetEnd'):continue
            x,y=val;x=(194*i+x-X+97)*scale;y=(y-Y+310)*scale
            g.ellipse([x-scale*2,y-scale*2,x+scale*2,y+scale*2],outline=(56,223,228,211))
    image.save(Path(out)/('read'+str(n)+'.png'))
if __name__=='__main__':align(sys.argv[1],sys.argv[2],sys.argv[3],int(sys.argv[4]))
