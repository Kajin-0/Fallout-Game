'use strict'
// Compare the underlying native scene layer with an integer translation.
// HUD, plate and DOM markers are separate layers. Check composition geometry
// as well as actual player, scenery and contact-shadow pixels.
const {boot}=require('./checks.cjs')
const {controls}=require('./field_driver.cjs')
boot(async({p,engine,assert,pass,snap,file})=>{
  const {f,frames,idle,exit,inside,press}=await controls(p,engine,snap)
  const data=[]
  async function compare(label,steps){
    await idle()
    await frames(4)
    const samples=await f.evaluate(steps=>{
      const z=SERVANTS_ZONES[ACTIVE_ZONE_ID]
      const rect=()=>canvas.getBoundingClientRect()
      const capture=(x,y,w,h)=>new Uint32Array(ctx.getImageData(x,y,w,h).data.buffer)
      const rows=[]
      for(const [dx,dy] of steps){
        panBy26(dx,dy)
        renderScene16(0)
        const x=Math.max(0,Math.ceil(-offsetX/sceneScale)),y=Math.max(0,Math.ceil(-offsetY/sceneScale))
        const w=Math.min(WORLD_W-x,Math.floor(lastWidth/sceneScale)-1)
        const h=Math.min(WORLD_H-y,Math.floor(lastHeight/sceneScale)-1)
        const check=mapperViewport.stats()
        if(!check)throw Error('Camera layer inactive')
        if(x<check.x||y<check.y||x+w>check.x+check.w||y+h>check.y+check.h)throw Error('Exposed edge')
        const local=rect(),ox=check.x,oy=check.y
        const a=capture(x-ox,y-oy,w,h)
        mapperViewport.size(z,false)
        canvas.width=WORLD_W;canvas.height=WORLD_H
        renderScene16(0)
        const world=rect()
        const delta=Math.max(Math.abs(world.x+ox*sceneScale-local.x),Math.abs(world.y+oy*sceneScale-local.y))
        const b=capture(x,y,w,h)
        let different=0,changed=0,worst=0,visible=0,peak=0,top=[0,0]
        for(let i=0;i<a.length;i++)if(a[i]!==b[i]){
          different++
          let error=0
          for(let shift=0;shift<32;shift+=8)error=Math.max(error,Math.abs((a[i]>>>shift&255)-(b[i]>>>shift&255)))
          const alpha=a[i]>>>24,beta=b[i]>>>24
          let composite=Math.abs(alpha-beta)
          for(let shift=0;shift<24;shift+=8){
            const dark=Math.round((a[i]>>>shift&255)*alpha/255)-Math.round((b[i]>>>shift&255)*beta/255)
            composite=Math.max(composite,Math.abs(dark),Math.abs(dark-alpha+beta))
          }
          if(composite>3)visible++
          if(composite>peak){peak=composite;top=[x+i%w,y+Math.floor(i/w),a[i].toString(16),b[i].toString(16)]}
          if(error>3)changed++
          worst=Math.max(error,worst)
        }
        mapperViewport.size(z,true);renderScene16(0)
        rows.push({x,y,w,h,delta,different,changed,worst,visible,peak,top,ox,oy,layer:check.w*check.h,full:WORLD_W*WORLD_H})
      }
      return rows
    },steps)
    data.push({label,samples})
    require('node:fs').writeFileSync(file('pixels.json'),JSON.stringify(data,null,2))
    await press('Home');await frames(4);await snap(label)
  }
  const sweep=[[0,0],[-5000,-5000],[44,27],[709,517],[5000,5000],[-965,-329]]
  await compare('yard',sweep)
  await inside('bay')
  await compare('covered',[[0,0],[-131,184],[385,-121]])
  await p.setViewportSize({width:1024,height:768})
  await compare('compact',sweep)
  await p.setViewportSize({width:1728,height:790})
  await exit('square','square')
  await compare('wide',sweep)
  await exit('works','works')
  await compare('works',sweep.slice(0,3))
  const total=data.flatMap(d=>d.samples)
  const sum=k=>total.reduce((n,v)=>n+v[k],0)
  console.log('Pixel report',total.length,total.reduce((n,v)=>n+v.w*v.h,0),sum('different'),sum('changed'),
    'max',Math.max(...total.map(v=>v.worst)),'layer fraction',sum('layer')/sum('full'))
  assert(total.every(t=>t.delta<.01))
  // An integer change of origin can change Canvas coverage rounding at
  // antialiased edges. Straight RGB at alpha=1 can jump from 0 to 255
  // for one level of coverage. Bound actual displayed channel error over
  // both extreme backdrops and retain straight RGBA results separately.
  const pixels=total.reduce((n,t)=>n+t.w*t.h,0)
  const peak=Math.max(...total.map(v=>v.peak))
  console.log('Composited >3',sum('visible'),'of',pixels,'peak',peak)
  assert(peak<=20)
  assert(sum('visible')/pixels<.0001)
  assert(total.every(t=>t.visible/(t.w*t.h)<.0005))
  assert(total.every(t=>t.layer<t.full))
  pass('Native camera layer vs full canvas and pointer crossings',total.length)
},'game.html?surface=local')
