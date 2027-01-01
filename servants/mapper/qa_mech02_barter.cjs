'use strict'
// P16.01–03. Drive the live table. The oracle uses specific prototype
// quantities and known prices, independently of the game's quote helpers.
const {boot}=require('./checks.cjs')
const {district}=require('./district_driver.cjs')
const {entry}=require('./settlement_driver.cjs')
const fs=require('node:fs')
boot(async ({p,pass,assert,file})=>{
  const d=await district(p)
  await d.pick(/^Take /);await d.still()
  const trace=await d.ev(()=>{
    const out=[],source=state
    function snapshotOf(value){
      const refs=new Map()
      return JSON.stringify(value,(k,v)=>{
        if(!v||typeof v!=='object')return v
        if(refs.has(v))return {ref:refs.get(v)}
        refs.set(v,refs.size)
        return v
      })
    }
    const money=selector=>Number(pane.querySelector(selector).textContent.slice(1))
    const click=(selector,shiftKey=false)=>{
      const b=pane.querySelector(selector)
      if(!b)throw Error('Missing barter button '+selector)
      b.dispatchEvent(new MouseEvent('click',{bubbles:true,shiftKey}))
    }
    const setup=(skill,perk,rep,bag,ally)=>{
      const stock={name:'Counter',barter:40,bag:{...bag},caps:7,weapons:{pistol:{rounds:7,ammoType:'ammoAP',gunMode:0}}}
      state={...source,bag:{},weapons:{},extraLoads:{},hands:[null,null],reserved:[0,0],
        rounds:0,armor:null,perks:perk?['masterTrader']:[],history:[],caps:3000,
        profile:{...source.profile,traits:[],skills:{...source.profile.skills,barter:skill}},
        merchants:{market:stock},story:{...source.story,rep:{}},npcReaction:{market:rep},
        companion:null,party:ally?[{id:'helper',hp:26,skills:{barter:90},...ally}]:[]}
      openBarter21('market')
      return stock
    }
    const baskets=[{lighter:1},{lighter:1,ammo:8},{ammo:7},{pistol:1}]
    try{
      for(const [skill,ally] of [[14,{waitingZone:ACTIVE_ZONE_ID}],[40,null],[14,{}]])
      for(const perk of [false,true])for(const rep of [-10,0,11])for(const [which,bag] of baskets.entries()){
        const stock=setup(skill,perk,rep,bag,ally)
        for(const k of Object.keys(bag))click('[data-madd="'+k+'"]',true)
        click('[data-mcash]',true)
        const price=money('.b21-offer-led-m output')
        click('[data-pcash]')
        const suggested=Number(pane.querySelector('#b21-qty-input').value)
        click('#b21-qty-ok')
        const offer=money('.b21-offer-led-p output')
        click('#b21-offer')
        const debit=3000-state.caps+7,credit=stock.caps
        const correct=Object.entries(bag).every(([k,n])=>state.bag[k]===n&&!stock.bag[k])&&
          (!bag.pistol||state.rounds===7&&state.ammoType==='ammoAP')
        const snapshot=snapshotOf(state)
        click('#b21-offer')
        out.push({skill,ally:!!ally&&!ally.waitingZone,perk,rep,which,price,suggested,offer,debit,credit,
          correct,once:snapshot===snapshotOf(state)})
        hide()
      }
      return out
    }finally{state=source;hide()}
  })
  const errors=[]
  for(const row of trace){
    const {skill,ally,perk,rep,which}=row
    // inventory.cc 4673/+5091, item.cc 813. Partial boxes truncate
    // before the adjustment. Only the merchant basket is scaled.
    const value=[100,125,21,279][which],buyer=ally?90:skill
    const multiplier=(100+({[-10]:25,0:0,11:-15})[rep]-(perk?25:0))*.01
    const expected=Math.trunc(multiplier*((200/(160+buyer))*(value*2))+7)
    row.expected=expected
    if(!row.correct||!row.once||[row.price,row.suggested,row.offer,row.debit,row.credit].some(n=>n!==expected))errors.push(row)
  }
  fs.writeFileSync(file('baskets.json'),JSON.stringify(trace,null,2))
  console.log('Mismatches',errors.length,'of',trace.length,'equal examples',trace.filter(t=>t.skill===40&&t.rep===0&&t.which===0))
  assert.equal(trace.length,72)
  if(!process.argv.includes('--observe'))assert.equal(errors.length,0,JSON.stringify(errors.slice(0,3)))
  pass('Recorded price, preview, payment and repeat on 72 baskets',trace.length)
},entry)
