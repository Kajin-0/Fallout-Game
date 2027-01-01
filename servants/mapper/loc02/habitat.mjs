// Reuse ENV01's source recovery, surface permissions, physical contacts,
// projected sight checks and all-or-none scenery transaction.
import {plan} from '../environment/plan.mjs'
import {smooth} from '../environment/soil.mjs'
import {populate,bake} from '../environment/compose.mjs'
import {clamp} from './geography.mjs'
const zones={
  seeds:['dry','seed-pair grass-tongue'],
  bank:['wet','thorn-wedge grass-islets cactus-toe'],
  dry:['dry','tumble seed-pair'],
  wind:['dry','wind-row tumble'],
  gravel:['toe','pebble-fan fines thorn-wedge'],
  ridge:['ridge','outcrop split-ledge stone-halo'],
  ledge:['ridge','split-ledge stone-verge'],
  scree:['ridge','talus-tail scree-run fines'],
  split:['ridge','outcrop stone-verge cactus-toe'],
  vein:['ore','split-ledge talus-tail'],
  canopy:['grove','forest-gap forest-gap snag-line nurse-rock'],
  wood:['grove','forest-gap brush-island snag-line'],
  snags:['grove','snag-line thorn-wedge'],
  riparian:['wet','forest-gap snag-line'],
  crop:['field','spine-row crop-step'],
  pasture:['wet','grass-islets thorn-wedge grass-tongue'],
  garden:['field','crop-step'],
  fallow:['field','spine-row'],
  windbreak:['field','crop-step spine-row'],
  wash:['load','drum-stack tyre-patch stone-verge'],
  drums:['load','drum-stack barrel-strip'],
  cargo:['load','crate-apron barrel-strip'],
  tyres:['load','tyre-patch rust-pocket'],
  park:['lawn','green-break'],
  shops:['load','crate-apron cull-pile'],
  market:['load','standpipe crate-apron'],
  alley:['load','barrel-strip cull-pile'],
  steel:['load','rust-pocket spoil'],
  boxes:['load','cull-pile tyre-patch'],
  masonry:['ridge','spoil stone-halo'],
  junk:['load','scrap-drift rust-pocket'],
  leak:['spill','drum-stack barrel-strip'],
  tailings:['spill','spoil barrel-strip'],
  sumps:['spill','rust-pocket drum-stack'],
  drain:['spill','scrap-drift tyre-patch']
}
const undergrowth={
  grove:'grass-islets thorn-wedge grass-tongue',load:'seed-pair thorn-wedge',
  field:'grass-islets brush-island',ridge:'fines tumble grass-islets',
  ore:'scree-run thorn-wedge',spill:'brush-island stone-verge',wet:'grass-islets cactus-toe'
}
function affinity(g,tag){
  switch(tag){
    case 'field':return g.substrate==='furrow'?1:0
    case 'lawn':return g.substrate==='green'?1:0
    case 'grove':return (.16+g.loam)*(1-g.exposure*.63)
    case 'ridge':return g.rock**2+.3*g.slope
    case 'ore':return g.vein*g.rock
    case 'toe':return .85*g.rock+.15*g.drainage
    case 'wet':return g.drainage**1.5
    case 'dry':return g.exposure*(1-g.drainage)
    case 'spill':return g.taint**2
    case 'load':return g.nearPad?1:.005
    default:return .1+g.loam
  }
}
export function scatter(map,reg,make,profile,nodes,rng,options={},dressing=0){
  const {cover,rate}=profile
  const stats={passes:[],veto:{},groups:0,parts:0,printed:{}}
  if(!rate)return stats
  const seed=rng.get('decoration',dressing)
  const [tag,choices]=zones[cover]
  const detail=cover==='windbreak'?'forest-gap snag-line':cover==='fallow'?'grass-islets wind-row':
    undergrowth[tag]||'seed-pair grass-tongue'
  const main=tag==='field'||tag==='lawn'?.75:tag==='load'||tag==='spill'?.58:.70
  const passes=[[tag,main*rate,choices],['growth',(1-main)*rate,detail]]
  const p=plan(map,reg,options)
  for(const t of p.tiles.values()){
    const g=nodes.get(t.k)
    if(!g)continue
    const {u,v}=g
    g.mass=.70*smooth(seed,u,v,5,22)+.30*smooth(seed,u,v,9,11)
    g.nearPad=[[2,0],[-2,0],[0,2],[0,-2],[3,0],[0,3],[-3,0],[0,-3]]
      .some(([i,j])=>nodes.get([u+i,v+j].join())?.old)
  }
  const brush={
    limit:(type,rate,area)=>Math.round(rate*area/100),
    weight(t,type){
      const g=nodes.get(t.k)
      if(!g||g.edge<1||g.keep||g.exclude||g.contaminated)return 0
      const bed=type==='field'||type==='lawn'
      const forest=['grove','ridge','ore','wet'].includes(type)
      if(!bed&&!['earth','slab'].includes(g.substrate))return 0
      if(!bed&&g.mass<(forest?.41:.32))return 0
      return affinity(g,type)*clamp(g.edge/5)*(bed?.35+g.mass:(.03+g.mass)**3)
    }
  }
  const items=populate(map,reg,p,make,{passes},seed,stats,brush)
  // Identities depend on the stable plot and design, never traversal order.
  for(const item of items)item.id='ground-'+item.t.u+'-'+item.t.v+'-'+item.stamp.environment.id
  const applied=bake(map,reg,p,items,options,stats)
  stats.groups=applied.length
  for(const row of applied){
    stats.parts+=row.objects.length
    stats.printed[row.design]=(stats.printed[row.design]||0)+1
  }
  return stats
}
