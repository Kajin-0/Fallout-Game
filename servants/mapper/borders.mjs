// Runtime plans for M01. Keep editor links, original anchor cells, save
// addresses and survey ports intact. No implicit edge ever creates a link.
import {streets} from './road-grids.mjs'
import * as W from './world.mjs'
import {apron,street,floorClip} from './survey/apron.mjs'

const opposite={N:'S',S:'N',E:'W',W:'E'}
const vertical=side=>side==='E'||side==='W'
const sign=side=>side==='E'||side==='S'?1:-1
const sideways=(p,v)=>v?p.row:p.col
const along=(p,v)=>v?p.col:p.row
const pair=c=>[c.x,c.y]
const clamp=(x,l,h)=>Math.max(l,Math.min(h,x))
const at=(s,p)=>s.byHex.get(p.join(','))
const gap=(a,b)=>(a.col-b.col)**2+.42*(a.row-b.row)**2

// Source port IDs from the bound surveys. The outer yard faces south,
// with the intake spur and the tenements west of the civic spine.
const roads={
  'processing-apron':{'outer-court':['S',8]},
  'outer-court':{citizens:['N',null,16],'processing-apron':['S'],diversion:['E']},
  citizens:{'outer-court':['S',null,15],plaza:['N',null,17],gardens:['E'],shops:['S'],assignments:['W']},
  plaza:{citizens:['S',null,16]},
  // The rail spur leaves at the south end of Reno. The inbound road
  // on the empties survey reaches the east fence below its blind wall.
  reno:{'hill-stones':['S']},empties:{reno:['E',195]},
  'boot-shelter':{'spur-spare':['N',125]},
  chain:{scales:['E']},yard:{square:['N'],works:['E']},
  meter:{fork:['N'],harp:['E']},platform:{downtown:['N'],beds:['S'],siding:['E']},
  scrip:{airline:['E']},stooks:{pegs:['N']},'scales-m':{acres:['N']},
  fork:{heaps:['N',null,33],apron:['E',null,32],minutes:['W'],meter:['S']},
  heaps:{fork:['S',null,31],breakers:['W']},supper:{porches:['N',null,19]},
  porches:{supper:['S',null,18]},den:{slice:['E',null,7]},slice:{den:['W',null,6]},
  downtown:{'west-diggings':['W',null,62],offices:['N',null,65]},
  headframe:{'west-diggings':['W',null,62],offices:['S',null,64]}
}
// A roof over a through route does not make it a staircase. Only these
// reciprocal street mouths continue through covered maps. Retain the
// exact original cell for a well, hoist, shop door or an internal landing.
// Resolve both ends from one record so the approaches cannot disagree.
const covered=[
  ['return','hall','E'],['hall','white','E'],
  ['arcs','sevens','W'],['wharf','docket','N'],['brand','cages','E'],
  ['shore','hangar','E'],['tarmac','hangar','N'],
  ['bottles','soles','W'],['bottles','floor-show','E'],
  ['wrights','composing','N'],['stones','heels','S'],['stones','paygate','E']
]
function coveredSide(map,dest){
  if(map.elevation||dest.elevation)return
  for(const [a,b,side] of covered){
    if(map.id===a&&dest.id===b)return side
    if(map.id===b&&dest.id===a)return opposite[side]
  }
}
function direction(map,e){
  const [i,j]=e.cell
  if(['north','south','east','west'].includes(e.id))return e.id[0].toUpperCase()
  if(e.arrivalSide)return e.arrivalSide[0].toUpperCase()
  if(Number.isFinite(e.bearing))return ['E','S','W','N'][(4+Math.round(e.bearing*2/Math.PI))%4]
  const x=map.survey?(i-128)/32:(75+84*i)/map.width-.5
  const y=map.survey?(j-163)/54:(map.hexY+32*j)/map.height-.5
  return Math.abs(x)>Math.abs(y)?x>0?'E':'W':y>0?'S':'N'
}
function bearing(map,e,other,back){
  const here=roads[map.id]?.[other.id],there=roads[other.id]?.[map.id]
  if(here)return here
  if(there)return [opposite[there[0]]]
  // A surveyed gate and the outer end of a road take precedence over
  // the orientation of a connecting generic yard. Resolve each pair once.
  const priority=(m,v)=>v.arrivalSide?3:m.survey?2:Number.isFinite(v.bearing)?1:0
  const a=priority(map,e),b=priority(other,back)
  return [a>b||a===b&&map.id<other.id?direction(map,e):opposite[direction(other,back)]]
}

