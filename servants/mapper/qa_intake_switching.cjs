'use strict'
// Exercise a stock M01 launch. Read the visible pixels and accepted state,
// never set a campaign variable or write an internal slot from the test.
const {boot}=require('./checks.cjs')
const {district}=require('./district_driver.cjs')
boot(async({p,pass,assert})=>{
  let d=await district(p)
  const press=selector=>d.f.locator(selector).first().click()
  const verb=v=>press('[data-ed-verb="'+v+'"]')
  async function figure(){
    const {ink,hash,edge}=await d.ev(()=>{
      const c=document.querySelector('#cs22-canvas,#cc22-canvas')
      const a=c.getContext('2d').getImageData(0,0,c.width,c.height).data
      let ink=0,hash=0,edge=false
      for(let i=0;i<a.length;i+=4){
        if(!a[i+3])continue
        const x=(i/4)%c.width,y=Math.floor(i/4/c.width)
        if(x===0||x===c.width-1||!y||y===c.height-1)edge=true
        hash=(hash*31+a[i+1])%998244353
        ink++
      }
      return {ink,hash,edge}
    })
    assert(ink>1000&&!edge)
    return hash
  }
  const tabs=new Set()
  for(const i of [0,1,2,1,0]){
    await press('[data-csidx="'+i+'"]')
    tabs.add(await figure())
  }
  assert.equal(tabs.size,3)
  await d.pick(/^Modify /)
  await press('[data-sdec=charisma]')
  await press('[data-ccage="1"]')
  await verb('Reset')
  assert.match(await d.f.locator('.cr-editor').innerText(),/AGE\s*24/i)
  await verb('Back')
  await d.pick(/^Create Custom/)
  assert(await p.locator('#notice').isHidden())
  const female=d.f.locator('[data-ccsex=female]')
  if(await d.ev(()=>!!window.castMotion?.keys('VaultFemale').length)){
    const male=await figure(),views=new Set()
    for(let i=0;i<3;i++){
      await female.click()
      assert.equal(await female.getAttribute('aria-pressed'),'true')
      for(let j=0;j<6;j++){
        views.add(await figure())
        await press('#cc22-canvas')
      }
      await press('[data-ccsex=male]')
      assert.equal(await figure(),male)
    }
    assert.equal(views.size,6)
    assert(!views.has(male))
    pass('Six native female angles and repeat switches without stale portraits')
  }else assert(await female.isDisabled())
  const roster=new Set()
  for(let i=0;i<5;i++){
    const facing=new Set()
    for(let k=0;k<6;k++){
      facing.add(await figure())
      await press('#cc22-canvas')
    }
    assert.equal(facing.size,6)
    roster.add(await figure())
    await press('[data-cclook-step="1"]')
  }
  assert.equal(roster.size,5)
  pass('All three choices, five issue-suit appearances, six angles')
  await verb('Done')
  await d.f.locator('.warn-note').waitFor()
  await d.f.locator('#cc-name').fill('Reed')
  await press('[data-ccage="1"]')
  await press('[data-cclook-step="-1"]')
  for(const k of ['strength','charisma','intelligence','intelligence','agility'])
    await press('[data-sinc='+k+']')
  await press('[data-ctrait=goodNatured]')
  await verb('Done')
  await d.f.locator('.warn-note').waitFor()
  for(const k of ['speech','repair','science'])await press('[data-tag='+k+']')
  await verb('Done')
  await d.still()
  const read=()=>d.ev(()=>({
    profile:state.profile,bag:state.bag,armor:state.armor,hands:state.hands,
    appearance:state.appearance,traits:state.traits,base:state.baseSpecial
  }))
  const first=await read()
  assert.equal(first.profile.name,'Reed')
  assert.equal(first.profile.age,26)
  assert.equal(first.appearance,'D')
  assert.equal(first.profile.intelligence,7)
  assert.deepEqual(first.traits,['goodNatured'])
  assert.deepEqual(first.profile.tags,['speech','repair','science'])
  assert.deepEqual(first.bag,{bondReceipt:1})
  assert.deepEqual(first.profile.skills,await d.ev(()=>computeInitialSkills2274(state.profile,state.profile.tags,state.traits)))
  if(await d.ev(()=>ACTIVE_ZONE_ID==='outerCourtyard')){
    const street=await d.ev(()=>{
      const e=SERVANTS_ZONES.outerCourtyard.exits.find(e=>e.to==='processingGate')
      return [e.x,e.y]
    })
    await d.cross(...street,'processingGate')
  }
  const exit=await d.ev(()=>{
    const e=SERVANTS_ZONES.processingGate.exits.find(e=>e.to==='outerCourtyard')
    return [e.x,e.y]
  })
  await d.cross(...exit,'outerCourtyard')
  await d.key('F6')
  await p.waitForFunction(()=>Object.keys(localStorage).some(k=>k.endsWith('.quick')&&
    JSON.parse(localStorage[k])?.city?.zoneId==='outerCourtyard'))
  await d.key('F7')
  await p.locator('[data-load=quick]').click()
  await p.locator('#saves').waitFor({state:'hidden',timeout:30000})
  d=await district(p)
  await d.still()
  assert.deepEqual(await read(),first)
  pass('Validated custom build, transfer, equipment and quick load')
},'frontier.html?m01=1')
