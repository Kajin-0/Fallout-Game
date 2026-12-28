'use strict'
// Art department proof. Exercise the actual draw condition, once with
// a clean room and once with a single recorded outcome. No player save.
const {boot}=require('./checks.cjs')
const fs=require('node:fs')
boot(async({p,file,assert,pass})=>{
  await p.locator('#loading').waitFor({state:'hidden',timeout:55000})
  const later=process.env.WAITED==='1'
  const maps=await p.evaluate(async later=>{
    const [W,X,R,G,source]=await Promise.all(['world','project','render','frontier/world',later?'frontier/charter/later':'frontier/charter/signs'].map(x=>import('./'+x+'.mjs')))
    const signs=later?source.traces:source.signs
    const kit=await R.loadKit({stream:true,lazy:true,budget:94*1048576})
    const {root}=await G.project(kit.reg,null,'f06')
    window.readSite=async id=>{
      const m=X.page(root,id)
      await kit.prepare(X.manifest(m,kit.reg).pieces)
      const scene=W.compile(W.arrivalMap(m,{}),kit.reg),view=R.artwork(scene,kit.art)
      const w=248,h=162
      return signs.filter(a=>a[0]===id).map(([map,object,key])=>{
        const piece=scene.ids.get('trace-'+key)
        const canvas=R.surface(w*2,h),g=canvas.getContext('2d',{willReadFrequently:true})
        for(const n of [0,1]){
          g.save()
          g.beginPath();g.rect(n*w,0,w,h);g.clip()
          g.translate(n*w+Math.round(w/2-piece.anchor.x),Math.round(h*.73-piece.anchor.y+(piece.o.offset?.[1]||0)*-.55))
          view.draw(g,true,null,n?{[key]:true}:{})
          g.restore()
        }
        const a=g.getImageData(0,0,w,h).data,b=g.getImageData(w,0,w,h).data
        let delta=0
        for(let i=0;i<a.length;i+=4)if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>20)delta++
        return {map,object,key,delta,proof:canvas.toDataURL('image/jpeg',.95).split(',')[1]}
      })
    }
    return [...new Set(signs.map(a=>a[0]))]
  },later)
  const list=[]
  for(const map of maps){
    const batch=await p.evaluate(id=>window.readSite(id),map)
    for(const {proof,...item} of batch){
      list.push(item)
      fs.writeFileSync(file(item.key+'.jpg'),Buffer.from(proof,'base64'))
    }
  }
  fs.writeFileSync(file('pairs.json'),JSON.stringify(list,null,1))
  assert.equal(new Set(list.map(a=>a.key)).size,later?20:40)
  const obscured=list.filter(d=>d.delta<130)
  assert.deepEqual(obscured,[])
  pass('Aftermath · distinct visible changes, one flag at a time with source room at game scale',list.length,maps.length)
})