export function fieldEdges(root,map){
  if(map.roadGrids!==undefined)return streets(root,map)
  if(!root.m01||map.district||map.elevation<0)return []
  if(map.highland){
    const grids=map.exits.map(link=>({id:link.id,kind:'town',link,cell:link.cell,label:link.label,perimeter:link.grid}))
    if(map.perimeter)grids.push({id:'highland-edge',kind:'world',trail:true,
      cell:map.trailEnds[0],label:'Return to the road',perimeter:map.perimeter})
    return grids
  }
  if(map.perimeter)return [{id:map.ruin?'ruin-edge':'desert-edge',kind:'world',trail:true,
    cell:map.trailEnds[0],label:map.ruin?'Leave the ruins':'Leave the desert',perimeter:map.perimeter}]
  if(map.trailEnds)return map.trailEnds.map((cell,i)=>({
    id:i?'road-east':'road-west',kind:'world',trail:true,side:i?'E':'W',cell,
    label:i?'East trail':'West trail'
  }))
  const specs=[]
  for(const e of map.exits||[]){
    const dest=root.maps.find(m=>m.id===e.to)
    const back=dest?.exits?.find(b=>b.id===e.target&&b.to===map.id)
    if(!back||dest.district||dest.elevation<0)continue
    const street=coveredSide(map,dest)
    if((map.indoor||dest.indoor)&&!street)continue
    const [side,anchor,port]=street?[street]:bearing(map,e,dest,back)
    specs.push({id:e.id,cell:e.cell,side,anchor,port,link:e,label:e.label,kind:'town'})
  }
  // F2 and freight desks remain available. Only established trailheads
  // and regional departure posts get a brown road section.
  const post=map.objects.find(o=>o.action?.regional===true)
  const head=Object.values(root.routes.sites).some(s=>s.map===map.id)
  if(!map.indoor&&!map.inland&&(post||head)){
    const p=post?W.hexAt(map,post):W.hex(map,...map.spawn)
    const cell=[p.col,p.row],preferred=direction(map,{cell})
    const side=[preferred,'S','W','E','N'].find(d=>!specs.some(q=>q.side===d))||preferred
    specs.push({id:'regional-road',kind:'world',label:'World Map',cell,side})
  }
  return specs
}

export function cityEdges(map,exits,gates){
  return exits.map(ex=>{
    const goal=gates.get(ex.to)
    const cell=goal?[goal.col,goal.row]:map.survey?.road||map.spawn
    const key=map.exits.find(e=>String(e.cell)===String(cell))?.to
    // Medbay to the laboratory is a localized interior passage.
    const [side,anchor,port]=map.indoor?[]:roads[map.id]?.[key]||
      [ex.kind==='world'?'S':opposite[roads[key]?.[map.id]?.[0]]||direction(map,{cell})]
    return {...ex,cell,side,anchor,port}
  })
}

