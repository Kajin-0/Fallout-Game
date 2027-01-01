// A kernel is one physical junction and the two half panels leaving it.
// Four adjacent floor occupancies, NW NE SW SE, are the bits 1 2 4 8.
// The slots are vertex, U half, U bearing and V half when those lines leave.
// + means an unpainted movement stop. Never turn or mirror a wall print.
import assert from 'node:assert/strict'
import * as W from '../../../mapper/world.mjs'
import {pair} from '../../../mapper/environment/plan.mjs'
import {nativeMap,pin} from '../../../mapper/loc02/ground.mjs'
import {lattice} from '../../../mapper/survey/grid.mjs'
import {seat} from '../../gen02/modular/native.mjs'

const profiles={
  rock:{
    refs:[['klaratcv',0],['klaratcv',1],['klaratcv',2],['klatoxcv',0],['klatoxcv',1]],
    prefix:'CA',
    joints:{1:'+',2:'080 058 .',3:'053 054 .|055 056 .|057 058 .',4:'044 016',
      5:'016 017|018 019|020 021|022 023|017 027',7:'+ 058 . 072',8:'+ 078 + +',
      10:'059 060|061 062',11:'079 +',12:'001 002 +|003 004 +|005 006 +|007 008 +|009 010 +',
      13:'028 002 +',14:'071'}
  },
  drain:{
    refs:[['gecktunl',0],['vault15',1],['vault15',2],['klatoxcv',2],['mbase12',1]],
    prefix:'DV1',
    joints:{1:'031',2:'053 004 .',3:'000 004 .',4:'033 +',5:'021 019',7:'032 004 . +',
      8:'032 004 + +',10:'021 019',11:'033 +',12:'000 004 +',13:'052 004 +',14:'031'}
  },
  works:{
    refs:[['depolva',1],['depolva',2]],
    prefix:'MMB1',
    joints:{1:'032',2:'050 003 .',3:'025 003 .',4:'034 +',5:'022 020',7:'033 003 . +',
      8:'033 003 + +',10:'022 020',11:'047 +',12:'025 003 +',13:'049 003 +',14:'048'}
  },
  refuge:{
    refs:[['vctyvlt',0],['vctyvlt',1],['vctyvlt',2]],prefix:'',
    joints:{1:'VCN3000',2:'VTX000 VA5001 .',3:'VA1000 VA5001 .',4:'VCN6000 +',
      5:'VB4003 VB4000',7:'VT2000 VA5001 . +',8:'VCN4000 VA5001 + +',
      10:'VB4003 VB4000',11:'VCN6000 +',12:'VA1000 VA5001 +',13:'VTX000 VA5001 +',14:'VCN3000'}
  }
}

const neighbors=[[-1,-1],[0,-1],[-1,0],[0,0]]
function state(ground,x,y){
  let v=0
  for(const [i,[dx,dy]]of neighbors.entries())if(ground.has([x+dx,y+dy].join()))v|=1<<i
  return v
}
function slots(t){
  const a=[[0,0]]
  if(!!(t&2)!==!!(t&8))a.push([1,-1],[1,0])
  if(!!(t&4)!==!!(t&8))a.push([0,1])
  return a
}
const pos=o=>[o.x,o.y].join()
const cache=new WeakMap()
export function courses(reg,batch,family){
  const profile=profiles[family]
  assert(profile,'Unmeasured underground profile')
  const refs=profile.refs.map(([site,z])=>batch.site(site,z))
  if(cache.has(refs[0]))return cache.get(refs[0])
  const sets={}
  const find=new Map()
  const groundArt={}
  for(const [t,patterns]of Object.entries(profile.joints)){
    sets[t]=patterns.split('|').map(key=>{
      const parts=key.split(' ').map(z=>/^\d/.test(z)?profile.prefix+z:z)
      assert.equal(parts.length,slots(t).length)
      const candidate={parts,count:0}
      find.set(t+'/'+parts.join(),candidate)
      return candidate
    })
  }
  for(const ref of refs){
    const occupied=new Set()
    for(const [k,v]of Object.entries(ref.terrain)){
      const label=reg.get(v).label
      groundArt[label]=v
      if(!/^CAV40(09|10)$/.test(label))occupied.add(k)
    }
    const objects=new Map(ref.objects.map(o=>[pos(o),o]))
    const stops=new Set(ref.survey.pins.map(h=>pos(W.hex(ref,...h))))
    for(let u=1;u<99;u++)for(let v=1;v<99;v++){
      const t=state(occupied,u,v)
      if(!sets[t])continue
      const points=slots(t).map(([i,j])=>pos(seat(ref,[u,v],i,j)))
      const group=points.map(k=>objects.get(k))
      const stamp=group.map((o,i)=>o?reg.get(o.proto).label:stops.has(points[i])?'+':'.')
      const entry=find.get(t+'/'+stamp.join())
      if(!entry||group.some(o=>o&&(!o.solid||o.multiHex||o.door||o.scale||reg.get(o.proto).layer!=='walls')))continue
      if(!entry.count++){
        entry.source={site:ref.id,corner:[u,v]}
        entry.seats=group.map(o=>o&&({proto:o.proto,solid:o.solid,sight:o.sight,
          ...(o.wallFlags!=null&&{wallFlags:o.wallFlags})}))
      }
    }
  }
  const missing=[...find].filter(([,v])=>!v.count).map(([k])=>k)
  assert(!missing.length,'No witnessed '+family+' contacts for '+missing.join(' / '))
  const book={sets,groundArt}
  cache.set(refs[0],book)
  return book
}

