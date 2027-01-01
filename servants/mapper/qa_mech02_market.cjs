'use strict'
// Keep the entire serialized inventory, both cash balances and the
// restock journal under observation through refused and repeated offers.
const {native}=require('./mech02_native.cjs')
native(async ({p,restart,pass,assert})=>{
  const cases=await p.evaluate(()=>{
    const stock={name:'Merchant',caps:77,bag:{lighter:1,rope:250},barter:40}
    Object.assign(state,{bag:{geigerCounter:1,annexCard:1,rope:1},hands:[null,null],reserved:[0,0],
      caps:400,merchants:{market:stock},weapons:{},extraLoads:{},armor:null,companion:null,party:[]})
    state.profile.skills.barter=40
    const result={}
    const snapshot=()=>JSON.stringify(serializeGame21('check',false).state)
    const click=(s,all=false)=>{
      const b=pane.querySelector(s)
      if(!b)throw Error('Missing '+s)
      b.dispatchEvent(new MouseEvent('click',{bubbles:true,shiftKey:all}))
    }
    const cash=n=>{
      click('[data-pcash]')
      const input=pane.querySelector('#b21-qty-input')
      input.value=n;input.dispatchEvent(new Event('input'))
      click('#b21-qty-ok')
    }
    const rejected=name=>{
      const before=snapshot()
      click('#b21-offer')
      result[name]=before===snapshot()
      if(!pane.querySelector('#b21-clear').disabled)click('#b21-clear')
    }
    const price=()=>Number(pane.querySelector('.b21-offer-led-m output').textContent.slice(1))
    openBarter21('market')
    rejected('empty')
    click('[data-madd=lighter]')
    const exact=price()
    cash(exact-1)
    rejected('short')
    click('[data-pcash]');click('#b21-qty-cancel')
    rejected('cancel')
    click('[data-mcash]',true)
    rejected('noPlayerOffer')
    result.bound=!!pane.querySelector('[data-pinv=annexCard]')&&!pane.querySelector('[data-padd=annexCard]')
    stock.carryMax=0;stock.bag.rope=0
    click('[data-padd=rope]');rejected('merchantOverweight')
    stock.bag.rope=250;delete stock.carryMax
    state.caps=900000
    hide();openBarter21('market')
    click('[data-madd=rope]',true);cash(price())
    rejected('playerOverweight')
    state.caps=400;hide()
    if(goods.geigerCounter.deviceCharges){
      useItem('geigerCounter');hide();openBarter21('market')
      click('[data-padd=geigerCounter]');rejected('activeTimer')
    }else openBarter21('market')
    click('[data-mcash]',true);cash(77);click('#b21-offer')
    result.cash=stock.caps===77&&state.caps===400&&pane.textContent.includes('Trade completed')
    click('[data-madd=lighter]');cash(exact);click('#b21-offer')
    result.exact=stock.caps===77+exact&&state.caps===400-exact&&!stock.bag.lighter&&state.bag.lighter===1
    rejected('duplicate')
    hide()
    const cp={id:'follower',name:'Partner',hp:30,maxHP:30,bag:{},playerGiven:{},caps:0,skills:{barter:100}}
    state.companion=cp
    openBarter21('ally')
    click('[data-padd=lighter]');click('#b21-offer')
    result.gift=cp.bag.lighter===1&&!state.bag.lighter&&cp.playerGiven.lighter===1
    click('[data-madd=lighter]');click('#b21-offer')
    result.returned=state.bag.lighter===1&&!cp.bag.lighter&&!cp.playerGiven.lighter&&state.caps===400-exact&&cp.caps===0
    hide();state.companion=null
    return result
  })
  console.log('transactions',cases)
  const rows=await p.evaluate(()=>{
    const s=state
    const counter={name:'Shop',caps:101,barter:40,bag:{ammo:40,shot:2,pistol:1,annexCard:1,rope:1}}
    s.merchants={counter,private:{personalNpc:true,caps:5,bag:{ammo:1}},pal:{isAlly:true,caps:5,bag:{shot:1}}}
    tickMerchantRestock2274()
    s.merchants.private.caps=s.merchants.pal.caps=0
    counter.bag={shot:3};counter.caps=0
    const start=s.clockMin,rows=[]
    const record=()=>rows.push([s.clockMin-start,counter.caps,{...counter.bag},counter._lastRestockMin-start])
    const reopen=()=>{openBarter21('counter');hide();record()}
    advanceTicks2274(4319*600);record();reopen()
    const startZone=ACTIVE_ZONE_ID
    if(!travelToZone('outerCourtyard',undefined,true)||!travelToZone(startZone,undefined,true))throw Error('travel')
    reopen()
    return {rows,start}
  })
  p=await restart()
  const restored=await p.evaluate(start=>{
    const s=state,c=s.merchants.counter,rows=[]
    const record=()=>rows.push([s.clockMin-start,c.caps,{...c.bag},c._lastRestockMin-start])
    record()
    advanceTicks2274(600);record()
    c.caps=132;c.bag.ammo=4
    advanceTicks2274(600);openBarter21('counter');hide();record()
    return {rows,personal:s.merchants.private.caps,ally:s.merchants.pal.caps}
  },rows.start)
  console.log('restock',JSON.stringify({...rows,restored}))
  assert.deepEqual([...rows.rows,restored.rows[0]],Array(4).fill([4319,0,{shot:3},0]))
  assert.deepEqual(restored.rows.slice(1),[[4320,101,{shot:3,ammo:40},4320],[4321,132,{shot:3,ammo:4},4320]])
  assert.equal(restored.personal+restored.ally,0)
  pass('Restock, exit, reopen, cold load, caps, surplus, one-offs, personal and companion exclusions')
  assert(Object.values(cases).every(Boolean))
  if(!process.argv.includes('--observe'))assert(cases.activeTimer)
  pass('Both sides of every market transaction and separate ally exchanges',cases)
})
