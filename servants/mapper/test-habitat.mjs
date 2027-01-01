// No kit, project or historical map required.
import assert from 'node:assert/strict'
import {random} from './environment/shapes.mjs'
import {joins,finish} from './environment/joins.mjs'
import {tufts,habitat,rows,fold} from './environment/habitat.mjs'

const tiles=new Map(),list=['edg5001','edg5002','edg6003','edg2003','edg4005','edg1002']
for(let v=-6;v<6;v++)for(let u=-7;u<=6;u++){
  const k=[u,v].join(),paint=Math.abs(u)<3&&Math.abs(v)<3&&u!==v
  const a=paint?'edg5000':list[(u+12)%6]
  tiles.set(k,{k,u,v,paint,a})
}
assert.equal(joins(new Map()),undefined)
const model=joins(tiles)
assert.deepEqual(model.edges[0],model.edges[2].map((_,i)=>model.edges[2][i%5*5+Math.floor(i/5)]))
assert.notDeepEqual(model.edges[0],model.edges[1])
function run(seed,base='edg5000'){
  const t=structuredClone(tiles)
  for(const a of t.values())if(a.paint)a.a=base
  assert.deepEqual(joins(t),model)
  const terrain={}
  finish(t,{terrain},a=>a,random(seed),.55)
  for(const {k,a,paint} of tiles.values()){
    assert.equal(Object.hasOwn(terrain,k),paint)
    assert.equal(t.get(k).a,paint?terrain[k]:a)
  }
  return terrain
}
assert.deepEqual(run(123),run(123,'edg4006'))
assert.notDeepEqual(run(123),run(456))
console.log('PASS signed neighbours, mutable exclusion, replay, alternate seed, protected diagonal')

const p={cells:new Map(),tiles:new Map()}
function patch(addr,a,opts={}){
  p.tiles.set(addr,{a,...opts})
  for(let row=0;row<20;row++){
    const c={addr,row,col:Math.floor(row/2),legal:row!==9,type:'play',edge:10}
    p.cells.set(addr+'/'+row,c)
  }
}
patch('furrows','gar2001')
patch('stone','edg5007')
patch('frozen','edg5007',{excluded:true})
patch('edge','edg5007',{zone:'keep'})
patch('road','road001')
const land=habitat(p)
assert.deepEqual([land.earth,land.plants,land.bed,land.play],[19,19,20,20])
const strips=rows(p,23)
assert(strips.length)
for(const {cells} of strips){
  assert(cells.every(c=>c.addr==='furrows'&&c.legal))
  assert(cells.every(c=>c.row<9)||cells.every(c=>c.row>9))
}
const exposure={...land,earth:1024,plants:0}
assert(tufts({...exposure,beach:1024})<tufts(exposure))
assert(tufts(exposure)<tufts({...exposure,verge:1024}))
console.log('PASS usable soil, beds, no bridging, protected margins and salt exposure')

import {face,surface} from './environment/faces.mjs'
assert.deepEqual([0,1,2,3].map(d=>face('edg1002',d)),[-1,0,1,0])
assert.equal(face('gar2000',0),0)
const line=Array.from({length:4},()=>({t:{paint:true},links:[]}))
line[0].links[0]={t:{a:'edg1002'}}
line[0].links[2]=line[1]
line[1].links[0]=line[0]
line[2].links[0]={t:{a:'edg5007'}}
surface(line)
assert(line[0].bias>line[1].bias&&line[1].bias>0)
assert(line[2].bias<0)
assert.equal(line[3].bias,0)
console.log('PASS exposed side, decay, unknown print and disconnected soil')

for(let seed=0;seed<64;seed++){
  const runs=rows(p,seed,true)
  assert.deepEqual(runs,rows(p,seed,true))
  assert(runs.length)
  for(const {cells} of runs){
    assert(cells.every(c=>c.legal&&(c.row<9)===(cells[0].row<9)))
    assert(cells.every((c,i)=>!i||c.row-cells[i-1].row<=3))
  }
  const objects=Array.from({length:6+seed%3},()=>({}))
  fold(objects,[0,1,5],random(seed))
  assert.equal(new Set(objects.map(o=>[o.x,o.y].join())).size,objects.length)
  for(const {x,y} of objects){
    const v=(y+5)/32
    assert(Number.isInteger(v)&&Number.isInteger((x-84-42*v)/84))
  }
}
console.log('PASS 64 seeded runs on split beds and compact windrow contacts')

import {preferFinish} from './environment/faces.mjs'
const edge=new Map(['edg4000','edg4000','edg6000','edg6009','edg5004'].map((a,u)=>
  [u+',0',{u,v:0,paint:u>0,a}]))
preferFinish(edge,new Set(['edg4002','edg4003','edg6001','edg6005']),(_,list)=>list[0])
assert.deepEqual([...edge.values()].map(t=>t.a),['edg4000','edg4002','edg6001','edg6009','edg5004'])
console.log('PASS equivalent painted substitute, fixed contact and unresolved face fallback')

import {glades} from './environment/habitat.mjs'
const forest={cells:new Map(),tiles:new Map()}
for(let i=-12;i<=12;i++)for(let j=-12;j<=12;j++){
  const k=[i,j].join()
  forest.tiles.set(k,{a:'edg5001',mass:.45,zone:i<0?'grove':'auto'})
  forest.cells.set(k,{k,col:i,row:j,addr:k,x:84*i+42*(j&1),y:32*j,
    adj:[[i-1,j],[i+1,j],[i,j-1],[i,j+1]].map(String),
    type:j===2?'water':'play',features:10,edge:10,route:Math.abs(j)})
}
const stand={earth:500},gap=glades(forest,stand,19)
assert.equal(glades(forest,{earth:30},19).size,0)
assert.deepEqual(gap,glades(forest,stand,19))
assert.notDeepEqual(gap,glades(forest,stand,777))
assert(gap.size>0)
const points=[...gap].map(k=>forest.cells.get(k))
assert(points.every(c=>c.col>=0&&c.type==='play'&&(c.row<2)===(points[0].row<2)))
console.log('PASS stand size, replay, authored grove exclusions and disconnected shores')
