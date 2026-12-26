'use strict'
// Contact proof in the actual painter. Every part remains separately editable.
const fs=require('node:fs')
const {boot}=require('./checks.cjs')
boot(async({p,pass,assert,file})=>{
  await p.locator('#loading').waitFor({state:'hidden'})
  const meta=await p.evaluate(async()=>{
    const [W,B,R,F,X]=await Promise.all(['world','construction','render','fit-out','project'].map(name=>import('./'+name+'.mjs')))
    const kit=await R.loadKit({stream:true,lazy:true})
    const reg=kit.reg
    const sets=F.extended(reg).filter(d=>d.objects.some(o=>reg.get(o.proto).bank==='F04'&&o.proto!=='team-ox'))
    window.fixtureBench={kit,reg,W,B,R,F,X,sets}
    return sets.map(a=>a.id)
  })
  assert.deepEqual(meta,['rail-joint','rail-stop','popcorn','carboy','guest-room','open-market','traveller','toolroom'])
  for(const id of meta){
    const shot=await p.evaluate(async id=>{
      const {kit,reg,W,B,R,X,sets}=fixtureBench
      const d=sets.find(t=>t.id===id),m={...W.blank(reg),spawn:[2,14],spatial:1}
      const site=W.project(m,0,0)
      B.instance(m,reg,d,site)
      if(id==='rail-stop'){
        for(const i of [3,6])B.instance(m,reg,sets[0],W.project(m,i,0))
      }
      await kit.prepare(X.manifest(m,reg).pieces)
      const scene=W.compile(m,reg),art=R.artwork(scene,kit.art)
      const surface=R.surface(m.width,m.height),g=surface.getContext('2d')
      const capture=open=>{
        art.draw(g,open)
        const canvas=R.surface(1024,652)
        canvas.getContext('2d').drawImage(surface,-260,-53)
        return canvas.toDataURL('image/png').split(',')[1]
      }
      const outside=capture(false),cut=d.size?capture(true):null
      // A series of joint checks using a second transparent surface excludes
      // floor and sleeper pixels from neighboring scenery.
      let alpha=255
      if(id==='rail-stop'){
        const c=R.surface(m.width,m.height),q=c.getContext('2d')
        for(const o of m.objects)if(reg.get(o.proto).flat)R.drawPiece(q,W.describe(o,reg),kit.art)
        const tray=q.getImageData(0,0,m.width,m.height).data
        for(let x=site.x-6;x<site.x+794;x++)for(const dy of [-26,17]){
          const y=site.y-.25*(x-site.x)+dy
          let a=0
          for(let i=-5;i<=5;i++)a=Math.max(a,tray[4*(m.width*(Math.round(y)+i)+x)+3])
          alpha=Math.min(a,alpha)
        }
      }
      return {outside,cut,alpha,errors:X.audit(m,reg).errors,track:m.objects.filter(o=>o.proto==='tied-track').length}
    },id)
    fs.writeFileSync(file(id+'.png'),Buffer.from(shot.outside,'base64'))
    if(shot.cut)fs.writeFileSync(file(id+'-cut.png'),Buffer.from(shot.cut,'base64'))
    assert.deepEqual(shot.errors,[])
    if(id==='rail-stop'){
      assert.equal(shot.track,8)
      assert(shot.alpha>=184,'Broken rail at alpha '+shot.alpha)
      pass('Continuous rail heads through eight joints in both rows',shot.alpha)
    }
  }
  pass('Registered furnishings and their doors in a clean v1 document',meta)
})
