'use strict'
// Compare stock generation and a sealed project at identical resolution.
// No save is injected. Start in a fresh context for every observation.
const {boot}=require('./checks.cjs')
const fs=require('node:fs'),os=require('node:os')
const {north}=require('./north_driver.cjs')
boot(async ctx=>{
  const {assert,launchURL,open,pass,file}=ctx
  const rows=[],visits=Number(process.argv[3]||5)
  const prepared=process.argv.includes('--prepared')
  for(let i=0;i<visits;i++){
    const p=i?await open({},true):ctx.p
    if(i)await p.goto(launchURL)
    const n=north(ctx,p)
    await p.locator('#starting').waitFor({state:'hidden',timeout:90000})
    const entry=await p.evaluate(()=>{
      const {events}=window.journeyProfiler.report()
      return {engine:events.find(e=>e.what==='load engine').ms,
        regions:events.find(e=>e.what==='catalog and regions').ms,
        title:document.title,ready:Math.round(performance.now()),
        prepared:performance.getEntriesByType('resource').filter(e=>/\/kit\/charter-[0-9a-f]+\.json$/.test(e.name)).map(e=>e.decodedBodySize)}
    })
    const d=await n.desk()
    const start=Date.now()
    await d.pick(/^Take /)
    await d.still()
    assert.equal(await d.ev(()=>state.bag.bondReceipt),1)
    const state=await n.quick()
    assert.equal(state.charter,1)
    const row={...entry,firstChoiceAndSave:Date.now()-start,size:Buffer.byteLength(JSON.stringify(state)),load1:os.loadavg()[0]}
    rows.push(row)
    console.log('start',i,JSON.stringify(row))
    assert.equal(row.prepared.length,Number(prepared))
    if(i===0)await n.show('processing')
  }
  const median=k=>rows.map(row=>row[k]).sort((a,b)=>a-b)[Math.floor(rows.length/2)]
  const stats=Object.fromEntries(['ready','regions','engine','firstChoiceAndSave','size','load1'].map(k=>[k,median(k)]))
  fs.writeFileSync(file('starts.json'),JSON.stringify({stats,prepared,rows},null,2))
  pass('New launch, ordinary selection, receipt and portable record. Medians',stats)
},'frontier.html?profile=1&f06=1')
