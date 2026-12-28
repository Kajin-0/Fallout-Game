'use strict'
// Use the game's actual cutaway queue and the room directly under the
// feet. Test real walkable thresholds. No changing a lock to obtain a case.
const {boot}=require('./checks.cjs')
const fs=require('node:fs')
boot(async({p,pass,file,assert})=>{
  await p.locator('#loading').waitFor({state:'hidden'})
  const maps=await p.evaluate(async()=>{
    const [X,R,G]=await Promise.all(['project','render','frontier/world'].map(id=>import('./'+id+'.mjs')))
    const kit=await R.loadKit({stream:true,lazy:true,budget:112*1048576})
    const {root}=await G.project(kit.reg,null,true)
    window.districtFixture={root,kit}
    return X.documents(root).filter(m=>m.district||(['modoc','gecko','redding'].includes(m.site)&&!m.trail))
      .filter(m=>m.objects.some(o=>o.foundation)).map(m=>m.id)
  })
  const rows=[],skips=[],counts={}
  for(const id of maps){
    const out=await p.evaluate(async id=>{
      const [W,X,R]=await Promise.all(['world','project','render'].map(src=>import('./'+src+'.mjs')))
      const {root,kit}=window.districtFixture,m=X.page(root,id)
      await kit.prepare(X.manifest(m,kit.reg).pieces)
      const s=W.compile(m,kit.reg),v=R.artwork(s,kit.art)
      const busy=W.occupancy(s,m.actors)
      const room=c=>s.roofCells.get(W.address(m,c))
      const rows=[],skips=[]
      const canvas=R.surface(495,390),g=canvas.getContext('2d',{willReadFrequently:true})
      const sample=(c,x,y)=>{
        g.resetTransform()
        g.clearRect(0,0,canvas.width,canvas.height)
        g.setTransform(1,0,0,1,245-x,298-y)
        g.drawImage(v.base,0,0)
        const list=[]
        v.enqueue(list,g,c,.3)
        R.orderDrawables(list)
        for(const l of list)l.draw()
        const shown=[...v.reveal.entries()].filter(k=>k[1]).map(k=>k[0])
        if(shown.length!==(room(c)?1:0)||shown[0]!==room(c))throw Error('Roof leak '+id)
        return g.getImageData(0,0,495,390).data
      }
      for(const group of new Set(s.roofCells.values())){
        let pair
        for(const inside of s.cells){
          if(room(inside)!==group||busy.has(inside))continue
          const outside=inside.near.find(c=>!room(c)&&!busy.has(c))
          if(outside){pair=[inside,outside];break}
        }
        if(!pair){skips.push([id,group,'no vacant single-step street aperture']);continue}
        const [a,b]=pair
        if(s.trace(a,b,'move')||s.trace(b,a,'move'))throw Error('Blocked threshold '+id)
        const montage=R.surface(990,390),d=montage.getContext('2d')
        const closed=sample(b,a.x,a.y)
        d.drawImage(canvas,0,0)
        const open=sample(a,a.x,a.y)
        d.drawImage(canvas,495,0)
        const back=sample(b,a.x,a.y)
        let changed=0,different=0,max=0
        for(let i=0;i<closed.length;i+=4){
          const delta=Math.max(...[0,1,2,3].map(c=>Math.abs(closed[i+c]-back[i+c])))
          if(delta)different++
          max=Math.max(delta,max)
          if(Math.abs(closed[i]-open[i])+Math.abs(closed[i+1]-open[i+1])>12)changed++
        }
        const hex=c=>[c.col,c.row]
        rows.push({id,site:m.district?'city':m.site,group,inside:hex(a),outside:hex(b),changed,different,max,
          pic:montage.toDataURL('image/jpeg',.89).split(',')[1]})
      }
      return {rows,skips}
    },id)
    for(const {pic,...test} of out.rows){
      rows.push(test)
      counts[test.site]=(counts[test.site]||0)+1
      fs.writeFileSync(file(id+'-'+test.group+'.jpg'),Buffer.from(pic,'base64'))
    }
    skips.push(...out.skips)
  }
  fs.writeFileSync(file('roofs.json'),JSON.stringify({rows,skips}))
  const dim=rows.filter(r=>r.changed<900)
  console.log('Street thresholds',counts,'other groups',skips.length,'dim',dim.length)
  assert.deepEqual(dim,[])
  assert.deepEqual(rows.filter(x=>x.different),[])
  assert(rows.length>=100&&Object.keys(counts).length===4)
  pass('Independent room reveal, wall return, two-way threshold and exact recovery',{counts,other:skips.length})
})
