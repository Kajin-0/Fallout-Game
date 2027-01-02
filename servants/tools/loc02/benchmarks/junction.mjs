import assert from 'node:assert/strict'
import * as W from '../../../mapper/world.mjs'
import {pair} from '../../../mapper/environment/plan.mjs'
import {pin} from '../../../mapper/loc02/ground.mjs'
import {inside} from '../../../mapper/borders.mjs'
import {network} from '../people/seats.mjs'
import {reservations} from '../people/shifts.mjs'
import {face,clearRun} from './square.mjs'
import {exchange} from './freight.mjs'

// Reserve loading positions on the actual closed mesh. Keep every scheduled
// point (not just the active shift) free of the approach and party seats.
export function waypoints(sc,d){
  const {map:m}=sc
  const avoid=[m.spawn,...(m.reservedWork||[]),...m.actors.flatMap(a=>[
     pair(sc.at(a)),...(a.shifts||[]).map(s=>s.cell),...(a.patrol||[])]),
     ...Object.values(d.edges).flatMap(e=>[...e.grid,...e.seats,e.landing])]
  const claimed=new Set(avoid.filter(Boolean).map(String))
  const cells=sc.cells.filter(c=>c.near.length===6&&!sc.roofCells.has(W.roomAddress(m,c)))
  return function place(hex,limit=6){
    const mark=W.hex(m,...hex)
    let best,dist=Infinity
    for(const c of cells){
      const n=W.hexDistance(c,mark)
      if(n<dist&&n<=limit&&!claimed.has(String(pair(c)))){best=c;dist=n}
    }
    assert(best,'No roadside waiting point at '+hex)
    claimed.add(String(pair(best)))
    return pair(best)
  }
}

export function checkLandings(sc,edges){
  const {map:m}=sc
  const avoid=W.occupancy(sc,m.actors)
  const exits=edges.map(e=>({tiles:e.grid.map(h=>sc.byHex.get(String(h)))}))
  for(const e of edges)for(const h of [e.landing,...e.seats]){
    const c=sc.byHex.get(String(h))
    assert(c&&inside(sc,exits,null,avoid,c)===c,'Arrival overlaps a crew, grid or trigger at '+h)
  }
}
function traffic(m,sc,d,labor,reg,root){
  const workers=m.actors.filter(a=>a.workPlan)
  const fit=waypoints(sc,d)
  const west=d.edges.W,east=d.edges.E
  assert(west&&east&&west.target!==east.target)
  const [u,v]=d.center
  const lane=(x,y)=>pin(m,[u+x,v+y])
  const road=clearRun(sc,west.landing,lane(0,0))
  assert(road.length>=19,'Arrival and unloading lanes overlap')
  const watch=road.at(-9),rally=road[5]
  // When the load enters, two hired carriers leave the west road. Release
  // the north-south hand a little before the player reaches the fork.
  // Mapper leaves the entire trigger radius clear on arrival. Put the
  // check-in on the inbound lane, beyond the party landing.
  m.triggers=[
    {id:'start-team',cell:road[7],radius:5,when:{tokens:{manifest:1}},
      apply:{set:{arrived:true},note:'Two hands take the load. Follow them east to the crossing.'}},
    {id:'let-cross',cell:watch,radius:6,when:{flags:{arrived:true}},
      apply:{set:{passing:true},note:'A whistle from the north road. Make room at the junction.'}},
    {id:'unhitch',cell:lane(0,0),radius:6,when:{flags:{passing:true}},
      apply:{set:{unhitched:true},note:'The wagons stay here. Take the load to the receiving desk.'}}
  ]
  function escort(post,start,stop,flag,release){
    const a=workers.find(a=>a.workPlan.post===post)
    assert(a,post)
    const old=a.shifts.find(s=>s.kind==='work')
    const until=a.shifts.find(s=>s.kind==='meal').at
    const shifts=[
      {...old,kind:'shop',cell:start},
      {at:old.at+1,kind:'shop',cell:stop,when:{flags:{[flag]:true}}},
      {...old,at:old.at+2,when:{flags:{[release]:true}}}
    ]
    a.shifts=[...shifts,...a.shifts.filter(s=>s.at>=until)]
    const {x,y}=W.hex(m,...start)
    if(root.hero.hour===10)Object.assign(a,{x,y})
    const out=clearRun(sc,start,stop),unload=clearRun(sc,stop,old.cell)
    return {post,id:a.id,start,stop,work:old.cell,flag,release,out,unload}
  }
  const convoy=[
    escort('depot-delivery',fit(road[9]),fit(lane(3,0)),'arrived','unhitched'),
    escort('depot-yard',fit(rally),fit(lane(2,1)),'arrived','unhitched'),
    escort('forge-yard',fit(lane(0,-5)),fit(lane(0,6)),'passing','cleared')
  ]
  checkLandings(sc,[west,east])
  const team=labor.wards.find(w=>w.id===m.id)
  team.coverage={...reservations(workers),...network(m,reg,workers,d,root)}
  return {convoy,watch,hub:lane(0,0),approach:road,far:clearRun(sc,lane(0,0),east.landing)}
}

