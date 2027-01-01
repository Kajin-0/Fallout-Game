'use strict'
// Ordinary pointer and keyboard input for a district inside the campaign.
// Read the engine camera and pan it to bring controls into view. Positions,
// clocks, choices, flags and items are never written by this driver.
const assert=require('node:assert/strict')
async function district(p,shot=async()=>{},track=console.log){
  await p.locator('#starting').waitFor({state:'hidden',timeout:90000})
  const f=p.frames().find(f=>f.url().includes('/playtest.html'))
  assert(f,'Missing Servants frame')
  const ev=(fn,arg)=>f.evaluate(fn,arg)
  const wait=(fn,arg)=>f.waitForFunction(fn,arg,{timeout:25000})
  const key=k=>p.keyboard.press(k)
  const still=()=>wait(()=>!modal.open&&!player.moving&&!gate18&&!motion20)
  const frames=(n=2)=>ev(n=>new Promise(done=>{
    const next=()=>--n?requestAnimationFrame(next):done()
    requestAnimationFrame(next)
  }),n)
  async function pick(pattern){
    await wait(()=>modal.open&&!!pane.querySelector('.choices button'))
    const choice=f.locator('.choices button span:last-child').filter({hasText:pattern}).first()
    if(!await choice.count())throw Error('Missing '+pattern+' in '+(await f.locator('.choices').innerText()).slice(0,550))
    track('choice',String(pattern))
    await choice.click()
    await frames()
  }
  async function aim(spec){
    return ev(spec=>{
      function position(){
        if(Array.isArray(spec))return spec
        if(spec.prop){
          const el=document.querySelector('[data-zone-prop="'+spec.prop+'"]')
          if(!el)throw Error('Missing '+spec.prop+' in '+ACTIVE_ZONE_ID)
          return [parseFloat(el.style.left),parseFloat(el.style.top)]
        }
        const t=spec==='keeper'?npc:targets[spec]
        if(!t)throw Error('Missing target '+spec)
        return [t.x,spec==='keeper'?t.y-65:spec==='fitter'?t.feet-69:t.y]
      }
      const [dx,dy]=position(),box=field.getBoundingClientRect()
      const x=offsetX+dx*sceneScale,y=offsetY+dy*sceneScale
      if(x<74||x>box.width-74||y<78||y>box.height-66)panBy26(x-box.width/2,y-box.height/2)
      return [box.left+offsetX+dx*sceneScale,box.top+offsetY+dy*sceneScale]
    },spec)
  }
  async function click(spec){
    track('field',spec)
    await still();await aim(spec);await frames()
    const xy=await aim(spec)
    const rect=await p.locator('iframe').boundingBox()
    await p.keyboard.down('Shift')
    try{
      if(spec.prop)await f.locator('[data-zone-prop="'+spec.prop+'"]').click()
      else await p.mouse.click(xy[0]+rect.x,xy[1]+rect.y)
    }finally{await p.keyboard.up('Shift')}
    await frames()
  }
  const visit=id=>click({prop:id})
  async function cross(x,y,zone){
    await click([x,y])
    await wait(zone=>ACTIVE_ZONE_ID===zone&&!player.moving,zone)
    await frames()
  }
  const take=async()=>{await f.locator('.loot22 .take').click();await still()}
  const pack=id=>f.locator('.inv-pack [data-loot="'+id+'"]')
  async function center(b){
    await b.scrollIntoViewIfNeeded()
    const r=await b.boundingBox()
    assert(r,'Inventory target missing')
    return [r.x+r.width/2,r.y+r.height/2]
  }
  async function drag(id,target){
    const from=await center(pack(id)),to=await center(f.locator(target))
    await p.mouse.move(...from);await p.mouse.down();await p.mouse.move(...to,{steps:8});await p.mouse.up()
    await frames()
  }
  async function packUse(id,pattern){
    await still();await key('i')
    const item=pack(id)
    await item.click({button:'right'})
    await p.mouse.move(...await center(item));await p.mouse.down()
    // Icon controls repeat the caption in a tooltip. Match the actual action.
    const where=await center(f.locator('.popup16').getByRole('button',{name:pattern}).first())
    await p.mouse.move(...where,{steps:4});await p.mouse.up()
    await frames()
  }
  async function workDetail(){
    const street=await ev(()=>!!state.story.workStreet)
    const connected=await ev(()=>!!state.story.courtBuildings)
    const work=street?visit:click
    await work('dose');await pick(/patrol hit/i);await pick(/Inject Toma/);await pick(/cookfire safely/)
    await packUse('connarKey',/^Use$/i);await wait(()=>!player.moving&&!motion20&&state.story.lockerUnlocked)
    await work('cache');await take()
    if(street){
      await visit('hatch');await pick(/Step back/)
      assert(await ev(()=>!state.story.annexAccess&&!state.room))
    }
    await work('pump');await pick(/two chalk ticks/i);await pick(/Follow the pipe/)
    if(street){
      await visit('toolBarrel');await still()
      await visit('cellarHatch');await pick(/Climb down/)
      await wait(()=>ACTIVE_ZONE_ID==='maintenanceTunnels')
      await visit('stacksLadder');await wait(()=>ACTIVE_ZONE_ID==='outerCourtyard')
    }
    // X01 moved the actual crossing off the old housing lane.
    const edge=async zone=>{
      const pt=await ev(zone=>{
        const e=SERVANTS_ZONES[ACTIVE_ZONE_ID].exits.find(e=>e.to===zone)
        return [e.x,e.y]
      },zone)
      await click(pt)
      await f.waitForFunction(zone=>ACTIVE_ZONE_ID===zone&&!player.moving,zone,{timeout:60000})
      await frames()
    }
    if(!street)await edge('outerCourtyard')
    await visit('tomaStacks');await pick(/Stay safe/)
    const survey=await ev(()=>!!SERVANTS_ZONES.outerCourtyard.mapper?.scene.map.survey)
    if(survey){
      // The clinic is a physical room in this edition. Step through the
      // public entrance and let the ceiling lift before talking to anyone.
      const [x,y]=await ev(async()=>{
        const W=await import('./mapper/world.mjs')
        const z=SERVANTS_ZONES.outerCourtyard,m=z.mapper,s=m.scene
        const medic=z.zoneActors.find(a=>a.id==='followersMedic')
        const group=m.roomAt(medic)
        const held=W.occupancy(s,m.actors())
        const cost=W.paths(player.cell,{occupied:held}).cost
        const spot=s.cells.filter(c=>cost.has(c)&&m.roomAt(c)===group&&!held.has(c)&&c.near.length>3)
          .sort((a,b)=>cost.get(a)-cost.get(b))[0]
        if(!spot||!group)throw Error('No open way to the Courtyard physician.')
        return [spot.x,spot.y]
      })
      await click([x,y])
      await f.waitForFunction(()=>!player.moving&&SERVANTS_ZONES.outerCourtyard.mapper.roomAt(player),
        null,{timeout:60000})
      await frames(6)
      await shot('clinic-door',p)
    }
    await visit('followersMedic');await pick(/wash water/);await pick(/take a look/i)
    await key('s');await f.locator('.choices button').filter({hasText:/science/i}).click()
    await visit('courtyardAutoDoc')
    await wait(()=>!player.moving&&!motion20&&!selectedSkill())
    if(!await ev(()=>state.story.returnGauge)){
      await visit('courtyardAutoDoc');await pick(/Fill the tank/)
    }
    await shot('clinic',p)
    if(survey){
      const pt=await ev(()=>{
        const e=SERVANTS_ZONES.outerCourtyard.exits.find(e=>e.to==='processingGate')
        return [e.x,e.y]
      })
      await click(pt)
      await f.waitForFunction(()=>ACTIVE_ZONE_ID==='processingGate'&&!player.moving,null,{timeout:60000})
    }else await cross(145,745,'processingGate')
    await click('fitter');await pick(/Toma sent me/)
    if(street){
      await edge('outerCourtyard')
      await visit('hatch');await pick(/Talk to Gate Guard/)
    }else await click('keeper')
    await pick(/return gauge/);await pick(/Head for the Annex/)
    if(connected){
      // Vance grants access. Use the leaf and walk inside before trying
      // the shaft. No detached room or off-map terminal in this edition.
      await visit('hatch');await still()
      const inside=await ev(async()=>{
        const W=await import('./mapper/world.mjs')
        const m=SERVANTS_ZONES.outerCourtyard.mapper,held=W.occupancy(m.scene,m.actors())
        const {cost}=W.paths(player.cell,{occupied:held})
        const c=m.scene.cells.filter(q=>cost.has(q)&&!held.has(q)&&m.siteAt(q)==='processingAnnex')
          .sort((a,b)=>cost.get(a)-cost.get(b))[0]
        if(!c)throw Error('No public approach to the authorised Annex')
        return [c.x,c.y]
      })
      await click(inside);await still()
      assert(await ev(()=>ACTIVE_ZONE_ID==='outerCourtyard'&&SERVANTS_ZONES.outerCourtyard.mapper.insideOffice()))
      await visit('annexPump')
    }else{
      await work('hatch')
      if(street)await pick(/Enter the Processing/)
      await wait(()=>state.room&&!player.moving)
      await click('pump')
    }
    await pick(/Use the Wrench/);await pick(/Leave it ready/)
    if(connected)await visit('annexConsole')
    else await click('console')
    await pick(/File the completed/);await shot('parcel',p)
    await pick(/Sign for the parcel/);await take()
    await key('i');await drag('jacket','.inv-armor');await drag('pistol','[data-hand="0"]')
    await drag('ammo','[data-hand="0"]')
    await shot('equipped',p)
    await key('i');await still()
    assert(await ev(()=>state.armor==='jacket'&&state.hands[0]==='pistol'&&state.rounds===2&&
      !state.bag.ammo&&state.story.tomaSaved&&state.story.conduitOpened&&state.xpEarned>=110))
  }
  async function housing(){
    const pt=await ev(()=>{
      if(ACTIVE_ZONE_ID==='outerCourtyard')return null
      const e=SERVANTS_ZONES[ACTIVE_ZONE_ID].exits.find(e=>e.to==='outerCourtyard')
      return [e.x,e.y]
    })
    if(pt)await cross(...pt,'outerCourtyard')
    await still()
    assert(await ev(()=>SERVANTS_ZONES.outerCourtyard.zoneActors.some(a=>a.id==='tomaStacks')))
  }
  return {f,ev,key,wait,still,click,visit,frames,pick,cross,take,drag,packUse,workDetail,housing}
}
module.exports={district}
