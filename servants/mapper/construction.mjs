// Construction gestures and kit parts use the same floor lattice as the renderer.
// Pure operations return data. The editor commits one history step per gesture.
import * as W from './world.mjs'
import * as D from './drafting.mjs'
import {kitX,kitY} from './survey/grid.mjs'
import {remap} from './references.mjs'
import {ensure,short} from './project.mjs'
const local={origin:[0,0]}
const project=(u,v)=>W.project(local,u,v)
const key=(i,j)=>i+','+j
const tile=(m,p)=>W.tileAt(m,p)
const inBounds=(m,p)=>p.x>=0&&p.y>=0&&p.x<=m.width&&p.y<=m.height
export const part=(id,proto,u,v,more={})=>({id,proto,...project(u,v),...more})

// Even-odd scan conversion of a closed polygon. Coordinates describe corners
// and the tile centre decides membership. Concave rooms are supported.
function inside(points,x,y){
  let on=false
  for(let i=0,j=points.length-1;i<points.length;j=i++){
    const [x1,y1]=points[i],[x2,y2]=points[j]
    if((y1>y)!==(y2>y)&&x<(x2-x1)*(y-y1)/(y2-y1)+x1)on=!on
  }
  return on
}
export function area(m,mode,points,size=1){
  const a=points[0],b=points.at(-1)
  if(mode==='brush')return D.sweep(m,a,b,size)
  const cells=new Map()
  const put=(i,j)=>{
    const k=key(i,j)
    if(Object.hasOwn(m.terrain,k))cells.set(k,W.project(m,i,j))
  }
  const [u,v]=tile(m,a),[x,y]=tile(m,b)
  if(mode==='fill'){
    const q=[[u,v]],from=m.terrain[key(u,v)]
    if(from)for(const [i,j] of q){
      if(cells.has(key(i,j))||m.terrain[key(i,j)]!==from)continue
      put(i,j);q.push([i-1,j],[i+1,j],[i,j-1],[i,j+1])
    }
  }else if(mode==='polygon'){
    const corners=points.map(p=>W.unproject(m,p).map(Math.round))
    for(const k of Object.keys(m.terrain)){
      const [i,j]=k.split(',').map(Number)
      if(inside(corners,i+.5,j+.5))put(i,j)
    }
  }else if(mode==='rectangle'){
    const l=Math.min(u,x),t=Math.min(v,y),r=Math.max(u,x),d=Math.max(v,y)
    for(const k of Object.keys(m.terrain)){
      const [i,j]=k.split(',').map(Number)
      if(i>=l&&i<=r&&j>=t&&j<=d)put(i,j)
    }
  }else if(mode==='line'){
    // Digital straight line with a width measured across the dominant axis.
    const horizontal=Math.abs(x-u)>=Math.abs(y-v)
    const n=Math.min(512,Math.max(Math.abs(x-u),Math.abs(y-v),1))
    for(let s=0;s<=n;s++)for(let j=0;j<size;j++){
      const d=j-Math.floor((size-1)/2)
      put(Math.round(u+(x-u)*s/n)+(horizontal?0:d),Math.round(v+(y-v)*s/n)+(horizontal?d:0))
    }
  }else throw Error('Choose a terrain tool')
  return cells
}
export function cover(m,reg,cells,id,group){
  ensure(reg.get(id)?.layer==='roof'&&W.validId(group),'Choose a roof and room')
  const points=[...cells.values()].filter(p=>inBounds(m,p))
  ensure(points.length,'Draw a roof footprint on the map')
  return D.stamps(m,reg,reg.get(id),points,{group})
}

