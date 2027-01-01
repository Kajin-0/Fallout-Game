// Display only. Never write overlay marks into the proposed map.
import {project,diamond} from '../world.mjs'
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
