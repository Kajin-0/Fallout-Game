"""All matched walk silhouettes plus contact-annotation audit."""
from score import *
def overlay(folder,dest,mode):
    grid=Image.new('RGB',(8*168,6*244),'#151918')
    for j,d in enumerate(HEAD):
        for i in range(8):
            ref,tg=walk(d,i)
            im=Image.open(folder/mode/f'armor-{d}-{i+1}.png').convert('RGBA')
            if im.size!=(320,272):im=im.resize((320,272),Image.Resampling.LANCZOS)
            comp=blend(ref,im)
            grid.paste(comp.crop((78,40,242,272)),(168*i,244*j+10))
            ImageDraw.Draw(grid).text((168*i+5,244*j+9),d+' '+str(i+1),fill='#9faea3',font_size=12)
    grid.save(dest/'overlap.png')
def references(dest):
    grid=Image.new('RGB',(9*164,6*231),'#222728')
    rows=read(HERE/'v9-soles.json')
    for j,d in enumerate(HEAD):
        sheet=Image.open(ROOT/'dist/art'/('courier-'+d.lower()+'.webp')).convert('RGBA')
        for i in range(9):
            off=i%8*320,i//8*272
            old=sheet.crop((off[0]+78,off[1]+43,off[0]+242,off[1]+272))
            grid.paste(old,(i*164,j*231),old)
            draw=ImageDraw.Draw(grid)
            draw.text((164*i+5,231*j+4),d+' '+str(i),fill='#9faea3',font_size=12)
            for ix in ([0,1] if not i else [i+1]):
                x,y,u,v,w=rows[d][ix]
                color='#71e0e9' if w>.54 else '#f5a448'
                x+=i*164-78;y+=j*231-43;u+=i*164-78;v+=j*231-43
                draw.line((x,y,u,v),fill=color,width=2)
                for xx,yy in [(x,y),(u,v)]:draw.ellipse((xx-2,yy-2,xx+2,yy+2),fill=color)
    grid.save(dest/'v9-soles.png')
if __name__=='__main__':
    dest,folder=map(Path,sys.argv[1:3])
    overlay(folder,dest/'fit'/sys.argv[3],'mask')
    references(dest/'evidence')
