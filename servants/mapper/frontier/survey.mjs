// Draw the survey paper once, under the live SVG. Synthetic relief follows
// the coast and three spines. It carries no hidden settlement information.
import {esc} from '../forms.mjs'
import {line,links} from './roads.mjs'
const W=920,H=600
const mix=(a,b,t)=>a+(b-a)*t
function random(s){
  return ()=>((s=Math.imul(1664525,s)+1013904223>>>0)/4294967296)
}
function field(){
  const next=random(7742274)
  const lattice=new Float32Array(128*128).map(()=>next())
  const u=i=>lattice[i&16383]
  const curve=t=>t*t*(3-2*t)
  return (x,y)=>{
    const a=Math.floor(x),b=Math.floor(y),i=a&127|(b&127)<<7
    return mix(mix(u(i),u(i+1),curve(x-a)),mix(u(i+128),u(i+129),curve(x-a)),curve(y-b))
  }
}
const sq=x=>x*x
export function survey(canvas){
  const scale=1.5,w=canvas.width=W*scale,h=canvas.height=H*scale
  const g=canvas.getContext('2d')
  const f=field(),grain=random(227404)
  const plate=g.createImageData(w,h)
  const data=plate.data,prev=new Float32Array(w)
  for(let b=0;b<h;b++){
    const y=b/scale
    let left=0
    const coast=7+y*.099+20*Math.sin(y*.031)
    for(let a=0;a<w;a++){
      const x=a/scale
      const rock=f(x/18,y/20)+.39*f(x/7,y/7)+.15*f(x/3,y/3)
      const broad=f(x/88+11,y/84)
      const dune=f(x/32+3,y/40)-.5
      const spine=x-330-(y-300)*.245
      const mountain=.8*Math.exp(-sq((x-coast-84)/40))+
        1.45*Math.exp(-sq((spine+36*Math.sin(.015*y)+dune*8)/56))+
        .7*Math.exp(-sq((x-631+y*.09+18*Math.sin(.03*y))/32))+
        .79*Math.exp(-sq((x-829+y*.177)/65))
      const water=x<coast+dune*12+rock*3||sq((x-575+dune*23)/24)+sq((y-106+rock*15)/39)<1||
        sq((x-401+dune*13)/12)+sq((y-551+rock*8)/27)<1
      const z=broad*1.7+dune*.85+rock*.28+mountain*(.9+rock*.73+1.1*dune)
      const height=Math.floor(z*4.8)
      const edge=height!==Math.floor(left*4.8)||height!==Math.floor(prev[a]*4.8)
      const light=Math.max(-23,Math.min(32,(z-left+z-prev[a])*82))
      const news=(z*8.2+light*.82+(edge?-9:0))
      const wear=(grain()-.5)*13+(rock-.75)*6
      const i=(b*w+a)*4
      data[i]=water?20+wear:37+news+wear
      data[i+1]=water?43+wear:48+news*.94+wear
      data[i+2]=water?45+wear:37+news*.66+wear
      data[i+3]=255
      prev[a]=left=z
    }
  }
  g.putImageData(plate,0,0)
  g.scale(scale,scale)
  // Old state line, intermittent water and the gorge.
  for(const path of [
    'M201 0 Q236 40 224 57 T206 95 Q198 109 215 111 T230 147 C265 174 209 184 233 198 S198 242 221 262 Q234 267 220 279 T221 309 Q185 344 204 375 T240 420 T238 457 L246 483 T243 546 Q234 575 267 602',
    'M678 19 C648 59 705 85 638 93 T565 117 C520 110 495 149 456 171 S416 174 384 221',
    'M385 509 C390 484 470 487 456 470 Q452 459 497 477 T546 454 Q576 451 569 415 T618 384']){
    g.strokeStyle='#788e7e77';g.lineWidth=2;g.stroke(new Path2D(path))
    g.strokeStyle='#213a3c';g.lineWidth=1;g.stroke(new Path2D(path))
  }
  g.setLineDash([11,4,1,4]);g.strokeStyle='#c2cba055'
  g.stroke(new Path2D('M404 0 V432 L634 603'))
  g.setLineDash([])
  g.font='10px ui-monospace,monospace'
  g.textAlign='center'
  for(let x=12;x<W;x+=64){
    g.fillStyle='#e8e6c912';g.fillRect(x,10,1,H-20)
    g.fillStyle='#d7d6b273';g.fillText(String(43+(x-12)/64),x+32,22)
    for(let y=43;y<H;y+=64){g.fillRect(x-2,y,5,1);g.fillRect(x,y-2,1,5)}
  }
  for(let y=43;y<H;y+=64){
    g.fillStyle='#c4caa813';g.fillRect(10,y,W-20,1)
    g.fillStyle='#d7d6b273';g.fillText(String(9-(y-43)/64),19,y+31)
  }
  function name(label,x,y,angle){
    g.save();g.translate(x,y);g.rotate(angle);g.font='italic 15px Georgia,serif'
    g.fillStyle='#d8d8b075';g.fillText(label,x<120?15:0,0);g.restore()
  }
  name('C A S C A D E    R A N G E',318,118,1.37)
  name('B L A C K   R O C K',622,135,-.19)
  name('H u m b o l d t   B a s i n',738,392,-.1)
  name('H i g h   S i e r r a',339,466,1.22)
  name('S a c r a m e n t o   V a l l e y',217,479,1.35)
  name('C O A S T',66,274,1.49)
  const vignette=g.createRadialGradient(440,295,245,440,295,575)
  vignette.addColorStop(0,'#0e120e00');vignette.addColorStop(1,'#060a08a0')
  g.fillStyle=vignette;g.fillRect(0,0,W,H)
  g.strokeStyle='#bab69570';g.strokeRect(9.5,9.5,W-19,H-19)
}
function shape(x,y){
  return '<path d="M'+x+' '+(y-8)+' l8 8 -8 8 -8 -8 z"/>'
}
export function plot(svg,routes,road,active,playable,dev=false){
  const drawn=id=>!!road.known[id]&&(routes.sites[id].map||id===road.at)||dev&&!routes.sites[id].hidden
  const trail=l=>'<polyline points="'+line(routes,l).map(p=>p.join(',')).join(' ')+'"/>'
  const marks=['<g class="compass" transform="translate(852,509)"><circle r="29"/><path d="M-36 0H36 M0 -34V35 M-22 -22L22 22 M-22 22L22 -22"/><path fill="#d7c896" d="M0 -34L-7 12L0 5L7 12Z"/><text y="-42" text-anchor="middle">N</text></g>']
  const paths=[]
  for(const l of routes.links)if(drawn(l.a)&&drawn(l.b)){
    const lit=l.a===road.at&&l.b===active||l.b===road.at&&l.a===active
    paths.push('<g class="route'+(lit?' lit':'')+'">'+trail(l)+trail(l)+'</g>')
  }
  for(const [id,p] of Object.entries(routes.sites)){
    if(!drawn(id))continue
    const {x,y}=p
    const home=road.at===id,armed=active===id
    const key=playable.includes(id)?'data-post="'+id+'" role="button" aria-label="'+esc(p.title)+'" tabindex="0"':''
    const offset=id==='wells'?26:id==='gecko'?-25:-23
    const seen=road.visits[id]
    marks.push('<g '+key+' class="pin '+(home?'current':armed?'chosen':seen?'stamped':'')+'">'+
      '<circle cx="'+x+'" cy="'+y+'" r="17" opacity="0"/>'+
      (home||seen?'<circle cx="'+x+'" cy="'+y+'" r="6"/>':shape(x,y))+
      '<text x="'+x+'" y="'+(y+offset)+'" text-anchor="middle">'+esc(p.title)+(dev&&!p.map?' [plan]':'')+'</text></g>')
  }
  svg.innerHTML=paths.join('')+marks.join('')+
    '<g id="you"><circle r="16"/><circle r="9"/><path d="M0 -5 L4 3 L0 1 L-4 3Z"/></g>'
  const trip=road.trip
  const edge=trip&&links(routes,road.at).find(e=>e.b===trip.to)
  const start=routes.sites[road.at]
  const points=edge?line(routes,edge):[[start.x,start.y]]
  let length=0
  const dist=points.map(([x,y],i)=>i?length+=Math.hypot(x-points[i-1][0],y-points[i-1][1]):0)
  const marker=svg.querySelector('#you')
  return ratio=>{
    const at=Math.min(1,ratio)*length
    const i=dist.findIndex(n=>n>=at)
    const p=points[Math.max(0,i-1)],q=points[i],f=i?(at-dist[i-1])/(dist[i]-dist[i-1]):0
    marker.setAttribute('transform','translate('+mix(p[0],q[0],f)+','+mix(p[1],q[1],f)+') rotate('+
      (i?Math.atan2(q[1]-p[1],q[0]-p[0])*180/Math.PI+90:0)+')')
  }
}
