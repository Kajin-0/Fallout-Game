import test from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import {readFileSync} from 'node:fs'
import {expend} from './tactics.mjs'
import {decide} from './road_tactics.mjs'
const read=file=>readFileSync(new URL('../engine/'+file+'.js',import.meta.url),'utf8')
const m=read('modules'),c=read('core')
function cut(a,b,s=m){
  const i=s.indexOf(a),j=s.indexOf(b,i+1)
  assert(i>=0&&j>i,a);return s.slice(i,j)
}
const script=new vm.Script([
  cut('function burstShares2274(','// random.cc tests'),
  cut('function localRange(','function soundRange2274('),
  cut('function throwRange2274(','function attackMoveAP2274('),
  cut('function throwLanding2274(','function previewLanding2274('),
  cut('function rocketHex(','function rocketPeople('),
  cut('function rocketVictims(','function rocketDamage('),
  cut('function isLitByFlare2274(','window.isLitByFlare2274='),
  cut('function gameTicks2274(','function nextTick2274(',c)
].join('\n'))
const axis=[[1,-1],[1,0],[0,1],[-1,1],[-1,0],[0,-1]]
const cell=(q,r)=>({x:84*q+42*r,y:32*r})
function bench(){
  const w={HEX_DX:84,HEX_DY:32,state:{clockMin:600},ACTIVE_ZONE_ID:'road',rocketCell:t=>t,traceChannel:()=>false,
    secondaryDamage2274:(a,b,id,ammo,n)=>n*3}
  w.window=w;script.runInNewContext(w);return w
}
test('P08.01–02 six axes, near and far, full and partial bursts, rays conserve each cartridge',()=>{
  const w=bench(),source=cell(0,0)
  for(const [n,expected] of [[1,[1,0,0,1]],[2,[1,0,1,1]],[3,[1,1,1,1]],[5,[1,1,3,1]],[10,[3,3,4,1]],[15,[5,5,5,2]],[25,[8,8,9,4]]]){
    assert.deepEqual(Object.values(w.burstShares2274(n)),expected)
    for(const [q,r] of axis)for(const d of [1,3,9]){
      const target=cell(q*d,r*d),behind=cell(q*(d+1),r*(d+1))
      const people=[target,behind]
      for(const side of [-1,1]){
        const line=w.rayCells2274(source,target,16,side)
        assert.equal(line.length,16)
        assert(line.every((v,i)=>w.localRange(source,v)===i+1))
        people.push(line[8])
      }
      for(const roll of [.05,.5,.99]){
        const o={source,target,people,shots:n,range:16,accuracy:45,odds:()=>90,wall:()=>false}
        const result=w.spray2274(o,false,()=>roll)
        assert(result.missed>=0)
        assert.equal(result.hits+result.extras.reduce((total,v)=>total+v.count,0)+result.missed,n)
        if(roll===.99)assert.equal(result.missed,n)
        if(roll===.05)assert(result.hits>0)
        if(roll===.5&&n===1)assert.equal(result.hits,0)
      }
    }
  }
})
test('P08.02 single misses, shots behind a mark, intervening neutral, pass through and walls',()=>{
  const w=bench(),source=cell(0,0),a=cell(1,0),b=cell(2,0),t=cell(4,0),f=cell(6,0),far=cell(8,0)
  const people=[far,f,b,t,a]
  const shot=()=>({source,target:t,people,range:7,odds:()=>90,wall:()=>false})
  const trial=(v,p=.29)=>{
    const hit={hit:false}
    w.resolveLanes2274(v,hit,()=>p)
    return hit.extras?.[0]?.target
  }
  assert.equal(trial(shot()),a)
  assert.equal(trial(shot(),.30),undefined)
  a.shootThrough=true;assert.equal(trial(shot()),b)
  b.dead=true;assert.equal(trial(shot()),f)
  assert.equal(trial({...shot(),wall:(a,p)=>p.x>=420}),undefined)
  const stream=w.spray2274({...shot(),shots:1,continuous:true,accuracy:90},false,()=>0)
  assert.equal(stream.hits,1)
  assert(stream.extras.every(e=>e.count===1&&e.target!==t))
  assert.equal(stream.missed,0)
})
test('P08.03 prototype AP and shots stay coupled for an exact or partial burst and a legal single',()=>{
  for(const [ap,left,automatic,cost,shots] of [[6,30,false,6,10],[6,2,false,6,2],[5,10,false,5,1],[5,2,true,5,2]]){
    const source={x:0,y:0,hp:25,maxHP:25,rounds:left,cell:{near:[]},weapon:'gun',profile:'marksman'}
    const weapon={capacity:30,range:15,ap:5,burst:10,burstAp:6,burstOnly:automatic,ammo:['JHP']}
    const t={x:10,y:0}
    const plan=decide({a:source,weapon,ap,attacks:0,all:[source],visible:[t],spec:v=>v,distance:(a,b)=>Math.abs(a.x-b.x),cover:()=>0,legal:()=>true,edge:()=>false})
    assert.equal(plan.cost,cost)
    assert.equal(expend(source,weapon,plan.burst).shots,shots)
    assert.equal(source.rounds,left-shots)
  }
})
test('P08.04–06 strength limits, Heave Ho, scatter from aim, intercept and blast footprint',()=>{
  const w=bench(),origin=cell(0,0)
  assert.equal(w.throwRange2274(15,1),3)
  w.perkRank2274=()=>2
  assert.equal(w.throwRange2274(15,1),15)
  assert.equal(w.throwRange2274(44,10),30)
  assert.equal(w.throwRange2274(8,4),8)
  const target=cell(6,0),beyond=cell(7,0),max=cell(8,0),near=cell(2,0)
  const end=(t,aoe,hit,party=[],wall=()=>false)=>{
    const tape=[.999,.23]
    return w.throwLanding2274(origin,t,{aoe,maxRange:8},hit,party,(x,y)=>({x,y}),wall,()=>tape.shift())
  }
  assert.deepEqual(end(target,0,{hit:true}),target)
  assert.deepEqual(end(target,0,{}),max)
  assert.deepEqual(end(target,0,{},[beyond]),beyond)
  assert.deepEqual(end(target,2,{}),cell(9,0))
  assert.deepEqual(end(near,2,{}),cell(3,0))
  assert.deepEqual(end(near,2,{fumble:'drop'}),origin)
  assert.deepEqual(end(target,2,{},[],(a,b)=>b.x>=252),near)
  const heavy={...cell(3,0),multiHex:true},occluded=cell(1,0),rad=cell(-2,0)
  w.traceChannel=(a,b)=>b===occluded
  const result=w.rocketVictims(origin,null,origin,[origin,near,occluded,heavy,heavy,rad,target],2)
  assert.deepEqual(new Set(result),new Set([origin,near,heavy,rad]))
})
test('P08.07 flare light is local, stops at cover and expires at its own sub-minute deadline',()=>{
  const w=bench(),s=w.state
  s.flares=[{x:0,y:0,zoneId:'road',until:720,untilTick:432120}]
  s.clockMin=720;s.clockTick=119
  w.tickFlares2274()
  assert(w.isLitByFlare2274(cell(8,0)))
  assert(!w.isLitByFlare2274(cell(9,0)))
  w.traceChannel=()=>true;assert(!w.isLitByFlare2274(cell(1,0)))
  s.clockTick++;w.tickFlares2274();assert.equal(s.flares.length,0)
})
