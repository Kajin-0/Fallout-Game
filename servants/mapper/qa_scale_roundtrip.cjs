'use strict'
// A controlled pose on the live field, including the installed appearance,
// current atlas page and its transparent borders. The ruler is independent
// of sprite frame dimensions and of the district's requested height.
const {boot}=require('./checks.cjs')
const {district}=require('./district_driver.cjs')
function raster(){
 // A stationary player can still be in free/Survey. Wait for the live
 // field clock before changing the facing. Check and draw in the same
 // browser turn so a new idle cue cannot land between them.
 // Return a synchronous falsy value here. A Promise is truthy to
 // waitForFunction even when it later resolves to null.
 if(window.fieldFidgets.age(player)>=0)return null
 const z=SERVANTS_ZONES[ACTIVE_ZONE_ID],old=ctx.drawImage,cv=document.createElement('canvas')
 cv.width=cv.height=512
 const g=cv.getContext('2d',{willReadFrequently:true}),k=canvas.getBoundingClientRect().height/canvas.height
 const calls=[],layers=[]
 // Cached frames may occupy a small page with a new origin. Compare
 // the unscaled source pixels, independent of page packing and zoom.
 const src=document.createElement('canvas')
 const raw=src.getContext('2d',{willReadFrequently:true})
 const b={dir:player.dir,row:player.row}
 player.dir=1;player.row=0
 try{
  ctx.drawImage=function(image,...v){
   const m=this.getTransform()
   if(this.globalAlpha<.9||Math.abs(m.b)+Math.abs(m.c)>.01)return
   const [sx,sy,w,h]=v
   src.width=w;src.height=h
   raw.drawImage(image,sx,sy,w,h,0,0,w,h)
   layers.push(crypto.subtle.digest('SHA-256',raw.getImageData(0,0,w,h).data)
    .then(hash=>[w,h,...new Uint8Array(hash)]))
   calls.push([image.width,image.height,...v.map(x=>+x.toFixed(2)),m.e,m.f])
   g.setTransform(k*m.a,0,0,k*m.d,256+(m.e-player.x)*k,326+(m.f-player.y)*k)
   g.drawImage(image,...v)
  }
  ctx.save();ctx.resetTransform();unit(player,0)
 }finally{ctx.restore();ctx.drawImage=old;Object.assign(player,b)}
 const pix=g.getImageData(0,0,512,512).data
 let l=512,r=-1,t=512,bottom=-1
 for(let j=3;j<pix.length;j+=4)if(pix[j]>=64){
  const x=(j>>2)%512,y=j>>11
  l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);bottom=Math.max(bottom,y)
 }
 const fieldHeight=field.getBoundingClientRect().height
 const result={zone:z.id,body:playerSkin(),height:armorSize,fieldHeight,k,rendered:[r-l+1,bottom-t+1],foot:bottom-326,calls,pitch:[HEX_DX*k,HEX_DY*k],intervals:fieldHeight/(HEX_DY*k)}
 return Promise.all(layers).then(hashes=>({...result,layers:hashes}))
}
boot(async({p,assert,pass})=>{
 const d=await district(p)
 await d.pick(/^Take /)
 await d.still()
 let reference
 for(const [width,height] of [[1024,768],[1280,720],[1920,1080],[1536,960]]){
  await p.setViewportSize({width,height})
  await d.frames(4)
  let first
  for(const id of ['outerCourtyard','vcOrchard','outerCourtyard']){
   const before=await d.ev(id=>{
    // Fixture crossing via the normal district installer, independent
    // of the claim clock, worker schedules and walk-to-exit tests.
    if(id!==ACTIVE_ZONE_ID)travelToZone(id,undefined,true)
    return [player.x,player.y]
   },id)
   await d.frames(4)
   // district.wait bounds the wait. Never retry a measured mismatch.
   const sample=await d.wait(raster)
   const r=await sample.jsonValue()
   await sample.dispose()
   assert.equal(r.zone,id)
   assert(Math.abs(r.intervals-380/12)<.001)
   assert(r.calls.length&&r.rendered[1]>r.pitch[1]*4)
   reference??=r.layers
   assert.deepEqual(r.layers,reference,'Different pose at '+id+' '+width+' × '+height)
   first??=r
   assert.equal(r.body,first.body)
   assert(r.rendered.every((n,j)=>Math.abs(n-first.rendered[j])<=1),JSON.stringify(r))
   assert(Math.abs(r.foot-first.foot)<=1)
   assert.deepEqual(await d.ev(()=>[player.x,player.y]),before)
   pass(width+' × '+height,r)
  }
 }
},'frontier.html?m01=1')
