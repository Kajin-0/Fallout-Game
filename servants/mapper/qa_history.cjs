'use strict'
// Supply real F04 exports as additional file arguments. The development
// entry exposes the F7 converter and slot codec for batch testing. No
// stored data is read from a regular profile. No saved games in the tree.
const {boot}=require('./checks.cjs')
const fs=require('node:fs')
const {createHash}=require('node:crypto')
const canonical=(k,x)=>x&&typeof x==='object'&&!Array.isArray(x)?
  Object.fromEntries(Object.keys(x).sort().map(i=>[i,x[i]])):x
function playState(v){
  const {state:s,road:r,city:c,field:a}=v,visit=a?.visit,t=s.companion
  return JSON.stringify([v.location,c.zoneId,c.player.x,c.player.y,visit?.here,a?.at.cell,
    s.bag,s.hands,s.armor,s.hp,s.caps,s.xpEarned,t?.id,t?.waitingZone,s.story?.act1Outcome,
    s.story?.origin,r.at,Object.keys(r.visits).sort(),visit?.flags,visit?.rewards,visit?.tokens,
    visit?.deaths,visit?.standing,r.trip?.done],canonical)
}
boot(async({p,file,assert,pass})=>{
  const files=process.argv.slice(3)
  assert(files.length>0,'Pass F04 journey files after the URL')
  const states=new Set(),results=[]
  await p.waitForFunction(()=>window.frontierTrial?.repo,null,{timeout:80000})
  for(const [index,src] of files.entries()){
    const raw=fs.readFileSync(src,'utf8'),v=JSON.parse(raw),stamp=playState(v)
    assert(!v.road.survey,'Expected a pre-survey record')
    assert(!states.has(stamp),'Repeated playable state at index '+index)
    states.add(stamp)
    const test={index,sha256:createHash('sha256').update(raw).digest('hex'),map:v.location==='field'?v.field.visit.here:v.city.zoneId,
      clock:v.state.clockMin,verge:v.road.verges===1}
    try{
      const row=await p.evaluate(async raw=>{
        const {convert,repo,root}=frontierTrial
        const {chartParty}=await import('./frontier/explore.mjs')
        const r=convert(raw)
        if(r.road.filed!=null)chartParty(root.routes,r.road)
        const prev=repo.read('one').record
        repo.write('one',r)
        const stored=repo.read('one').record
        if(JSON.stringify(stored)!==JSON.stringify(r))throw Error('Unstable after migration')
        if(prev&&JSON.stringify(repo.read('prior.one').record)!==JSON.stringify(prev))throw Error('Previous record lost')
        const bad=structuredClone(r)
        if(r.road.survey)bad.road.survey.fog+='9'
        else bad.city.player.x=-2
        let denied=false
        try{repo.write('one',bad)}catch{denied=true}
        if(!denied||JSON.stringify(repo.read('one').record)!==JSON.stringify(r))throw Error('Unsafe failed write')
        return stored
      },raw)
      const eq=(a,b,what)=>assert.deepEqual(a,b,what)
      eq(row.city,v.city,'District anchor')
      eq(row.location,v.location,'Location')
      for(const k of ['clockMin','profile','perks','traits','poison','rads','hp','bag','caps','gear','hands','armor',
        'appearance','weapons','rounds','xpEarned','merchants','drops','npcCombat'])eq(row.state[k],v.state[k],k)
      for(const k of ['at','seed','visits','history','trip','events','filed','orders'])eq(row.road[k],v.road[k],k)
      if(v.field){
        eq(row.field.at,v.field.at,'Landing')
        for(const k of ['minute','here','standing','deaths','rewards','journal'])eq(row.field.visit[k],v.field.visit[k],k)
      }
      if(row.road.filed!=null){
        const s=row.road.survey
        assert(s&&s.walked===0&&s.seen[row.road.at]&&!s.hooks.length)
        for(const key in s.seen)assert(row.road.visits[key],'Rumor leaked into fog')
      }else assert(!row.road.survey)
      test.survey=!!row.road.survey
    }catch(e){test.issue=e.message.split('\n')[0].slice(0,180)}
    results.push(test)
  }
  fs.writeFileSync(file('archives.json'),JSON.stringify(results,null,2))
  const bad=results.filter(t=>t.issue).map(({index,issue})=>({index,issue}))
  assert.deepEqual(bad,[])
  pass('Distinct F04 states, slot rollover, visited fog and rejected writes',{
    cases:states.size,places:new Set(results.map(x=>x.map)).size,preVerge:results.filter(x=>!x.verge).length,
    charts:results.filter(x=>x.survey).length})
},'frontier.html?dev=1')
