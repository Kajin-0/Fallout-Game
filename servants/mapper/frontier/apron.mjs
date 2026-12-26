// Alternative modular scenery for two existing districts. All district
// IDs, occupants, examinations and script conditions stay with Act I.
import {plot,flat,low,narrow,roof,strut,repeat,door} from './author.mjs'
import * as W from '../world.mjs'
import * as X from '../project.mjs'

export const districts=['processingGate','outerCourtyard']
const open=id=>door(id,'Open passage')
const small={...low,scale:.78}
const wire={channels:{shot:false,sight:false,sound:.04,light:.1,cover:.14,damage:false}}
const sign=(offset,scale=1)=>({...strut(offset),scale})
function surface(b,y,start,boundary){
  b.m.hexY=y
  b.m.spawn=start
  b.m.boundary=boundary
  const section=(id,x,y,axis,parts,opts={})=>b.wall(id,...W.unproject(b.m,{x,y}),axis,parts,opts)
  const set=items=>items.map(row=>b.put(...row))
  return Object.assign(b,{section,set})
}

export function gate(reg){
  const b=surface(plot(reg,'processing-apron','The intake apron',1672,941),320,[8,10],
    [[96,508],[571,375],[1164,371],[1451,425],[1607,593],[1620,904],[92,908]])
  b.paint((u,v,p)=>{
    const drive=u>=1&&u<=4
    if(u>=1&&v<4)return 'plates'
    if(drive&&v<=7)return 'cement'
    if(u<=0&&v>=3&&v<=4)return 'pavers'
    if(u>4&&v>3&&v<=6)return 'cement'
    if(v===5&&u<1)return 'worn-pack-road'
    if(p.x<460&&p.y<606)return 'stamp'
    return 'loam'
  })
  // The annex transition remains the shutter, with a service light and
  // the original lock interaction. The side lane leads to the public desk.
  b.section('upper-wing',517,247,'u',['blast','blast','rivets'])
  b.section('entry',845,446,'u',['rivets',door('mint-portal','Processing',false,{door:{open:false,leaf:'shutter'}}),'blast'])
  // This closed portal points to a separate district. Keep its lintel
  // and shutter as fixed scenery outside the adjoining walkable area.
  const portal=b.m.objects.find(o=>o.id==='entry-2')
  const panel=W.describe(portal,reg).leaf.o
  delete portal.door
  b.put('annex-shutter',panel.proto,panel.x,panel.y,{depth:-1})
  b.section('gap',845,446,'v',['net-v'],wire)
  b.section('rail',385,399,'u',['safety-u','safety-u'])
  b.section('mesh',385,399,'u',repeat('net-u',6),wire)
  b.section('salvage',16,384,'u',['scrap','lattice','patch'])
  b.section('eave',16,384,'v',['rust'])
  b.section('brake',1404,562,'u',['safety-u'])
  b.section('post',1280,536,'u',['pane-u','shutter'])
  b.section('post-end',1216,488,'v',[['common-brick',{
    footprints:[{poly:[[-4,-4],[251,-67],[314,-14],[64,54]]}]
  }]])
  b.section('post-sill',1216,488,'u',['rivets'])
  b.set([
    ['red','flash-red',1270,360,sign(157,.93)],
    ['beam','court-lamp',1002,442,{...narrow,scale:.81}],
    ['lines','pipe',584,262,flat],
    ['chain','green-locker',615,362,{foot:[32,16]}],
    ['blue','toolchest',721,361,small],
    ['tag','alarm',679,362,sign(63)],
    ['standpipe','foot-tap',407,410,narrow],
    ['eaves','oilcloth',222,384,{...low,foot:[119,35]}],
    ['shelter','bedroll',291,446,flat],
    ['tinder','pot-stove',140,431,small],
    ['crock','basin',199,463,narrow],
    ['catch','drum',226,449,small],
    ['keypad','upright-ctl',1413,571,{scale:1.44,...narrow}],
    ['counter','clean-steel-desk',1339,574,{foot:[60,16],...low}],
    ['spindle','crt',1384,552,sign(43,.8)],
    ['shade','signal-back',1510,548,narrow],
    ['check','signal-back',921,510,narrow],
    ['line','court-lamp',876,550,{...narrow,scale:.71}],
    ['rail-end','iron',843,500,small],
    ['drain','iron-grate',938,785,flat],
    ['curb','pipe',1553,861,{...low,scale:.59}],
    ['spring','oil',1540,834,flat],
    ['grass','aloes',1641,666,flat],
    ['grit','shavings',957,844,flat],
    ['shaft','long-drain',678,708,flat],
    ['outlet','outlet',167,541,narrow],
    ['rim','stones',375,871,flat]
  ])
  return b.m
}

