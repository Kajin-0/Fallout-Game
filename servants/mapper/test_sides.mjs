import assert from 'node:assert/strict'
import {fieldSides} from './crossfire.mjs'
let blocked=false,opened=0
const player={x:0,y:0,cell:{near:[]}}
const group=[]
function role(id,side,opposed,x,y){
  const t={id,side,opposed,x,y,hp:20,maxHP:20,isNpc:true,cell:{near:[]}}
  group.push(t)
  return t
}
const guard=role('guard','wheels','thieves',84,0)
const raider=role('gun','thieves','wheels',504,0)
const merchant=role('owner','wheels','thieves',84,128)
const onlooker=role('onlooker','passer','',336,192)
merchant.charge=true
const api={player,state:{hp:29},present:()=>group,partner:()=>null,sync(){},observe:()=>++opened,
  distance:(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)/84,freeCell:()=>true}
const sides=fieldSides({api,area:{flags:{}},map:{actors:group},zone:{mapper:{trace:()=>blocked}}})
assert(sides.begin());assert(!sides.begin())
assert.equal(sides.queue().length,3)
assert(!sides.queue().includes(onlooker))
const gun={capacity:12,range:15}
assert(sides.legal(guard,raider,gun))
assert(!sides.legal(guard,player,gun))
blocked=true
assert(!sides.legal(guard,raider,gun))
sides.provoke(guard)
sides.witness([guard],player)
assert(!merchant.hostile&&!onlooker.hostile&&!raider.hostile)
blocked=false
sides.witness([guard],player)
assert(merchant.hostile&&raider.aided&&!raider.hostile)
sides.provoke(raider)
assert(raider.hostile&&guard.hostile)
onlooker.y=0
assert(!sides.legal(guard,raider,gun))
onlooker.y=192
// A casualty cannot thank the player or return to the active queue.
// A nonparticipant stays uninvolved through an exchange and a withdrawal.
merchant.dead=true
assert(!sides.talk(merchant))
assert.deepEqual(sides.queue().map(t=>t.id),['guard','gun'])
assert(!onlooker.hostile)
assert(!sides.legal(raider,merchant,gun))
api.note=()=>{}
sides.withdraw(guard)
assert(!sides.active(guard)&&!guard.hostile)
assert(!sides.legal(guard,player,gun))
assert.deepEqual(sides.queue().map(t=>t.id),['gun'])
guard.dead=raider.dead=true
assert.deepEqual(sides.queue(),[])
const dog=role('dog','pack','',42,32)
const animals=fieldSides({api,area:{flags:{}},map:{actors:group},zone:{mapper:{trace:()=>blocked}}})
dog.isDog=true
assert(!animals.legal(dog,player))
animals.provoke(dog)
assert(!animals.legal(dog,player))
dog.cell.near.push(player.cell)
assert(animals.legal(dog,player))
assert.equal(animals.choose(dog,null,3,0).cost,3)
assert(!animals.choose(dog,null,2,0))
blocked=true
assert(!animals.legal(dog,player))
assert(!animals.choose(dog,null,3,0))
console.log('PASS side relations, opening, witnesses, neutral lane, dog AP, adjacency and obstruction')
for(const skin of ['PigRat','Gecko','Deathclaw']){
  const t=role(skin,skin,'',42,32)
  Object.assign(t,{skin,isWild:true,faction:'creature',profile:'predator'})
  const pack=fieldSides({api,area:{flags:{}},map:{actors:group},zone:{mapper:{trace:()=>blocked}}})
  blocked=false
  assert(!pack.legal(t,player)&&!pack.talk(t))
  pack.provoke(t)
  assert(!pack.legal(t,player))
  t.cell.near.push(player.cell)
  assert(pack.legal(t,player))
  assert.equal(pack.choose(t,null,3,0).cost,3)
  assert(!pack.choose(t,null,2,0))
  blocked=true
  assert(!pack.legal(t,player))
  assert(!pack.choose(t,null,3,0))

  blocked=false
  t.dead=true
  assert(!pack.legal(t,player))
}
console.log('PASS road fauna disposition, AP, adjacency, obstruction and dead attacker')
