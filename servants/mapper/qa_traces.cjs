'use strict'
// Run after the Modoc vote, Redding bell and Sector B journey. Read flags
// from exported saves to render the same view with one decision isolated.
const {boot}=require('./checks.cjs')
const fs=require('node:fs')
boot(async({p,pass,assert,file})=>{
  await p.locator('#loading').waitFor({state:'hidden'})
  const states=process.argv.slice(3).map(path=>JSON.parse(fs.readFileSync(path)).field.visit.flags)
  assert(states.length,'Pass the journey exports as additional arguments')
  const rows=await p.evaluate(async states=>{
    const [W,X,R,G,{traces}]=await Promise.all(['world','project','render','frontier/world',
      'frontier/districts/traces'].map(x=>import('./'+x+'.mjs')))
    const kit=await R.loadKit({stream:true,lazy:true,budget:100*1048576})
    const {root}=await G.project(kit.reg,null,true)
    const rows=[]
    for(const [key,anchor,flag,proto] of traces){
      const received=states.find(f=>f[flag])
      if(!received)throw Error('Decision missing from saves '+flag)
      const m=X.page(root,key)
      await kit.prepare(X.manifest(m,kit.reg).pieces)
      const scene=W.compile(W.arrivalMap(m,received),kit.reg)
      const item=scene.ids.get('trace-'+flag)
      if(W.visiblePiece(item.o,{})===W.visiblePiece(item.o,received))throw Error(flag)
      const draw=R.artwork(scene,kit.art)
      const {x,y}=scene.ids.get(anchor).o
      const pair=R.surface(640,206),g=pair.getContext('2d',{willReadFrequently:true})
      const shot=(col,flags)=>{
        g.save()
        g.beginPath();g.rect(col,0,320,206);g.clip()
        g.translate(col+160-x,128-y)
        draw.draw(g,true,null,flags)
        g.restore()
        return g.getImageData(col,0,320,206).data
      }
      const a=shot(0,{...received,[flag]:false}),b=shot(320,received)
      let changed=0
      for(let i=0;i<a.length;i+=4)
        if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>=15)changed++
      rows.push({key,flag,proto,changed,index:states.indexOf(received),url:pair.toDataURL()})
    }
    return rows
  },states)
  assert.equal(new Set(rows.map(r=>r.flag)).size,12)
  for(const {flag,url} of rows)fs.writeFileSync(file(flag+'.png'),Buffer.from(url.split(',')[1],'base64'))
  for(const {url,...row} of rows){
    assert(row.changed>110,JSON.stringify(row))
    pass('Visible decision',row)
  }
})