// The surveyed floor may extend many screens beyond the town. Follow
// the authored port run, or the scroll fence beside the authored road.
// On smaller maps follow the end of the walkable rows of that approach.
function profile(s,spec,span){
  const v=vertical(spec.side),dir=sign(spec.side)
  const point=W.hex(s.map,...spec.cell)
  const survey=s.map.survey
  const pins=survey?.ports?.filter(p=>p.kind==='edge'&&p.cell&&p.data[0]===spec.port).map(p=>p.cell)||[]
  const rim=pins.length?pins:survey?.scroll||[]
  const axis=p=>p[v?1:0],normal=p=>p[v?0:1]
  const [lo,hi,back,front]=span
  let anchor=spec.anchor??sideways(point,v)
  // Covered halls often end on a diagonal. Their walkable floor can be
  // a small interior of a much larger historic survey. Follow the actual
  // end of each row instead of drawing on that survey's outside street.
  if(s.map.indoor&&spec.side&&spec.link){
    const ends=new Map()
    for(const p of s.cells){
      const k=sideways(p,v)
      ends.set(k,Math.max(ends.get(k)??-Infinity,dir*along(p,v)))
    }
    return {anchor:clamp(anchor,lo,hi),edge:k=>dir*ends.get(k)}
  }
  if(rim.length){
    const diff=p=>gap({col:p[0],row:p[1]},point)
    // An indoor-facing marker can be nearer the opposite fence. Keep
    // named original ports. Otherwise follow the road across the town
    // to a run on its own side, preserving its position along the road.
    const nearest=rim.reduce((a,b)=>diff(a)<=diff(b)?a:b)
    const outer=Math.max(...rim.map(p=>dir*normal(p)))
    const extent=outer-Math.min(...rim.map(p=>dir*normal(p)))
    const end=rim.filter(p=>outer-dir*normal(p)<=extent*.27)
    const aim=p=>(axis(p)-anchor)**2+(.75*(outer-dir*normal(p)))**2
    const close=pins.length||end.includes(nearest)?nearest:end.reduce((a,b)=>aim(a)<=aim(b)?a:b)
    anchor=axis(close)
    // Keep parallel to the source run. Bound the slope near corners.
    const run=rim.filter(p=>Math.abs(axis(p)-anchor)<=9&&Math.abs(normal(p)-normal(close))<=12)
    const mean=f=>run.reduce((n,p)=>n+f(p),0)/run.length
    const x=mean(axis),y=mean(normal)
    const slope=clamp(mean(p=>(axis(p)-x)*(normal(p)-y))/(mean(p=>(axis(p)-x)**2)||1),v?-.55:-1,v?.55:1)
    // Reno's service strip ends at a wall before the deeper frontage.
    const margin=spec.trail||s.map.id==='reno'?2:v?7:9
    return {anchor,edge:k=>Math.round(y+slope*(k-x))+(pins.length?0:dir*margin)}
  }
  // The Navarro runway has no scroll pins. Its service-track anchor
  // marks the limit of the paved area inside a much larger blank field.
  if(survey)return {anchor,edge:()=>along(point,v)}
  return {anchor:clamp(anchor,lo,hi),edge:()=>dir===1?front:back}
}

function component(tiles,point){
  const pending=new Set(tiles)
  let pick=[],best=-Infinity
  for(const c of pending){
    const group=[c]
    pending.delete(c)
    for(const u of group)for(const n of u.near)if(pending.delete(n))group.push(n)
    const score=group.length-Math.sqrt(Math.min(...group.map(p=>gap(p,point))))
    if(group.length&&score>best){best=score;pick=group}
  }
  return pick
}

// The four civic gates and the Courtyard road have real misc exit
// objects. The brick floor continues beyond them. Negative destinations
// have an address but no landing cell in the survey import.
export function civicPins(map,spec){
  const src=map.survey?.source
  if(map.elevation!==0||!['vctyctyd','vctydwtn','vctycocl'].includes(src))return []
  const dest=spec.kind==='world'&&src==='vctyctyd'?-2:spec.port
  if(dest==null)return []
  return map.survey.ports.filter(p=>p.kind==='edge'&&p.data[0]===dest).map(p=>{
    if(p.cell)return p.cell
    const row=Math.floor(p.at/200),x=199-p.at%200,u=x>>1
    return [Math.floor((8+3*u+2*(x%2)+row)/2),112+row-u]
  })
}

