// Freestanding editor studies. No regional slots, passes, dialogue or
// campaign actor IDs. The live intake and the industrial maps stay intact.
import {U,V} from '../world.mjs'
import * as X from '../project.mjs'
import {plot,flat,door,low,light,narrow,look,lamp,repeat,strut} from './author.mjs'
import {surface} from './surfaces.mjs'

export function wicket(reg){
  const b=plot(reg,'wicket','Civic study · The pass window',2184,1328)
  const t=surface(b)
  b.m.lighting=true
  b.paint((u,v)=>{
    if(v<6){
      if(u>=4&&u<8)return u===4||u===7?'pavers':'pink-marble'
      if(v===1||v===5)return 'pavers'
      return u===8||u===3?'stamp':'loam'
    }
    if(v<8&&u>=-2)return 'pavers'
    if(u===5||u===6)return v<11?'pavers':v===12?'gutter-scar':v>14?'double-rut':'worn-pack-road'
    if(u===4||u===7||v===8&&u>=-2&&u<=11)return 'faded-pack-road'
    if(v===9||v===10)return u===1||u===2?'worn-pack-road':u<0?'double-rut':'tread'
    return 'loam'
  })
  t.band('wear',.73,['faded-pack-road','worn-pack-road','tread','gutter-scar','double-rut'])
  // One public arch and an opening into the side office. There is no
  // second gate behind the clerk, even when the near wall fades.
  const office=b.room('office',-2,2,6,4,{style:'proper',floor:'alloy',roof:'zinc',plan:{
    left:['cast-end','cast-end'],right:['cast-end','cast-end'],
    front:['stonework',door('arch','Visitor entrance'),'pane-u','upright-u']}})
  office.list([
    ['press','receipt',4.55,2.57,{...low,...look('Permit press','The thumb pad is wet. The visitor’s chair is on the other side of the glass.')}],
    ['seat','padded',4.84,1.43,low],
    ['stack','green-locker',.62,.77,low],['stock','files',1.42,.75,low],
    ['palm','kiosk',2.03,1.04,{...narrow,...lamp(.34,'cool',132)}],
    ['bench','seat',1.03,2.86,low]])
  t.top('office','cooler','duct',1.64,1.55)
  t.face('office','counter-light','wall-light',1.93,6,128,light(.64))
  b.wall('parapet',-10,6,'u',repeat('stonework',4))
  b.wall('check',4,6,'u',[door('lit-portal-u','Inner check',true,{...lamp(.73,'cool',239)})])
  b.wall('wing',8,6,'u',repeat('stonework',4))
  b.on('drum','booth',9.41,7.16,{solid:true,sight:true,...look('Turn counter','Four hundred entries logged; only three hundred and ninety-eight departures.')})
  b.on('blue','blue-light',10.45,6,strut(117))
  for(const side of [4,8]){
    b.wall('file-'+side,side,7.1,'v',['safety-v'])
    b.on('post-'+side,'court-lamp',side,9.72,{...narrow,...light(.73,236)})
  }
  for(const [i,u,v] of [[1,2.67,.33],[2,8.11,1.6],[3,8.7,4.05],[4,-.54,-1.47]]){
    b.on('elm-'+i,'garden-tree',u,v,{...narrow,foot:[21,11]})
  }
  b.on('shade','hall-bench',-1.42,6.98,{...low,foot:[41,21],scale:.86})
  b.on('mat','mat',1.11,6.38,flat)
  b.on('seat','seat',-.55,7.75,{...low,scale:.9})
  b.on('lamp','town-light',-1.97,7.91,{...narrow,...light(.68)})
  b.on('parcel','case',-.04,8.22,{...low,scale:.64})
  b.on('basin','basin',1.67,8.11,{...narrow,...look('Wash bowl','The water is gray up to the line where a hand would rest.')})
  b.on('hitch','handcart',-3.52,10.81,{...low,...look('Handcart','The handles are worn shiny. Someone has cut a second pair of grips for a child.')})
  b.on('loads','three-cartons',-2.57,11.07,low)
  b.on('bin','trash',-3.84,7.12,low)
  b.on('pole','yellow-board',2.96,10.01,narrow)
  b.on('spare','planter',11.39,4.54,low)
  b.on('bench-end','garden-tree',11.37,4.51,narrow)
  b.wall('drain',-6.9,13.22,'u',['safety-u','safety-u'])
  b.spawn(5.78,10.62)
  return X.validate(X.create('civic-section','Pass window',b.m),reg)
}

