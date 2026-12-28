// Build roof silhouettes and signs from the same registered pieces as
// the workshops. A chimney travels with the room on a group move, cuts
// away with its roof and does not leave an invisible obstacle below it.
import {lots} from './yards.mjs'
import {flat,light,mount,roof,low,repeat} from '../author.mjs'
import {project} from '../../world.mjs'

const fittings={
  gardens:[['end','ceramic-chimney',3,1],['over','clad-extractor',1,2,.74],['corner','roof-drum',1,2,.52]],
  shops:[['counter','duct',2,1],['serve','vent-pipe-return',1,2,.62],['tailor','roof-drum',1,1,.55]],
  diversion:[['water','roof-drum',1,1,.75],['hands','ceramic-chimney',1,3]],
  lab:[['staff','clad-extractor',1,2,.83],['control','duct',3,1]],
  assignments:[['office','roof-drum',1,1,.57],['night','vent-stack',2,1,.78]],
  fork:[['respite','ceramic-chimney',2,2],['shirts','bent-mast',1,2,.71],['couple','vent-stack',2,1,.77]],
  minutes:[['office','vent-pipe-return',3,1,.63],['union','roof-drum',2,2,.63],['books','ceramic-chimney',1,3]],
  heaps:[['copper','clad-extractor',1,1],['copper','vent-pipe-return',2,1,.88],['bales','duct',1,1]],
  apron:[['stores','bent-mast',1,2,.8],['drum','roof-drum',1,3,.83],['drum','vent-stack',3,3,.7],['drum','vent-stack',4,3,.7]],
  dressings:[['dent','vent-stack',2,1],['clean','roof-drum',1,1,.65],['porter','ceramic-chimney',1,2]],
  gallery:[['bus','duct',1,1],['bus','duct',2,1]],
  porches:[['corner','ceramic-chimney',1,1],['store','vent-stack',1,2,.74],['inn','ceramic-chimney',3,2]],
  pens:[['sheds','duct',3,1,.72],['range','ceramic-chimney',1,2]],
  brush:[['oven','ceramic-chimney',1,2],['oven','ceramic-chimney',2,2],['old','vent-stack',2,3,.64]],
  soak:[['butcher','vent-stack',2,1],['stitch','vent-pipe-return',2,1,.76],['tanner','ceramic-chimney',1,1]],
  ghost:[['cot','ceramic-chimney',2,2,.96]],
  downtown:[['agents','vent-pipe-return',1,1,.78],['doc','roof-drum',1,1,.6],['bank','vent-stack',2,1,.83]],
  tables:[['front','vent-stack',1,2],['front','duct',4,1],['side','roof-drum',1,1,.56],['laundry','vent-stack',2,1]],
  arcade:[['weight','vent-stack',2,1,.79],['dent','ceramic-chimney',1,2],['boots','duct',1,3]],
  sheriff:[['desk','vent-stack',1,1],['matron','ceramic-chimney',2,2]],
  heights:[['low','ceramic-chimney',2,1],['garden','vent-stack',2,2,.76],['high','clad-extractor',4,1,.68]],
  offices:[['east','duct',1,1],['west','vent-stack',1,1],['mess','ceramic-chimney',2,1]],
  headframe:[['men','vent-stack',2,1,.78],['weigh','duct',1,2],['stamp','twin-fuel-silos',2,1,.85]]
}

// The front corner matters. A suspended fixture on a far face draws
// through the building. Fit to real exposed sides and use their depth.
const fronts={
  gardens:[['over','backlit-window',3],['corner','cabin-shutter',1]],
  fork:[['couple','cabin-shutter',3],['shirts','backlit-window',3]],
  minutes:[['union','backlit-window',5],['books','cabin-shutter',1]],
  dressings:[['dent','clinic-sign',1.3,1],['porter','backlit-window',3.25]],
  heaps:[['tally','cabin-shutter',1]],
  porches:[['corner','cabin-shutter',3],['inn','inn',1.3],['store','backlit-window',4]],
  brush:[['meeting','fair-flags-u',3.6,.92,158],['oven','cabin-shutter',4.72]],
  ghost:[['seed','barn-door-panel',1.1,.6,33]],
  downtown:[['doc','clinic-sign',1.1,.86],['guest','backlit-window',4.7]],
  tables:[['sleep','hotel-panel',1.2,1],['side','backlit-window',4.8],['front','thin-chase-lights',1.15,.65,160]],
  arcade:[['grain','fair-flags-u',3.75,.71,160]],
  heights:[['high','backlit-window',4.68],['garden','cabin-shutter',1]],
  headframe:[['men','backlit-window',1.1]]
}
export function finishBlock(b){
  const {id}=b.m
  lots(b)
  const tile=(home,u,v)=>{
    const p=b.sites.get(home+'-lid-'+u+'-'+v)
    if(!p)throw Error('Check roof '+id+'/'+home+' '+u+','+v)
    return p
  }
  const owner=p=>({group:p.group,bundle:p.bundle})
  for(const [house,proto,u,v,size=1] of fittings[id]||[]){
    const p=tile(house,u,v)
    b.put('flue-'+house+'-'+u+'-'+v,proto,p.x+80,p.y+12,{...owner(p),...roof({scale:size})})
  }
  for(const [house,proto,u,size=.81,z=86] of fronts[id]||[]){
    const p=tile(house,0,0)
    let d=1
    while(b.sites.has(house+'-lid-0-'+d))d++
    b.put('face-'+house,proto,p.x+u*96+d*64+4,p.y-u*24+d*48+6,
      {...owner(p),...mount(z,40),scale:size,...(proto==='backlit-window'?light(.38,112):{})})
  }
}

// The old treatment room has rooftop filtration on its rear edge.
// Its cutaway and every original walkable address stay intact.
export function overHarp(m){
  for(let i=0;i<2;i++){
    const p=project(m,8.55+2.3*i,5.84)
    m.objects.push({id:'care-filter-'+i,proto:i?'clad-extractor':'vent-pipe-return',
      x:Math.round(p.x),y:Math.round(p.y),group:'care',...roof({scale:i?1.26:1.31})})
  }
}

export function junction(b){
  b.wall('coop',-5.55,20.4,'u',repeat('round-rail',4))
  b.wall('barn',-5.55,17.4,'v',repeat('twin-rail',3))
  b.on('stubs','split-wood',-4.38,19.74,low)
  b.on('hand','petrified-stump',-2.83,19.61,flat)
  b.on('swing','worn-chair',-1.82,19.73,low)
  b.on('steam','turn-rust',13.6,7.42,low)
  b.on('old-stack','burnt-frame',13.65,15.73)
  b.on('bucket','black-pot',13.5,16.87,flat)
  b.on('smile','stool',6.32,8.12,low)
  b.on('bench','hall-bench',-1.38,9.76,low)
  b.on('tin','black-pot',-2.44,9.65,flat)
  b.on('teeth','case',-2.48,9.76,{...flat,scale:.53})
  b.story('bench','Porch seat','The seat planks are carved with the names of off-shift workers who claimed their favorite spots, though the oldest name has weathered clear through the wood.')
  b.story('tin','Keepsakes','A dented steel cup holds a dried ghoul thumb, a brass ring, and a sliver of soap. Someone still hasn’t taken the price tag off the ring.')
}
