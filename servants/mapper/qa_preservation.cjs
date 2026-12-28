'use strict'
// A list of old exports is an input kept with the local installation.
// Use the actual disk importer and validator but don't change the active
// character. qa_passports exercises F7 and re-export in non-test mode.
const fs=require('node:fs')
const {createHash}=require('node:crypto')
const {boot}=require('./checks.cjs')
const {district}=require('./district_driver.cjs')
boot(async ctx=>{
  const {p,assert,pass,file}=ctx,d=await district(p)
  await d.pick(/^Take /)
  await d.still()
  const input=JSON.parse(fs.readFileSync(process.argv[3]))
  const hash=x=>createHash('sha256').update(x).digest('hex')
  const rows=[],seen=new Set()
  const start=await p.evaluate(()=>JSON.stringify(localStorage))
  for(let i=0;i<input.length;i+=8){
    const raws=input.slice(i,i+8).map(path=>fs.readFileSync(path,'utf8'))
    const results=await p.evaluate(raws=>{
      const api=window.frontierTrial
      function display(g){
        const {state:s,road:r,location,city,field}=g
        const {hp,armor,bag,traits,perks,profile,clockMin,caps,hands,rounds,ammoType,
          xpEarned,poison,appearance,merchants,drops,traps}=s
        const v=field?.visit
        return {hp,armor,bag,traits,perks,profile,clockMin,caps,hands,rounds,ammoType,
          xpEarned,poison,appearance,merchants,drops,traps,location,city,at:r.at,filed:r.filed,
          when:r.deadline,visits:r.visits,relays:r.relays,sweeps:r.sweeps,origin:s.story.origin,
          decision:s.story.act1Outcome,hire:s.companion?.id,wait:s.companion?.waitingZone,
          here:v?.here,deaths:v?.deaths,rewards:v?.rewards,
          flags:s.story.districtLife,stationary:Object.keys(s.npcCombat||{}).filter(id=>s.npcCombat[id].dead).sort()}
      }
      return raws.map(raw=>{
        const a=JSON.parse(raw)
        if(a.format!=='servants.frontier'||a.charter)throw Error('Expected pre-Charter records')
        try{
          const b=api.convert(raw)
          const c=api.repo.unpack(JSON.stringify(b))
          const diff=Object.entries(display(a)).filter(([k,a])=>JSON.stringify(a)!==JSON.stringify(display(c)[k])).map(a=>a[0])
          const r={at:a.road.at,zone:a.location,clock:a.state.clockMin,
            origin:a.state.story.act1Outcome,field:a.field?.visit.here,
            carbon:!!b.field?.visit.tokens?.carbon&&!a.field?.visit.tokens?.carbon}
          if(!b.charter||diff.length)return {...r,error:'Changed '+diff.join('/')}
          if(JSON.stringify(b)!==JSON.stringify(c))return {...r,error:'Second load changed '+Object.keys(c).filter(k=>JSON.stringify(c[k])!==JSON.stringify(b[k])).join('/')}
          if(Object.keys(a.road.known).some(k=>!b.road.known[k]))return {...r,error:'Lost sighting'}
          return r
        }catch(e){return {error:String(e.message).slice(0,140)}}
      })
    },raws)
    for(const [pos,item]of results.entries()){
      const digest=hash(raws[pos])
      if(seen.has(digest))continue
      seen.add(digest)
      rows.push({index:i+pos,digest,...item})
    }
  }
  assert.equal(await p.evaluate(()=>JSON.stringify(localStorage)),start)
  fs.writeFileSync(file('historical.json'),JSON.stringify(rows,null,2))
  const failures=rows.filter(r=>r.error)
  console.log('Imports',rows.length,'failed',failures.length,failures.slice(0,4))
  assert(rows.length>0)
  assert(!failures.length)
  pass('Pre-Charter imports, identical on second load, original slots untouched',
    {received:input.length,distinct:rows.length,carbon:rows.filter(r=>r.carbon).length})
},'frontier.html?dev=1&f06=1')
