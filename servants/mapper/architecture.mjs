// A room is a set of floor cells. Only its exposed courses and each
// shared partition get panels. Coordinates here are compact floor pins.
import * as B from './construction.mjs'
import * as W from './world.mjs'
import {destination} from './zone.mjs'
import {requireReviewed} from './construction-review.mjs'
import {installation} from './installation.mjs'

export const purposes={farm:'Farm cottage',pump:'Pump house',trade:'Trading house',office:'Public office'}
export const profiles={
  modoc:{name:'Modoc · planks',material:'wood',floor:'old-threshing-floor',roofs:[['pine-roof',1],['metal-roof',90]],
    source:'Modoc main street and farms · 63 U boards, 25 V boards, 5 frame heads and 3 lattices.'},
  gecko:{name:'Gecko · sheet metal',material:'tin',floor:'steel-line',roofs:[['rib',88],['metal-roof',44]],
    source:'Gecko settlement, plant and tunnels · 12 single U sheets, 5 double and 3 pipe frames.'},
  court:{name:'Courtyard · timber',material:'wood',floor:'dark-wood',roofs:[['pine-roof',1]],
    source:'Vault City outer court · 25 boards on each axis and 4 lattices. Compact timber roof.'},
  vault:{name:'Vault City · masonry',material:'cast',floor:'cement',roofs:[['shingles',1]],
    source:'Council and Downtown · 10 adobe entrances across the city. Paired masonry courses.'},
  ncr:{name:'NCR · masonry',material:'cast',floor:'red-tiles',roofs:[['shingles',1]],
    source:'NCR · civic frontage and screened entrance. Compact masonry kit with tiled floor.'}
}
export const defaults={farm:'modoc',pump:'gecko',trade:'court',office:'vault'}
// Observations of signed source identities in training levels. A count
// weights choices inside an approved socket family. It never grants fit.
const kits={
  wood:{u:[['boards',213]],v:[['boards-end',121]],entry:'board-door',side:'door-return',window:'lattice'},
  tin:{u:[['tin',12],['scrap',5]],v:[['rust',13],['braced',5]],entry:'frame',side:'door-return'},
  cast:{u:[['stonework',1]],v:[['cast-end',1]],entry:'inside-door',side:'open-frame'},
  farm:{u:[['round-rail',32]],v:[['split-corral',27]]}
}
function expect(ok,message){if(!ok)throw Error(message)}
function random(seed){
  let x=seed>>>0
  return ()=>{
    x=(Math.imul(x,1664525)+1013904223)>>>0
    return x/4294967296
  }
}
function rank(choices,dice){
  return choices.map(([id,n])=>[id,-Math.log(1-dice())/n]).sort((a,b)=>a[1]-b[1]).map(r=>r[0])
}
// Fill one exposed interval. Reserve its opening first. Propagate the
// remaining span before considering an end and memoize impossible suffixes.
function course(d,reg,e,kit,feature,dice,patched){
  const u=e.side==='front'||e.side==='back'||e.side==='partition',axis=u?'u':'v'
  const choices=kit[axis].map(([id,n])=>[id,patched&&reg.get(id)?.span===2?3*n:n])
  const dead=new Set()
  function fill(length){
    if(!length)return []
    if(length<0||dead.has(length))return null
    for(const id of rank(choices,dice)){
      const p=reg.get(id)
      if(!p||p.axis!==axis||!(p.span>0&&p.span<=length))continue
      const tail=fill(length-p.span)
      if(tail)return [id,...tail]
    }
    dead.add(length)
    return null
  }
  const width=feature?.gap||reg.get(feature?.proto)?.span||0
  if(feature&&!feature.gap){
    const p=reg.get(feature.proto)
    expect(p?.axis===axis&&(!feature.door||p.opening),'No complete opening on this wall axis.')
  }
  const seats=[]
  for(let i=0;i<=e.length-width;i++)if(fill(i)&&fill(e.length-i-width))seats.push(i)
  expect(seats.length,'No compatible '+axis.toUpperCase()+' span at '+e.side+'. Try even dimensions.')
  const seat=feature?.gap?1:feature?seats[Math.floor(dice()*seats.length)]:0
  let at=e.start
  function put(id,door){
    const [i,j]=u?[at,e.offset]:[e.offset,at]
    const fields=kit===kits.farm?{}:{group:'shell',cutaway:e.side==='front'||e.side==='left'||e.inner}
    if(door){
      fields.door={open:false,locked:false}
      if(e.side==='partition')fields.door.partition=true
      if(id==='frame')fields.door.leaf='staff-door-u'
      fields.label=e.side==='partition'?'Inner door':'Street door'
      expect(reg.has(W.leafId(fields,reg.get(id))),'Missing matching door leaf.')
    }
    d.objects.push(B.part('course-'+d.objects.length,id,i,j,fields))
    at+=reg.get(id).span
  }
  for(const p of fill(seat))put(p)
  if(feature?.gap)at+=feature.gap
  else if(feature)put(feature.proto,feature.door)
  for(const p of fill(e.length-seat-width))put(p)
  expect(at===e.start+e.length,'Unfilled wall interval.')
}

