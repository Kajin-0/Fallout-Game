// No extracted data required. Run with node --test test_exit_floor.mjs.
import test from 'node:test'
import assert from 'node:assert/strict'
import {course,footprint,groundRuns,streetStrips,surface,street,floorClip} from './survey/apron.mjs'

const map={hexY:0,width:1000,height:900}
const scene={map,roofCells:new Set()}
const at=(x,y)=>({x,y})
const has=(lines,x,y)=>lines.some(line=>line.every(([a,b],i)=>{
  const [c,d]=line[(i+1)%line.length]
  return (x-a)*(d-b)<=(y-b)*(c-a)+1e-6
}))

test('ground is distinct from walking occupancy, blank floor and sea',()=>{
  const blocked={col:0,row:0},water={col:0,row:1},live={col:1,row:0}
  const s={reg:new Map(['ROAD','SEAS11','BLD2043','SHORE09'].map((label,i)=>[i,{label}])),
    map:{survey:{water:[[0,1]]},origin:[0,0],terrain:{'0,0':0,'1,0':0,'3,0':0,'4,0':1,'5,0':2,'6,0':3}},
    allCells:[live],denied:[blocked,water]}
  assert.deepEqual(surface(s),[live,blocked])
  const floor=groundRuns(s)
  assert.equal(floor.length,2)
  for(let i=0;i<7;i++)assert.equal(has(floor,105+126*i,16-32*i),[0,1,3].includes(i))
  assert.deepEqual(groundRuns({map:{...map,indoor:true,boundary:floor[0]}}),[floor[0]])
})

test('real marker behind a prop can continue a line, never supply an end or span a missing mark',()=>{
  // Fixed source column 199. For every two rows, move one map column east.
  const cells=[0,1,2,3].map(i=>({col:4+i,row:112+2*i,x:84*i,y:64*i}))
  const marks=cells.map((_,i)=>[199+400*i,0,-32*i,0])
  const s={map:{survey:{band:{marks}}},denied:[cells[1],cells[3]]}
  const live=[cells[0],cells[2]]
  assert.deepEqual(course(s,live),live.concat(cells[1]))
  assert.equal(live.length,2)
  assert.deepEqual(course(s,[cells[0]]),[cells[0]])
  marks.splice(1,1)
  assert.deepEqual(course(s,live),live)
})

test('four sides, corners and narrow openings keep the inward and cross-street edges',()=>{
  const t=at(411,320)
  for(const [side,x,y,backX,backY] of [
    ['W',1,320,463,320],['E',999,320,360,320],['N',411,1,411,345],['S',411,899,411,290]
  ]){
    const ex={side,tiles:[t,at(831,640)]}
    const strips=streetStrips(scene,ex,[ex])
    assert(has(strips,x,y),side)
    assert(!has(strips,backX,backY),side)
    assert(!has(strips,612,490),side)
  }
  const local={tiles:[t]}
  assert.deepEqual(streetStrips(scene,local,[local]),[footprint(t)])
})

test('stop before a second destination or unrelated room even when the exit is a single cell',()=>{
  const e={side:'E',tiles:[at(411,320)]}
  const lines=streetStrips(scene,e,[e,{tiles:[at(663,320)]}])
  assert(has(lines,600,320))
  assert(!has(lines,664,320))
  const end=streetStrips({...scene,roofCells:new Set(['room'])},e,[],x=>x>=720)
  assert(!has(end,800,320))
  assert(has(end,600,320))
})

test('one paint per mouth, reuse paths while panning, preserve a wet authored landing only',()=>{
  const draws=[],paths=[]
  const old=globalThis.Path2D
  globalThis.Path2D=class{
    constructor(){this.points=[];paths.push(this)}
    moveTo(...p){this.points.push(p)}
    lineTo(...p){this.points.push(p)}
    closePath(){}
  }
  try{
    const ctx={canvas:map,save(){},restore(){},clip(){},setTransform(){},fillRect(){draws.push(this.fillStyle)}}
    const s={map:{...map,survey:{},terrain:{'0,0':42},origin:[0,0]},reg:new Map([[42,{label:'SEAS1'}]])}
    const e={side:'S',tiles:[at(411,320)]}
    const a=street(s,e,[e],floorClip(s),null,()=>'0,0')
    const b=street(scene,e,[e],floorClip(scene))
    for(const scale of [1,.45,.75,1.25]){
      const tm={a:scale,b:0,c:0,d:scale,e:35*scale,f:-47*scale}
      a(ctx,tm,'green')
      b(ctx,tm,'brown')
    }
    assert.equal(paths.length,3)
    assert.deepEqual(paths[0].points,footprint(e.tiles[0]))
    assert.deepEqual(draws,Array(4).fill(['green','brown']).flat())
  }finally{
    if(old)globalThis.Path2D=old
    else delete globalThis.Path2D
  }
})

test('skip invisible strips and replace cached pixels on zoom, ink or map change',()=>{
  const before=globalThis.Path2D
  globalThis.Path2D=class{moveTo(){} lineTo(){} closePath(){}}
  try{
    const images=[],fills=[]
    const ownerDocument={createElement(){
      const canvas={getContext:()=>({canvas,save(){},restore(){},setTransform(){},clip(){},
        fillRect(){fills.push(this.fillStyle)}})}
      return canvas
    }}
    const ctx={canvas:{width:1000,height:900,ownerDocument},drawImage(img,x,y){images.push([img,x,y])}}
    const make=()=>street(scene,{side:'S',tiles:[at(411,640)]},[],floorClip(scene))
    const a=make(),b=make()
    const draw=(p,x,z=1,world=false)=>p(ctx,{a:z,b:0,c:0,d:z,e:x,f:0},world?'brown':'green',world)
    draw(a,-800)
    assert.equal(images.length,0)
    draw(a,0)
    draw(a,3)
    assert.equal(images[0][0],images[1][0])
    assert.equal(images[1][1]-images[0][1],3)
    draw(a,0,.75)
    draw(a,0,.75,true)
    draw(b,0,.75,true)
    draw(a,0,.75,true)
    assert.deepEqual(fills,['green','green','brown','brown','brown'])
  }finally{
    if(before)globalThis.Path2D=before
    else delete globalThis.Path2D
  }
})
