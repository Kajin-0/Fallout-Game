"""Synchronized fixed-scale crops. All three columns use one reference focus."""
from validation5 import *
from boots7 import boots
def run():
 frames=list(csv.DictReader(open(F/'frames.csv')))
 srcs=json.load(open(previous/'silhouettes.json'))['origins']
 strips={(r['sheet'],r['key']):r['marks'] for r in json.load(open(F/'terminal.json'))['rows']}
 banks={t:json.load(open(path/'Vault-layers.json')) for t,(path,_,_) in methods.items()}
 floors={t:json.load(open(path/'ground.json')) for t,path in [('R6',previous),('R7',F)]}
 reader=ff.read_frames(str(F/'compare.mp4'));size=next(reader)['size']
 out=ff.write_frames(str(F/'detail.mp4'),size,fps=11,codec='libx264',macro_block_size=1,output_params=['-crf','14','-threads','2','-movflags','+faststart'])
 out.send(None)
 for n,raw in enumerate(reader):
  r=frames[n];k=r['sheet'];i=int(r['key']);h=r['heading'];d=names.index(h);key=r['clip']
  floor=k in (back,chest);terminal=(k,i) in strips
  if not (floor or terminal or k=='Rifle_Idle'):
   out.send(raw);continue
  a=cell(k,i,d);s=scale[k];base=fixed(k,d)*1.75 if floor else A(srcs[k][h])
  # For each of the two windows, calculate the focus once on the
  # supplied cell. Do not follow the fitted boot if it drifts.
  if floor:
   focus=[(A(m[:2])*2+m[2:4]+m[4:6])/4 for m in boots[k][d]]
  elif terminal:
   j=strips[k,i]
   focus=[A(j.get('heel'+side,j.get('K'+side,j['belt'])))*.73+A(j.get('K'+side,j['belt']))*.27 for side in 'RL']
  else:
   j=marks[k]['frames'][i]
   focus=[A(j['grip']),A(j['grip'])+[8,-7]]
  label=['Right boot','Left boot'] if k!='Rifle_Idle' else ['Working hand','Stock and receiver']
  frame=Image.new('RGB',size,'#211f1d');g=ImageDraw.Draw(frame)
  for col,t in enumerate(['Supplied','R6','R7']):
   x=508*col
   text(g,(x+9,9),f'{t}    n{n:03}   /   {h}   {key.split("/")[-1]} {i}',17)
   def window(w,height,center,ratio):
    im=Image.new('RGBA',(w,height),'#615e5a')
    pivot=A([w/2,height/2])-(center-base)*ratio/s
    if not col:
     place(im,*(pivot-base*ratio/s),a,ratio/s)
    else:
     _,db,img=methods[t];v=ratio/127.5;name=key+':'+str(i)
     if name in floors[t]:
      u,y,c,b,l,z=floors[t][name][d]
      place(im,*(pivot-[l*v,z*v]),img('ground.webp').crop((u,y,u+c,y+b)),v)
     if name in banks[t]['shadows']:
      file,u,y,c,b,l,z,f=banks[t]['shadows'][name][d]
      place(im,*(pivot-[l*v*f,z*v*f]),img(file).crop((u,y,u+c,y+b)),v*f)
     src,o=art(db[key][i][d],t=='R6')
     place(im,*(pivot-o*v),src,v)
    return im
   frame.paste(window(506,448,base-[0,s*(.06 if floor else .78)],190),(x,41))
   for j,pt in enumerate(focus):
    pos=x+j*254
    text(g,(pos+10,498),label[j],16)
    frame.paste(window(252,256,pt,405 if k!='Rifle_Idle' or not j else 260),(pos,526))
   text(g,(x+10,789),'Same crop across columns    /    11 fps',15)
  out.send(frame.tobytes())
 assert n==472
 out.close()
if __name__=='__main__':run()
