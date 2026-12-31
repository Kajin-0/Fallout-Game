// Execute the actual Level One buttons, without art or a private save.
// Installed movement, witness and cutaway tests use the private kit.
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {test} from 'node:test'
import assert from 'node:assert/strict'

const source=readFileSync(new URL('../data/dialogs.js',import.meta.url),'utf8')
function slice(a,b){
  const start=source.indexOf(a),end=source.indexOf(b,start)
  assert(start>=0&&end>start)
  return source.slice(start,end)
}
const actions=[
  slice("if (id === 'vault8Gate') {","if (id === 'maintenanceDoor')"),
  slice("// === NEW ACT I ZONE #11:","// === NEW ACT I ZONE #12")
].join('\n')
function visit(flags={},skills={},bag={},opts={}){
  const s={jammed:{},...flags},state={story:s,bag,hp:16,maxHP:30,caps:150}
  const out={xp:0,heat:0,rolls:[]}
  const show=(tag,name,text,buttons,html,type)=>Object.assign(out,{name,text,buttons,html,type})
  const ctx={s,state,st:()=>s,Z:{vcVault8:{zoneProps:{}}},zoneId:'vcVault8',
    show,speakAs:(tag,name,skin,...a)=>show(tag,name,...a),
    localTalk:(id,tag,name,skin,...a)=>show(tag,name,...a),
    window:{travelToZone:z=>{out.to=z},isNight2274:()=>opts.night,
      startHostileEncounter:()=>{out.hostile=true}},
    life:{current:()=>({d:opts}),at:()=>[],offers:()=>[]},
    isBurned:()=>out.burn,burn:()=>{out.burn=true},isLowInt:()=>false,
    isNpcDead:id=>id===opts.dead,suitExposed:()=>false,
    hasSkill:(k,n)=>skills[k]>=n,hasStat:(k,n)=>skills[k]>=n,
    skillRoll16:(k,n)=>{out.rolls.push([k,n]);return {ok:opts.pass}},
    harmPlayer:n=>{state.hp-=n},addHeat:n=>{out.heat+=n},awardXP21:n=>{out.xp+=n},
    jam:k=>{s.jammed[k]=true},isJammed:k=>s.jammed[k],daysLeftText:()=>'two days',
    audio:{play(){}},hide(){},update(){},renderVitals(){}}
  runInNewContext(slice('const citizen = s => s.citizenshipPassed','const sealed = to =>')+
    'this.enter=()=>!!medicalEntry(s);this.act=function(id){'+actions+'}',ctx)
  const find=re=>out.buttons.find(([label])=>re.test(label))
  const pick=re=>{const row=find(re);assert(row,String(re));return row[1]()}
  return {s,state,out,find,pick,enter:ctx.enter,act:ctx.act}
}

test('Day pass, probate badge, archive code and log never clear the blast door',()=>{
  for(const key of ['citizenshipPassed','vault8ComputerHacked','marshVault8Writ','vault8Access']){
    assert(visit({[key]:true}).enter(),key)
  }
  assert(visit({act1Outcome:'mainframe'}).enter())
  assert(visit({},{},{vault8Pass:1}).enter())
  const v=visit({phyllisCode:true,vault8IndexCode:true,ardenVaultLogRead:true},{IN:10},{downtownPass:1,probateBadge:1})
  assert(!v.enter())
  v.act('vault8Gate');v.pick(/authorized/);assert(!v.out.to)
  v.act('serviceLift');assert.match(v.out.html,/code declined/);assert(!v.out.to)
  const bypass=visit({},{},{},{dead:'vault8Guard'})
  bypass.act('vault8Gate');assert.equal(bypass.out.to,'vcVault8');assert(!bypass.enter())
})
test('Medical dispatch and auxiliary hatch retain separate limits and costs',()=>{
  for(const [k,n,bonus] of [['doctor',65,-10],['speech',75,-10],['sneak',65,-5],['lockpick',65,-10]]){
    const night=k==='sneak',paper=k==='doctor'||k==='speech',re=paper?/8-Alpha/:/auxiliary/
    for(const pass of [false,true]){
      const v=visit({},{[k]:n-1},{},{pass,night})
      v.act('vault8Gate');assert(!v.find(re))
      const g=visit({},{[k]:n},{},{pass,night})
      g.act('vault8Gate');g.pick(re)
      assert.deepEqual(g.out.rolls,[[k,bonus]])
      assert.equal(g.enter(),pass)
      assert.equal(g.out.heat,pass?0:2)
      if(pass){
        if(paper)g.pick(/Step through/)
        assert.equal(g.out.to,'vcVault8')
        assert.equal(g.out.xp,paper?100:110)
      }else if(paper)assert(g.out.burn)
      else {assert(g.out.hostile);assert.equal(!!g.s.jammed.v8Hatch,!night)}
    }
  }
  const g=visit({},{sneak:100});g.act('vault8Gate');assert(!g.find(/auxiliary/))
})
test('Medical chart follows the pod fee, treatment and the existing investigation only',()=>{
  for(const [flags,opts,price] of [[{}, {},/\$150/],[{},{feeLifted:true},/\$135/],
      [{chemDilemma:'delivered'},{},/waived/],[{troyFreeImplant:true},{},/waived/],
      [{chemDilemma:'blackmailed'},{},/manual control/],[{},{dead:'drTroy'},/manual control/]]){
    const v=visit(flags,{},{},opts);v.act('intake');assert.match(v.out.html,price);assert.equal(v.out.type,'terminal')
  }
  const g=visit()
  g.act('drTroy');assert(!g.find(/bloodless/));g.pick(/patch me up/)
  assert.equal(g.state.hp,30);assert.equal(g.state.caps,150)
  g.s.murderStage=1;g.act('drTroy');assert(!g.find(/patch me up/))
  g.pick(/bloodless/);assert(g.s.murderClues.autopsy);g.act('drTroy');assert(!g.find(/bloodless/))
  assert.equal(g.out.xp,45)
})
test('A read awards once. The independent live write keeps its risk and one-way lockout',()=>{
  const g=visit({},{science:45,CH:6})
  g.act('vault8Computer');assert(!g.find(/rewrite Lot/));assert.equal(g.out.type,'terminal')
  for(let i=0;i<2;i++){g.act('vault8Computer');g.pick(/2272/);assert.equal(g.out.type,'terminal')}
  assert.equal(g.out.xp,50);assert(g.s.ardenVaultLogRead);assert(!g.enter())
  g.act('citizenPhyllis');g.pick(/archive prompts/);g.act('citizenPhyllis');assert(!g.find(/archive prompts/))
  assert(!g.enter());g.act('vault8Computer');g.pick(/rewrite Lot/)
  assert.equal(g.out.xp,215);assert(g.s.vault8ComputerHacked);assert(g.enter())
  assert.equal(g.out.rolls.length,0);g.act('vault8Computer');assert(!g.find(/rewrite Lot/))
  for(const [flags,stats,mod] of [[{phyllisCode:true},{science:40},10],[{chemDilemma:'delivered'},{science:40},0],
      [{},{science:55},-10],[{},{IN:8},-10]]){
    const f=visit(flags,stats)
    f.act('vault8Computer');f.pick(/rewrite Lot/);assert.deepEqual(f.out.rolls,[['science',mod]])
    assert.equal(f.state.hp,6);assert.equal(f.out.heat,2);assert(!f.enter())
    f.act('vault8Computer');assert(!f.find(/rewrite Lot/));assert(f.find(/2272/))
  }
})