export function sections(s,specs){
  if(!specs.length)return []
  const m=s.map
  const reserved=new Set([s.start])
  const reserve=(c,r=0)=>{
    if(!c)return
    reserved.add(c)
    if(r)for(const n of c.near)reserve(n,r-1)
  }
  for(const p of [...m.trailEnds||[],m.spawn])reserve(at(s,p),1)
  for(const a of m.actors||[]){
    const home=s.at(a)
    reserve(home,1)
    if(a.patrol?.length){
      let prev=home
      for(const p of [...a.patrol.map(k=>at(s,k)),home]){
        if(prev&&p)for(const c of W.route(prev,p)||[])reserve(c)
        prev=p
      }
    }
  }
  for(const o of m.objects)if(o.action||o.container||o.counter||o.door||o.entrySide)reserve(s.at(o),1)
  for(const t of m.triggers||[])reserve(at(s,t.cell),Math.min(4,1+Math.floor(t.radius||0)))
  for(const e of m.exits||[])if(!specs.some(q=>q.link===e||String(q.cell)===String(e.cell)))reserve(at(s,e.cell),1)
  // Protect the approaches to live posts as well as the exact patrol.
  // Build a short distance field once, never on the paint or path tick.
  const clearance=new Map()
  if(specs.some(t=>t.side&&!t.trail&&!t.perimeter)){
    let layer=[...reserved]
    for(let d=0;d<=5;d++){
      const next=[]
      for(const c of layer)if(c&&!clearance.has(c)){
        clearance.set(c,d)
        for(const n of c.near)if(!clearance.has(n))next.push(n)
      }
      layer=next
    }
  }
  const axes=[false,true].map(v=>{
    let lo=Infinity,hi=-Infinity,back=Infinity,front=-Infinity
    for(const p of s.cells){
      const u=sideways(p,v),w=along(p,v)
      lo=Math.min(lo,u);hi=Math.max(hi,u);back=Math.min(back,w);front=Math.max(front,w)
    }
    return [lo,hi,back,front]
  })
  const output=[]
  let distance, posts
  const approaches=new Set()
  for(const spec of specs){
    const {side,kind,trail}=spec,v=vertical(side),dir=sign(side)
    const world=kind==='world',home=W.hex(m,...spec.cell)
    // The intake sheds and guard rail leave a six-row paved opening.
    const width=m.id==='processing-apron'?(v?6:8):side?trail?16:world?14:10:1
    const depth=side?world?3:2:1
    const span=axes[+v],{anchor,edge}=profile(s,spec,span)
    let tiles=[],best=-Infinity
    const pins=civicPins(m,spec)
    if(spec.perimeter)tiles=spec.perimeter.map(pair=>at(s,pair)).filter(Boolean)
    else if(pins.length){
      // Keep the connected, usable street front. Isolated back pins are
      // inside the old scroll fence or behind the actual crossing.
      const candidates=new Set(pins.map(p=>at(s,p)).filter(c=>c&&c.near.length&&
        !reserved.has(c)&&!s.roofCells.has(W.roomAddress(m,c))))
      tiles=component(candidates,home)
    }else if(!side)tiles=[at(s,spec.cell)].filter(Boolean)
    else {
      const rows=[]
      // Maintain the street bearing. For synthesized outdoor approaches
      // prefer the open end of the same frontage away from busy corners.
      const steer=!trail&&!m.indoor&&spec.port==null&&(!m.survey||m.survey.scroll?.length)
      for(const c of s.cells){
        const k=sideways(c,v)
        if(Math.abs(k-anchor)>width*2.5)continue
        const d=(edge(k)-along(c,v))*dir
        if(d< -2||d>depth+5)continue
        if(reserved.has(c)||c.near.length<2||s.roofCells.has(W.roomAddress(m,c)))continue
        rows.push({k,d,c})
      }
      if(steer&&rows.length&&m.actors?.length){
        // One distance field for all fronts. Every step on a shortest
        // approach has a shortest prefix. A step changes either index
        // by at most one, so a larger lower bound proves a miss. Keep
        // the original goal-specific tie breaking for possible overlaps.
        distance??=W.paths(s.start).cost
        posts??=new Set(m.actors.map(a=>s.at(a)).filter(p=>p!==s.start&&distance.has(p)))
        for(const p of posts){
          const budget=distance.get(p)
          if(!rows.some(({c})=>distance.get(c)+Math.max(
            Math.abs(c.row-p.row),Math.abs(c.col-p.col))<=budget))continue
          for(const t of W.route(s.start,p))approaches.add(t)
          posts.delete(p)
        }
      }
      // Search along this same edge before stepping inward. Do not put
      // fragments on the far side of a fence or connect through a door.
      search: for(const inset of [0,1,-1,2,3,4,5])for(const shift of [0,2,-2,4,-4,7,-7,10,-10,14,-14,18,-18]){
        const a=anchor+shift
        const group=component(rows.filter(p=>p.d>=inset&&p.d<inset+depth&&p.k>=a-width/2&&p.k<a+width/2).map(p=>p.c),home)
        const pressure=steer?group.reduce((n,c)=>n+(approaches.has(c)?6:0)+
          Math.max(0,(world?5:4)-(clearance.get(c)??6))*.72,0):0
        const score=group.length-(steer?3*Math.max(0,width*depth*.82-group.length):0)-(trail?24:5)*Math.abs(inset)-(steer ? .42:.72)*Math.abs(shift)-pressure
        if(group.length&&score>best){best=score;tiles=group}
        if(best>=width*depth)break search
      }
    }
    if(spec.street&&(tiles.length!==spec.perimeter.length||tiles.some(c=>!s.cells.includes(c))))
      throw Error('Obstructed street grid '+spec.id)
    if(!tiles.length)continue
    const central={col:0,row:0}
    for(const c of tiles){central.col+=c.col/tiles.length;central.row+=c.row/tiles.length;reserve(c,1)}
    const centre=tiles.reduce((a,b)=>gap(a,central)<=gap(b,central)?a:b)
    const exit={...spec,x:centre.x,y:centre.y,hexes:tiles.map(pair),poly:undefined}
    Object.defineProperty(exit,'tiles',{value:tiles})
    output.push(exit)
  }
  const clip=floorClip(s)
  const covered=(x,y)=>s.roofCells.has(W.roomAddress(m,{x,y}))
  for(const e of output){
    if(e.trail){
      if(e.perimeter&&m.range&&m.survey?.band)
        Object.defineProperty(e,'apron',{value:apron(s,e.tiles,clip)})
    }else{
      Object.defineProperty(e,'margin',{value:street(s,e,output,clip,covered,t=>W.address(m,t))})
    }
  }
  return output
}

