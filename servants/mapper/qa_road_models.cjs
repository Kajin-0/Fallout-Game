'use strict'
// Disposable road fixtures. Exercise the production draw calls without
// advancing combat. The original cells remain the target geometry.
const {boot}=require('./checks.cjs'),{district}=require('./district_driver.cjs')

async function directions(skin) {
  const t=getZoneHumanCombatants().find(actor=>actor.skin===skin)
  const dog=skin==='Dog',a=state.combat,prev=a.action
  const {roadPages}=await import('/mapper/road_models.mjs')
  const bank=window.roadModels,empty=roadPages(null)
  const hits=new Set(),log=[],trace=[],original=ctx.drawImage
  if(!bank.stats().actors.includes(skin))throw Error('Unprepared crew '+skin)
  ctx.save()
  ctx.drawImage=function(page,...args){
    trace.push([page.src?.split('/').pop(),...args])
  }
  try{
    for(let dir=0;dir<6;dir++){
      const q={...t,dir,dead:false,prone:false,hitT:0,breaking:false,movingPose:0}
      const sample=(action,actor=q)=>{
        a.action=action
        trace.length=0
        if(dog){
          const draw=[]
          yardDog.enqueue(draw,actor)
          draw[0].draw()
        }else roadFauna.draw(actor,0,0,ctx)
        return trace.map(r=>[...r])
      }
      const act={kind:'npcPunch',attacker:q,t:.3,wind:.3,span:.82}
      const view=sample(act)
      if(view.length!==2||!view.every(r=>r[0]===(dog?'104-0.webp':'115-1.webp')))
        throw Error('Missing model or duplicate shadow '+skin+' '+dir+' '+view.map(r=>r[0]?.slice(-30)))
      const bounds=()=>dog?yardDog.bounds(q):roadFauna.box(q)
      const before=bounds()
      window.roadModels=empty
      const fallback=sample(act)
      if(JSON.stringify(before)!==JSON.stringify(bounds()))throw Error('changed bounds')
      if(fallback.length!==1 || (dog&&!fallback[0][0].startsWith('104-Body')))throw Error('fallback')
      window.roadModels=bank
      const cells=new Set()
      for(let j=0;j<100;j++){
        const frame=sample({...act,t:act.span*j/100})[1]
        cells.add(frame.slice(0,5).join())
      }
      if(cells.size<(dog?9:11))throw Error('strike stuck '+cells.size)
      if(!dog){
        for(const [kind,flags,index] of [
          ['idle',{},0],['npcMove',{},0],['npcMove',{breaking:true},1],
          ['hit',{hitT:.2},2],['fall',{dead:true,fallT:.12},1],
          ['down',{dead:true},1],['npcStand',{prone:true},2],
          ['dodge',{},2]]){
          const v={...q,...flags,fallT:flags.fallT??1}
          const step=kind==='dodge'?{target:v,pending:{hit:false}}:{attacker:v}
          const pair=sample({kind,...step,span:1,t:.4},v)
          if(kind==='hit')hits.add(roadFauna.sample(v,true).name)
          if(pair.length!==2||pair[1][0]!=='115-'+index+'.webp')throw Error(kind+' '+dir)
        }
      }
      log.push([dir,cells.size,view[1].slice(1,5)])
    }
    if(!dog&&(!hits.has('hit')||!hits.has('rear')))throw Error('directional selection')
    return {log,stats:bank.stats()}
  }finally{
    window.roadModels=bank
    ctx.drawImage=original
    ctx.restore()
    a.action=prev
  }
}

boot(async({p,pass,engine,assert})=>{
  const d=await district(p)
  await d.pick(/^Take /);await d.still()
  await d.ev(()=>{state.story.act1Outcome='scandal'})
  await p.evaluate(()=>frontierTrial.testWire())
  for(const [layout,skin] of [['pursuit-0','Dog'],['steam-1-relay','Gecko'],['pursuit-0','Dog']]){
    await p.evaluate(async id=>{
      const a=frontierTrial
      if(a.field)await a.field.fromRoad(id,(await import('./project.mjs')).page(a.root,id).spawn)
      else await a.enter(id,'city')
      a.field.advance=()=>{}
    },'trail-range-'+layout)
    const f=await engine(p)
    const {log,stats}=await f.evaluate(directions,skin)
    assert.equal(new Set(log.map(a=>String(a[2]))).size,6)
    assert.ok(stats.residentBytes<100*1024*1024)
    pass(skin+' six distinct contacts, single shadow, original bounds and fallback', {log,stats})
  }
},'frontier.html?m01=1&dev=1')
