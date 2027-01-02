import assert from 'node:assert/strict'
import * as W from '../../../mapper/world.mjs'
import {lattice} from '../../../mapper/survey/grid.mjs'
import {head,flight,auditFlights} from '../levels/flight.mjs'
import {conceal} from '../levels/stack.mjs'
import {inspectLevel,installations} from '../levels/works.mjs'
import {line} from '../levels/courses.mjs'
import {station} from '../levels/cut.mjs'
import {streams,sha} from '../inputs.mjs'
import {clearRun,face} from './square.mjs'

const ends=['saloon','garage']
// Connect two reserved bearings. No relative-door template. Under a dense
// street the drain must adapt to the installed apertures in both buildings.
export function passage(from,to,seed){
  const length=from.map((n,k)=>Math.abs(to[k]-n))
  assert(Math.max(...length)>=10,'Street too short for independent landings')
  const rng=streams(seed,'level/1/')
  const bend=length.every(n=>n>=6)?rng.get('turn')%2:length.indexOf(Math.max(...length))
  const corner=[...from]
  corner[bend]=to[bend]
  const center=length.every(n=>n>=6)?corner:from.map((v,k)=>Math.round((v+to[k])/2))
  const rooms={},foot=new Set(),strokes=[]
  function room(id,point,purpose,span){
    const [x,y]=point,r=(span-1)/2
    for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++)foot.add([x+i,y+j].join())
    return rooms[id]={id,purpose,center:point,dims:[span,span],corner:[x-r,y-r],links:[]}
  }
  const a=room('tap',from,'inn',7)
  const c=room('sumps',center,'overflow',7)
  const b=room('pit',to,'motor',7)
  const width=1+rng.get('intake')%2
  function bore(a,b){
    const p=a.center.slice(),path=[...p]
    for(const k of [bend,1-bend]){
      const delta=Math.sign(b.center[k]-p[k])
      while(p[k]!==b.center[k]){
        p[k]+=delta
        for(let x=-width;x<=width;x++)for(let y=-width;y<=width;y++)foot.add([p[0]+x,p[1]+y].join())
        path.push(...p)
      }
    }
    a.links.push(b.id);b.links.push(a.id)
    strokes.push({from:a.id,to:b.id,width:1+width*2,path})
  }
  bore(a,c);bore(c,b)
  // Opposite shoulders can carry a relief leg around the foundations
  // only where two full chambers and the space between them fit. On a
  // long straight line dig a lateral maintenance spur instead.
  const span=7
  if(Math.min(...length)>=span*2){
    const relief=to.slice()
    relief[bend]=from[bend]
    const bypass=room('relief',relief,'bypass',span)
    bore(a,bypass);bore(bypass,b)
  }else if(!Math.min(...length)&&Math.max(...length)>=span*3){
    const end=center.slice()
    end[1-bend]+=end[1-bend]<50?span+3:-span-3
    bore(c,room('service',end,'maintenance',span))
  }
  rng.get('survey')
  return {rooms,foot,strokes,seeds:rng.seeds}
}

// An isolated surface has no district edge. Keep the same hex support,
// including the half-steps on both sides, using ordinary survey pins. The
// painted camera backing remains present and cannot become a second route.
export function enclose(map){
  assert(map.streetBounds&&!map.exits.length,'Cannot detach an actual road')
  const bounded=lattice(map,[]).floor
  delete map.streetBounds
  delete map.roadGrids
  const {blocked,floor}=lattice(map,[])
  const pins=[...floor].filter(([k])=>!blocked.has(k)&&!bounded.has(k)).map(([,h])=>h)
  map.survey.pins.push(...pins)
  return pins.length
}