// A small, repeatable scatter tool for intentional patches. No ambient random
// decoration. A stamp won't cover a door, block a start or overwrite a prop.
export function scatter(scene,proto,start,end,seed=1,limit=8,spacing=100){
  const {map:m}=scene,p=scene.reg.get(proto)
  ensure(p?.layer==='props'&&Number.isInteger(seed),'Choose a prop and an integer seed')
  const radius=W.clamp(Math.hypot(end.x-start.x,(end.y-start.y)*1.6),50,720)
  const dist=(a,b)=>Math.hypot(a.x-b.x,(a.y-b.y)*1.6)
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const result=[]
  const reserved=[scene.start,...(m.actors||[]),...(m.exits||[]).map(x=>W.hex(m,...x.cell))].filter(Boolean)
  for(let i=0;i<256&&result.length<Math.min(30,limit);i++){
    const r=radius*Math.sqrt(rnd()),t=rnd()*2*Math.PI
    const a={x:Math.round(start.x+r*Math.cos(t)),y:Math.round(start.y+.625*r*Math.sin(t))}
    if(!inBounds(m,a)||W.blocker(scene.solids,a)||scene.roofCells.has(W.address(m,a)))continue
    const gap=Math.max(spacing,p.width*.78,48)
    if(result.some(b=>dist(a,b)<gap)||reserved.some(b=>dist(a,b)<Math.max(95,gap)))continue
    if(scene.groundObjects.some(e=>dist(a,e.anchor)<gap/2+Math.max(e.rect.w/2,32)))continue
    result.push(a)
  }
  return result
}
const byAxis=(axis,u,v)=>axis==='u'?[u,v]:[v,u]
const styles={
 cast:{u:'siding',v:'sandstone-v',back:'stonework',backV:'cast-end',entry:'inside-door',return:'open-frame',glass:'lattice'},
 forged:{u:'tin',v:'cross',back:'rivets',backV:'plating-v',entry:'slide-u',return:'open-frame',glass:'lattice'},
 tin:{u:'tin',v:'rust',back:'scrap',backV:'braced',entry:'frame',return:'door-return',glass:'lattice'},
 boards:{u:'boards',v:'boards-end',back:'boards',backV:'boards-end',entry:'board-door',return:'door-return',glass:'lattice'},
 shop:{u:'patch',v:'cross',back:'shutter',backV:'shutter-v',entry:'service-door',return:'door-return',glass:'lattice'}
}
export const materials=['tin','boards','shop','cast','forged']
// Take the union before drawing anything. Internal edges cancel, including
// where a wing joins just part of a longer wall. A course stops at a return.
export const plans={square:'Rectangle',ell:'L · service wing',tee:'T · central hall',court:'U · open court'}
export function footprint(width,depth,shape='square'){
  ensure(Object.hasOwn(plans,shape),'Unknown room outline')
  const w=width,d=depth
  if(shape!=='square')ensure(w>=(shape==='ell'?4:6)&&d>=4,'Allow two full courses for each wing and recess')
  const tiles=new Set(),edges=[]
  for(let x=0;x<w;x++)for(let y=0;y<d;y++){
    const keep=shape==='square'||y<d-2||
      (shape==='ell'?x<w-2:shape==='tee'?x>=2&&x<w-2:x<2||x>=w-2)
    if(keep)tiles.add(key(x,y))
  }
  for(const [side,len,perp,sign] of [['back',w,d,-1],['right',d,w,1],['front',w,d,1],['left',d,w,-1]]){
    const axis=side==='front'||side==='back'?'u':'v'
    const has=(t,k)=>tiles.has(key(...byAxis(axis,t,k)))
    for(let k=0;k<perp;k++){
      let run
      for(let n=0;n<len;n++){
        if(!has(n,k)||has(n,k+sign)){run=null;continue}
        if(!run){
          run={side,start:n,offset:k+(sign>0?1:0),length:0}
          edges.push(run)
        }
        run.length++
      }
    }
  }
  return {tiles,edges}
}

