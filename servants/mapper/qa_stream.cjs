'use strict'
// Direct game. Source-resolution loader checks on genuine atlas cells.
// The specialist pack is a test loadout, never a grant in the campaign.
const {boot}=require('./checks.cjs'),{controls}=require('./field_driver.cjs'),{district}=require('./district_driver.cjs')
boot(async({p,engine,url,snap,assert,file,pass})=>{
  const io=await controls(p,engine,snap),{f}=io
  const info=async()=>f.evaluate(()=>mapperBanks.stats())
  const start=await info()
  assert(start.core<=start.requested.length&&start.requested.length<start.installed)
  assert(!start.requested.some(x=>x.includes('Vault-spear-')))
  const requests=new Set()
  p.on('request',r=>{
    if(/\/art\/(human|run)\//.test(r.url()))requests.add(new URL(r.url()).pathname)
  })
  await f.evaluate(()=>{
    Object.assign(state.bag,{smg10:1,spear:1,huntingRifle:1,metal:1,throwingSpear:1})
  })
  const d=await district(p,snap)
  await d.key('i')
  await d.drag('metal','.inv-armor')
  await d.drag('smg10','[data-hand="0"]')
  await io.wait(()=>state.armor==='metal'&&state.hands[0]==='smg10'&&!mapperBanks.stats().pending)
  await d.key('i');await io.idle()
  assert((await info()).loads>start.loads)
  const samples=await f.evaluate(()=>{
    const cvs=document.createElement('canvas')
    cvs.width=400;cvs.height=400
    const g=cvs.getContext('2d',{willReadFrequently:true})
    const samples=[]
    for(const look of ['Vault','Metal']){
      for(const k of ['pistol','huntingRifle','smg10','spear']){
        for(let i=0;i<6;i++)for(const act of ['Walk:2','Run:1',k==='pistol'?'High:2':k==='spear'?'Thrust:1':'Fire:0']){
          g.clearRect(0,0,400,400)
          maleMotion.draw(g,look,i,k+'/'+act,200,240,148)
          const rgba=g.getImageData(0,0,400,400).data
          let alpha=0
          for(let j=3;j<rgba.length;j+=4)if(rgba[j]>128)alpha++
          if(alpha<1000)throw Error('Missing pose '+[look,k,act,i,alpha])
          samples.push(alpha)
        }
      }
    }
    return {count:samples.length,min:Math.min(...samples),max:Math.max(...samples)}
  })
  assert.equal(samples.count,144)
  pass('Only core and local pages at boot. Actual inventory and visible run, walk, shot and spear poses',{aliases:start.aliases,initial:start.requested.length,added:(await info()).loads-start.loads,samples})
  await io.exit('square','square')
  await io.quick()
  await io.shot('streamed')
  assert([...requests].some(x=>x.includes('Metal-smg10')))
  assert(![...requests].some(v=>/pistol223|plasmaPistol/.test(v)))
  const check=async opts=>{
    await p.goto(new URL('game.html?'+opts,url).href)
    const frame=await engine(p)
    return frame.evaluate(()=>({
      fidelity:mapperFidelity,eager:!window.mapperBanks,
      gun:state.hands[0],armor:state.armor,area:mapperSession.visit.here,
      ready:maleMotion.runningPages('Metal','smg10').every(im=>im?.naturalWidth),
      bytes:mapperSession.bitmaps.stats().limit
    }))
  }
  const source=await check('quality=source'),compact=await check('quality=compact'),eager=await check('animation=eager')
  for(const v of [source,compact,eager]){
    assert.equal(v.gun,'smg10');assert.equal(v.armor,'metal');assert.equal(v.area,'square');assert(v.ready)
  }
  assert(source.fidelity==='source'&&!source.eager)
  assert(compact.bytes<source.bytes&&compact.fidelity==='compact')
  assert(eager.eager)
  pass('Optional memory budget, source quality, eager fallback and specialist restore',{source,compact,eager})
},'game.html')
