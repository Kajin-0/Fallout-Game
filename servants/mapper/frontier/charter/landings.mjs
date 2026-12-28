// F05's four isolated view studies become real streets. The actual Broken
// Hills road still ends by the old cart. Splitting a load is a later choice.
import {page} from '../../project.mjs'
import {street,west} from '../districts/street.mjs'
import * as study from '../districts/studies.mjs'
import {light,flat,low,narrow,look,repeat} from '../author.mjs'
import {heavy} from '../settlement.mjs'

export const posts={den:'den',klamath:'klamath',hills:'bh-gate',reno:'reno',
  depot:'sentry',navarro:'gas-stop',vault:'snow-road'}

function station(root,reg){
  const b=street(root,reg,'navarro','gas-stop','Navarro · Last Gas',{surface:'ash',cross:1,spur:'south',via:'east'})
  b.block('station','grease',-4,4)
  b.story('station-box','Service book','The last stamp is for two gallons of regular—a single fill-up job that took most of a year.')
  b.block('sleep','bolt',10,6)
  b.story('sleep-bed','Wet covers','Everything on the mattress is soaked clean through, yet no rain came in through the roof.')
  b.wall('screen',-4,14,'u',['scrap','shutter','scrap'])
  b.wall('wind',10,15,'v',['boards-end','boards-end'])
  b.lay([
    ['pump','reciprocating-pump',4.86,9.08,{...heavy,foot:[94,40],
      ...look('Fuel transfer pump','The fuel hose snakes under the road away from the sea, its handle tied down with an old belt.')}],
    ['sump','long-drain',5,9.7,flat],['spilled','oil',4,9.23,flat],
    ['cap','square-hatch',8.88,15.51,{...flat,...look('Service drop','A pink salt-tide mark rings the underside of the lid.')}],
    ['cab','cabriolet',10.3,14.1,{foot:[134,49]}],['dead','torn-tree',1.37,4.65],
    ['last','tyre',9.21,14.75,low]
  ])
  b.operate('sump','Road drain','The nearest grate slat has been hammered straight, and a faint tapping echoes from deeper down.',
    'A plug of roots pulls away in your hand, revealing a dry ladder rung just above the floodwater.',
    ['stones',29,9])
  b.lamp('lit',-.42,9.49,'drive-light')
  b.finish(13,12.5)
}
function army(root,reg){
  const b=street(root,reg,'depot','sentry','Sierra Army Depot · Range stakes',{surface:'apron',main:11,cross:4,spur:'south',avenue:1})
  b.block('meter','inverter',-4,4)
  b.story('meter-pilot','Load meter','The needle kicks three equal times, then pauses while the range lamps draw power.')
  b.block('bunker','guard',11,5)
  b.story('bunker-desk','Entrants’ ledger','The clerk left the booth mid-shift to argue with the sentry, leaving his pencil behind.')
  b.wall('blast',1,5,'u',['rivets','plating',2.5,'stonework','rivets'])
  b.wall('slats',-4,14.5,'u',repeat('safety-u',2))
  b.wall('barrier',10,14.5,'u',['safety-u','safety-u'])
  b.lay([
    ['crater','mine-rubble-fan',6.3,11.1,{...low,foot:[81,28]}],
    ['flank','rock',7.42,11.6,{...heavy,foot:[54,32]}],
    ['teeth','rock',1.1,11.77,{foot:[46,25]}],
    ['drain','iron-grate',.12,9.42,{...flat,...look('Storm channel','A steel ladder rung drops below the grate—the perimeter turrets can’t aim down into this ditch.')}],
    ['beam','gauge-post',3.14,14.65,{...narrow,foot:[26,13]}],
    ['left','blue-light',1.31,5.46,{...narrow,...light(.55)}],
    ['right','blue-light',9.01,5.28,{...narrow,...light(.55)}],
    ['wire','thin-chase-lights',9.88,14.4,{...flat,scale:.62}]
  ])
  b.operate('beam','Clearance test','A bullet-punched pop-up silhouette sits folded in half on a heavy spring.',
    'It snaps upright, swinging two searchlights across the apron while a third beam locks onto the silhouette.',
    ['yellow-board',24,1,{scale:.8}])
  b.finish(5,17)
}
function drift(root,reg){
  const b=street(root,reg,'vault','snow-road','Snow line · Chain stop',{surface:'ore',main:12,cross:6,via:'west',spur:'north',half:2})
  b.block('watch','spring',8,4)
  b.wall('ledge',-5,3,'u',repeat('boards',3))
  b.wall('fence',12,14,'u',['safety-u','safety-u'])
  b.paint((u,v)=>v<4||u< -3&&v>15||u>10&&v>15?'pitted-marl':undefined)
  b.lay([
    ['snow','truck',1.58,11.98,{...heavy,foot:[140,50],slope:-.25,...look('Thrown chain','A heavy tire chain lies coiled in the gravel—wide enough to fit a much bigger wheel.')}],
    ['cut','steel-locker-reverse',4.61,9.24,{foot:[49,20]}],
    ['trees','torn-tree',8.3,14.9],['tarn','tree',11,18],['rock','rock',9.1,13.76],
    ['drain','long-drain',-1.25,17.51,flat],['ash','camp-coals',-.7,16.55,{...flat,...light(.38)}],
    ['slip','bedroll',-1.94,16.34,flat],['berm','rock',3.01,5.26],['beam','split-wood',4.3,5.45,low]
  ])
  b.operate('cut','Tire chains','The metal locker rattles in the wind, with a length of old chain trailing out the back and up the grade.',
    'A distant warning chime rings up the slope as something heavy drops a sheet of metal.',
    ['rim',37,11])
  b.finish(-3,11.79)
}

export function landings(root,reg,connect){
  for(const [site,id] of Object.entries(posts)){
    const stop=root.routes.sites[site]
    stop.map=id
    if(site==='depot'||site==='navarro'){stop.find=true;stop.radius=17}
    if(study[site]){
      const m=study[site](reg).maps[0]
      m.site=site
      root.maps.push(m)
    }
  }
  // Do not place the shed on the public chart. A traveler can walk across
  // that piece of highway as often as they like without locating the door.
  // Two pencilled routes previously had no landing and crossed lakes.
  // Keep the cost of each ticket and take the bankside alignments.
  const link=(a,b)=>root.routes.links.find(e=>e.a===a&&e.b===b)
  link('den','redding').via=[[204,164],[196,276]]
  link('reno','vault').via=[[388,468],[348,476]]
  station(root,reg)
  army(root,reg)
  drift(root,reg)
  connect('bh-gate',[12.6,8,-.24],'hills',west,4,{out:'Counters · the old assay office',back:'Mine gate · road out'})
}
