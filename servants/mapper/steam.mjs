// A pressure curtain is a moving visibility mask. The floor, hearing,
// explosive force and animation assets do not change with the valve.
// Sight and fire use the very same projected interval as the painted mist.
export function checkCurtains(map,check,key){
  if(!map.steam)return
  const point=p=>Array.isArray(p)&&p.length===2&&p.every((x,k)=>Number.isFinite(x)&&x>=0&&x<=(k?map.height:map.width))
  check(Array.isArray(map.steam)&&map.steam.length<=8,'Too many vents on '+map.id)
  for(const {a,b,key:id,off} of map.steam)check(point(a)&&point(b)&&key(id)&&(!off||key(off))&&
    Math.hypot(a[0]-b[0],a[1]-b[1])>20,'Invalid vent on '+map.id)
}
// The fluid stroke and the cause of an obstructed shot both intersect the
// ground plane. Lines that end on the jet remain blocked from either end.
export function screenHit(a,b,{a:[x,y],b:[u,v],key:id}){
  const dx=b.x-a.x,dy=b.y-a.y,l=u-x,h=v-y,d=l*dy-h*dx
  if(Math.abs(d)<1e-7)return
  const t=(l*(y-a.y)-h*(x-a.x))/d,p=((a.x-x)*dy-(a.y-y)*dx)/d
  if(t<0||t>1||p<0||p>1)return
  return {id,t,x:a.x+t*dx,y:a.y+t*dy,name:'White steam',opacity:1}
}
export function pulse(t){
  // Two short strokes, then one long stroke.
  const time=t%12
  const k=time<3?0:time<6?1:2
  const ms=time-3*k,run=k===2?3.4:1.15
  const alpha=Math.max(0,Math.min(1,(ms-.2)*4,(run+.68-ms)*4))
  return {index:k,alpha,blind:alpha>=.5}
}
// Reuse two soft stamps. The fine ground line identifies the blind even
// on low contrast floors. Cloud drift is cosmetic and never enters aim.
let plume,edge
function cloud(ctx,core,halo){
  const c=ctx.canvas.ownerDocument?.createElement('canvas')||new OffscreenCanvas(128,128)
  c.width=c.height=128
  const g=c.getContext('2d'),fill=g.createRadialGradient(64,64,1,64,64,62)
  fill.addColorStop(0,core);fill.addColorStop(.55,halo);fill.addColorStop(1,'#e4edf200')
  g.fillStyle=fill;g.fillRect(0,0,128,128)
  return c
}
function mist(ctx,{a:[x,y],b:[u,v]},t,alpha){
  if(alpha<.02)return
  ctx.save()
  ctx.strokeStyle='#ede8d8'
  ctx.lineWidth=5
  ctx.globalAlpha=alpha*.64
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke()
  const n=Math.ceil(Math.hypot(u-x,v-y)/22)
  plume??=cloud(ctx,'#fdf7e8da','#d2e3e9a5')
  edge??=cloud(ctx,'#dce8f1aa','#c2d9e468')
  for(let i=0;i<=n;i++){
    const d=i/n
    const a=x+d*(u-x),b=y+d*(v-y)
    const wind=8*Math.sin(i*7.91+t*1.5)
    ctx.globalAlpha=alpha
    ctx.drawImage(edge,a-24,b-84,48,106)
    ctx.drawImage(plume,a-31,b-127+wind,72,137)
    for(let layer=0;layer<3;layer++){
      const f=(t*.69+i*.217+layer/3)%1
      const w=40+99*f
      ctx.globalAlpha=alpha*(1-Math.pow(f,1.9))
      ctx.drawImage(layer?edge:plume,a-w*.5+wind+31*f,b-39-173*f-w*.57,w,w*1.18)
    }
  }
  ctx.restore()
}
export function curtains(list){
  let seconds=0,round=0,time=0
  let event=pulse(0),active=list
  return {
    get state(){return event},
    get live(){return !!active.length},
    tick(dt,flags,combat){
      if(active.some(c=>flags[c.off])||active.length!==list.length&&list.some(c=>!flags[c.off]&&!active.includes(c)))
        active=list.filter(c=>!flags[c.off])
      seconds+=dt
      // Combat freezes exposure until the next complete round. Waiting
      // with the cursor on a target must never change a committed hit.
      if(!combat?.active){time+=dt;round=0}
      else if(combat.round!==round){
        if(round)time+=2.5
        round=combat.round
      }
      event=pulse(time)
    },
    trace(a,b,channel,hit){
      if(!event.blind||!['shot','sight'].includes(channel))return hit
      for(const c of active){
        const steam=screenHit(a,b,c)
        if(steam&&(!hit||steam.t<hit.t))hit=steam
      }
      return hit
    },
    draw(items,g){
      if(event.alpha)for(const c of active){
        items.push({y:Math.max(c.a[1],c.b[1])+15,draw:()=>mist(g,c,seconds,event.alpha)})
      }
    }
  }
}
