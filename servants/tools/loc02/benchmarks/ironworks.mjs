import assert from 'node:assert/strict'
import * as W from '../../../mapper/world.mjs'
import {pin} from '../../../mapper/loc02/ground.mjs'
import {network} from '../people/seats.mjs'
import {reservations} from '../people/shifts.mjs'
import {waypoints} from './junction.mjs'
import {clearRun,equip,source,face} from './square.mjs'
import {exchange} from './freight.mjs'

// Deliveries take the actual outside loading fronts, not the customer
// counter on the far side of a private storeroom.
function carrier(sc,d,labor,reg,hour){
  const m=sc.map,people=m.actors.filter(a=>a.workPlan)
  const a=people.find(a=>a.workPlan.post==='casting-delivery')
  const stop=waypoints(sc,d)
  function stand(lot){
    const p=d.front.find(f=>f.id===lot)
    return stop(pin(m,p.service||p.yard))
  }
  const collect=stand('receiving'),finish=stand('shipping')
  const work=a.shifts.find(s=>s.kind==='work')
  const claim=stop(collect,2),transfer=stop(work.cell,2)
  m.triggers=[
    {id:'scrap-yard',cell:claim,radius:2,when:{tokens:{scrap:1}},
      apply:{set:{loaded:true},note:'The carrier shoulders the scrap. Follow the loading road to the furnace.'}},
    {id:'vanes-yard',cell:transfer,radius:2,when:{tokens:{vanes:1}},
      apply:{set:{packed:true},note:'The carrier takes the vanes to the shipping yard.'}}
  ]
  const open=[
    {at:work.at,kind:'shop',cell:collect},
    {...work,at:work.at+1,when:{flags:{loaded:true}}},
    {at:work.at+2,kind:'shop',cell:finish,when:{flags:{packed:true}}}
  ]
  const lunch=a.shifts.find(s=>s.kind==='meal')
  const home=a.shifts.filter(s=>['home','sleep'].includes(s.kind))
  a.shifts=[...open,lunch,...open.map((s,i)=>({...s,at:lunch.at+55+i})),...home]
  const {x,y}=W.hex(m,...collect)
  if(hour===10)Object.assign(a,{x,y})
  const ward=labor.wards.find(w=>w.id===m.id)
  ward.coverage={...reservations(people),...network(m,reg,people,d)}
  return {id:a.id,start:collect,claim,transfer,mill:work.cell,finish,
    runs:[clearRun(sc,collect,work.cell),clearRun(sc,work.cell,finish)]}
}

export const ironworks={
  title:'Ironworks',profile:'breaker',bounds:[21,23,79,77],
  history:'The breaking yard runs the smallest furnace twice a week. Its last die still makes pump vanes.',
  work:'casting',resource:'salvage',
  wards:[{id:'plant',name:'Breaker yard',position:[0,0],uses:['receiving','casting','shipping','barracks']}],
  purpose:{receiving:'warehouse',casting:'workshop',shipping:'shop',barracks:'tenement'},
  journeys:[{role:'supply',stops:['receiving','casting','shipping']},
    {role:'workers',stops:['barracks','casting','receiving']}],
  conditions:{maintenance:'patched',technology:'grid',scarcity:'rationed'},
  staff:[
    ['receiving','Receiving agent','dispatch',null,'Margarita','F'],
    ['casting','Foundry hand','bench',null,'Lionel','M'],
    ['casting','Yard carrier','delivery',null,'Jude','M'],
    ['shipping','Shipping clerk','counter',null,'Camille','F']
  ],
  square(options){return {utility:equip(options,'casting','engine')}},
  walk:'Start the cooling circuit, sign out scrap at receiving, cast at the bench and deliver to shipping. The carrier follows the loading yards.',
  setup({ctx,root,manifest,ward}){
    const {sc,d}=ward('plant')
    const a=face(sc,d,'receiving','dispatch'),b=face(sc,d,'casting','bench'),c=face(sc,d,'shipping','counter')
    const {o,p}=source(sc,d)
    o.label='Cooling pump'
    Object.assign(root.tokens,{scrap:'Sorted scrap',vanes:'Pump vanes'})
    exchange(o,{id:'coolant',verb:'Prime pump',flags:{cooling:true},
      note:'The gauge rises half a turn. Water starts through the jacket.'})
    exchange(a.o,{id:'raw',verb:'Sign out scrap',outgoing:'scrap',flags:{issued:true},
      note:'Twenty pounds of broken intake valves. Meet the carrier at the back of receiving.'})
    exchange(b.o,{id:'production',verb:'Cast vanes',incoming:'scrap',outgoing:'vanes',
      when:{cooling:true,loaded:true},flags:{cast:true},fail:'You need cooling water and a load from the yard to run this lot.',
      note:'The die opens. Two good vanes. Rejoin the carrier at the furnace yard.'})
    exchange(c.o,{id:'sent',verb:'Ship order',incoming:'vanes',when:{packed:true},flags:{shipped:true},fail:'No finished vanes to ship.',
      note:'Two vanes packed for the dry wells. The clerk shuts the crate.'})
    return {pump:p,carrier:carrier(sc,d,manifest.labor,ctx.reg,root.hero.hour),chain:[a,b,c].map(row=>row.visit.id)}
  }
}
