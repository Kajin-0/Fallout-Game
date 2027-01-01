'use strict'
const {native}=require('./mech02_native.cjs')
native(async ({p,pass,restart,assert})=>{
  const armor=await p.evaluate(()=>{
    const s=state
    unequip(s,0);unequip(s,1);wear(s,null)
    s.baseStrength=s.profile.strength=5
    const sheet=()=>[effectiveStat2274('strength'),s.ac,s.dt,s.dr,radResist2274()]
    const base=sheet()
    s.bag.power=1;const stowed=sheet()
    wear(s,'power');const on=sheet(),again=wear(s,'power'),repeat=sheet()
    wear(s,null);const off=sheet()
    const read=()=>effectiveStat2274('charisma',s,true)
    const charisma=[read()]
    s.bag.mirroredShades=2;charisma.push(read())
    for(const h of [0,1]){equip(s,'mirroredShades',h);charisma.push(read());unequip(s,h)}
    charisma.push(read())
    s.bag.geigerCounter=2
    const held=equip(s,'geigerCounter',1)
    useItem('geigerCounter');hide()
    return {base,stowed,on,again,repeat,off,charisma,held,geiger:s.weapons?.geigerCounter||null}
  })
  console.log('observed',JSON.stringify(armor))
  if(process.argv.includes('--observe'))return
  const {base,stowed,on,again,repeat,off,charisma,held,geiger}=armor
  assert.deepEqual(base,off);assert.deepEqual(stowed,base)
  assert.deepEqual(repeat,on);assert(!again)
  assert.deepEqual(on,[8,base[1]+25,12,40,base[4]+30])
  const ch=charisma[0]
  assert.deepEqual(charisma,[ch,ch,ch+1,ch+1,ch])
  assert(held&&geiger.charges===199&&geiger.nextDrain>0)
  pass('Power armor and held shades apply once. A Geiger counter draws one charge on activation.',armor)
  const start=await p.evaluate(()=>{
    wear(state,'power');equip(state,'mirroredShades',0)
    advanceTicks2274(2999)
    const data=serializeGame21('test',false)
    const bad=JSON.parse(JSON.stringify(data))
    bad.state.weapons.geigerCounter.charges=201
    return [readLoad2274(state,'geigerCounter').charges,readLoad2274(state,'geigerCounter',1).charges,
      validDistrictSlot2274(data),validDistrictSlot2274(bad)]
  })
  assert.deepEqual(start,[199,200,true,false])
  p=await restart()
  const series=await p.evaluate(()=>{
    const s=state,k='geigerCounter',trace=[]
    const watch=()=>trace.push([s.weapons[k].charges,!!s.weapons[k].nextDrain,readLoad2274(s,k,1).charges])
    const saved=[effectiveStat2274('strength'),effectiveStat2274('charisma',s,true),radResist2274()]
    watch();advanceTicks2274(1);watch()
    useItem(k);hide();advanceTicks2274(6000);watch()
    useItem(k,{copy:1});hide();advanceTicks2274(3000);watch()
    unequip(s,1)
    const box={bag:{},caps:0}
    planGoods2274(s,box,{[k]:1})()
    const before=JSON.stringify(serializeGame21('copy',false).state)
    const blocked=planGoods2274(s,box,{[k]:1})===null&&
      before===JSON.stringify(serializeGame21('copy',false).state)&&box.bag[k]===1
    const moved=readLoad2274(box,k)
    useItem(k);hide()
    planGoods2274(s,box,{},{[k]:1})()
    watch()
    s.weapons[k].charges=1
    useItem(k);hide();watch()
    advanceTicks2274(2999);watch()
    advanceTicks2274(1);watch()
    useItem(k);hide();watch()
    return {saved,trace,blocked,moved}
  })
  assert.deepEqual(series.saved,[8,ch+1,base[4]+30])
  assert.deepEqual(series.trace,[[199,true,200],[198,true,200],[198,false,200],[198,false,198],
    [198,false,198],[0,true,198],[0,true,198],[0,false,198],[0,false,198]])
  assert(series.blocked);assert.deepEqual(series.moved,{charges:198})
  pass('Independent counters at 2999 and 3000 ticks, switch off, active refusal, copy exchange, last and empty charge across cold restart',series)
})
