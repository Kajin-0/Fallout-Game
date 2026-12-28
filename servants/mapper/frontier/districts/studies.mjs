// Standalone approach tests. No regional memberships, arrivals, speakers,
// charter decisions or imported campaign records. See docs/frontier/f05.
import {street} from './street.mjs'
import {materials} from './blocks.mjs'
import {flat,low,narrow,look,light,roof,mount} from '../author.mjs'
import {create,validate} from '../../project.mjs'

function sketch(reg,id,title,ground){
  const b=street({maps:[]},reg,null,id,title,ground)
  function sign(home,proto,u,v,h,size){
    const {group,bundle}=b.get(home+'-porch')
    b.on(home+'-sign',proto,u,v,{group,bundle,scale:size,...mount(h,35)})
  }
  function chimney(home,u,v){
    const {group,bundle}=b.get(home+'-porch')
    b.on(home+'-flue','ceramic-chimney',u,v,{group,bundle,...roof()})
  }
  function study(u,v){
    b.finish(u,v)
    return validate(create(id+'-section',title,b.m),reg)
  }
  return Object.assign(b,{sign,chimney,study})
}

export function den(reg){
  const b=sketch(reg,'den','The Den · One long pull',{surface:'gravel',cross:3,spur:'north'})
  b.block('repairs','grease',-5,5)
  b.story('repairs-box','Parts locker','Seven locks. The drawer slides out the back.')
  b.block('bread','mess',7,4)
  b.story('bread-board','Breadboard','The only clean strip is as wide as a tin cup. You could measure a day’s pay on it.')
  b.chimney('bread',8.14,5.02)
  b.wall('stockade',5,15,'u',['safety-u','safety-u','safety-u'])
  b.wall('turn',11,15,'v',['safety-v','safety-v'])
  b.on('load','sacks',9.8,16.3,{...low,foot:[66,25]})
  b.on('hook','windlass',5.86,9.52,{foot:[76,29],...look('Freight winch','Soft hemp on the handle. You can work it with your wrists tied.')})
  b.on('empty','handcart',-.45,14.7,{...low,foot:[77,29]})
  b.on('rubber','tyre',-1.98,10.58,low)
  b.on('call','call-bell-standard',4.26,14.84,{...narrow,foot:[23,13]})
  b.operate('call','Mess bell','ONE FOR THE YARD. TWO FOR THE ROAD. A warm loaf hangs on a string under the hammer.',
    'One good pull. A loaf drops down the chute and a hundred feet shuffle behind the fence.',
    ['lunch',32,6,{scale:.74}])
  b.lamp('pole',2.54,8.61)
  return b.study(3.15,10.12)
}

export function klamath(reg){
  const b=sketch(reg,'klamath','Klamath · Green weight',{surface:'street',main:13,cross:5,spur:'south',avenue:0})
  b.block('inn','lodge',8,6)
  b.chimney('inn',12.38,6.78)
  b.story('inn-tub','Rented bath','By the half hour. First quarter waiting for it to thaw.')
  b.block('dry','cure',-4,6)
  b.story('dry-split','Scraping board','The buyers pay on the wet hide. The board outside gives the price dry.')
  b.block('shelter','bolt',-3,16)
  b.story('shelter-pack','Wet satchel','Two empty boot hooks. There’s a pair of dry socks in here for whoever comes back first.')
  for(const [i,[u,v,p]] of [[-5.34,10.6,'tree'],[2.91,4.75,'garden-tree'],[7.63,16.7,'tree'],[8.41,17.82,'torn-tree'],
    [1.87,21,'garden-tree'],[3.49,16.33,'tree'],[13.84,9.16,'torn-tree']].entries()){
    b.on('slope-'+i,p,u,v,{...narrow,foot:[24,13]})
  }
  b.on('buck','stained-hide',3,10.97,flat)
  b.on('stack','split-wood',9.11,10.5,low)
  b.on('scale','tester',5.46,10.45,{foot:[47,20]})
  b.operate('scale','Communal scale','The pointer starts at three pounds. Something’s wedged behind the stop.',
    'You fish out a lead weight. The pointer drops to zero. Both buyers have a clear view of you.',
    ['slat-case',-41,26,{scale:.53}])
  b.on('drying','hanger',4.35,10.18,low)
  b.lamp('light',6.73,10.26)
  return b.study(10.4,13.24)
}

export function hills(reg){
  const b=sketch(reg,'hills','Broken Hills · The spring shift',{surface:'ore',main:11,cross:2,spur:'north',avenue:0})
  b.block('front','assay',-3,5)
  b.story('front-samples','Sample rack','A row of empty vials. Each one still has a customer’s name scratched on the glass.')
  b.block('tenant','bolt',11,5)
  b.story('tenant-fire','Cold grate','Somebody wrapped the kindling up against the rain. It comes apart at a touch.')
  for(const o of b.m.objects)delete o.lamp
  b.on('motor','reciprocating-pump',6.66,7.88,{foot:[128,40],slope:-.25,...light(.81,270),
    ...look('Air compressor','The air line drops under the houses. The second belt drives a water pump.')})
  b.on('salt','rock',4.91,8.11)
  b.on('tail','mine-rubble-fan',8.05,6.53)
  b.on('sink','rock',9.67,8.04)
  b.on('high','gauge-post',5.61,7.21,{...narrow,foot:[31,14]})
  b.on('bleed','hand-valve',5.78,9.04,{...narrow,foot:[27,12]})
  b.operate('bleed','Relief valve','WATER scratched over AIR. You can feel the pressure in your teeth.',
    'The pipe kicks. For a moment you can smell cold iron and wet limestone.',
    ['long-drain',45,3])
  b.on('water','bound-storage-tank',1.17,14.56,{foot:[118,42],...look('Haulers’ tank','They mounted a new padlock on the tap. Nobody thought to lock the top.')})
  b.on('spare','cart',3.51,14.7,{foot:[97,39],...low})
  b.floor(5,14,'repaired-spoil')
  return b.study(.35,11.54)
}

export function reno(reg){
  const b=sketch(reg,'reno','New Reno · Preliminary bouts',{surface:'ash',cross:4,main:12,half:2,spur:'north'})
  b.block('tickets','boxing',-2,4)
  b.story('tickets-board','Tonight’s odds','Three to one the favorite keeps his teeth. Nobody’s taking bets on the fight.')
  b.sign('tickets','wrapped-chase-lights',-.35,9.06,127,.83)
  b.block('shop','surgeon',9,4,materials.trade)
  b.story('shop-chair','Barber’s chair','The headrest tilts all the way back. The mirror covers the alley door.')
  b.sign('shop','thin-chase-lights',12.81,9.04,136,.79)
  b.block('freight','parcels',-4,16)
  b.story('freight-goods','Tied bundles','Each box carries the same three black stamps. Nobody wants to be the second man to open one.')
  b.on('stalled','truck',6.58,12.71,{foot:[135,48],slope:-.25,...look('Abandoned truck','The truck’s on blocks. Its load of carnations is still fresh.')})
  b.on('spill','oil',5.96,12.98,flat)
  b.wall('bill',-4,10,'u',['posters'])
  b.on('gong','call-bell-standard',1.27,9.49,{...narrow,foot:[23,13]})
  b.operate('gong','Corner bell','A cord runs indoors. There’s money in seeing a man take a fall.',
    'The shutter lifts an inch. A dozen voices cheer. Somebody passes your ticket out under the door.',
    ['receipt',23,15,{scale:.63}])
  b.lamp('street',2.77,9.04,'drive-light')
  b.lamp('wall',8.93,10.17,'drive-light')
  return b.study(4.32,7.92)
}