function connect(data,batch,seed){
  const [a,b]=ends.map(k=>data.get(k))
  assert(a.m===b.m,'No hidden street transfer')
  const {reg}=a
  const backing=enclose(a.m)
  const [from,to]=[a,b].map(t=>W.tileAt(t.m,W.hex(t.m,...t.main.anchor)))
  const {foot,rooms,strokes,seeds}=passage(from,to,seed)
  const w=line(reg,batch,{id:'overflow',title:'The Hollows · relief drain',family:'drain',z:1,
    foot,center:from,phase:seed%7})
  const g={...w,reg,rooms,foot,keep:new Set()}
  Object.assign(g.proof,{map:w.m.id,backing,seeds,rooms,strokes,pads:{},visits:[],outline:sha([...foot].sort())})
  for(const name of ends){
    const end=data.get(name)
    const id=name+'-drain'
    flight(id,end,station(g,end.main.anchor,'up',id))
  }
  const inventory={sumps:['case',{set:{under:true},
    note:'A delivery book, a coil of wire and half a dozen empty bottles. The page is still dry.'}]}
  if(rooms.relief)inventory.relief=['drum']
  if(rooms.service)inventory.service=['drum']
  installations(g,batch,inventory)
  inspectLevel(g)
  return g
}

// Keep per-draw placement state private to this generation.
function tunnels(seed){
  const data=new Map()
  return {
    reserve(lib,id){
      if(ends.includes(id))return head(lib)
    },
    fit(lib,extra,t,base,lot,batch,added){
      assert(!data.has(lot)&&ends.includes(lot),'Duplicate or unsupported hatch')
      data.set(lot,{...base,reg:lib.ctx.reg})
      if(data.size===2)added.push(connect(data,batch,seed))
      return true
    },
    finish(ctx,root,manifest,batch){
      assert.equal(data.size,2)
      const trap=manifest.catch=conceal(root,manifest,{business:'saloon',room:'casks',
        cellar:'overflow',route:'saloon-drain'},batch)
      const {m}=data.get('garage')
      const back=m.exits.find(e=>e.id==='garage-drain')
      back.when={flags:{[trap.flag]:true}}
      back.denied='The counterweight is stuck. The release is inside the cask room across the street.'
      back.label='Check the floor'
      const o=m.objects.find(o=>o.id===back.vertical.fixture)
      o.coveredBy=trap.flag
      o.label='Inspection cover'
      const cloth=m.objects.find(o=>o.id===trap.cover)
      m.objects.push({...cloth,id:'garage-mat',x:o.x,y:o.y})
      manifest.flights=auditFlights(root,ctx.reg)
      Object.assign(manifest.seeds,manifest.below[0].seeds)
    }
  }
}

export const hollows=spec=>({
  title:'The Hollows',profile:'row_lots',bounds:[24,25,76,75],
  resource:'shelter',work:'salvage',history:'A drained flood channel connected two businesses during the street fighting.',
  wards:[{id:'row',name:'The Arcade',pave:true,position:[0,0],uses:['saloon','flats','garage','boot']}],
  purpose:{saloon:'saloon',flats:'tenement',garage:'garage',boot:'shop'},
  journeys:[{role:'public',stops:['garage','boot','saloon','flats']}],
  conditions:{wealth:'working',maintenance:'patched',technology:'grid'},
  staff:[
    ['saloon','Barkeep','bar','food','Jocelyn','F'],
    ['garage','Mechanic','bench',null,'Gaston','M'],
    ['flats','Landlady','lobby',null,'Cordie','F'],
    ['boot','Cobbler','counter','trade','Quentin','M']
  ],
  walk:'Walk from the motor shop to the bar. Release the covered inspection hatches behind the casks. Go under the street and back.',
  floors:tunnels(spec.seed),
  setup({ward,manifest}){
    const {sc,d}=ward('row')
    const a=face(sc,d,'garage','bench').visit,b=face(sc,d,'saloon','bar').visit
    const road=clearRun(sc,a.out,b.out)
    const proof=manifest.below[0]
    assert(proof.bypass.length===2&&manifest.flights.length===4)
    return {street:road,doors:[a.door,b.door],drain:proof.bypass,stow:proof.visits[0]}
  }
})
