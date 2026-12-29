'use strict'
// Real character creation and travel. Observe canvas images without replacing poses or actors.
const {boot}=require('../../mapper/checks.cjs')
const {district}=require('../../mapper/district_driver.cjs')
const {create}=require('../../mapper/intake_driver.cjs')
const {people}=require('../../mapper/routes2274.cjs')
boot(async ({p,snap,pass,assert})=>{
 const d=await district(p,snap)
 await create(d,people.simple)
 await d.click('dose')
 await d.pick(/patrol hit|chain men/i)
 await d.pick(/bird noises|bird whistle/i)
 await d.pick(/find you by fire|cookfire safely|I’ll find/i)
 await d.still()
 await d.ev(()=>{
  const original=CanvasRenderingContext2D.prototype.drawImage
  window.stacksDraws=new Set()
  CanvasRenderingContext2D.prototype.drawImage=function(image,...args){
   const result=original.call(this,image,...args)
   if(this===ctx && image?.src?.includes('/takes/'))stacksDraws.add(image.src.split('/takes/')[1])
   return result
  }
 })
 await d.cross(195,745,'stacksTenements')
 // The east landing is outside both residents' draw bounds. Walk back
 // along the housing lane so the real camera includes their posts.
 if(await d.ev(()=>player.x>1900)){
   await d.click([999,831]);await d.still();await d.key('Home');await d.frames(4)
   await d.click([747,639]);await d.still();await d.key('Home');await d.frames(4)
 }
 await d.wait(()=>['Primitive','LongHair'].every(name=>
    [...stacksDraws].some(x=>x.startsWith(name+'/free-Idle-'))))
 await d.wait(()=>SERVANTS_ZONES[ACTIVE_ZONE_ID].zoneActors.some(a=>a._patrolIdx!=null))
 assert(await d.ev(()=>SERVANTS_ZONES[ACTIVE_ZONE_ID].zoneActors.every(a=>!a._marker)),
    'patrol state must not retain the old marker on district re-entry')
 const rows=await d.ev(()=>[...stacksDraws])
 console.log('Observed pages',rows)
 await snap('stacks',p)
 for(const name of ['Primitive','LongHair']){
  assert(rows.some(x=>x.startsWith(name+'/free-Idle-')),name+' idle missing from live canvas')
 }
 pass('Rico and Vex use A04 on a fresh Stacks visit')
 // Probe all headings on copies. No edits to the game state or actors.
 const tested=await d.ev(async()=>{
  let count=0
  for(const id of ['ricoStacks','vexStacks']){
   const t=getNpcCombatant(id,'stacksTenements')
   await castMotion.resident(t)
   for(let dir=0;dir<6;dir++)for(let key=0;key<8;key++){
    const pose=fieldMotion.city({...t,dir,movingPose:key+1},'walk')
    if(pose?.pose!=='free/Walk'||pose.key!==key||pose.d!==dir||!pose.page?.naturalWidth)
     throw Error('Missing campaign walk '+id+' '+dir+' '+key)
    count++
   }
  }
  return count
 })
 assert.equal(tested,96)
 pass('Campaign walk selection on resident copies',tested)
},process.env.GATE_M01_TEST==='1'?'frontier.html?m01=1':'frontier.html?f06=1')
