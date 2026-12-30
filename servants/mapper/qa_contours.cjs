'use strict'
// The paint may have a different socket (ground contact or wall mount)
// from the signed engine hex. Exercise both contacts at the same zoom.
const fs=require('node:fs')
require('./checks.cjs').boot(async({p,assert,file,pass})=>{
 const rows=await p.evaluate(async()=>{
  const W=await import('./world.mjs'),R=await import('./render.mjs')
  const {reg,art,prepare}=await R.loadKit({survey:true,lazy:true})
  const aliases=new Map()
  for(const v of reg.values())if(v.coat?.paint){
   const id=v.coat.paint.id
   if(!aliases.has(id))aliases.set(id,[])
   aliases.get(id).push(v)
  }
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=1200
  const g=canvas.getContext('2d',{willReadFrequently:true})
  function ink(e,k){
   const {x,y,w,h}=e.rect
   const l=3-Math.floor(x*k),t=3-Math.floor(y*k)
   const width=Math.ceil(w*k)+8,height=Math.ceil(h*k)+8
   if(width>canvas.width||height>canvas.height)throw Error('Increase probe for '+e.p.id)
   g.resetTransform()
   g.clearRect(0,0,width,height)
   g.setTransform(k,0,0,k,l,t)
   R.drawPiece(g,e,art)
   const data=g.getImageData(0,0,width,height).data
   let left=width,top=height,right=-1,bottom=-1
   for(let i=3;i<data.length;i+=4)if(data[i]>=64){
    const u=(i>>2)%width,v=Math.floor((i>>2)/width)
    left=Math.min(left,u);right=Math.max(right,u)
    top=Math.min(top,v);bottom=Math.max(bottom,v)
   }
   if(right<left||bottom<top)throw Error('Invisible '+e.p.id)
   return [right-left+1,bottom-top+1,left-l,top-t]
  }
  const rows=[]
  for(const p of reg.values()){
   const f=p.frameFit
   if(p.flat)continue // Contiguous floor runs keep their document pitch.
   if(!p.measured?.contour&&(!f||f.control))continue
   const v=f?reg.get(f.alias):(aliases.get(p.id)||[]).find(v=>
    v.projectArt.endsWith('/'+p.measured.source)&&v.tags.includes('turn-0')&&v.tags.includes('key-0'))
   if(!v||f&&v.projectArt!==f.frm)throw Error('Missing reviewed pair '+p.id)
   await prepare([p.id,v.id])
   const [a,b]=[p,v].map(t=>W.describePlacement({proto:t.id,x:0,y:0},reg))
   if(!a.source||!art.get(p.id).registered)throw Error('Missing contour '+p.id)
   for(const dim of ['w','h'])if(Math.abs(a.rect[dim]-b.rect[dim])>1e-5)throw Error('Frame drift '+p.id)
   const views=[608.5,569.53125,854.28125,759.375].map(h=>{
    const k=h*12/(380*32)
    return [ink(a,k),ink(b,k)]
   })
   rows.push({id:p.id,alias:v.id,alternate:v.coat?.paint.id!==p.id,views})
  }
  return rows
 })
 fs.writeFileSync(file('contours.json'),JSON.stringify(rows))
 const differences=rows.flatMap(({id,views})=>views.map(([a,b],view)=>
   ({id,view,diff:Math.max(Math.abs(a[0]-b[0]),Math.abs(a[1]-b[1]))})))
 assert(rows.length>0)
 pass('Registered contour pairs and measured raster samples',[rows.length,differences.length])
 assert.deepEqual(differences.filter(r=>r.diff>1),[])
})
