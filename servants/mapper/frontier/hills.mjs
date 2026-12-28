import {look,flat,low,light} from './author.mjs'
import {ward,way,heavy} from './settlement.mjs'

// Keep the freight stop and cart collision stable for existing journeys.
export function gate(root,reg){
  const b=ward(root,reg,'hills','bh-gate','Broken Hills · Mine gate',2848,1728)
  root.routes.sites.hills.map=b.m.id
  b.wear(227488,(u,v,n)=>Math.abs(u-3)<2 ? n>.16?'dust':'beige-rut' : n>.54?'tread':'grit')
  b.lay([
    ['bh-cart','cart',3,8,heavy],
    ['bh-lamp','camp-coals',1.65,8.93,{...flat,...light(),...look('Campfire','Two bedrolls laid out beside the fire, but only one set of boot prints.')}],
    ['bh-bed','bedroll',1.1,9.62,flat],['bh-bed2','bedroll',.3,9.3,flat],
    ['bh-crate','trunk',4.4,8.1,{...low,...look('Water carriers','A neat coil of leather water-carrier straps — still damp.')}],
    ['bh-wheel','rim',5.32,7.76,low],['bh-snag','snag',-1,7.9,low],
    ['bh-exit','right-board',4.83,12.1,way('Vault City','A freight road leading north.')]
  ])
  b.spawn(3,10)
}
