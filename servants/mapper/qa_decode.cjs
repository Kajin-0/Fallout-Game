'use strict'
// Compare the same input bytes and resampling settings on both paths.
// No file fixtures or cross-origin permission are needed.
const {boot}=require('./checks.cjs')
boot(async({engine,p,pass,assert,url})=>{
  for(const type of ['worker','inline','unsupported']){
    if(type!=='worker'){
      if(type==='unsupported')await p.addInitScript(()=>Object.defineProperty(window,'Worker',{value:undefined}))
      await p.goto(new URL('game.html'+(type==='inline'?'?decode=inline':''),url).href)
    }
    const f=await engine()
    const stats=await f.evaluate(async()=>{
      const c=mapperSession.bitmaps
      const jobs=[art.cast.Vault,art.reactions.Vault,cityCast.page('LongHairJacket')]
      const counts=[]
      const pixels=im=>{
        const el=document.createElement('canvas')
        el.width=im.width;el.height=im.height
        const g=el.getContext('2d',{willReadFrequently:true})
        g.drawImage(im,0,0)
        const bytes=g.getImageData(0,0,im.width,im.height).data
        el.width=0
        return bytes
      }
      const before=c.stats().decoder
      for(const im of jobs){
        const source=await (await fetch(im.src)).blob()
        for(const arg of [[0,0,Math.min(640,im.width),Math.min(1260,im.height)],
          [{resizeWidth:Math.ceil(im.naturalWidth*.44),resizeHeight:Math.ceil(im.naturalHeight*.44),resizeQuality:'high'}]]){
          const a=await createImageBitmap(source,...arg),b=await c.bitmap(source,...arg)
          const x=pixels(a),y=pixels(b)
          let delta=0,opaque=0
          for(let k=0;k<x.length;k++){
            if(x[k]!==y[k])delta++
            if(k%4===3&&y[k])opaque++
          }
          counts.push([x.length/4,delta,opaque])
          a.close();b.close()
        }
      }
      return {before,after:c.stats().decoder,counts}
    })
    const {before,after,counts}=stats
    assert.equal(after.mode,type==='worker'?'worker':'inline')
    if(type==='worker'){
      assert(after.resized-before.resized>=3&&after.pages-before.pages>=3)
      assert.equal(after.fallback,0)
    }else assert(after.fallback-before.fallback>=6)
    assert.equal(counts.length,6)
    for(const [pixels,delta,opaque] of counts)assert(pixels&&opaque&&!delta)
    pass(type+' crop and resize RGBA',stats)
    const check=await p.evaluate(async map=>{
      const {cutBank,bankEdge}=await import('./excavation.mjs')
      if(await cutBank({...map,indoor:false})||await cutBank({...map,width:8192,height:8192}))throw Error('Unbounded edge')
      const request=cutBank(map)
      if(await cutBank(map))throw Error('Duplicate worker')
      const image=await request
      if(!image)return null
      const pixels=layer=>{
        const c=document.createElement('canvas')
        c.width=map.width;c.height=map.height
        const g=c.getContext('2d',{willReadFrequently:true})
        g.fillStyle='#78604a'
        g.fillRect(0,0,c.width,c.height)
        if(layer)g.drawImage(layer,0,0)
        else bankEdge(g,map)
        return g.getImageData(0,0,c.width,c.height).data
      }
      const x=pixels(image),y=pixels()
      image.close()
      let max=0,sum=0,alpha=0,dark=0,stone=0
      for(let i=0;i<x.length;i++){
        const d=Math.abs(x[i]-y[i])
        max=Math.max(max,d);sum+=d
        if(i%4===3)alpha+=d
        if(i%4===0){
          if(y[i]<30)dark++
          if(y[i]===120)stone++
        }
      }
      return {pixels:x.length/4,max,mean:sum/x.length,alpha,dark,stone}
    },await f.evaluate(async()=>{
      const {page}=await import('/mapper/project.mjs')
      const {width,height,boundary,indoor}=page(mapperSession.root,'under')
      return {width,height,boundary,indoor}
    }))
    pass(type+' underground boundary over stone',check)
    if(type==='worker'){
      assert(check&&check.dark&&check.stone)
      // Compositing the translucent edge in its own layer rounds
      // premultiplied RGB once. No pixel may change by two levels.
      assert(check.max<=1&&check.alpha===0)
    }else assert.equal(check,null)
    if(type==='worker'){
      const timing=await p.evaluate(async map=>{
        const {loadKit,floorPass}=await import('./render.mjs')
        const {prepare}=await import('./session.mjs')
        const kit=await loadKit({lazy:true,stream:true})
        let key
        const cold={read(k){key=k},write(){}}
        const first=await prepare(map,kit,cold)
        const scene=first.zone.mapper.scene
        let canResume=false
        const partial=floorPass(scene,kit.art,null,()=>{canResume=true})
        while(!canResume)if(partial.next().done)throw Error('No time to resume')
        const draft={key,scene,partial}
        const next=await prepare(map,kit,cold,draft)
        const pixels=zone=>zone.mapper.ground.getContext('2d').getImageData(0,0,map.width,map.height).data
        const a=pixels(first.zone),b=pixels(next.zone)
        if(a.some((x,i)=>x!==b[i]))throw Error('Finishing the work in a second interval changed the floor')
        const door=map.objects.find(o=>o.door)
        door.door.open=!door.door.open
        const after=await prepare(map,kit,cold,{...draft,partial})
        return {pixels:a.length/4,resumed:next.timing.resumed,spent:!draft.partial,
          stale:after.timing.resumed||after.timing.staged}
      },await f.evaluate(()=>mapperSession.map))
      assert(timing.pixels>0&&timing.resumed&&timing.spent&&!timing.stale)
      pass('A crossing may finish a floor once. A changed door invalidates it',timing)
    }
  }
},'game.html')
