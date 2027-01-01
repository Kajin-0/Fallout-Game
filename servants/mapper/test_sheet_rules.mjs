import assert from 'node:assert/strict'
import {fieldSides} from './crossfire.mjs'
const player={x:0,y:0,cell:{near:[]}}
const actor={id:'hunter',side:'pack',skin:'FireGecko',x:420,y:0,cell:{near:[]},isWild:true,
  profile:'predator',hostile:true,hp:20,maxHP:20}
const neutral={id:'walker',side:'other',x:210,y:0,hp:9,cell:{near:[]}}
const all=[actor,neutral]
let solid
const api={player,state:{hp:29},present:()=>all,partner:()=>null,
  distance:(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)/84,freeCell:()=>true}
const sides=fieldSides({api,area:{flags:{}},map:{actors:all},zone:{mapper:{trace:(a,b,ch)=>ch===solid}}})
assert(!sides.legal(actor,player))
neutral.y=150
assert(sides.legal(actor,player))
assert.equal(sides.choose(actor,null,3,0).cost,3)
assert(!sides.choose(actor,null,2,0))
actor.x++
assert(!sides.legal(actor,player))
actor.x=168
for(const channel of ['shot','interact','sight']){
  solid=channel
  assert(!sides.legal(actor,player))
}
solid=null
for(const skin of ['Dog','GiantAnt','Mantis','GoldenGecko','MoleRat','Brahmin']){
  Object.assign(actor,{skin,isDog:skin==='Dog',isWild:skin!=='Dog'})
  actor.x=168
  actor.cell.near=[]
  assert(!sides.legal(actor,player))
  actor.x=84
  actor.cell.near=[player.cell]
  assert(sides.legal(actor,player))
}
console.log('PASS projected flame range, AP, obstruction, neutral lane and native adjacency')
Object.assign(actor,{skin:'MutantPlant',x:84,isWild:true})
actor.cell.near=[player.cell]
assert.equal(sides.choose(actor,null,3,0).target,player)
actor.cell.near=[{near:[],x:42,y:0}]
assert(!sides.choose(actor,null,8,0))
assert(!sides.legal(actor,player))
console.log('PASS rooted attacker cannot close or chase')
