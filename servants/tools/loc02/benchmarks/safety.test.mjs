import test from 'node:test'
import assert from 'node:assert/strict'
import * as W from '../../../mapper/world.mjs'
import {reservation} from '../../../mapper/rotations.mjs'
import {landing} from '../../../mapper/vertical.mjs'
import {stockContact,returnsTo,yieldDoor} from '../../../mapper/loc02/clearance.mjs'
import {around,winding} from './providence.mjs'

test('Do not park a scheduled resident on either side of a party landing',()=>{
  const map={id:'row',dutyDoors:[],exits:[]}
  const back={to:'row',arrival:[158,175],vertical:{party:[159,175]}}
  const lower={id:'drain',exits:[back]}
  const root={location:{version:2},maps:[map,lower]}
  const a={near:[]},b={near:[a]},c={near:[a,b]},outer={near:[b,c]}
  a.near=[b,c]
  const s={byHex:new Map([['158,175',a],['159,175',b]]),start:outer}
  assert.deepEqual(returnsTo(root,map),[back.arrival,back.vertical.party])
  assert.deepEqual(returnsTo(root,lower),[])
  const m={scene:s,reserved:()=>[],actors:()=>[]}
  const occupied=reservation({root,map,zone:{mapper:m},api:{road:()=>[],player:{cell:outer}}},{})
  assert(occupied.has(a)&&occupied.has(b)&&!occupied.has(c))
  assert.deepEqual(landing(s,back,new Set()),{p:a,q:b})
  for(const body of [a,b])assert.equal(landing(s,back,new Set([body])),null)
  assert.deepEqual(returnsTo({},map),[])
})
test('Stabled stock has seven real contacts without changing ordinary actors',()=>{
  const stock={skin:'Brahmin',multiHex:true},t={skin:'Brahmin'}
  const root={location:{version:2}}
  const scene={at:()=>c},c={near:Array.from({length:6},()=>({}))}
  stockContact({},stock,t)
  stockContact(root,{skin:'Brahmin'},t)
  stockContact(root,{skin:'Dog',multiHex:true},t)
  assert.equal(W.occupancy(scene,[t]).size,1)
  stockContact(root,stock,t)
  assert.equal(W.occupancy(scene,[t]).size,7)
  assert.equal(W.occupancy(scene,[t],t).size,0)
})
test('The second route has to go around the witness, even after a path is severed',()=>{
  const ring=[[0,0],[1,0],[2,0],[2,1],[2,2],[1,2],[0,2],[0,1]].map(([x,y])=>({x,y}))
  ring.forEach((x,i)=>x.near=[ring[(i+1)%8],ring[(i+7)%8]])
  const p={x:1,y:1}
  const left=around(ring[0],ring[4],p,0,new Set())
  const right=around(ring[4],ring[0],p,1,new Set())
  assert.equal(winding([...left,...right],p),1)
  assert.equal(around(ring[4],ring[0],p,1,new Set([ring[2]])),undefined)
})

test('Opposing traffic clears an open public doorway in real unoccupied strides',()=>{
  const outside={},mouth={},inside={},side={}
  mouth.near=[outside,inside]
  inside.near=[mouth,side]
  const o={door:{open:true}}
  const arcs=new Map([[outside,[{to:inside,o}]]])
  const session={api:{player:{cell:outside}},zone:{mapper:{scene:{at:()=>mouth}}}}
  const taken=new Set([outside])
  const step=h=>yieldDoor(session,h,taken,arcs)
  assert.equal(step(mouth),undefined)
  session.root={location:{version:2}}
  assert.equal(step(mouth),inside)
  assert.equal(step(inside),side)
  assert.equal(step(side),undefined)
  taken.add(inside)
  assert.equal(step(mouth),undefined)
  taken.delete(inside)
  o.door.open=false
  assert.equal(step(mouth),undefined)
  o.door.open=true
  o.lock={key:'test'}
  assert.equal(step(inside),undefined)
})
