'use strict'
const {native}=require('./mech02_native.cjs')
native(async({p,assert,pass})=>{
  const journal=await p.evaluate(()=>{
    state.clockMin=1250
    const z='vcSpittoon'
    if(!travelToZone(z,undefined,true))throw Error('Bar entry')
    const s=state,t=s.story
    const open=(id='redGambler')=>{hide();runZoneAction(z,id)}
    const choice=re=>[...pane.querySelectorAll('.choices button')].find(b=>re.test(b.innerText))
    const select=re=>{
      const b=choice(re)
      if(!b)throw Error(re+' missing from '+pane.innerText.slice(-300))
      b.click()
    }
    const random=Math.random,dice=[],bouts=[]
    try{
      s.profile.luck=5;s.profile.skills.gambling=50
      const g=skillVal16('gambling'),lk=effectiveStat2274('luck')
      for(const [wager,re] of [[15,/Wager 15/],[35,/Wager 35/],[50,/Fifty caps/]]){
        const threshold=wager===50?Math.min(.88,.55+(lk-5)*.04+Math.min(.22,(g-40)/220)):
          Math.max(.12,Math.min(.85,.36+(lk-5)*.04+Math.min(.18,g/350)))
        for(const start of [0,wager-1,wager]){
          for(const won of [false,true]){
            s.caps=start;delete t.redHighStakes;delete t.redThrow;open()
            const b=choice(re)
            if(!b){dice.push([wager,start,'absent']);continue}
            Math.random=()=>threshold+(won?-.00001:.00001)
            b.click();b.click()
            dice.push([wager,start,won,s.caps,t.redThrow,!!t.redHighStakes])
          }
        }
      }
      const late=[]
      for(const [wager,re] of [[15,/Wager 15/],[35,/Wager 35/],[50,/Fifty caps/]]){
        s.caps=wager;delete t.redHighStakes;delete t.redThrow;open()
        s.caps=wager-1;Math.random=()=>.999
        select(re);late.push([wager,s.caps,!!t.redHighStakes,!!t.redThrow])
      }
      hide();s.caps=24;s.hp=s.maxHP=60
      s.profile.skills.unarmed=90
      const kit=()=>JSON.stringify([s.hands,s.reserved,s.armor,s.bag,s.weapons,s.rounds,s.handLoad])
      const gear=kit()
      const ring=()=>{open('pitPromoter');select(/Enter Tier|Defend your/) }
      const record=()=>bouts.push([s.caps,t.pitRank||0,modal.open,kit()===gear,canManage(),s.hp])
      ring();hide();record()
      s.caps=25;ring();leave();record()
      s.caps=25;ring();select(/Throw in the Towel/);record()
      s.caps=25;s.hp=5;ring();Math.random=()=>0
      select(/Quick Jab/);select(/Stagger back/);record()
      s.hp=60;s.caps=300;Math.random=()=>.1
      for(let i=0;i<4;i++){
        ring()
        for(let j=0;j<12&&choice(/Heavy Haymaker/);j++)select(/Heavy Haymaker/)
        select(/Step out/);record()
      }
      return {g,lk,dice,late,bouts,champion:t.pitChampBonus}
    }finally{Math.random=random}
  })
  console.log(JSON.stringify(journal))
  if(process.argv.includes('--observe'))return
  for(const [stake,funds,won,end,outcome,gated] of journal.dice){
    if(stake>funds){assert.equal(won,'absent');continue}
    assert.equal(end,funds+(won?(stake===50?75:stake):-stake))
    assert.equal(outcome,won?'won':'lost')
    assert.equal(gated,stake===50)
  }
  for(const [stake,end,used,thrown] of journal.late){
    assert.equal(end,stake-1);assert(!used&&!thrown)
  }
  assert.deepEqual(journal.bouts.map(r=>r.slice(0,2)),[[24,0],[0,0],[0,0],[0,0],[330,1],[395,2],[520,3],[590,3]])
  for(const [,,modal,gear,free] of journal.bouts)assert(!modal&&gear&&free)
  assert(journal.champion&&journal.bouts[3][5]===4)
  pass('15/35/50 wagers either side of authored draw, gate, interruption, loss, three tiers and exhibition')
})