export function court(reg){
  const b=surface(plot(reg,'outer-court','The two queues',2048,1152),50,[10,16],
    [[35,35],[2010,35],[2010,850],[1905,1105],[35,1105]])
  b.paint((u,v,p)=>{
    if(u===0||u===1||u===2)return 'pavers'
    if(v>=3&&v<=5)return 'pavers'
    if(u===3||v===6||v===2)return v<8?'pavers':'faded-pack-road'
    if(v>=9&&u>=1&&u<=5)return 'stamp'
    if(v===1||v===7||v===8)return 'stamp'
    if(v===0&&u>=6||u>10&&v<3)return 'cement'
    if(u<0&&v===-3)return 'grit'
    return 'loam'
  })
  const bunk=b.room('barracks',-1,-3,4,4,{style:'tin',floor:'boards-floor',roof:'corrugation',
    patch:{'0-0':'rib','3-1':'rib','3-2':'rib'},plan:{front:['tin',open('tin-bay'),'tin'],right:['braced','blind']}})
  bunk.list([
    ['cot-a','striped-cot',.9,.86,{...small,foot:[87,45],slope:-.25}],['cot-b','striped-cot',2.3,.85,{...small,foot:[87,45],slope:-.25}],
    ['cot-c','narrow-bed-and-pillow',3.53,2.19,small],
    ['linen','bunk',.73,2.71,{...low,scale:.67}],['lucky','mat',1.7,3,flat],
    ['bucket','basin',2.94,3.52,narrow],['vent','vent-stack',.95,1.94,roof({scale:.66})]
  ])
  const service=b.room('field',7,0,4,4,{style:'proper',name:'Field Post',floor:'alloy',roof:'metal-roof',
    plan:{front:[open('arch'),'pane-u','upright-u'],right:['cast-end','cast-end']}})
  service.list([
    ['filing','files',.71,.46,{...low,foot:[45,24]}],['seal','green-locker',1.3,.53,{foot:[46,25]}],
    ['reserves','green-locker',1.91,.53,{foot:[36,22]}],['plant','link-rack',3.23,.5],
    ['stamp','metal-manager-desk',1.93,2.28,{...low,scale:.84}],
    ['press','kiosk',1.89,2.31,sign(53,.62)],
    ['back','padded',3.26,2.28,small],
    ['reading','iron-examination-lamp',3.48,1.25,narrow],
    ['intake','duct',2.77,1.07,roof({scale:.78})]
  ])
  // Two exit lanes. Leave the underpass directly below the reveal
  // clear for the shift patrol and the second day's cattle.
  b.section('fence',15,1055,'u',repeat('safety-u',5))
  b.section('rim',1520,680,'u',repeat('safety-u',3))
  b.section('gate',350,147,'u',['stonework','pane-u'])
  b.section('tavern',1818,380,'u',['scrap'])
  b.section('ridge',850,138,'u',['rail',1.5,'rail'])
  b.section('trader',458,719,'u',['rail','rail'])
  b.section('side',458,719,'v',['rails'])
  b.set([
    ['front','plank-table',748,730,{...low,foot:[95,23]}],
    ['ledger','boxes',821,706,small],
    ['bags','pallets',550,702,low],
    ['rear','twins',570,812,small],
    ['stop','crate',653,649,small],
    ['repairs','toolchest',764,659,small],
    ['board','oilcloth',647,685,{...low,foot:[132,45],scale:.94}],
    ['drums','twins',256,476,small],
    ['west','court-lamp',942,716,narrow],
    ['east','court-lamp',1532,659,narrow],
    ['north','court-lamp',384,169,narrow],
    ['pole','court-lamp',1151,680,narrow],
    ['triage','foot-tap',675,492,{...narrow,foot:[28,15]}],
    ['post','frame-post',870,608,narrow],
    ['postcard','square-board',1039,120,narrow],
    ['wash','ceramic-sinks',443,508,{...low,scale:.64}],
    ['cycle','comm-box',291,469,{...narrow,scale:.73}],
    ['stock','boxes',1729,543,low],
    ['bull','team-ox',1810,548,{foot:[75,30],scale:.88}],
    ['hitch','hitch',1680,542,narrow],
    ['ticket','bin',150,859,narrow],
    ['carrier','cart',1787,960,{...low,scale:.75}],
    ['wheel','tyre',1828,1012,flat],
    ['sand','thorns',1916,762,flat]
  ])
  return b.m
}

