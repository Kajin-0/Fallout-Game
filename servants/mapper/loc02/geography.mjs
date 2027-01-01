// Continuous fields in the common U,V floor frame. A district or parcel
// requests a window, never a separately seeded copy of the noise function.
import {smooth,noise} from '../environment/soil.mjs'
import {profiles,insist} from '../location-brief.mjs'
export const clamp=x=>Math.max(0,Math.min(1,x))
const ramp=(x,width)=>clamp(1-Math.abs(x)/width)
const radius=(x,y,r)=>ramp(Math.hypot(x,y),r)
const stripe=(x,period)=>Math.abs(x-Math.round(x/period)*period)
const {min,max,abs,sin,cos,hypot}=Math

// Relief, retained infrastructure, resource, soil cut, vegetation/scree
// and targeted contacts per 100 core hexes. Values are design hypotheses
// within the measured ranges. No source tile arrangements are inputs.
const rules={
  wind_flat:['plain','none','scrub',.77,'seeds',.48],
  dry_wash:['wash','none','water',.64,'bank',.72],
  salt_pan:['bowl','none','salt',.74,'dry',.40],
  dune_ribs:['dunes','none','sand',.61,'wind',.94],
  alluvial_fan:['fan','none','gravel',.53,'gravel',1.42],
  rocky_valley:['valley','none','ore',.46,'ridge',4.2],
  high_saddle:['saddle','none','stone',.53,'ledge',1.55],
  scree_bench:['bench','none','gravel',.37,'scree',5.2],
  split_mesa:['mesa','none','stone',.51,'split',2.5],
  ore_spurs:['spurs','none','ore',.44,'vein',3.8],
  spring_grove:['spring','none','water',.53,'canopy',9.6],
  wood_margin:['edge','none','timber',.56,'wood',4.3],
  deadfall:['burn','none','timber',.38,'snags',7.4],
  green_ribbon:['meander','none','water',.59,'riparian',6.2],
  terraces:['bench','terrace','water',.51,'crop',5.3],
  grazing:['plain','pasture','loam',.45,'pasture',6.4],
  kitchen_garden:['spring','gardens','loam',.60,'garden',3.1],
  fallow:['wash','fallow','loam',.56,'fallow',3.9],
  windbreaks:['dunes','strips','timber',.53,'windbreak',4.9],
  ore_wash:['fan','apron','ore',.52,'wash',1.5],
  tank_beds:['bench','slabs','fuel',.61,'drums',1.3],
  freight_siding:['edge','siding','salvage',.68,'cargo',1.1],
  breaker:['bowl','breaker','salvage',.43,'tyres',1.8],
  civic_walk:['plain','green','water',.72,'park',1.4],
  row_lots:['bench','rows','salvage',.66,'shops',.86],
  market_ground:['saddle','plaza','water',.74,'market',1.05],
  service_alley:['valley','alley','fuel',.68,'alley',1.2],
  blasted_row:['crater','blast','salvage',.54,'steel',1.62],
  stripped_pad:['edge','ruins','salvage',.64,'boxes',1.22],
  rubble_fan:['fan','fall','stone',.49,'masonry',1.81],
  sunken_precinct:['bowl','sunken','salvage',.58,'junk',1.47],
  leak:['spring','spill','fuel',.72,'leak',1.42],
  tailings:['spurs','ponds','ore',.54,'tailings',1.87],
  sumps:['crater','sumps','salvage',.68,'sumps',1.04],
  drain:['wash','drain','water',.61,'drain',1.31],
  cave_floor:['meander','cavern','water',.52,'bare',0],
  ore_floor:['spurs','veins','ore',.5,'bare',0],
  tunnel_floor:['valley','conduit','water',.46,'bare',0],
  bunker_floor:['bench','steel','fuel',.58,'bare',0],
  vault_floor:['plain','vault','water',.5,'bare',0]
}
export function rule(id){
  const p=profiles.find(v=>v.id===id)
  insist(p&&Object.hasOwn(rules,id),'No verified terrain rule.')
  const [shape,pad,resource,cut,cover,rate]=rules[id]
  return {...p,shape,pad,resource,cut,cover,rate}
}