function wallLine(d,reg,{side:edge,start,offset,length:size},style,opening,shaped){
  const axis=['front','back'].includes(edge)?'u':'v',cutaway=['front','left'].includes(edge)
  const blocks=axis==='u'?style.back:style.backV
  let cursor=0
  const add=(proto,extra={})=>{
    const p=reg.get(proto)
    ensure(p?.axis===axis&&cursor+p.span<=size,'Panel does not fit '+edge+' / '+proto)
    const label=edge+'-'+(shaped?offset+'-':'')+String(start+cursor).replace('.','-')
    d.objects.push(part(label,proto,...byAxis(axis,start+cursor,offset),{group:'shell',cutaway,...extra}))
    cursor+=p.span
  }
  const fill=until=>{
    const n=reg.get(blocks).span
    while(cursor<until){
      if(cursor+n<=until)add(blocks)
      else if(until-cursor>=1)add(style[axis])
      else throw Error('Choose a full tile for the '+edge+' joint')
    }
  }
  const list=opening.slice().sort((a,b)=>a.at-b.at)
  for(const feature of list){
    ensure(feature.at>=cursor&&Number.isInteger(feature.at),'Overlapping openings on '+edge)
    fill(feature.at)
    const panel=feature.proto||(feature.window?style.glass:axis==='u'?style.entry:style.return)
    if(feature.gap)cursor+=feature.gap
    else {
      const live=feature.door!==false&&reg.get(panel)?.opening
      add(panel,{...(live?{door:{open:feature.open??false,locked:!!feature.locked},label:feature.label||'Door'}:{}),
        ...(feature.extra||{})})
    }
  }
  fill(size)
  ensure(cursor===size,'Opening extends past '+edge)
}

// Width follows U (96,-24), depth follows V (64,48). These are paint spans,
// not hex counts. The two near elevations are cut away on entry.
export function room(reg,{id='room',name='Room',width=4,depth=4,style='tin',floor='cement',roof='rib',shape='square',openings,items=[]}={}){
  ensure(W.validId(id)&&short(name)&&Object.hasOwn(styles,style),'Invalid room details')
  ensure([width,depth].every(n=>Number.isInteger(n)&&n>=2&&n<=14),'Rooms use 2 to 14 floor units per side')
  const b={id,name,objects:[],floor:[],size:[width,depth]}
  const {edges,tiles}=footprint(width,depth,shape)
  for(const address of tiles){
    const [u,v]=address.split(',').map(Number)
    if(floor)b.floor.push([u,v,floor])
    if(roof)b.objects.push(part('lid-'+u+'-'+v,roof,u,v,{group:'shell'}))
  }
  const byCourse=new Map()
  for(const f of openings??[{side:'front'}]){
    // An explicit offset selects the recess. Otherwise prefer the longest
    // available face and the outside face when lengths tie.
    const choices=edges.filter(e=>e.side===f.side&&(f.offset==null||f.offset===e.offset))
    const e=choices.sort((a,b)=>b.length-a.length||
      (['front','right'].includes(f.side)?b.offset-a.offset:a.offset-b.offset))[0]
    ensure(e,'Opening needs a supporting wall')
    const at=f.at??Math.floor((e.length-2)/2)
    if(!byCourse.has(e))byCourse.set(e,[])
    byCourse.get(e).push({...f,at})
  }
  for(const e of edges){
    const start=b.objects.length
    wallLine(b,reg,e,styles[style],byCourse.get(e)||[],shape!=='square')
    // A projecting return can mask the short wing even from within
    // the room. Treat it as foreground on the same roof cut.
    if(e.side==='right'&&e.offset<width)for(const o of b.objects.slice(start))o.cutaway=true
  }
  for(const [proto,u,v,fields] of items){
    if(shape!=='square')ensure(tiles.has(key(Math.floor(u),Math.floor(v))),'Move this furnishing clear of the recess')
    b.objects.push(part('item-'+b.objects.length,proto,u,v,{group:'shell',...fields}))
  }
  return b
}