export function forebay(reg){
  const b=plot(reg,'forebay','Plant study · The changeover',2400,1360)
  const t=surface(b)
  b.m.lighting=true
  b.paint((u,v)=>{
    if(v>=9&&v<12)return v===10?'plates':u===-1||u===6?'chipped':'cement'
    if(u>=5&&v>=6&&v<9)return 'alloy'
    if(u>=6&&v>=2&&v<6||v>=12&&u<0&&u>-7&&v<16)return 'tread'
    if(v>5&&v<9&&u>=-2)return v===8?'chipped':'cement'
    if(u>=2&&u<=4&&v>11)return 'double-rut'
    if(v===14||v===13)return u===-2||u===1?'wheel-scar':'grit'
    if(v===12||v===15)return 'faded-pack-road'
    return 'loam'
  })
  t.band('dust',.7,['grit','double-rut','wheel-scar','faded-pack-road'])
  const test=b.room('brake',-2,2,6,4,{style:'hall',floor:'plates',roof:'metal-roof',plan:{
    back:['rivets','rivets'],left:['braced','braced'],right:['shutter-v','braced'],
    front:['scrap',door('freight','Test floor'),'tin']}})
  test.list([
    ['gear','tool-bench',1.3,.8,{...low,...light(.78)}],['wheel','wheel-set',4.72,2.62,low],
    ['coil','tester',3.2,1.1,low],['bus','electric-switch-bank',4.78,.88,low]])
  t.top('brake','flue','chimney',.88,1.4)
  t.top('brake','intake','vent-stack',3.7,.75)
  t.face('brake','lamp','wall-light',-.47,6,111,light(.9))
  b.wall('seam',4,6,'u',['rivets','sockets-u','sockets-u','lab-control','plating'])
  b.wall('cold',13,6,'v',['plating-v'])
  // The raised skids run all the way back to the wall. Round feet under
  // individual valves would leave isolated pockets between them.
  function plinth(u,v,w){
    return [{poly:[[0,0],[w,0],[w,1.32],[0,1.32]].map(([a,b])=>
      U.map((dx,i)=>Math.round((a-u)*dx+(b-v)*V[i])))}]
  }
  for(const [id,u] of [['old',6.38],['live',10.54]]){
    b.on(id+'-tap','hand-valve',u+.77,7.86,narrow)
    b.on(id+'-base',id==='live'?'turbine':'engine-cover',u,7.4,{solid:true,sight:true,
      scale:id==='live'?1.66:1.46,foot:id==='live'?[106,47]:[73,36],
      ...look(id==='live'?'Working side':'Parted out',id==='live'?'Every housing has a different serial number bolted onto it.':'The oil pooled in this stripped casing still ripples in time with the working turbine.')})
    b.on(id+'-spill','spill',u-.1,7.52,{...flat,castsShadow:false})
  }
  for(let i=0;i<3;i++)b.on('return-'+i,'feed-pipe',7.05+i,6.35,strut(20))
  b.on('clock','dial-panel-u',9.43,6.53,{...low,footprints:plinth(.52,.5,1.68),...light(.87,195)})
  b.wall('rail',7.32,8.95,'u',['safety-u'])
  b.on('power','gas-rack',11.81,6.65,{solid:true,sight:true})
  b.on('high','vent-pipe-return',11.78,6.21,narrow)
  b.on('signal','yard-beacon',4.37,8.57,{...narrow,...light(.68)})
  b.on('lorry','yard-lift',-3.85,12.91,{...low,scale:1.1})
  b.on('hopper','hopper',-1.45,12.83,low)
  b.on('skid','halfshaft',-.96,13.65,flat)
  b.on('cart','toolchest',-.73,6.9,low)
  b.on('pile','crate',-1.96,7.33,low)
  b.on('rags','shavings',.22,7.15,flat)
  b.on('tank','bound-storage-tank',10.42,4.41,{scale:1.24,solid:true,sight:true})
  b.on('second','bound-storage-tank',8.29,4.41,{scale:1.24,solid:true,sight:true})
  b.on('relief','overhead',5.92,7.12,{...narrow,scale:1.25})
  b.on('dead','gas-rack',5.28,6.54,{...low,footprints:plinth(.38,.5,1.53)})
  b.on('trove','crate',-3.89,14.79,low)
  b.on('winch','windlass',-.05,13.96,{...low,scale:.88})
  b.on('gully','square-hatch',1.05,14.36,{...flat,...look('Waste channel','A length of bootlace holds the lock in its staple.')})
  b.on('truck-light','drive-light',-.82,11.79,{...narrow,...light(.66)})
  b.wall('drain',-5.3,15.81,'u',['safety-u','safety-u'])
  b.spawn(3.47,10.76)
  return X.validate(X.create('plant-section','The changeover',b.m),reg)
}