export function geology(id,rng){
  const profile=rule(id),{shape,resource}=profile
  const land=rng.get('geology'),erosion=rng.get('drainage'),fault=rng.get('faults')
  const phase=6.28*noise(land,0,0),bend=noise(erosion,1,2)*4+1
  const tilt=.32*(noise(land,3,0)-.5)
  const cx=50+noise(land,0,1)*7-3.5,cy=50+noise(land,1,0)*7-3.5
  const flip=noise(land,1,1)>.5?1:-1
  function sample(u,v){
    const x=(u-cx)*flip,y=v-cy-tilt*x
    const rough=smooth(fault,u,v,3.65,17)
    const basin=smooth(land,u,v,10,4)
    const bed=smooth(erosion,u,v,5.5,12)
    const length=hypot(x,y)
    const stream=y+sin(x/6+phase)*bend+2.8*(bed-.5)
    const side=x-sin(y/6-phase)*5
    const foot=abs(stream)
    const flume=abs(side)
    let height=.28+.36*basin,reach=foot
    switch(shape){
      case 'plain':height=.27+.13*basin+.004*x;break
      case 'wash':height=.46+.23*basin-.43*ramp(stream,4);break
      case 'bowl':height=.13+.56*clamp((length-6)/9)+.14*basin;reach=abs(length-7);break
      case 'dunes':{
        const d=stripe(y+.1*x+1.6*sin(x/8+phase),8)
        height=.19+.45*d/4+.18*basin;reach=d;break
      }
      case 'fan':{
        const spread=clamp((x+14)/28)
        reach=min(foot,abs(foot-9*spread))
        height=.55-.39*spread+.25*basin-.18*ramp(reach,2.6);break
      }
      case 'valley':height=.15+.58*clamp((foot-2)/8)+.27*basin;break
      case 'saddle':height=.18+.60*ramp(side,9)*(1-.80*ramp(stream,6))+.21*basin;break
      case 'bench':height=.15+Math.round(clamp(.47+stream/31)*3)*.19+.12*basin;break
      case 'mesa':height=.21+.51*clamp((min(foot,flume)-2)*.67)+.18*basin;reach=min(foot,flume);break
      case 'spurs':height=.15+.25*basin+.54*ramp(stripe(x+.6*stream,13),5.4)*clamp((foot+1)/9);break
      case 'spring':height=.36+.36*basin-.36*radius(side,stream,9);reach=hypot(side,stream)*.6;break
      case 'edge':height=.18+.4*clamp(.45+side/26)+.21*basin;break
      case 'burn':height=.20+.34*rough+.22*basin;reach=abs(side+.37*y);break
      case 'meander':height=.23+.4*basin-.16*ramp(stream+sin(x/3)*2,4);reach=abs(stream+sin(x/3)*2);break
      case 'crater':height=.5+.17*basin+.27*ramp(length-7,3)-.43*radius(x,y,7);reach=abs(length-4);break
      default:insist(false,'Unknown landform.')
    }
    const elevation=clamp(height+.075*(rough-.5))
    const drainage=clamp(.66*ramp(reach,5)+.22*(1-elevation)+.19*bed)
    const rock=clamp(.71*elevation+.51*rough+.19*basin-.23)
    const vein=ramp(stripe(x-.32*y+rough*4,16),3.6)
    const exposure=clamp(.6*elevation+.38*(1-bed)+.28*(1-drainage))
    const loam=clamp(.4*drainage+.5*bed+.35*(1-rock))
    const potential=({scrub:loam,salt:1-elevation,sand:exposure,water:drainage,
      gravel:rock*.47+drainage*.53,stone:rock,ore:rock*.62+vein*.38,timber:loam*.54+basin*.46,
      loam,salvage:1-abs(basin-.34)-.25*rough,fuel:1-drainage-.32*rock})[resource]
    return {elevation,drainage,rock,vein,loam,exposure,potential:clamp(potential)}
  }
  return {profile,sample}
}
export const axes=[[1,0],[0,1],[-1,0],[0,-1]]
export const gap=(a,b)=>Math.hypot(a.u-b.u,a.v-b.v)
export function field(geo,bounds,margin=0){
  const nodes=new Map(),[l,t,r,b]=bounds
  for(let u=l-margin;u<=r+margin;u++)for(let v=t-margin;v<=b+margin;v++){
    const k=u+','+v,edge=Math.min(u-l,r-u,v-t,b-v)
    const h=geo.sample(u,v)
    // Sample the real neighbor across a parcel line, never pad the cut.
    const slope=Math.max(...axes.map(([i,j])=>Math.abs(h.elevation-geo.sample(u+i,v+j).elevation)))
    nodes.set(k,{u,v,k,edge,...h,slope,substrate:'earth'})
  }
  return nodes
}
