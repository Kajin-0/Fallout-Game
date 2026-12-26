// Seeded tests use an independent slab intersection and graph flood as oracles.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as W from './world.mjs'
import {hit,polygon} from './spatial.mjs'
import {depth,orderDrawables,roofAt} from './render.mjs'

let seed=227403
const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const int=n=>Math.floor(rnd()*n)
const sample=(id,layer,extra={})=>({id,layer,width:96,pixels:[192,350],foot:[],pivot:[.5,1],tags:[],...extra})
const reg=W.prototypes({id:'turnout',version:1,pieces:[
  sample('loam','terrain'),sample('bin','props',{foot:[28,10]}),
  sample('glass','walls',{axis:'v',span:2,tags:['window']}),
  sample('booth','walls',{axis:'u',span:2,opening:[.20,.80]}),
  sample('mesh','walls',{axis:'u',span:2,tags:['fence']}),
  sample('rib','roof')
]})
const map={...W.blank(reg),spatial:1}
const passed=(s,data)=>console.log('PASS',s,JSON.stringify(data))
const origin=[...map.origin]
let error=0
for(let i=0;i<12500;i++){
  const z=int(11)*97-485, u=int(60)-30,v=int(52)-26
  const a=[u+rnd(),v+rnd()]
  map.origin=[int(1500)-600,int(1200)-450]
  const p=W.project(map,...a,z)
  const viewport={x:rnd()*600-333,y:rnd()*900-445,zoom:.1+rnd()*3.9}
  const q=W.screen(viewport,p)
  const b=W.unproject(map,W.ground(W.zoomAt(viewport,q,.1+rnd()*3.9),q),z)
  error=Math.max(error,Math.abs(b[0]-a[0]),Math.abs(b[1]-a[1]))
  assert.deepEqual(W.tileAt(map,p,z),[u,v])
  const c=W.hex(map,int(120)-60,int(120)-60)
  assert.deepEqual(W.hexAt(map,W.ground(viewport,W.screen(viewport,c))),c)
}
map.origin=origin
assert(error<1e-8)
passed('distinct projected points, inverse zoom, signed hex and level round trips',{points:12500,error})

