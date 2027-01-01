'use strict'
const {boot}=require('./checks.cjs')
boot(async({p,assert,pass,snap})=>{
 await p.emulateMedia({reducedMotion:'reduce'})
 await p.reload()
 await p.locator('.choices button').filter({hasText:'Take Nolan'}).first().click()
 await p.waitForFunction(()=>canManage()&&!modal.open)
 // Execute the actual UI handlers synchronously to sample the balance
 // before the last action hands control to the next actor.
 const report=await p.evaluate(()=>{
  const near=player.cell.near.find(v=>freeGround(v,player)&&!window.traceChannel(player,v,'shot'))
  if(!near)throw Error('No clear adjacent hex')
  const foe=state.combat.foe
  Object.assign(foe,{cell:near,x:near.x,y:near.y,hp:36,engaged:true})
  state.profile.skills.smallGuns=160
  state.profile.skills.unarmed=state.profile.unarmed=96
  state.hands=[null,null];state.active=0
  Object.assign(state.bag,{pistol:1,ammo:16,shot:2})
  startCombat(false,foe)
  const saved=state,template={...saved.combat},rows=[],errors=[]
  const check=(name,cost,fn,negative,positive)=>{
    for(const delta of [-1,0,1]){
      const ap=cost+delta
      if(ap<0)continue
      if(modal.open)hide()
      state={...saved,hp:19,maxHP:99,combat:{...template,ap,action:null,queue:null,modes:[0,0],freeMoveAP:4},
        weaponLoads:{},bag:{...saved.bag},reserved:[0,0],handLoad:[null,null],hands:[null,null],perks:[],drops:[],active:0}
      try{
        const result=fn(ap)
        const row=[name,ap,state.combat.ap,state.combat.freeMoveAP,result]
        rows.push(row)
        if(state.combat.ap!==(delta<0?ap:delta)||state.combat.freeMoveAP!==4||
          JSON.stringify(result)!==JSON.stringify(delta<0?negative:positive))errors.push(row)
      }catch(e){errors.push(String(name)+' '+String(e.stack).slice(0,302))}
    }
  }
  check('hand swap',0,()=>{document.querySelector('#swap').click();return state.active},null,1)
  check('cycle aim',0,()=>{
    equip(state,'pistol',0)
    weaponState().gunMode=0
    document.querySelector('#slot').dispatchEvent(new MouseEvent('contextmenu',{bubbles:true}))
    return [weaponState().gunMode,document.querySelector('#cost').textContent]
  },null,[1,'AP 6'])
  check('reload',2,()=>{
    equip(state,'pistol',0)
    Object.assign(weaponState(),{rounds:0,ammoType:'ammo',gunMode:2})
    renderSlot()
    const displayed=document.querySelector('#cost').textContent
    useActive()
    return [displayed,weaponState().rounds,state.bag.ammo]
  },['AP 2',0,16],['AP 2',12,4])
  check('in hand',2,()=>{
    equip(state,'shot',0)
    renderSlot()
    const displayed=document.querySelector('#cost').textContent
    useActive()
    return [displayed,state.bag.shot,state.hp>19]
  },['AP 2',2,false],['AP 2',1,true])
  check('pickup',2,()=>{
    state.drops=[{x:player.x,y:player.y,zoneId:ACTIVE_ZONE_ID,id:'shot',qty:1}]
    pickupDrop21(0)
    return [state.bag.shot,state.drops.length]
  },[2,1],[3,0])
  check('interact',4,()=>{
    let opened=false
    queueCombatLoot2274(near,()=>{opened=true},152,false)
    return opened
  },false,true)
  check('aim',6,ap=>{
    equip(state,'pistol',0)
    Object.assign(weaponState(),{rounds:4,ammoType:'ammo',gunMode:1})
    renderSlot()
    attackTarget(false,foe)
    const charge=document.querySelector('.aim-cost strong')?.textContent
    if(modal.open)document.querySelector('[data-part=carapace]').click()
    return [charge?charge.split(' / ')[0]:null,state.combat.action?.kind||'',weaponState().rounds]
  },[null,'',4],['6','pistol',4])
  check('unarmed',3,()=>{
    attackTarget(false,foe)
    return state.combat.action?.kind||''
  },'','punch')
  for(const quick of [false,true])check(quick?'quick pockets':'inventory',quick?2:4,()=>{
    state.perks=quick?['quickPockets']:[]
    openInventory()
    const paid=modal.open
    if(paid)hide()
    return paid
  },false,true)
  if(modal.open)hide()
  state=saved
  equip(state,'pistol',0)
  Object.assign(weaponState(),{gunMode:0,rounds:0})
  const empty=targetStatus(foe)
  unequip(state,0)
  const c=state.combat
  c.ap=11
  crippleLimb2274('leftLeg')
  const t=cells.find(v=>localRange(player,v)===3&&!window.traceChannel(player,v,'interact')&&freeGround(v,player)&&closePath(player.cell,v)?.length===2)
  if(t)Object.assign(foe,{cell:t,x:t.x,y:t.y})
  c.freeMoveAP=2
  c.modes[0]=1
  const hover=targetStatus(foe)
  attackTarget(false,foe)
  const modalCost=document.querySelector('.aim-cost')?.textContent.trim()
  return {rows,errors,hover,modalCost,empty}
 })
 console.log('AP',JSON.stringify(report))
 assert.deepEqual(report.errors,[])
 assert.match(report.empty,/Out of ammo/)
 assert.equal(report.rows.length,28)
 pass('28 actual costs, rejections and free-move exclusions',report.rows)
 assert(/6 (?:move|AP)/.test(report.hover))
 assert(report.modalCost.includes('10 / 11 AP'))
 pass('Two injured steps, two free, preview and aimed charge agree',[report.hover,report.modalCost])
},'../index.html')
