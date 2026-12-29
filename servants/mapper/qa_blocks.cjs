'use strict'
// Inspect a joined block with the Mapper renderer. The two views come from
// the same geometry. There is no background or hand-painted evidence layer.
const {boot}=require('./checks.cjs')
const fs=require('node:fs')
boot(async({p,snap,pass,assert,file})=>{
  await p.locator('#loading').waitFor({state:'hidden'})
  const families=await p.locator('#family optgroup option').evaluateAll(opts=>opts.map(o=>[o.value,o.text]))
  assert.equal(families.length,12)
  for(const [id] of families){
    await p.selectOption('#family',id)
    assert(await p.locator('#cards [data-proto]').count()>=8,id)
    assert(!await p.locator('[data-proto="cistern"]').count())
  }
  await p.selectOption('#family','/plant')
  await p.waitForFunction(()=>[...document.querySelectorAll('#cards img')].slice(0,6).every(im=>im.naturalWidth))
  await snap('nuclear-kit')
  await p.click('[data-desk=build]')
  await p.fill('#patternQ','Nuclear')
  assert.deepEqual(await p.locator('[data-set-id]:visible').evaluateAll(ns=>ns.map(n=>n.dataset.setId)),
    ['block-condenser','block-pile','block-river','block-paste'])
  // Offscreen thumbnails release their backing stores. Inspect each in view.
  for(const button of await p.locator('[data-set-id]:visible').all()){
    await button.scrollIntoViewIfNeeded()
    await p.waitForFunction(b=>{
      const c=b.querySelector('canvas')
      return c.width&&c.height&&c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(v=>v)
    },await button.elementHandle())
  }
  await snap('search')
  await p.fill('#patternQ','')
  const blocks=await p.evaluate(async()=>{
    const [W,B,R,K,X]=await Promise.all(['world','construction','render','frontier/districts/blocks','project'].map(src=>import('./'+src+'.mjs')))
    const kit=await R.loadKit({stream:true,lazy:true})
    const parts=K.collection(kit.reg)
    window.renderBlock=async key=>{
      const d=parts.find(v=>v.id===key)
      const m={...W.blank(kit.reg,1816,1120),origin:[441,492],spawn:[2,14],spatial:1}
      const a=B.instance(m,kit.reg,d,W.project(m,0,0))
      await kit.prepare(X.manifest(m,kit.reg).pieces)
      const scene=W.compile(m,kit.reg),draw=R.artwork(scene,kit.art)
      const canvas=R.surface(m.width,m.height),g=canvas.getContext('2d')
      const before=scene.cells.filter(c=>scene.roofCells.get(W.address(m,c)))
      const shots=[false,true].map(open=>{
        draw.draw(g,open)
        const view=R.surface(1256,755)
        view.getContext('2d').drawImage(canvas,-340,-56)
        return view.toDataURL('image/jpeg',.93).split(',')[1]
      })
      for(const e of scene.entries.filter(e=>e.o.cutaway&&e.o.offset)){
        draw.draw(g,false)
        const {x,y,w,h}=e.rect
        const prior=g.getImageData(x,y,w,h).data
        scene.groundObjects=scene.groundObjects.filter(v=>v!==e)
        draw.draw(g,false)
        const next=g.getImageData(x,y,w,h).data
        let lit=0
        for(let i=0;i<prior.length;i+=4)if(prior[i]!==next[i])lit++
        if(lit<w*h*.12)throw Error('Hidden facade on '+key+' '+lit)
        scene.groundObjects.push(e)
      }
      return {tiles:before.length,total:a.objects.length,shots}
    }
    return parts.map(({id,name,family})=>({id,name,family}))
  })
  for(const item of blocks){
    const {shots,tiles,total}=await p.evaluate(key=>renderBlock(key),item.id)
    assert(tiles>2&&total>12,item.id)
    assert.notEqual(shots[0],shots[1])
    for(const [i,b] of shots.entries())
      fs.writeFileSync(file(item.id+'-'+(i?'open':'roof')+'.jpg'),Buffer.from(b,'base64'))
    Object.assign(item,{tiles,total})
  }
  fs.writeFileSync(file('assemblies.json'),JSON.stringify(blocks,null,2))
  pass('Live assembly and material filters, exterior and cutaway renders',blocks.length)
})
