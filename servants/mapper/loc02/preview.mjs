// Display only. Never write overlay marks into the proposed map.
import {project,diamond,hex} from '../world.mjs'
import {path} from '../render.mjs'
export function frameField(view,canvas,map,[l,t,r,b]){
  const corners=[[l,t],[r+1,t],[l,b+1],[r+1,b+1]].map(p=>project(map,...p))
  const x=corners.map(c=>c.x),y=corners.map(c=>c.y)
  const width=Math.max(...x)-Math.min(...x),height=Math.max(...y)-Math.min(...y)
  const cx=canvas.clientWidth/2,cy=canvas.clientHeight/2
  const middle=project(map,(l+r+1)/2,(t+b+1)/2)
  const zoom=Math.max(.025,Math.min((cx*2-32)/(width+240),(cy*2-36)/(height+300),1))
  Object.assign(view.cam,{zoom,x:cx-middle.x*zoom,y:cy-(middle.y-80)*zoom})
}
export function suitability(map,fields,roads){
  return (g,z)=>{
    g.save()
    for(const [u,v,,,,,,fit,,,keep] of fields){
      g.fillStyle=keep?'#1d2436a0':fit?'rgba(44,204,139,'+(.08+.72*fit/100)+')':'#c4342790'
      path(g,diamond(map,u,v));g.fill()
    }
    const pt=([u,v])=>project(map,u+.5,v+.5)
    for(const [lane,color] of [[roads.public,'#fff5be'],[roads.service,'#ff984c']]){
      g.lineJoin='round';g.lineCap='round';g.beginPath()
      for(const {x,y} of lane.path.map(pt))g.lineTo(x,y)
      g.strokeStyle='#102923';g.lineWidth=5/z;g.stroke()
      g.strokeStyle=color;g.lineWidth=2.5/z;g.stroke()
    }
    const [u,v]=roads.lot.center
    path(g,[[-2,-2],[3,-2],[3,3],[-2,3]].map(([i,j])=>project(map,u+i,v+j)))
    g.strokeStyle='#74fff3';g.lineWidth=2/z;g.stroke()
    g.restore()
  }
}

// Lines stay in floor coordinates through camera drags, floor changes and zoom.
export function routes(map,ward){
  return (g,z)=>{
    if(!ward)return
    g.save()
    for(const p of ward.front){
      const [u,v,r,b]=p.rect
      const corners=[[u,v],[r+1,v],[r+1,b+1],[u,b+1]].map(c=>project(map,...c))
      path(g,corners)
      g.fillStyle='#0b29227d';g.fill()
      g.strokeStyle='#97e6dd';g.lineWidth=1.3/z;g.stroke()
    }
    const palette={haul:'#ffc068',trunk:'#fff7d0',caravan:'#e8c186',foot:'#d8e9fb',lane:'#faead1',alley:'#80ddd3'}
    for(const l of ward.lines){
      g.beginPath();g.lineJoin='round';g.lineCap='round'
      for(const [u,v] of l.points){const p=project(map,u+.5,v+.5);g.lineTo(p.x,p.y)}
      const width=['trunk','haul','caravan'].includes(l.kind)?3:1.6
      g.strokeStyle='#112126';g.lineWidth=(width+2)/z;g.stroke()
      g.strokeStyle=palette[l.kind];g.lineWidth=width/z;g.stroke()
    }
    for(const p of ward.front){
      const [u,v]=p.wall,{x,y}=project(map,u+.5,v+.5)
      g.fillStyle='#fff2b3';g.strokeStyle='#101817';g.lineWidth=1.5/z
      g.beginPath();g.arc(x,y,3.5/z,0,Math.PI*2);g.fill();g.stroke()
      g.font='bold '+12/z+'px sans-serif';g.textAlign='center'
      g.lineWidth=4/z;g.strokeText(p.id,x,y-8/z);g.fillText(p.id,x,y-8/z)
    }
    g.restore()
  }
}

// Show the two pads of the *incoming* link alongside this station's
// operator. Multiple destinations on a single car share one set of dots.
export function landings(map,manifest){
  const legs=manifest.flights.filter(a=>a.map===map.id)
  const ward=manifest.districts?.find(w=>w.map===map.id)
  const street=routes(map,ward)
  const level=manifest.below?.find(l=>l.map===map.id)
  return (g,z)=>{
    street(g,z)
    g.save()
    const ports=new Set()
    for(const leg of legs){
      if(ports.has(String(leg.work)))continue
      ports.add(String(leg.work))
      g.beginPath()
      for(const h of leg.path){const {x,y}=hex(map,...h);g.lineTo(x,y)}
      g.strokeStyle='#1f2928';g.lineWidth=4/z;g.stroke()
      g.strokeStyle='#ffd988';g.lineWidth=1.7/z;g.stroke()
      for(const [h,color]of [[leg.work,'#ffc059'],[leg.arrival,'#fffcdf'],[leg.peer,'#63ffe6']]){
        const {x,y}=hex(map,...h)
        g.fillStyle=color;g.strokeStyle='#15232d';g.lineWidth=1.3/z
        g.beginPath();g.arc(x,y,3/z,0,Math.PI*2);g.fill();g.stroke()
      }
    }
    for(const job of manifest.labor?.wards.find(w=>w.id===map.id)?.jobs||[]){
      for(const [h,color]of [[job.bed.cell,'#99ceff'],[job.position,'#ff98b3']]){
        const {x,y}=hex(map,...h)
        g.fillStyle=color;g.strokeStyle='#15232d';g.lineWidth=1/z
        g.fillRect(x-3/z,y-3/z,6/z,6/z);g.strokeRect(x-3/z,y-3/z,6/z,6/z)
      }
    }
    for(const v of level?.visits||[]){
      const {x,y}=hex(map,...v.face)
      g.fillStyle='#ff9aac';g.strokeStyle='#15232d';g.lineWidth=1/z
      g.fillRect(x-3/z,y-3/z,6/z,6/z);g.strokeRect(x-3/z,y-3/z,6/z,6/z)
    }
    g.restore()
  }
}
