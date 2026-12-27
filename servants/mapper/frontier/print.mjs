// Printed altitude bands, stipple and waterline share the navigation survey.
// Only the overprinted route ink knows which settlements have been found.
import {chart,landTypes,width as W,height as H,step,cols,rows} from './country.mjs'
import {mix as random} from './author.mjs'
const lerp=(a,b,t)=>a+(b-a)*t
function field(seed){
  const next=random(seed)
  const lattice=new Float32Array(128*128).map(()=>next())
  const u=i=>lattice[i&16383]
  const curve=t=>t*t*(3-2*t)
  return (x,y)=>{
    const a=Math.floor(x),b=Math.floor(y),i=a&127|(b&127)<<7
    return lerp(lerp(u(i),u(i+1),curve(x-a)),lerp(u(i+128),u(i+129),curve(x-a)),curve(y-b))
  }
}
const RGB=s=>[1,3,5].map(v=>parseInt(s.slice(v,v+2),16))
const palette=Object.fromEntries(Object.entries(landTypes).map(([key,c])=>[key,RGB(c.paint)]))
function plate(g,w,h,scale,table){
  const seed=table.spec.seed,rough=field(seed),grain=random(seed^9943)
  const print=g.createImageData(w,h),buf=print.data
  const prev=new Float32Array(w),base=new Float32Array(cols*rows*4)
  const block=Int8Array.from(table.cells,c=>c.rate?0:c.id==='water'?1:-1)
  table.cells.forEach((c,i)=>base.set([...palette[c.id],c.relief],i*4))
  for(let row=0;row<h;row++){
    const y=row/scale
    let left=0
    for(let col=0;col<w;col++){
      const x=col/scale,i=(row*w+col)*4
      const cell=table.cells[(x>>3)+(y>>3)*cols]
      const broad=rough(x/85+9,y/78),grain1=rough(x/6,y/7)
      const mark=rough(x/24+grain1*.14,y/22-broad)
      const u=Math.min(cols-1.001,Math.max(0,x/step-.5+(mark-.5)*1.4))
      const v=Math.min(rows-1.001,Math.max(0,y/step-.5+(grain1-.5)*.54))
      const iu=u|0,iv=v|0,du=u-iu,dv=v-iv
      const t=(iu+cols*iv)*4
      const a=t+4,b=t+cols*4,d=b+4
      const p=(1-du)*(1-dv),q=du*(1-dv),r=(1-du)*dv,s=du*dv
      const slope=base[t+3]*p+base[a+3]*q+base[b+3]*r+base[d+3]*s
      const peak=1-Math.abs(2*rough(x/33-y/79+mark*.69,y/62+mark)-1)
      const z=slope*(.56+.66*peak+.36*mark+.12*grain1)+.28*broad+.08*mark
      const band=Math.floor(z*10)
      const edge=band!==Math.floor(left*10)||band!==Math.floor(prev[col]*10)
      const sun=(z-left+z-prev[col])*440
      const light=Math.max(-40,Math.min(42,sun))+(edge?band%4?-11:-24:0)
      const wear=(grain()-.5)*19+(mark-.45)*25+(broad-.6)*16+grain1*7
      // Hill wash and adjacent physical cells are independent. The coast
      // interpolates between cell centers, with a separate waterline so
      // one-cell islets and notches read even under the unknown-ground veil.
      const w0=Math.min(cols-1.001,Math.max(0,x/step-.5))
      const h0=Math.min(rows-1.001,Math.max(0,y/step-.5))
      const k=(w0|0)+cols*(h0|0),dx=w0%1,dy=h0%1
      const barrier=lerp(lerp(block[k],block[k+1],dx),lerp(block[k+cols],block[k+cols+1],dx),dy)
      const level=Math.abs(barrier)+(grain1-.5)*.12
      if(level>.48){
        const shade=barrier>0?'water':'scarp'
        const trim=level<.61?30:level<.7?-14:0
        const ripples=Math.sin(y*1.6+mark*4)>.91&&grain1>.4
        const tint=trim+(barrier>0?wear*.65+(ripples?14:0):
          wear+light*.75+(Math.cos((y+x*.53+mark*8)*2.4)>.4?16:-6))
        for(let m=0;m<3;m++)buf[i+m]=palette[shade][m]+tint
      }else{
        const farm=cell.id==='farm'&&mark>.36&&Math.floor((x-y*.27)*.42)%3===0
        const tint=wear+light-(farm?8:0)+(level>.35?level>.41?23:-18:0)
        for(let m=0;m<3;m++)buf[i+m]=base[t+m]*p+base[a+m]*q+base[b+m]*r+base[d+m]*s+tint
      }
      prev[col]=left=z
      buf[i+3]=255
    }
  }
  g.putImageData(print,0,0)
}
function inks(g,table){
  g.lineJoin='round'
  // Sparse engraving from the same field. No outposts, lures or roads are
  // put on the stock before the party learns about them.
  const rng=random(table.spec.seed^1119)
  g.lineWidth=1.1
  for(let n=0;n<1420;n++){
    const x=16+rng()*(W-32),y=16+rng()*(H-32)
    const spot=table.at([x,y])
    if(spot.road||!spot.rate)continue
    g.beginPath()
    if(spot.id==='pine'){
      for(let k=0;k<3;k++){
        const u=x+k*4-4,v=y+(k===1?-2:0)
        g.moveTo(u-2,v+2);g.lineTo(u,v-2);g.lineTo(u+2,v+2)
        g.moveTo(u,v-1);g.lineTo(u,v+3)
      }
      g.strokeStyle='#142c2199'
    }else if(spot.id==='scree'){
      g.moveTo(x-4,y+2);g.lineTo(x,y-4);g.lineTo(x+4,y+2)
      g.moveTo(x,y-3);g.lineTo(x-1,y+1)
      g.strokeStyle='#382e25a1'
    }else if(spot.id==='salt'||spot.id==='wash'){
      g.moveTo(x-4,y);g.lineTo(x+2,y);g.moveTo(x+2,y+2);g.lineTo(x+5,y+2)
      g.strokeStyle=spot.id==='salt'?'#f9dfac91':'#66393177'
    }else continue
    g.stroke()
  }
  // Tributaries are seasonal fords. Only blue, closed water is a barrier.
  for(const path of [
    'M164 21 Q190 66 179 83 T191 116 Q200 143 215 147 L220 176 M245 201 Q271 253 233 285 T239 341 Q233 397 260 432 T291 482 L260 542 T313 600',
    'M814 35 Q783 44 741 93 T636 98 L589 102 M568 117 Q520 114 489 139 T438 172 Q397 167 372 212',
    'M456 352 Q478 351 496 381 M541 372 Q581 388 592 416 L616 438 M853 471 Q759 426 738 433 Q717 412 696 435 Q655 466 637 431']){
    g.lineWidth=3;g.strokeStyle='#776c4299';g.stroke(new Path2D(path))
    g.strokeStyle='#66999d';g.lineWidth=1.35;g.stroke(new Path2D(path))
  }
  // Draw a print register, not a coordinate grid that implies degrees.
  g.font='10px ui-monospace,monospace';g.textAlign='center'
  for(let x=40;x<W-16;x+=80){
    g.fillStyle='#ede5ba2b';g.fillRect(x,10,1,H-20)
    g.fillStyle='#ffe8afcb';g.fillText(x,x,21)
    for(let y=40;y<H-10;y+=80){
      g.fillStyle='#ffebbf55';g.fillRect(x-3,y,7,1);g.fillRect(x,y-3,1,7)
    }
  }
  for(let y=40;y<H-10;y+=80){
    g.fillStyle='#ede5ba19';g.fillRect(10,y,W-20,1)
    g.fillStyle='#ede8bcc4';g.fillText(H-y,23,y+3)
  }
  function name(label,x,y,angle){
    g.save();g.translate(x,y);g.rotate(angle);g.font='italic 15px Georgia,serif'
    g.fillStyle='#e1e1b991';g.strokeStyle='#282e23a1';g.lineWidth=2
    g.strokeText(label,0,0);g.fillText(label,0,0);g.restore()
  }
  name('C A S C A D E S',282,111,1.3)
  name('B L A C K   R O C K',647,84,-.23)
  name('H u m b o l d t   B a s i n',722,395,-.14)
  name('H i g h   S i e r r a',379,450,1.18)
  name('S a c r a m e n t o   V a l l e y',228,462,1.32)
  name('C o a s t   R a n g e',96,270,1.49)
  name('W a r n e r   R i m',440,54,-.14)
  const vignette=g.createRadialGradient(440,290,155,440,290,566)
  vignette.addColorStop(0,'#0e120e00');vignette.addColorStop(.8,'#060a081c');vignette.addColorStop(1,'#060a086e')
  g.fillStyle=vignette;g.fillRect(0,0,W,H)
  g.strokeStyle='#d2c59999';g.lineWidth=1;g.strokeRect(9.5,9.5,W-19,H-19)
  g.strokeStyle='#121f198e';g.lineWidth=4;g.strokeRect(14,14,W-28,H-28)
}
export function survey(canvas,routes={sites:{},links:[]}){
  const scale=1.5,w=canvas.width=W*scale,h=canvas.height=H*scale
  const g=canvas.getContext('2d'),table=chart(routes)
  plate(g,w,h,scale,table)
  g.setTransform(scale,0,0,scale,0,0)
  inks(g,table)
  g.resetTransform()
}

if(typeof WorkerGlobalScope!=='undefined'&&self instanceof WorkerGlobalScope){
  self.onmessage=({data})=>{
    const canvas=new OffscreenCanvas(W,H)
    survey(canvas,data)
    const bitmap=canvas.transferToImageBitmap()
    self.postMessage(bitmap,[bitmap])
  }
}
