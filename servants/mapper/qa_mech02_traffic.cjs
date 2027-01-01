'use strict'
// A late arrival contests a committed enemy step. Insert only in this
// disposable page, after the AI has selected a legal adjacent cell.
const {boot}=require('./checks.cjs'),{district}=require('./district_driver.cjs')
const {entry}=require('./settlement_driver.cjs')
boot(async({p,snap,assert,pass})=>{
  const d=await district(p,snap)
  await d.pick(/^Take /);await d.still()
  const checks=await d.ev(()=>{
    const keeper=getNpcCombatant('keeper')
    const c=state.combat,dice=Math.random
    const t=keeper
    const snap=()=>[t.x,t.y,t.cell?.x,t.cell?.y]
    const attempts=[]
    const park=activeGrid().find(q=>q.near.length===6&&localRange(q,player)===5&&
      !traceChannel(q,player,'sight')&&closePath(q,player.cell)?.length===4&&freeGround(q,t))
    if(!park)throw Error('Need an open five-hex lane')
    Object.assign(t,{hp:38,maxHP:38,weapon:null,loot:{},rounds:0,watch:false,hostile:true,cell:park,x:park.x,y:park.y})
    state.maxHP=state.hp=90
    const gate=ACTIVE_ZONE_ID+':collision-fixture'
    try{
      Math.random=()=>.79
      startCombat(false,t)
      for(let tick=0;tick<1800&&c.active&&attempts.length<13;tick++){
        if(c.turn==='player'&&!c.action)endTurn()
        const a=c.action
        if(a?.kind==='npcMove'&&a.attacker===t){
          const i=attempts.length,start=snap(),ap=c.enemyAP
          const type=['ko','large','reserved'][i%3]
          const dst=a.to,near=dst.near.find(h=>h!==t.cell&&h!==player.cell)
          if(i<12){
            const pos=type==='ko'?dst:near
            state.npcCombat[gate]={id:'collision-fixture',key:gate,zoneId:ACTIVE_ZONE_ID,
              x:pos.x,y:pos.y,cell:pos,hp:9,ko:1,multiHex:type==='large',
              escape:type==='reserved'?{to:{x:dst.x,y:dst.y}}:undefined}
            if(freeGround(dst,t))throw Error('Contested destination still free: '+type)
          }
          let steps=0
          while(c.action===a&&steps++<80)battleTick(.05)
          delete state.npcCombat[gate]
          const landed=t.cell===dst&&t.x===dst.x&&t.y===dst.y
          attempts.push({kind:i<12?type:'clear',round:c.round,start,ap,steps,at:snap(),landed})
          if(steps>=80)throw Error('Step never finished')
          if(i<12&&(JSON.stringify(snap())!==JSON.stringify(start)||landed||t.movingPose))throw Error('Body crossed '+type)
        }else battleTick(.05)
      }
      return {attempts,round:c.round,hp:state.hp}
    }finally{delete state.npcCombat[gate];Math.random=dice}
  })
  console.log(JSON.stringify(checks))
  assert.equal(checks.attempts.length,13)
  assert(checks.attempts.at(-1).landed)
  assert(checks.round>=12)
  pass('Four cycles of unconscious, large and reserved blockers yielded without crossing. Next clear step landed.',checks.round)
},entry)
