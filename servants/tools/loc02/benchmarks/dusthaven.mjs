import assert from 'node:assert/strict'
import * as W from '../../../mapper/world.mjs'
import {equip,face,source,at,plaza,walk} from './square.mjs'

export const dusthaven={
  title:'Dusthaven',profile:'dry_wash',bounds:[25,26,75,74],
  history:'A draw well still works. The shade house opened after the second caravan lost its tank.',
  work:'water',resource:'water',
  wards:[{id:'wash',name:'The draw',position:[0,0],uses:['spring','shade','mart']}],
  purpose:{spring:'home',shade:'compound',mart:'shop'},
  journeys:[{role:'public',stops:['spring','shade','mart']}],
  conditions:{maintenance:'patched',technology:'salvaged',wealth:'poor'},
  staff:[
    ['spring','Well tender','yard',null,'Wayne','M'],
    ['mart','Provisioner','counter','trade','Carmela','F']
  ],
  square(options){
    const utility=equip(options,'spring','well')
    return {utility,plaza:plaza(options,'shade','mart')}
  },
  walk:'Draw water, rest under the roof of the shade house, trade at the store.',
  setup({root,ward}){
    const {d,sc}=ward('wash'),{plaza}=d.yard.works
    const {o,p}=source(sc,d)
    root.tokens['well-water']='Full canteen'
    o.action={verb:'Fill canteen',apply:{once:'water-turn',issue:'well-water',
      note:'Sand in the first bucket. The second runs clear.'}}
    const {u,visit,o:table}=face(sc,d,'shade','receiving')
    assert(sc.roofCells.get(W.roomAddress(sc.map,at(sc,visit.work)))===u.id,'No roof above the rest stop')
    // Some plans have a separate delivery door. Resting at the front
    // desk must preserve its original key grant on those draws.
    const grants=table.action?.apply?.tokens
    table.label='Rest table'
    table.action={verb:'Rest in the shade',test:{tokens:{'well-water':1}},
      fail:'The house has no water to spare. There is a well across the wash.',
      apply:{once:'shade-rest',minutes:10,heal:5,tokens:{...grants,'well-water':-1},
        note:'A few minutes in the shade. The canteen is empty.'}}
    const shop=face(sc,d,'mart','counter')
    const line=[sc.map.spawn,p.face,u.links[0].exterior,plaza.center,shop.u.links[0].exterior]
    const trips=line.slice(1).map((h,i)=>walk(sc,line[i],h))
    assert(!sc.roofCells.has(W.roomAddress(sc.map,at(sc,plaza.center))))
    return {water:p,shade:visit.id,shop:shop.visit.id,trips}
  }
}