// Replace a same-span wall, or merge a contiguous run bounded by exact joints.
// Never carve through unrelated walls on the other diagonal.
export function insertPanel(m,reg,id,proto,interactive=false){
  const first=m.objects.find(o=>o.id===id),p=reg.get(proto),old=reg.get(first?.proto)
  ensure(p?.axis&&old?.axis===p.axis,'Choose a panel on this wall axis')
  const [dx,dy]=W.axes(m)[p.axis==='u'?0:1]
  const consumed=[]
  for(let t=0;t<p.span;){
    const found=m.objects.find(o=>reg.get(o.proto).axis===p.axis&&o.x===first.x+dx*t&&o.y===first.y+dy*t)
    ensure(found,'The new panel needs a continuous wall')
    ensure(t===0||!found.door&&!found.action&&!found.behind,'Move linked objects before changing this wall')
    consumed.push(found.id)
    t+=reg.get(found.proto).span
    ensure(t<=p.span,'The next joint falls inside a panel')
  }
  first.proto=proto
  delete first.footprints
  if(interactive&&p.opening)first.door={open:false}
  else delete first.door
  m.objects=m.objects.filter(o=>o.id===id||!consumed.includes(o.id))
  return first.id
}

export function capture(map,objects,id,name,withFloor=false,reg){
  ensure(W.validId(id)&&short(name)&&objects.length>0&&objects.length<=500,'Choose 1–500 pieces and a name')
  const first=objects.find(o=>reg.get(o.proto).layer==='roof')||objects[0]
  const [u,v]=W.unproject(map,first).map(Math.round),a=W.project(map,u,v)
  const localIDs=new Map(),used=new Set()
  for(const o of objects){
    let key=o.prefab?.local||o.id
    if(used.has(key))key=o.id
    ensure(!used.has(key),'Duplicate local part '+key)
    localIDs.set(o.id,key);used.add(key)
  }
  const d={id,name,objects:[],floor:[]}
  if(map.survey)d.survey=true
  for(const src of objects){
    const o=remap(structuredClone(src),localIDs,false)
    delete o.prefab
    delete o.foundation
    o.id=localIDs.get(src.id);o.x-=a.x;o.y-=a.y
    d.objects.push(o)
    if(withFloor&&reg.get(o.proto).layer==='roof'){
      const [i,j]=W.tileAt(map,src),p=map.terrain[key(i,j)]
      if(p)d.floor.push([i-u,j-v,p])
    }
  }
  if(!map.survey)d.survey=false
  return d
}
// Captured assemblies already use their source sheet's coordinates.
// Convert relative anchors once, including in the placement ghost.
export function assemblyParts(map,reg,d){
  const from=d.survey??d.objects.some(o=>reg.get(o.proto)?.survey)
  if(!!from===!!map.survey)return d.objects
  const sx=from?1/kitX:kitX,sy=from?1/kitY:kitY
  const parts=d.objects.map(o=>{
    const part={...o,x:o.x*sx,y:o.y*sy}
    if(reg.get(o.proto)?.survey&&(d.study||o.nativePrint)){
      if(from)part.nativePrint=true
      else delete part.nativePrint
      if(o.offset)part.offset=[o.offset[0]*sx,o.offset[1]*sy]
    }
    return part
  })
  if(from&&d.study&&d.perimeter){
    const ring=d.perimeter.map(i=>parts[i])
    for(const [i,o] of ring.entries()){
      if(o.door)continue
      o.footprints=[-1,1].map(n=>{
        const next=ring[(i+n+ring.length)%ring.length]
        const dx=next.x-o.x,dy=next.y-o.y
        const length=Math.hypot(dx,dy)
        const end=next.door?1-31/length:.53
        const a=dx*end,b=dy*end,x=dy*6/length,y=-dx*6/length
        const u=dx*7/length,v=dy*7/length
        return {poly:[[x-u,y-v],[x+a,y+b],[a-x,b-y],[-x-u,-y-v]]}
      })
    }
  }
  return parts
}
export function instance(map,reg,d,point,options={}){
  return stageInstance(map,reg,d,point,options,true)
}