function floorName(family,foot,x,y){
  const i=x&1,j=y&1
  if(family==='works')return i===j?'PLT1000':'PLT2000'
  if(family==='refuge')return 'RST100'+(i+2*j)
  if(family==='drain')return 'BRN100'+(i^j)
  const N=!foot.has([x,y-1].join()),S=!foot.has([x,y+1].join())
  const E=!foot.has([x+1,y].join()),W=!foot.has([x-1,y].join())
  if(N||S)return E?'CAV4003':W?'CAV4000':S?'CAV400'+(1+i):'CAV300'+(2+i)
  if(E||W)return 'CAV300'+(E?j:4+j)
  return 'CAV100'+(i+2*j)
}
const read=k=>k.split(',').map(Number)
export function perimeter(foot){
  const cells=[...foot].map(read),ax=i=>cells.map(a=>a[i])
  const bounds=[Math.min(...ax(0)),Math.min(...ax(1)),Math.max(...ax(0)),Math.max(...ax(1))]
  assert(cells.length&&bounds.every(k=>k>3&&k<96),'Excavation runs outside supported ground')
  const touches=new Map()
  for(const [u,v]of cells)for(const [i,j]of neighbors){
    const [x,y]=[u-i,v-j],t=state(foot,x,y)
    if(t!==15)touches.set([x,y].join(),{x,y,t})
    assert(t!==6&&t!==9,'Diagonal underground joint')
  }
  return {cells,bounds,corners:[...touches.values()]}
}

export function line(reg,batch,{id,title,family,z,foot,center,phase=0}){
  const {bounds,cells,corners}=perimeter(foot)
  const {sets,groundArt}=courses(reg,batch,family)
  const m=nativeMap(id,title,bounds)
  m.indoor=true;m.elevation=z;m.floorRole='underground'
  delete m.roadGrids
  delete m.streetBounds
  m.spawn=pin(m,center)
  const stops=new Set(),pieces=new Set()
  const at=(x,y)=>[x,y].join()
  const {terrain}=m
  // Preserve the native four-hex support per square. Dark backing carries
  // no gameplay cells. A full outer ring supports all the wall contacts.
  const rim=10
  for(let x=Math.max(1,bounds[0]-rim);x<=Math.min(98,bounds[2]+rim);x++)
  for(let y=Math.max(1,bounds[1]-rim);y<=Math.min(98,bounds[3]+rim);y++){
    const k=at(x,y)
    const label=foot.has(k)?floorName(family,foot,x,y):x%2||y%2?'CAV4009':'CAV4010'
    terrain[k]=groundArt[label]
    assert(terrain[k],'Missing '+family+' floor '+label)
  }
  const usage={},endpoints=[]
  for(const {x,y,t}of corners){
    const key=(t===10||t===5?y:x)+phase
    const choices=sets[t]
    // KLARATCV.0, the last downstroke before a re-entrant corner
    // finishes with 027. A straight 019 leaves a view into the backing.
    const notch=family==='rock'&&t===5
    if(family==='rock'&&t===13)assert.equal(state(foot,x,y-1),5,'Insufficient bearing for rock return')
    const k=notch&&state(foot,x,y+1)===13?choices.at(-1):choices[key%(choices.length-Number(notch))]
    const stamp=k.parts.join()
    const record=usage[t+'/'+stamp]??={...k.source,occurrences:k.count,built:0}
    record.built++
    const row=[]
    for(const [n,[i,j]]of slots(t).entries()){
      const c=seat(m,[x,y],i,j)
      const h=pair(W.hexAt(m,c)).join()
      const part=k.seats[n]
      if(part){
        assert(!pieces.has(h)&&!stops.has(h),'Overlapping wall stamp')
        const name='rim-'+x+'-'+y+'-'+n
        m.objects.push({...part,...c,id:name})
        pieces.add(h)
        row.push(name)
      }else if(k.parts[n]==='+'){
        stops.add(h)
        row.push(h)
      }
    }
    endpoints.push({at:[x,y],state:t,parts:row})
  }
  // Include only support from the occupied print in the walk mesh. This
  // keeps backing in sight without depending on a square crop or screen.
  const mask=lattice({...m,terrain:Object.fromEntries(cells.map(k=>[k,terrain[k]]))},[])
  for(const h of lattice(m,[]).floor.keys())if(!mask.floor.has(h)&&!pieces.has(h))stops.add(h)
  m.survey.pins=[...stops].map(read)
  return {m,proof:{family,bounds,area:cells.length,usage,endpoints,contacts:pieces.size,stops:stops.size}}
}
