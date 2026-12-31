import assert from 'node:assert/strict'
import {decide,profiles} from './road_tactics.mjs'
import {expend,refill} from './tactics.mjs'

// Same firing strip, left exit at -4, a screen at +1 and a covered
// firing position behind. A fixture tests decisions, not animation.
const grid=Array.from({length:19},(_,i)=>({x:i-5,y:0}))
for(const [i,p] of grid.entries())p.near=[grid[i-1],grid[i+1]].filter(Boolean)
const at=x=>grid[x+5],distance=(a,b)=>Math.abs(a.x-b.x)
const gun={capacity:12,range:16}
const action=(profile,x=1,opts={})=>{
  const a={cell:at(0),x:0,y:0,profile,hp:10,maxHP:10,side:'one',...opts.actor}
  const w=opts.weapon,visible=opts.visible||[{x,y:0}]
  const plan=decide({a,weapon:w,ap:opts.ap??8,attacks:opts.attacks||0,all:[a,...opts.friends||[]],
    visible,spec:t=>t,distance,cover:(_,p)=>p.x<0?12:0,edge:p=>p.x===-4,
    legal:(p,t)=>!opts.screen||p.x<0?distance(p,t)<=(w?.range??1):false,
    free:p=>p.x!==opts.occupied,blocked:()=>false})
  if(plan?.step)assert(a.cell.near.includes(plan.step))
  if(plan?.cost)assert(plan.cost<=(opts.ap??8))
  return plan
}
const hurt={actor:{hp:5}}
assert(action('scavenger',1,hurt).breaking)
assert(action('brawler',1,hurt).target)
const fallen={x:2,dead:true,side:'one'}
assert(action('pack',1,{actor:{hp:3},friends:[fallen]}).breaking)
assert(action('predator',1,{actor:{hp:3},friends:[fallen]}).target)
assert.equal(action('pike',2,{weapon:{range:2}}).cost,4)
assert.equal(action('brawler',2).step.x,1)
assert(action('skirmisher',4,{weapon:gun}).target)
assert.equal(action('marksman',4,{weapon:gun}).step.x,-1)
assert.equal(action('shotgun',7,{weapon:gun}).step.x,1)
assert(action('burst',5,{weapon:gun}).target)
assert.equal(action('shotgun',5,{weapon:gun}).step.x,1)
const two=[{x:3},{x:6,weapon:'pistol'}]
assert.equal(action('protector',3,{weapon:gun,ap:5,visible:two,friends:[{side:'one',charge:true,x:7}]}).target,two[1])
assert.equal(action('skirmisher',3,{weapon:gun,ap:5,visible:two}).target,two[0])
assert.equal(action('veteran',3,{weapon:gun,ap:5,visible:two}).target,two[1])
assert(action('civilian',2).breaking)
assert.equal(action('marksman',6,{weapon:gun,screen:true}).step.x,-1)
assert(!action('brawler',3,{actor:{slow:true},ap:1}))
assert(!action('predator',3,{occupied:1}))
assert(!action('burst',3,{weapon:gun,visible:[]}))
const e={loot:{ammo:4},rounds:0,weapon:'smg10'},smg={burst:10,capacity:30,ammo:['ammo']}
assert.equal(refill(e,smg),4)
assert.deepEqual([expend(e,smg).shots,expend(e,smg,true).shots,e.rounds,refill(e,smg)],[1,3,0,0])
console.log('PASS',Object.keys(profiles).length,'profiles, health, losses, charges, standoff, cover, visibility, blocked paths, limb and magazine limits')
