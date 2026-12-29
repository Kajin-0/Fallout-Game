'use strict'
// Prove that reserving a source strip never takes a remastered role away.
const {boot}=require('./checks.cjs'),{district}=require('./district_driver.cjs')
boot(async({p,assert,engine,pass})=>{
  const d=await district(p)
  await d.pick(/^Take /);await d.still()
  await d.ev(()=>{state.story.act1Outcome='scandal'})
  await p.evaluate(()=>frontierTrial.testWire())
  for(const [layout,skin,weapon,key] of [
    ['stakes-0-hedge','PrimitiveMale','spear','spear/Thrust'],
    ['stakes-1-hedge','PrimitiveFemale','spear','spear/Thrust'],
    ['pincer-1-flank','LongHairJacket','pistol','pistol/High'],
    ['gang-2-yard','LongHairJacket','smg10','smg10/Fire']
  ]){
    await p.evaluate(async id=>{
      const a=frontierTrial
      if(a.field)await a.field.fromRoad(id,(await import('./project.mjs')).page(a.root,id).spawn)
      else await a.enter(id,'city')
      a.field.advance=()=>{}
    },'trail-range-'+layout)
    const f=await engine(p)
    const x=await f.evaluate(async({skin,weapon})=>{
      const t=getZoneHumanCombatants().find(a=>a.skin===skin)
      if(t.weapon!==weapon||window.sheetCast?.has(skin))throw Error('equipment precedence '+skin)
      const old=t.dir,pose=t.attackPose,c=state.combat,prev=c.action
      const selected=[]
      try{
        await castMotion.prepare(skin,t.weapon,true)
        t.attackPose=1
        c.action={kind:weapon==='spear'?'npcPunch':'npcShoot',attacker:t,t:.38,wind:.32,span:.88,weapon}
        for(let dir=0;dir<6;dir++){
          t.dir=dir
          const cell=castMotion.city(t,'idle')
          if(cell?.page&&cell.layers&&cell.d===dir)selected.push(cell.pose)
        }
      }finally{t.dir=old;t.attackPose=pose;c.action=prev}
      return selected
    },{skin,weapon})
    assert.deepEqual(x,Array(6).fill(key))
    pass('Retained '+skin+' '+weapon,x)
  }
},'frontier.html?m01=1&dev=1')