const box=(x,y,u,v)=>[[x,y],[u,y],[u,v],[x,v]]
const slab=(a,b,[x,y,u,v])=>{
  let lo=0,hi=1
  for(const [at,d,l,r] of [[a.x,b.x-a.x,x,u],[a.y,b.y-a.y,y,v]]){
    if(!d){if(at<l||at>r)return null;continue}
    const t=(l-at)/d,k=(r-at)/d
    lo=Math.max(lo,Math.min(t,k));hi=Math.min(hi,Math.max(t,k))
  }
  return lo<=hi?lo:null
}
const eq=(actual,goal)=>{
  if(goal===null)return assert.equal(actual,null)
  assert(actual!==null&&Math.abs(actual-goal)<1e-7,'fraction '+actual+' expected '+goal)
}
let navigation=0,reachable=0,lights=0,rays=0,stops=0,denied=0
const pairs=new Set()
for(let k=0;k<16;k++){
  const doc={...W.blank(reg,1060,728),spatial:1,objects:[],elevation:k%4}
  const obstacles=[]
  for(let i=0;i<13;i++){
    const x=100+int(833),y=179+int(447),w=23+int(76),h=14+int(74)
    const ch={move:i%4!==0,shot:i%3!==1,sight:i%5!==3,light:i%4/4}
    obstacles.push({rect:[x,y,x+w,y+h],ch})
    doc.objects.push({id:'crate-'+i,proto:'bin',x,y,footprints:[{poly:box(0,0,w,h)}],channels:ch})
  }
  const s=W.compile(doc,reg)
  const ok=(a,b)=>!obstacles.some(o=>o.ch.move&&slab(a,b,o.rect)!=null)
  const grid=new Map(),key=p=>p.x+','+p.y
  for(let r=0;r<=16;r++)for(let col=0;col<12;col++){
    const c=W.hex(doc,col,r)
    if(c.x>doc.width-42||c.y>doc.height-36)continue
    if(ok(c,c))grid.set(key(c),c);else denied++
  }
  assert.equal(grid.size,s.allCells.length)
  for(const c of grid.values()){
    const links=[[84,0],[-84,0],[-42,-32],[42,-32],[-42,32],[42,32]]
    c.open=links.map(([x,y])=>grid.get(key({x:c.x+x,y:c.y+y}))).filter(q=>q&&ok(c,q))
    assert.deepEqual(c.open.map(key).sort(),s.at(c).near.map(key).sort())
  }
  for(let i=0;i<83;i++){
    const [a,b]=[0,1].map(()=>s.allCells[int(grid.size)])
    if(a===b||pairs.has([k,key(a),key(b)].join('/')))continue
    pairs.add([k,key(a),key(b)].join('/'))
    const taken=new Set(Array.from({length:12},()=>s.allCells[int(grid.size)]))
    taken.delete(a)
    const costs=new Map([[grid.get(key(a)),0]])
    for(const [c,d] of costs)for(const e of c.open){
      if(!taken.has(s.at(e))&&!costs.has(e))costs.set(e,d+1)
    }
    const path=W.route(a,b,{occupied:taken})
    assert.equal(path?.length,costs.get(grid.get(key(b))))
    if(path){
      let last=a
      for(const c of path){assert(ok(last,c)&&!taken.has(c));last=c}
      assert.equal(last,b);reachable++
    }
    navigation++
  }
  for(let j=0;j<112;j++){
    const a={x:rnd()*1060,y:150+rnd()*528},b={x:rnd()*1060,y:150+rnd()*528}
    const hits=obstacles.map(o=>({...o,t:slab(a,b,o.rect)})).filter(o=>o.t!==null).sort((p,q)=>p.t-q.t)
    for(const type of ['move','shot','sight']){
      const first=hits.find(o=>o.ch[type])
      const e=s.trace(a,b,type)
      eq(e?.t??null,first?.t??null)
      if(type==='shot'&&e)stops++
      assert.equal(!!s.trace(b,a,type),!!e)
    }
    const opacity=1-hits.reduce((v,o)=>v*(1-o.ch.light),1)
    assert(Math.abs((s.trace(a,b,'light')?.opacity||0)-opacity)<1e-7);lights++
    assert.equal(s.trace({...a,elevation:8},b,'shot').name,'Another level')
    rays++
  }
}
assert(navigation>1000&&reachable>700&&navigation>reachable)
assert(stops>300&&stops<rays-100)
passed('independent graph and slab comparison across 16 obstacle fields',{navigation,reachable,denied})
passed('distinct bidirectional lines on three masks, light and cross-level blocks',{rays,stops,lights})
const rect=polygon(box(0,0,50,50))
for(const [a,b,expect] of [[[-1,-1],[0,0],1],[[25,25],[25,25],0],[[-10,0],[10,0],.5],[[3,-2],[3,-1],null],[[0,25],[-20,0],0]]){
  eq(hit(rect,{x:a[0],y:a[1]},{x:b[0],y:b[1]}),expect)
}
assert.throws(()=>polygon([[0,0],[1,1],[0,1],[1,0]]))
assert.throws(()=>polygon([[0,0],[1,0],[2,0]]))
const wall={id:'bay',proto:'booth',x:735,y:560,door:{open:false,locked:true}}
map.objects=[wall,{id:'chain',proto:'mesh',x:300,y:490},{id:'pane',proto:'glass',x:1220,y:450}]
let s=W.compile(map,reg)
const a=s.at({x:789,y:512}),b=s.at({x:831,y:544})
assert(a&&b&&!a.near.includes(b))
assert.equal(s.trace(a,b).id,'bay')
assert.throws(()=>W.changeDoor(s,'bay',true))
wall.door.locked=false
s=W.changeDoor(s,'bay',true)
assert.equal(s.trace(a,b),null)
assert(a.near.includes(b)&&b.near.includes(a)&&s.at(a)===a)
assert.throws(()=>W.changeDoor(s,'bay',false,[{...a,nextCell:b}]))
const cellBefore=s.start
s=W.changeDoor(s,'bay',false)
assert(!a.near.includes(b)&&s.start===cellBefore)
assert.equal(s.trace(a,b,'interact').id,'bay')
const wire=[{x:395,y:340},{x:395,y:580}],windowLine=[{x:1160,y:500},{x:1400,y:500}]
for(const line of [wire,windowLine]){
  assert(s.trace(...line,'move')&&s.trace(...line,'interact'))
  assert(!s.trace(...line,'sight')&&!s.trace(...line,'shot'))
  for(const k of ['cover','light','sound'])assert(s.trace(...line,k).opacity>0&&s.trace(...line,k).opacity<1)
}
assert(s.trace(...windowLine,'damage')&&!s.trace(...wire,'damage'))
passed('closed, locked, open, reserved, reclosed, glazed and chain boundaries',true)
const vehicle={id:'flatbed',proto:'bin',x:800,y:548,scale:1.5,footprints:[
  {poly:box(-112,-22,-30,10)},{poly:box(30,-22,112,10),channels:{sight:false,shot:false,cover:.2}}
]}
map.objects=[vehicle,{id:'seat',proto:'bin',x:900,y:640,behind:['flatbed']}]
s=W.compile(map,reg)
assert(!W.blocker(s.solids,{x:800,y:544}))
assert.equal(W.blocker(s.solids,{x:684,y:544}),'flatbed')
assert.equal(W.blocker(s.solids,{x:926,y:544}),'flatbed')
assert.equal(s.trace({x:920,y:478},{x:920,y:589},'cover').opacity.toFixed(1),'0.2')
assert.equal(s.trace({x:920,y:478},{x:920,y:589},'shot'),null)
const list=s.groundObjects.map(entry=>({entry,y:depth(entry,{x:702,y:420})}))
orderDrawables(list)
assert.deepEqual(list.map(i=>i.entry.o.id),['seat','flatbed'])
vehicle.behind=['seat']
assert.throws(()=>W.compile(map,reg))
delete vehicle.behind
assert.throws(()=>W.turn(vehicle,reg))
const fence=W.compile({...map,objects:[{proto:'mesh',id:'rib',x:608,y:530}]},reg)
const opposite=[{actor:{x:791,y:498},y:498,label:'near'},{actor:{x:618,y:510},y:510,label:'far'}]
opposite.push({entry:fence.groundObjects[0],y:506,label:'panel'})
orderDrawables(opposite)
assert.deepEqual(opposite.map(o=>o.label),['far','panel','near'])
passed('two actors on opposite sides of one slanted span override screen Y order',true)
assert.throws(()=>W.compile({...map,objects:[{...vehicle,channels:{light:2}}]},reg))
assert.equal(W.occupancy(s,[a,b,{...b,dead:true}]).size,2)
passed('compound solid, partial cover, scaled gap, sorting, invalid rotation and occupancy',true)
map.objects=[0,1,2].map(u=>({id:'roof-'+u,proto:'rib',group:u?'home':'shop',...W.project(map,u,1)}))
s=W.compile(map,reg)
for(const [u,name] of [[.999,'shop'],[1,'home'], [1.001,'home'], [2.9,'home'],[3.02,null]]){
  assert.deepEqual([...roofAt(s,W.project(map,u,1.5))],name?[name]:[])
}
passed('separate and connected room footprints including the shared edge',true)
if(process.argv[2]){
  const actual=W.prototypes(JSON.parse(readFileSync(process.argv[2]+'/catalog.json')))
  const swing={proto:'frame',id:'swing',x:556,y:546,door:{open:false,leaf:'staff-door-u'}}
  const rotated=W.turn(swing,actual)
  assert.equal(rotated.door.leaf,'staff-door-v')
  W.validate({...map,objects:[rotated]},actual)
  assert.deepEqual(W.turn(rotated,actual),swing)
  for(const p of actual.values())if(p.opening){
    const o={proto:p.id,id:'jamb',x:650,y:450,door:{open:true}}
    const e=W.describe(o,actual)
    const x=o.x+e.dx*(p.opening[0]+p.opening[1])/2,y=o.y+e.dy*(p.opening[0]+p.opening[1])/2
    const ends=[{x:x+e.dy,y:y-e.dx},{x:x-e.dy,y:y+e.dx}]
    const door=W.compile({...map,objects:[o]},actual)
    assert(!door.trace(...ends,'move'))
    assert(W.changeDoor(door,'jamb',false).trace(...ends,'move'))
  }
  passed('open and closed center lines on every registered portal',[...actual.values()].filter(p=>p.opening).length)
}
