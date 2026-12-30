'use strict'
// Run once with the shipping kit and once per private registered_paint
// overlay. No story state, graphics driver patches or screenshot resizing.
const fs=require('node:fs')
require('./checks.cjs').boot(async({p,pass,file,assert})=>{
 const density=Number(process.env.PAINT_DENSITY||1)
 const data=await p.evaluate(async()=>{
  const W=await import('./world.mjs'),R=await import('./render.mjs')
  const ids=['handcart','steri-bin','green-locker','frame','rail','sv-s1211-1200']
  const kit=await R.loadKit({lazy:true,survey:true})
  const {reg,art}=kit
  await kit.prepare(ids)
  const map=W.blank(reg)
  const pieces=ids.slice(0,5).map((proto,i)=>({id:'check-'+i,proto,x:340+i*210,y:708}))
  const scene=W.compilePlay({...map,objects:pieces},reg)
  const edit=pieces.map(o=>(W.describePlacement||W.describe)(o,reg,map))
  const game=pieces.map(o=>scene.ids.get(o.id))
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=480
  const g=canvas.getContext('2d',{willReadFrequently:true})
  const pics={}
  function draw(e,label,k,step=null){
   g.resetTransform();g.clearRect(0,0,480,480)
   g.setTransform(k,0,0,k,240-e.anchor.x*k,330-e.anchor.y*k)
   R.drawPiece(g,e,art,0,1,0,null,false,step)
   const rgba=g.getImageData(0,0,480,480).data
   let l=480,t=480,r=-1,b=-1
   for(let j=3;j<rgba.length;j+=4)if(rgba[j]>=64){
    const x=(j>>2)%480,y=Math.floor((j>>2)/480)
    l=Math.min(l,x);t=Math.min(t,y);r=Math.max(r,x);b=Math.max(b,y)
   }
   if(label)pics[label]=canvas.toDataURL().split(',')[1]
   return [l,t,r,b]
  }
  const k=759.375*12/(380*32)
  const rows=game.map((e,i)=>{
   const id=e.p.id,a=art.get(id),mask=e.source?a.registered:a
   const editor=draw(edit[i],'editor-'+id,k),play=draw(e,'play-'+id,k)
   const survey=e.loose?draw(W.describe(e.o,reg,{survey:{}}),null,k):null
   const views=[608.5,569.53125,854.28125,759.375].map(height=>{
    const scale=height*12/(380*32)
    const projected=draw(e,null,scale)
    if(String(projected)!==String(draw(edit[i],null,scale)))throw Error('brush drift '+id)
    return projected
   })
   const frames=[]
   if(a.travel){
    const part={...e,o:{...e.o,door:{leaf:'staff-door-u'},container:{}}}
    for(let j=0;j<a.travel.count;j++)frames.push(draw(part,id+'-'+j,k,j))
   }
   return {id,editor,play,survey,frames,views,rect:e.rect,pin:e.pivot,
     density:a.image.width/e.p.pixels[0],strip:a.travel?.density??1,
     hit:[.25,.5,.75].map(x=>mask.alpha(x,.6))}
  })
  const cycle=ids.at(-1)
  const ratio=art.get(cycle).strip.width/(reg.get(cycle).loop.count*(reg.get(cycle).coat?.base||reg.get(cycle)).pixels[0])
  return {rows,pics,ratio}
 })
 const {rows,pics,ratio}=data
 for(const [id,bytes] of Object.entries(pics))fs.writeFileSync(file(id+'.png'),Buffer.from(bytes,'base64'))
 fs.writeFileSync(file('registration.json'),JSON.stringify(rows))
 for(const row of rows){
  assert(row.play[2]>row.play[0],row.id)
  assert.deepEqual(row.editor,row.play,row.id)
  if(row.survey)assert.deepEqual(row.survey,row.play,row.id)
  assert.equal(row.density,row.id==='steri-bin'?1:density,row.id)
  if(row.frames.length)assert.equal(row.strip,density,row.id)
 }
 assert.equal(ratio,density)
 if(process.env.PAINT_CONTROL){
  const control=JSON.parse(fs.readFileSync(process.env.PAINT_CONTROL))
  for(const [i,row] of rows.entries()){
   // Both modes already passed exact equality within a build. Compare
   // projection and contact exactly, raster boundaries to one pixel.
   const geometry=({id,rect,pin,hit})=>({id,rect,pin,hit})
   const bounds=({views,frames})=>[...views,...frames].flat()
   const before=bounds(control[i]),after=bounds(row)
   assert.deepEqual(geometry(row),geometry(control[i]))
   assert.equal(before.length,after.length)
   assert(after.every((n,j)=>Math.abs(n-before[j])<=1),row.id)
  }
 }
 pass('Editor, play, animation and texture density',rows)
})