function furnish(d,opts,dice){
  const {purpose,width:w,depth:h,rooms,density}=opts
  const far=dice()<.5?1:w-1
  function place(id,proto,x,y,label,more={}){
    const o=B.part(id,proto,x,y,{group:'shell',designPrint:true,sight:false,...more})
    if(label)Object.assign(o,{label,examine:label})
    d.objects.push(o)
    return o
  }
  const center=rooms===2&&h===6&&opts.shape==='ell'?(w-2)/2:w/2
  const shelf=()=>place('store','green-locker',far,.92,'Steel locker',{container:true})
  if(purpose==='farm'){
    place('rest','narrow-bed-and-pillow',w-far,1.16,'Bed and pillow')
    shelf()
    if(density==='working')place('meal','oak-dining-table',center,rooms===2?4.15:2.84,'Kitchen table',{foot:[84,35]})
  }else if(purpose==='pump'){
    const x=w-1.83
    const base=place('valve','rotary-pump',x,1.35,'Pump housing')
    d.objects.push({id:'pipe',proto:'bend-pipe',x:base.x+75.52,y:base.y+58.56,
      scale:.81,group:'shell',solid:false,sight:false})
    place('supply','cistern',2.37,1.37,'Water tank',{foot:[121,50]})
    place('drain','iron-grate',x,2.44,'Drain grate',{solid:false})
    if(density==='working')place('tools','green-locker',w-1,h-2.65,'Tool locker',{container:true})
  }else{
    const trade=purpose==='trade'
    const x=center+(dice()<.5?-.45:.45),y=rooms===2?4.38:2.69
    place('desk',trade?'oak-dining-table':'office',x,y,trade?'Trading table':'Public desk',{foot:trade?[84,35]:[77,30]})
    shelf()
    if(density==='working'){
      if(rooms===2)place('rear','table',w-far,1.2,trade?'Sorting table':'Records table')
      else place('chair','steel-chair',w-far,1.12,'Chair')
    }
  }
}
function plot(d,reg,dice){
  // Open on the side facing the cottage. Keep two courses free for a cart.
  for(const [side,start,offset,length] of [['back',1,-4,4],['left',-4,1,3],['right',-4,5,3],['front',1,-1,4]]){
    course(d,reg,{side,start,offset,length},kits.farm,side==='front'?{gap:2}:null,dice,false)
  }
  // Plant the rear bed. Keep the middle course and cart opening empty.
  for(let i=0;i<4;i++)d.objects.push(B.part('maize-'+i,i%2?'thin-sweetcorn':'dried-corn',1.54+i,-3.42,
    {solid:true,sight:false,foot:[12,8],designPrint:true}))
  for(let u=1;u<5;u++)for(let v=-4;v< -1;v++)d.floor.push([u,v,v===-2?'loam':'dark-loess'])
}
function draft(reg,o,dice){
  const {width:w,depth:h,purpose,rooms,side,shape,profile}=o
  const p=profiles[profile],kit=kits[p.material]
  const d={name:purposes[purpose]+' '+o.seed,id:'arch-'+purpose,objects:[],floor:[],survey:false}
  const {tiles,edges}=B.footprint(w,h,shape)
  const roof=rank(p.roofs,dice)[0]
  for(const xy of tiles){
    const [i,j]=xy.split(',').map(Number)
    d.floor.push([i,j,p.floor])
    d.objects.push(B.part('roof-'+i+'-'+j,roof,i,j,{group:'shell'}))
  }
  const faces=edges.filter(e=>e.side===side&&e.length>=2)
  const longest=Math.max(...faces.map(e=>e.length))
  const entry=faces.filter(e=>e.length===longest)[0]
  expect(entry,'The entrance needs at least two exposed courses.')
  const windows=edges.filter(e=>e!==entry&&['front','back'].includes(e.side)&&e.length>=2)
  const glass=kit.window&&windows[Math.floor(dice()*windows.length)]
  if(rooms===2)edges.push({side:'partition',offset:3,start:0,length:w})
  for(const e of edges){
    const door=e===entry||e.side==='partition'
    const feature=door?{door,proto:['left','right'].includes(e.side)?kit.side:kit.entry}:
      e===glass?{proto:kit.window}:null
    course(d,reg,{...e,inner:e.side==='right'&&e.offset<w},kit,feature,dice,o.condition==='mended')
  }
  furnish(d,o,dice)
  if(o.plot)plot(d,reg,dice)
  for(const key of new Set(d.floor.map(row=>row[2])))requireReviewed(reg.get(key))
  for(const object of d.objects){
    const part=reg.get(object.proto)
    requireReviewed(part)
    if(object.door)requireReviewed(reg.get(W.leafId(object,part)))
  }
  return d
}

