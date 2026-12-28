'use strict'
// Controlled pairs on the shipped graph, not an input playthrough. Tick
// the real follower in 80 ms steps. Test an inner wall at two ranges:
// the leader can be near enough to hear but unreachable in a straight line.
const {boot}=require('./checks.cjs')
const {studio,entry}=require('./settlement_driver.cjs')
const fs=require('node:fs')
boot(async ctx=>{
  const {assert,pass,file}=ctx
  const {site}=await studio(ctx)
  const logs=[]
  for(const [town,ids] of Object.entries({
    gecko:['fork','minutes','heaps'],modoc:['porches','pens','ghost'],
    redding:['tables','headframe','heights','drift']
  })){
    for(const id of ids){
      const io=await site(id,town)
      const result=await io.f.evaluate(async id=>{
        const W=await import('/mapper/world.mjs')
        const s=mapperSession.zone.mapper.scene
        const original={x:player.x,y:player.y,cell:player.cell}
        const old=state.companion
        const available=s.cells.filter(c=>freeGround(c,null))
        const live=new Set(available),busy=new Set(s.cells.filter(c=>!live.has(c)))
        const rows=[]
        let counter=0
        function check(p,t,len,gap,near){
          const set=(a,c)=>Object.assign(a,{x:c.x,y:c.y,cell:c})
          set(player,p)
          const cp=state.companion=set({id:'walking-fixture',waitingZone:ACTIVE_ZONE_ID,
            hp:31,zoneId:ACTIVE_ZONE_ID,skin:'Peasant',distance:gap},t)
          tickCompanionFollow2274(.08)
          if(cp.x!==t.x||cp.y!==t.y)throw Error('Broke wait order')
          cp.waitingZone=null
          let ticks=0,walked=0,maximum=0,still=0
          const seen=new Set(),facing=new Set()
          for(;ticks<260;ticks++){
            const from={x:cp.x,y:cp.y}
            tickCompanionFollow2274(.08)
            const d=localRange(from,cp)
            if(d<1e-5){if(++still>=3)break;continue}
            if(d>.15||s.trace(from,cp,'move')||localRange(cp,player)<.59)
              throw Error('Illegal follower step '+id+' '+JSON.stringify([from,[cp.x,cp.y],d]))
            still=0
            walked+=d
            maximum=Math.max(d,maximum)
            seen.add(cp.movingPose)
            facing.add(cp.dir)
          }
          const limit=gap==='close'?1.1:gap==='far'?2.8:1.9
          const distance=localRange(cp,player),wall=s.trace(cp,player,'move')?.id||''
          const ok=distance<=limit+1.06&&!wall&&ticks<260&&walked>0&&seen.size>=3
          const xy=c=>[c.col,c.row]
          rows.push({id,from:xy(t),goal:xy(p),at:xy(cp.cell),gap,near,len,ticks,
            distance,walked,maximum,wall,poses:seen.size,facings:[...facing],ok})
          state.companion=old
        }
        try{
          const used=new Set()
          for(const near of [true,false]){
            let n=0
            for(let i=0;i<available.length&&n<5;i++){
              const t=available[(i*37+7)%available.length]
              if(used.has(t))continue
              const paths=W.paths(t,{limit:18,occupied:busy})
              for(const [p,len] of paths.cost){
                if(used.has(p)||len<(near?5:9))continue
                const r=localRange(t,p)
                if(near?r>2.89:r<4.2||r>7.4)continue
                if(!s.trace(t,p,'move'))continue
                const gap=near?'normal':['far','close','normal'][n%3]
                // A legal route leaves a clean, unoccupied last step.
                if(!p.near.some(c=>live.has(c)&&!s.trace(c,p,'move')))continue
                check(p,t,len,gap,near)
                used.add(t);used.add(p)
                n++;counter++;break
              }
            }
          }
        }finally{Object.assign(player,original);state.companion=old}
        return {id,counter,rows}
      },id)
      logs.push(...result.rows)
      console.log(id,result.counter,result.rows.filter(x=>x.ok).length)
    }
  }
  fs.writeFileSync(file('passages.json'),JSON.stringify(logs))
  const failed=logs.filter(x=>!x.ok)
  console.log('Failures',failed.length,JSON.stringify(failed.slice(0,2)))
  assert.equal(logs.length,100)
  assert.equal(failed.length,0)
  assert.equal(new Set(logs.flatMap(x=>x.facings)).size,6)
  pass('Follower found a clear line around walls and through apertures',{
    near:logs.filter(x=>x.near).length,cases:logs.length,maxStep:Math.max(...logs.map(x=>x.maximum))})
},entry)
