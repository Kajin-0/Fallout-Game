// Room contents are ordinary, individually editable pieces after placement.
// Keep heavy furniture against the far wall and leave a clear path from each
// permitted front entry. No starter goods, scripted residents or free loot.
import * as W from './world.mjs'
import {ensure} from './project.mjs'
import {part,room} from './construction.mjs'

const flat={solid:false,sight:false}
const low={sight:false}
const empty={container:true}
export const furnishings={
  quarters:['Night quarters',4,4,[
    ['striped-cot',.94,.92,low],['trunk',.82,2.29,empty],['kitchen',2.91,.62],['stool',3.15,2,low]]],
  meal:['Stove and scullery',5,4,[
    ['pot-stove',.76,.82,low],['ceramic-sinks',2.45,.73,low],['prep-table',3.67,1.95,low],
    ['ash-chair',3.25,2.7,low],['sacks',.7,2.24]]],
  wash:['Wash house',4,4,[
    ['bathtub',1.12,1.29,low],['basin',3.1,.96,low],['blanket',3,2.9,flat]]],
  market:['Weigh house',5,4,[
    ['racks',1.32,.72],['receipt',1.35,2.16,low],['trunk',4.2,.75,empty],['sacks',4.14,2.1]]],
  service:['Pressure room',5,4,[
    ['standpipe',.88,.81,low],['feed-bank',2.12,.87,low],['toolchest',4.25,.73,empty],
    ['spill',2.12,1.59,flat],['worktop',4.13,2.43]]],
  treatment:['Dressing station',4,4,[
    ['campbed',.92,.98],['steri-bin',2.91,.7,low],['green-locker',3.06,2.19,empty]]]
}
export function fit(which,width,depth,side){
  if(!which)return []
  const [name,u,v,items]=furnishings[which]
  ensure(width>=u&&depth>=v,name+' needs at least '+u+' × '+v+' tiles.')
  ensure(side==='front'||side==='none','Use the front entry with these furnishings. Insert other openings after placement.')
  return structuredClone(items)
}
export function extended(reg){
  const built=[]
  const sets=[
    ['quarters','boards','turned-plank','shingles'],
    ['meal','cast','pink-marble','corrugation'],
    ['wash','boards','rough-tiles','rib'],
    ['market','shop','red-tiles','zinc'],
    ['service','forged','steel-line','metal-roof'],
    ['treatment','tin','tiled','crimson']
  ]
  if(!reg.has('striped-cot'))return []
  for(const [k,style,floor,roof] of sets){
    const [name,width,depth,items]=furnishings[k]
    const set=room(reg,{id:'fit-'+k,name,width,depth,items,style,floor,roof})
    if(set.objects.every(o=>reg.has(o.proto))&&reg.has(floor))built.push(set)
  }
  function group(id,name,list){
    if(list.every(([proto])=>reg.has(proto))){
      built.push({id,name,objects:list.map(([p,u,v,more],i)=>part('tool-'+i,p,u,v,more))})
    }
  }
  group('intake','Standpipe and sluice',[['standpipe',0,0,low],['feed-pipe',1.12,.06,low],['feed-pipe',2.12,.06,low],
    ['turn-elbow',3.03,.04,low],['hose',.34,1.1,flat]])
  group('soup','Roadside kitchen',[['pot-stove',0,0,low],['sacks',1.03,.01],['prep-table',1.56,1.45,low],['stool',.32,1.37,low]])
  group('stockade','Cattle corner',[['wire-corral',0,0],['wire-corral',1.5,0],['split-corral',0,0],['split-corral',0,1],['team-ox',1.43,1.19]])
  // Private regional registrations. Earlier catalogs keep the original palette.
  if(reg.has('tied-track')){
    group('rail-joint','Through track · six sleepers',[['tied-track',0,0,flat],['tied-track',1,0,flat],['tied-track',2,0,flat]])
    group('rail-stop','End of track · signal and cargo',[
      ['switch-cut',0,0,flat],['tied-track',1,0,flat],['tied-track',2,0,flat],
      ['windlass-signal',.35,-1.23],['depot-crates',1.94,-1.28,low]])
    group('popcorn','Sweetcorn on the ear',[
      ['thin-sweetcorn',0,0,flat],['pink-silage-corn',.52,0,flat],['dried-corn',.91,.06,flat],
      ['pink-silage-corn',1.31,.03,flat],['thin-sweetcorn',1.65,0,flat]])
    group('carboy','Treatment skid',[
      ['green-treatment-pump',0,0],['twin-fuel-silos',1.42,0],['feed-pipe',2.75,.04,low],['hand-brake',.76,1.26,low]])
    group('guest-room','Bunk, desk and icebox',[
      ['narrow-bed-and-pillow',0,0,low],['old-icebox',1.9,-.63],['old-school-desk',2.06,.94,low],
      ['canteen-chair-face',1.29,.94,low],['army-strongbox',.1,1.61,empty]])
    group('open-market','Fruit, jars and a day’s takings',[
      ['farm-stand',0,0,low],['fruit-and-jars',1.56,-.77,low],['boxes-on-skid',2.51,-.39,low],
      ['empty-slatted-box',.04,1.04,{...empty,...low}]])
    built.push(room(reg,{id:'traveller',name:'Roadside surgery',style:'cast',floor:'warm-marble-cloud',roof:'nail-row',
      openings:[{side:'front',at:1,proto:'desert-clinic-gate',open:true}],
      items:[['adjustable-theatre-seat',1.1,1.29,low],['iron-examination-lamp',.76,.48],
        ['locker-with-steel-door',2.93,.76,empty],['round-corner-table',3.08,2.25,low],
        ['still-and-coil',3.08,2.25,{...flat,offset:[0,-53]}]]}))
    built.push(room(reg,{id:'toolroom',name:'Machine shop with hoist',width:5,style:'forged',floor:'plates',roof:'corrugated-overlap',
      openings:[{side:'front',at:1,proto:'yellow-hoist-gate',open:true}],
      items:[['worn-waste-hopper',.68,1.33],['colour-frequency-console',1.97,.68],['electric-switch-bank',3.75,.98],
        ['bundle-of-long-rails',4.09,2.73,low]]}))
  }
  return built
}
export const sections={
  paved:['Two lanes · old highway',['gravel-lip','road','median','road','edge'],['gravel-lip','road','stripe-v','road','gravel-lip']],
  stock:['Wheel ruts · freight',['tread','track','tread'],['tread','rut','tread']],
  yard:['Apron · hardstanding',['grit','cement','cement','cement','grit'],['grit','cement','cement','cement','grit']],
  gravel:['Footpath · dry gravel',['grit'],['grit']]
}
// Orthogonal bends follow the oblique lattice. No rotating the source or
// painting across floor bindings that a later move would silently restore.
export function gradeRoad(m,reg,points,spec){
  const shape=sections[spec.kind]
  ensure(shape,'Choose a road profile.')
  const held=new Set(m.objects.filter(o=>reg.get(o.proto)?.layer==='roof').map(o=>W.address(m,o)))
  const skip=new Set(),tiles=new Map(),steps=[]
  const asTile=p=>W.tileAt(m,p)
  const path=points.map(asTile)
  function stamp(u,v,axis,bend=false){
    const layers=shape[axis+1],r=Math.floor(layers.length/2)
    const row=axis?(a,b)=>[a,b]:(a,b)=>[b,a]
    for(let a=-r;a<=r;a++){
      for(let b=bend?-r:0;b<=(bend?r:0);b++){
        const [dx,dy]=row(a,b),key=[u+dx,v+dy].join(',')
        if(!Object.hasOwn(m.terrain,key))continue
        if(held.has(key)){skip.add(key);continue}
        const edge=r&&Math.abs(a)===r,center=a===0
        let material=bend?layers[1]||layers[0]:layers[a+r]
        if(edge&&!bend&&spec.shoulder)material=spec.shoulder
        if(center&&!bend&&spec.center)material=spec.center
        ensure(reg.get(material)?.layer==='terrain'&&!reg.get(material).legacyIssue,'Missing terrain '+material)
        tiles.set(key,material)
      }
    }
  }
  for(let i=1;i<path.length;i++){
    const from=path[i-1].slice(),to=path[i]
    if(!steps.length)steps.push([...from])
    const along=spec.first==='v'?1:spec.first==='u'?0:Math.abs(to[0]-from[0])>=Math.abs(to[1]-from[1])?0:1
    for(const axis of [along,1-along]){
      const d=Math.sign(to[axis]-from[axis])
      if(!d)continue
      stamp(...from,axis)
      while(from[axis]!==to[axis]){
        from[axis]+=d;stamp(...from,axis)
      }
      steps.push([...from])
    }
  }
  for(const point of steps.slice(1,-1))stamp(...point,0,true)
  return {tiles,skip,steps}
}