export function generate(reg,options={}){
  const o={purpose:'farm',width:options.purpose==='pump'?8:6,depth:6,side:'front',rooms:1,shape:'square',
    seed:1,density:'working',condition:'sound',plot:false,...options}
  o.profile=o.profile||defaults[o.purpose]
  const {width:w,depth:h,shape,profile,purpose,rooms,side,seed}=o
  expect(Object.hasOwn(purposes,purpose)&&Object.hasOwn(profiles,profile),'Choose an available purpose and building family.')
  expect(Number.isInteger(seed)&&seed>=0&&seed<=0xffffffff,'Use a whole seed from 0 to 4294967295.')
  expect(Number.isInteger(w)&&w>=6&&w<=12&&Number.isInteger(h)&&h>=5&&h<=10,'Allow 6–12 courses across and 5–10 deep.')
  expect(rooms===1||rooms===2&&h>=6,'A second room needs a depth of at least six.')
  expect(!(shape==='court'&&rooms===2&&h===6&&(purpose==='trade'||purpose==='office'||purpose==='farm'&&o.density==='working')),
    'Allow depth seven for a furnished hall before the courtyard wings.')
  expect(purpose!=='pump'||w>=8,'Allow eight courses across for the water tank and pump.')
  expect(!o.plot||purpose==='farm','The field belongs to a cottage.')
  expect(['front','back','left','right'].includes(side),'Pick a supported entrance side.')
  expect(['working','light'].includes(o.density)&&['sound','mended'].includes(o.condition),'Unknown furnishing or repair treatment.')
  expect(profiles[profile].material!=='cast'||!(w%2||h%2),'Masonry uses paired courses. Choose even dimensions.')
  const dice=random(seed)
  const site=W.blank(reg,2500,1440)
  site.spatial=1
  site.spawn=[4,18]
  let last
  // Validate a complete suggestion on a standard pin before offering
  // it. Reject rather than dropping a room or silently moving a post.
  for(let trial=0;trial<8;trial++){
    const d=draft(reg,o,dice)
    d.plan={...o,trial}
    const test={...site,terrain:{...site.terrain},objects:[]}
    const copy=B.instance(test,reg,d,W.project(test,0,1))
    try{
      inspectBuilding(test,reg,d,copy)
      return d
    }catch(err){last=err}
  }
  throw last
}