// Batch only independent scenery. Keep ID allocation, support and bundle
// semantics, but validate the combined draft once before publishing it.
export function sceneryBatch(map,reg,items){
  const scratch={...map,objects:map.objects.slice()}
  const results=items.map(({stamp,at,id})=>{
    ensure(!stamp.floor?.length&&stamp.objects.every(o=>reg.get(o.proto)?.layer==='props'),
      'A scenery batch cannot replace floors or shells.')
    return stageInstance(scratch,reg,stamp,at,{id},false)
  })
  W.validate(scratch,reg)
  ensure(!D.roofOverlap(scratch,reg),'Two roofs would overlap')
  map.objects=scratch.objects
  return results
}

function stageInstance(map,reg,d,point,options,check){
  const [u,v]=W.unproject(map,point).map(Math.round),base=W.project(map,u,v)
  const existing=new Set([...map.objects,...(map.actors||[]),...(map.exits||[])].map(o=>o.id))
  const taken=new Set(map.objects.flatMap(o=>[o.group,o.bundle,o.prefab?.instance]).filter(Boolean))
  const unique=(set,stem)=>{
    let n=1,x=stem
    while(set.has(x))x=stem.slice(0,48)+'-'+(++n)
    set.add(x);return x
  }
  const instance=unique(taken,options.id||d.id.slice(0,32))
  ensure(W.validId(instance),'Invalid instance ID')
  const objects=structuredClone(assemblyParts(map,reg,d)),ids=new Map(),rooms=new Map(),bundles=new Map()
  for(const o of objects)ids.set(o.id,unique(existing,(instance+'-'+o.id).slice(0,56)))
  const groupFor=(dict,k,base)=>{
    if(!dict.has(k))dict.set(k,unique(taken,(instance+'-'+base+(dict.size+1)).slice(0,50)))
    return dict.get(k)
  }
  for(const o of objects){
    ensure(reg.has(o.proto),'Unknown part '+o.proto)
    const local=o.id
    o.id=ids.get(o.id)
    o.prefab={source:d.id,local,instance}
    o.x+=base.x;o.y+=base.y
    if(o.group)o.group=groupFor(rooms,o.group,'roof')
    if(o.bundle)o.bundle=groupFor(bundles,o.bundle,'join')
    remap(o,ids,false)
    if(!options.loose)o.bundle=instance
  }
  const tiles=[]
  for(const [i,j,proto] of d.floor||[]){
    const coord=key(u+i,v+j)
    ensure(Object.hasOwn(map.terrain,coord),'Floor extends outside the map')
    tiles.push([coord,proto])
  }
  const next={...map,objects:map.objects.concat(objects)}
  if(check){
    W.validate(next,reg)
    ensure(!D.roofOverlap(next,reg),'Two roofs would overlap')
  }
  map.objects=next.objects
  const lids=new Map(objects.filter(o=>reg.get(o.proto).layer==='roof').map(o=>[W.address(map,o),o]))
  for(const [k,id] of tiles){
    const lid=lids.get(k)
    if(lid)lid.foundation={material:id,under:map.terrain[k]}
    map.terrain[k]=id
  }
  return {instance,ids,objects,rooms,tiles}
}