// Adjust shifts to clear the new buildings and each other. Keep the
// identity, outfit, activation and conversation anchor with the employee.
export const posts={
  yardRes2:{y:829,anchor:[565,801],patrol:[[411,856],[635,825]]},
  yardCaravan1:{x:955,y:565,anchor:[939,620]},
  yardCaravan2:{x:1587,y:530,anchor:[1503,530],patrol:[[1545,530],[1613,503]]},
  yardGuard1:{x:1688,y:407,anchor:[1629,441],patrol:[[1635,417],[1797,374]]},
  yardLockdown1:{x:1124,y:393,anchor:[1134,450]},
  yardLockdown2:{x:1511,y:592,anchor:[1461,629]}
}

export function aprons(reg){return [gate(reg),court(reg)]}

export function apronProject(reg){
  const [a,b]=aprons(reg)
  const p=X.create('intake','The intake apron',a)
  p.districtPilot=1
  p.maps.push(b)
  X.link(p,{map:a.id,id:'to-court',cell:[7,18]},{map:b.id,id:'to-gate',cell:[1,22]})
  return X.validate(p,reg)
}

// Only the district scripts can grant access, replace an actor or take
// the player across an exit band. The editor owns both physical layouts.
export function pilotDraft(p,base){
  X.validate(p,base)
  const model=apronProject(base)
  if(p.maps.length!==2)throw Error('Keep both intake districts for F5.')
  const tied=[['chain','drain','keypad','entry-2','annex-shutter'],['field-press','field-stamp','bull','triage']]
  return model.maps.map((src,i)=>{
    const m=X.page(p,src.id)
    if(!m||['width','height','hexY','elevation','spawn','exits'].some(k=>JSON.stringify(src[k])!==JSON.stringify(m[k])))
      throw Error('Restore the original intake grid, spawn and exit links.')
    if(m.actors?.length||m.triggers?.length||m.objects.some(o=>o.action))
      throw Error('The intake pilot uses the Act I cast and actions. Edit scenery here.')
    for(const id of tied[i]){
      const a=src.objects.find(o=>o.id===id),b=m.objects.find(o=>o.id===id)
      if(!b||a.x!==b.x||a.y!==b.y)throw Error('Restore '+id+' at the Act I interaction point.')
    }
    return {...m,exits:[]}
  })
}

// Reject scenery that cuts off a work station, a shift or a quest entrance.
// Test with the district tables loaded by the actual playtest frame.
export function clearance(g,z,i,stations){
  const dist=(c,x,y)=>Math.hypot(c.x-x,(c.y-y)*1.4)
  const need=(id,[x,y],radius=47)=>{
    if(!g.cells.some(c=>dist(c,x,y)<=radius))throw Error('Clear the approach to '+id+' in '+g.map.title+'.')
  }
  const lane=(id,[x,y],[u,v])=>{
    const hit=g.trace({x,y},{x:u,y:v},'move')
    if(hit)throw Error(id+' crosses '+hit.name+' at '+x+', '+y+'. Keep this lane open.')
  }
  need(z.id,z.start)
  for(const e of z.exits)need(e.id,[e.x,e.y])
  if(i===0){
    need('the scorpion',z.foePos)
    for(const [id,t] of Object.entries(z.targets))need(id,t.anchor)
    for(const a of [...stations.stations,stations.walker]){
      if(a.anchor)need(a.id,a.anchor)
      lane(a.id,[a.lo,a.feet],[a.hi,a.feet])
    }
    return
  }
  for(const point of z.dogStops)need('the dog',point,1)
  for(const [id,t] of Object.entries(z.zoneProps))if(t.anchor)need(id,t.anchor)
  for(const original of z.zoneActors){
    const a={...original,...posts[original.id]}
    need(a.id,a.anchor||[a.x,a.y])
    const line=[[a.x,a.y],...a.patrol||[]]
    for(const [j,p] of line.entries()){
      need(a.id,p)
      lane(a.id,p,line[(j+1)%line.length])
    }
  }
}
