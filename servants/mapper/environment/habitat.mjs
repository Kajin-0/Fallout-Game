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
export function tufts(land){
  const {earth,verge,beach,plants,bed}=land
  return Math.round((earth+.6*verge-.95*beach)/128+Math.min(earth,Math.sqrt(plants*bed))/48)
}

// Walk planted beds along the native V axis. Each address contributes up
// to four supports. Use a common axial phase across adjacent beds. Short
// gaps may resume a row but a fragment never bridges a path or a door.
export function rows(p,seed){
  const lanes=new Map()
  for(const c of p.cells.values()){
    if(!c.legal||!p.tiles.get(c.addr)?.a.startsWith('gar2'))continue
    const q=c.col-Math.floor(c.row/2)
    if(!lanes.has(q))lanes.set(q,[])
    lanes.get(q).push(c)
  }
  const groups=[]
  for(const [q,cells] of lanes){
    let group,previous
    const score=noise(seed,q,0,89)+((q+seed)&1)*.85
    for(const c of cells.sort((a,b)=>a.row-b.row)){
      if(!group||group.cells.length===group.max||previous+1!==c.row){
        group={max:4+Math.floor(4*noise(seed,q,c.row,43)),score:score+noise(seed,q,c.row,42)*.3,cells:[]}
        groups.push(group)
      }
      previous=c.row
      if(!group.cells.length||noise(seed,q,c.row,91)>.18)group.cells.push(c)
    }
  }
  return groups.filter(g=>g.cells.length>=2).sort((a,b)=>a.score-b.score)
}