export function library(reg){
  const box={container:true},flat={solid:false,sight:false}
  const sets=[
    room(reg,{id:'service',name:'Pump repair bay',width:6,depth:5,style:'shop',floor:'cement',roof:'zinc',
      openings:[{side:'front',at:1,gap:3},{side:'right',at:2}],
      items:[['worktop',1.1,.72],['tester',2.18,.67],['toolchest',4.2,.78,box],['tyres',5.2,3.72],['spill',2.2,2.7,flat]]}),
    room(reg,{id:'tavern',name:'Counter and tap room',width:5,depth:5,floor:'dark-wood',style:'boards',roof:'crimson',
      openings:[{side:'front',at:1},{side:'back',at:2,window:true}],
      items:[['receipt',2,1.34],['stool',1.5,2.2],['stool',2.6,2.2],['jukebox',4.2,.83],['table',4,3.5]]}),
    room(reg,{id:'clinic',name:'Two-bed surgery',width:5,depth:4,floor:'terracotta',roof:'metal-roof',
      openings:[{side:'front',at:1},{side:'back',at:2,window:true}],
      items:[['campbed',.96,.95],['campbed',3.98,.95],['basin',4.35,2.2],['green-locker',2.42,.61,box]]}),
    room(reg,{id:'shop',name:'Trading room',width:5,depth:4,floor:'boards-floor',style:'shop',
      items:[['stock',1.4,.66],['receipt',1.72,1.93],['locker',4,.8,box],['sacks',4.2,3]]}),
    room(reg,{id:'watch',name:'Gatehouse',width:3,depth:3,floor:'gravel-lip',roof:'riser',
      openings:[{side:'left',at:1},{side:'back',at:1,window:true}],items:[['office',1.75,.8],['seat',2.25,1.83]]}),
    room(reg,{id:'flat',name:'One-room home',style:'boards',floor:'boards-floor',roof:'shingles',
      items:[['mattress',1,1.02],['trunk',.78,2.03,box],['kitchen',3,.73],['stool',3,2.44]]}),
    room(reg,{id:'warehouse',name:'Freight store',width:6,depth:5,floor:'plates',roof:'corrugation',
      openings:[{side:'front',at:1,proto:'freight',open:true},{side:'right',at:1}],
      items:[['pallets',1,1.3],['racks',3,.87],['boxes',5,3.77],['trunk',.79,2.5,box]]}),
    room(reg,{id:'relay',name:'Switch hut',width:3,depth:4,floor:'alloy',
      items:[['switchboard',.92,.61],['tester',2.01,.72],['generator',2.24,2.43]]})
  ]
  const cluster=(id,name,entries)=>sets.push({id,name,objects:entries.map(([proto,u,v,more],i)=>part('piece-'+i,proto,u,v,more))})
  cluster('yard','Fenced delivery corner',[['link-u',0,0],['link-u',1,0],['link-u',2,0],['link-v',0,0],['link-v',0,1],
    ['pallets',.85,.8],['boxes',2.16,.74],['handcart',1.14,2.35]])
  cluster('draw-water','Water point',[['well',0,0],['drum',1.43,.39],['hose',1.16,1.15,flat],['sump',.3,1.53,flat]])
  cluster('loads','Loading apron',[['fork',0,0],['pallets',1.58,0],['crate',2.99,-.05,box],['jack',1.7,1.13,flat]])
  cluster('desk-set','Radio desk',[['office',0,0,{bundle:'desk'}],['radio',.24,0,{...flat,offset:[0,-54],bundle:'desk'}],['chair',0,1]])
  cluster('gate','Road barrier',[['safety-u',0,0],['gate-u',2.5,0],['lamp',3.65,0],['oil',.38,.91]])
  cluster('outage','Backup power',[['generator',0,0],['battery',1.19,.04],['battery',1.79,.04],['sump',.2,1,flat]])
  return sets
}

// Move foundations as a batch. Restore substrates first for overlapping moves.
// Explicit later floor brush edits at the old site take precedence.
export function moveFloor(before,after,reg){
  const old=new Map(before.objects.filter(o=>o.foundation&&reg.get(o.proto)?.layer==='roof').map(o=>[o.id,o]))
  const moves=[]
  for(const o of after.objects){
    if(!o.foundation||reg.get(o.proto)?.layer!=='roof')continue
    const src=old.get(o.id)
    if(src&&o.x===src.x&&o.y===src.y)continue
    const k=W.address(after,o)
    ensure(Object.hasOwn(after.terrain,k),'Floor extends outside the map')
    if(src){
      const a=W.address(before,src)
      if(before.terrain[a]===src.foundation.material)after.terrain[a]=src.foundation.under
    }
    moves.push([o,k])
  }
  for(const [o,k] of moves){
    if(!old.has(o.id)&&o.foundation.material===after.terrain[k])continue
    o.foundation={material:o.foundation.material,under:after.terrain[k]}
    after.terrain[k]=o.foundation.material
  }
}
