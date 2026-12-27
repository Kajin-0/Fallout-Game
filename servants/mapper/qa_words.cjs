'use strict'
// Exhaustive dispatched dialogue checks, explicitly staged. Clone only the
// local test fixture, never a player save. Each ending takes its own fork.
const {cases,rows}=require('../tools/short_cases.cjs')
const {boot}=require('./checks.cjs')
const {north,entry}=require('./north_driver.cjs')
const {create,hands}=require('./intake_driver.cjs')
boot(async ctx=>{
  const {assert,pass}=ctx,n=north(ctx),d=await n.desk()
  await create(d,hands)
  const sample=await d.ev(()=>JSON.stringify({s:state.story,p:state.profile,bag:state.bag,time:state.clockMin}))
  const clicked=new Set(),failed=[]
  let prev=''
  for(const one of cases().sort((a,b)=>a.zone.localeCompare(b.zone))){
    const {who,id,zone,steps}=one
    await d.ev(({sample,one})=>{
      hide()
      const item=JSON.parse(sample)
      Object.assign(state,{profile:item.p,caps:15,clockMin:item.time,bag:{...item.bag,...one.bag},xpEarned:0})
      state.story={...item.s,...one.s,districtLife:{version:1,acts:one.acts,outcomes:{},meetings:{}}}
      if(ACTIVE_ZONE_ID!==one.zone)travelToZone(one.zone,undefined,true)
      if(one.zone!=='processingGate')runZoneAction(one.zone,one.who)
      else if(one.who==='keeper')talk()
      else if(one.who==='walker21')talkWalker21()
      else shiftTalk(one.who)
    },{sample,one})
    if(who!==prev)await d.frames()
    prev=who
    const outcome=await d.ev(steps=>{
      let seen=[]
      for(const [k,answer] of steps){
        const buttons=()=>[...pane.querySelectorAll('.choices button')]
        const label=b=>b.querySelector('span:last-child').textContent.trim()
        let btn=buttons().find(b=>label(b)===answer)
        if(!btn){
          const option=buttons().find(b=>/More\?|Something else\./.test(label(b)))
          option?.click()
          btn=buttons().find(b=>label(b)===answer)
        }
        if(!btn||!modal.open||!btn.clientHeight)return {seen,k,issue:'absent',offers:buttons().map(label).join(' / ')}
        btn.click()
        if(state.story.districtLife.acts[k]!==1)return {seen,k,issue:'refused'}
        seen.push(k)
      }
      return {seen}
    },steps)
    for(const k of outcome.seen)clicked.add(k)
    if(outcome.issue)failed.push({who,id,...outcome})
    else if(['hotPalm','cityPrice','tinSort','freeBear','standTogether','limp','shirtPocket'].includes(id))await n.show('short-'+id)
  }
  for(const f of failed)console.log('MISSING',f.who,f.id,f.k,f.issue,f.offers?.slice(0,140))
  console.log('REPLIES',clicked.size,'FAILURES',failed.length)
  assert.equal(failed.length,0);assert.equal(clicked.size,rows.length)
  pass('Live speaker dispatch and response handlers',{replies:clicked.size,speakers:new Set(rows.map(r=>r.who)).size,paths:cases().length})
},entry)
