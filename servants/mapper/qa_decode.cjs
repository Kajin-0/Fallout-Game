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
  }
},'game.html')
