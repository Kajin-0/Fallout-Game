// Mapper authoring only. Estimate opportunities in support space. No map
// names, templates, reference windows or externally supplied point counts.
import {dirt} from './plan.mjs'
import {noise} from './soil.mjs'

export function habitat(p){
  const land={earth:0,front:0,verge:0,deep:0,bed:0,plants:0,play:0,beach:0}
  for(const c of p.cells.values()){
    const t=p.tiles.get(c.addr)
    if(c.type!=='play'||!t||t.excluded||['keep','clear','back'].includes(t.zone))continue
    const amount=t.zone==='sparse'?.25:1
    if(/^gar2/.test(t.a)){
      if(c.legal)land.plants++
      land.bed+=amount
    }
    if(!dirt(t.a))continue
    land.play+=amount
    if(!c.legal)continue
    land.earth+=amount
    if(c.features<=8)land.front+=amount
    if(c.roads<=5)land.verge+=amount
    if(c.edge>=5)land.deep+=amount
    if(c.wet<=12)land.beach+=amount
  }
  return land
}

// Use the same dry-ground process across all profiles. The underlying
// unit is an independent tuft, not one whole assembly per marked cell.
// A dry tuft pair per 16 x 16 exposed hexes. Verges capture extra seed,
// saline margins suppress it. Allow a few escapes from productive plots.
export const tufts=land=>Math.round(opportunities(land))
function opportunities(land){
  const {earth,verge,beach,plants,bed}=land
  return (earth+.6*verge-.95*beach)/128+Math.min(earth,Math.sqrt(plants*bed))/48
}

// Walk planted beds along the native V axis. Each address contributes up
// to four supports. Use a common axial phase across adjacent beds. Short
// gaps may resume a row but a fragment never bridges a path or a door.
export function rows(p,seed,roomy=false){
  const lanes=new Map()
  for(const c of p.cells.values()){
    if(!c.legal||!p.tiles.get(c.addr)?.a.startsWith('gar2'))continue
    const q=c.col-Math.floor(c.row/2)
    if(!lanes.has(q))lanes.set(q,[])
    lanes.get(q).push(c)
  }
  const groups=[]
  for(const [q,cells] of lanes){
    let group,previous,skip=0
    const score=noise(seed,q,0,89)+((q+seed)&1)*.85
    for(const c of cells.sort((a,b)=>a.row-b.row)){
      if(!group||group.cells.length===group.max||previous+1!==c.row){
        skip=0
        const max=(roomy?5:4)+Math.floor((roomy?3:4)*noise(seed,q,c.row,43))
        group={max,score:score+noise(seed,q,c.row,42)*(roomy?.7:.3),cells:[]}
        groups.push(group)
      }
      previous=c.row
      if(roomy){
        // Keep the native two-contact pitch with an occasional close
        // transplant or failed plant. Restart after a split in the bed.
        if(skip){skip--;continue}
        group.cells.push(c)
        const step=noise(seed,q,c.row,91)
        skip=step<.2?0:step<.88?1:2
      }else if(!group.cells.length||noise(seed,q,c.row,91)>.18)group.cells.push(c)
    }
  }
  // Prefer unbroken runs over repeating identical short ends on
  // several neighbouring lanes. Keep the ends as fallbacks.
  if(roomy)for(const g of groups)g.score+=.16*Math.max(0,4-g.cells.length)
  return groups.filter(g=>g.cells.length>=2).sort((a,b)=>a.score-b.score)
}

// An unbroken dry reach can carry a compact, wind-aligned patch.
// Fold the long line back on the lee side. Retain the original art,
// contacts and allowed axes, leaving all placement vetoes to the caller.
export function fold(objects,axes,roll){
  const turn=axes[roll(axes.length)],width=Math.ceil(objects.length/2)
  const stagger=roll(2)
  for(const [i,o] of objects.entries()){
    let r=i>=width?1:0,q=i%width-Math.floor(width/2)-r*stagger
    for(let j=0;j<turn;j++)[q,r]=[-r,q+r]
    o.x=84+84*q+42*r
    o.y=-5+32*r
  }
}

// Find gaps in a stand, favouring the low-mass side of a trail where
// there is room on both sides. Grow through the connected play surface.
// This is a reservation for this bake only. A painter can still change it.
export function glades(p,land,seed){
  const free=new Set(),centres=[]
  const count=Math.round(land.earth/900)
  if(!count)return free
  function ground(c){
    const t=c&&p.tiles.get(c.addr)
    return c?.type==='play'&&t&&dirt(t.a)&&!t.excluded&&
      (t.zone==='auto'||t.zone==='sparse')
  }
  for(const c of p.cells.values()){
    if(c.edge<4||c.features<6||!ground(c))continue
    const cover=p.tiles.get(c.addr).mass
    const score=cover+.12*Math.min(3,c.route/4)+
      .15*Math.max(0,6-c.edge)+noise(seed,c.col,c.row,302)*.4
    centres.push({c,score})
  }
  centres.sort((a,b)=>a.score-b.score)
  let placed=0
  const separated=new Set()
  for(const {c} of centres){
    if(separated.has(c.k))continue
    const turn=noise(seed,c.col,c.row,303)*Math.PI
    const cos=Math.cos(turn),sin=Math.sin(turn)
    const radius=4+noise(seed,c.col,c.row,304)
    const queue=[c],visited=new Set([c.k])
    for(const to of queue){
      const dx=(to.x-c.x)/84,dy=(to.y-c.y)*Math.sqrt(.75)/32
      if(dx*dx+dy*dy>18*18)continue
      separated.add(to.k)
      const d=Math.hypot((dx*cos+dy*sin)*.83,(dy*cos-dx*sin)*1.16)
      if(d<radius+noise(seed,to.col,to.row,305)-.5)free.add(to.k)
      for(const k of to.adj){
        if(visited.has(k))continue
        visited.add(k)
        const next=p.cells.get(k)
        if(ground(next))queue.push(next)
      }
    }
    if(++placed===count)break
  }
  return free
}

// Exposure model for incomplete survey drafts. Estimate the wind fetch on
// bare earth and the amount of sheltered, fragmented verge in developed
// ground. Never use target counts, map identity or removed scenery.
export function exposure(land){
  const {earth,front,play,verge,beach,bed,deep}=land
  const free=Math.max(1,earth)
  const margin=front/free
  const fetch=Math.min(1,2*deep/free)*Math.max(0,1-(front+verge+beach+bed)/free)
  const broken=margin*Math.max(0,1-earth/Math.max(1,play))
  // A stand needs twice the exposed area in a wind-scoured interior.
  // Buildings concentrate volunteers onto unsealed remnants. Count those
  // opportunities against the whole frontage but cap by free supports.
  const reserve=Math.min(earth/24,broken*play/64)
  const count=Math.round(opportunities(land)-earth*fetch/256+reserve)
  return {margin,fetch,broken,count:Math.max(0,count)}
}