// Exclude all mouths, not just the one used for this trip. Search the
// receiving graph, never the rectangle on the far side of a closed wall.
export function inside(scene,exits,edge,busy,requested){
  const avoid=new Set(exits.flatMap(e=>e.tiles))
  for(const t of scene.map.triggers||[]){
    const c=at(scene,t.cell)
    if(c)for(const p of W.paths(c,{limit:Math.ceil(t.radius||0)}).cost.keys())avoid.add(p)
  }
  const start=edge?scene.at(edge):requested
  if(!start)return
  const depth=new Map([...avoid].map(c=>[c,0]))
  for(const [c,n] of depth)if(n<2)for(const q of c.near)if(!depth.has(q))depth.set(q,n+1)
  const clear=c=>!busy.has(c)&&!avoid.has(c)
  if(!edge&&clear(start))return start
  const walk=W.paths(start,{limit:12}).cost
  let best,score=Infinity
  for(const [c,n] of walk){
    if(!clear(c)||!c.near.some(clear))continue
    const rank=(depth.has(c)?(3-depth.get(c))*50:0)+n+Math.sqrt(gap(c,scene.start))*.38+
      Math.max(0,4-c.near.length)
    if(rank<score){score=rank;best=c}
  }
  return best
}

export function localPath(scene,actors,exits,start,goal,blocked){
  const occupied=W.occupancy(scene,actors)
  for(const ex of exits)for(const c of ex.tiles)if(c!==goal)occupied.add(c)
  return W.route(start,goal,{blocked,occupied})
}