// Verify against the actual draft, after snapping. A different origin can
// move a narrow doorway by half a hex. Never rewrite the player's start.
export function inspectBuilding(map,reg,d,placed){
  const ids=new Set(placed.ids.values())
  const members=map.objects.filter(o=>ids.has(o.id))
  const work=members.filter(o=>o.examine||o.container)
  const root=members.find(o=>o.prefab.local==='roof-0-0')
  const uv=p=>W.unproject({origin:[root.x,root.y]},p)
  const warnings=[]
  expect(members.length===d.objects.length,'Incomplete building. Check the selected components.')
  for(const o of members){
    const piece=d.objects.find(p=>p.id===o.prefab.local)
    expect(piece&&piece.proto===o.proto,'Part does not match the approved assembly at '+o.prefab.local+'.')
  }
  if(d.plan.purpose==='pump'){
    const pins=installation(members,reg,warnings)
    expect(!warnings.length&&pins.size===2,'Restore both registered pump contacts.')
  }
  const scene=W.compilePlay({...map,objects:map.objects.map(o=>o.door&&ids.has(o.id)?
    {...o,door:{...o.door,open:true}}:o)},reg)
  expect(scene.start,'Move the building clear of the start hex.')
  const reachable=new Set(scene.cells),inside=c=>scene.roofCells.get(W.roomAddress(map,c))===root.group
  const floor=scene.cells.filter(inside)
  const walked=[0,0]
  for(const c of floor)walked[uv(c)[1]<3?0:1]++
  if(d.plan.rooms===2)expect(walked.every(n=>n>=4),'Clear the path through the partition.')
  for(const o of work){
    expect(scene.roofCells.get(W.roomAddress(map,o))===root.group,'Fit the '+o.label+' inside the occupied floor.')
    expect(!reg.get(o.proto).fitIssue,'Check restored frame for '+o.label+'.')
  }
  expect(floor.length>=6*d.plan.rooms,'No walk into the building from the start. Move it one tile.')
  const pins={}
  for(const o of members.filter(o=>o.door)){
    const e=scene.ids.get(o.id),target=destination(e)
    const dist=c=>Math.hypot(c.x-target.x,(c.y-target.y)*1.45)
    const sign=c=>(c.x-o.x)*e.dy-(c.y-o.y)*e.dx
    const near=scene.cells.filter(c=>dist(c)<138&&!W.blocker(scene.layers.interact,c,target,o.id))
    const a=near.find(c=>sign(c)<0),b=near.find(c=>sign(c)>0)
    expect(a&&b&&near.some(c=>c.near.some(q=>sign(c)*sign(q)<=0&&dist(q)<100&&reachable.has(q))),
      o.label+' has no clear passage on both sides. Change seed or floor pin.')
    pins[o.id]=[a,b]
  }
  for(const o of work){
    const e=scene.ids.get(o.id),target=destination(e)
    const faces=floor.filter(c=>Math.hypot(c.x-o.x,(c.y-o.y)*1.45)<138&&!W.blocker(scene.layers.interact,c,target,o.id))
    expect(faces.length&&W.approach(scene,target),'Clear a working side for '+o.label+'. Try another seed.')
    if(o.prefab.local==='desk'){
      const y=uv(o)[1]
      expect(faces.some(c=>uv(c)[1]<y-.25)&&faces.some(c=>uv(c)[1]>y+.25),'Allow staff and customers on opposite sides of the counter.')
    }
    pins[o.id]=faces
  }
  if(d.plan.plot)expect(scene.cells.some(c=>{
    const [i,j]=uv(c)
    return i>1&&i<5&&j> -4&&j< -1
  }),'Clear the farm lane to the field.')
  return {pins,floor,scene}
}