export const junction={
  title:'Red Junction',profile:'freight_siding',bounds:[24,25,76,75],
  history:'A switching house outlasted the rails. Northbound iron now crosses a caravan road.',
  resource:'cargo',work:'freight',
  wards:[
    {id:'west',name:'The wagon line',position:[-1,0],uses:['factor','hostel']},
    {id:'fork',name:'The exchange',position:[0,0],pave:true,uses:['depot','forge','mess']},
    {id:'east',name:'Salt road',position:[1,0],uses:['gate','tail']}
  ],
  purpose:{factor:'trading-post',hostel:'home',depot:'warehouse',forge:'workshop',
    mess:'saloon',gate:'guard-post',tail:'shack'},
  journeys:[{role:'freight',stops:['factor','depot','gate']},{role:'public',stops:['hostel','mess','tail']}],
  conditions:{maintenance:'kept',technology:'grid',wealth:'working'},
  staff:[
    ['factor','Caravan boss','counter',null,'Alonzo','M','factors'],
    ['depot','Receiving clerk','dispatch',null,'Merle','F'],
    ['depot','Teamster','delivery',null,'Cedric','M'],
    ['depot','Caravan hand','yard',null,'Jimmie','M'],
    ['forge','Iron carrier','yard',null,'Alvera','F'],
    ['gate','Road warden','watch',null,'Jordan','M']
  ],
  walk:'Collect the load at the west post before lunch. Follow the carriers, make way for iron, unload and clear the salt road.',
  setup({ctx,root,ward,manifest}){
    const west=ward('west'),fork=ward('fork'),east=ward('east')
    const source=face(west.sc,west.d,'factor','counter')
    const receiver=face(fork.sc,fork.d,'depot','dispatch')
    const gate=face(east.sc,east.d,'gate','watch')
    Object.assign(root.tokens,{manifest:'Caravan load',receipt:'Empty wagon receipt'})
    exchange(source.o,{id:'take-load',verb:'Collect load',outgoing:'manifest',
      note:'Two hands wait on the far side of the west road. Keep them in sight.'})
    exchange(receiver.o,{id:'receive',verb:'Unload',incoming:'manifest',outgoing:'receipt',
      flags:{cleared:true},when:{unhitched:true},fail:'No load from the west siding at the crossing.',
      note:'Six crates of bearings. The clerk marks your wagon empty.'})
    exchange(gate.o,{id:'depart',verb:'Turn in receipt',incoming:'receipt',flags:{through:true},
      fail:'No empty wagon receipt.',note:'The warden punches the paper. All clear for the salt road.'})
    const crossing=fork.m.exits.find(e=>e.to==='east')
    crossing.when={any:[{tokens:{receipt:1}},{flags:{through:true}}]}
    crossing.denied='Unload at the exchange first. Loaded wagons cannot cross the salt flats.'
    return {...traffic(fork.m,fork.sc,fork.d,manifest.labor,ctx.reg,root),
      source:source.visit.id,receiver:receiver.visit.id,clear:gate.visit.id}
  }
}
