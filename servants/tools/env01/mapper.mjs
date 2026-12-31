// Capture the actual authoring and ordinary fallback paths, never a bound site.
// Return analysis fields only. No actor, text, script or inventory export.
import {compilePlay,prototypes,hexAt,address} from '../../mapper/world.mjs'
import {wilderness} from '../../mapper/frontier/deck.mjs'
import {crossings} from '../../mapper/frontier/crossings.mjs'
import {weathering} from '../../mapper/frontier/weathering.mjs'
import {ways} from '../../mapper/frontier/charter/ways.mjs'
import {families,terrainFor} from '../../mapper/frontier/range.mjs'

export function examples(reg){
  if(!reg.has('tied-track')) throw Error('Expanded catalog required')
  const root={maps:[],tokens:{},dialogues:{}}, all=[]
  for(const build of [wilderness,crossings,weathering,ways]){
    const start=root.maps.length
    build(root,reg)
    for(const m of root.maps.slice(start)){
      const def=root.encounters.find(d=>d.map===m.id)
      all.push([m,def,build.name])
    }
  }
  for(const family of families)for(const d of family.variants){
    all.push([terrainFor(d.map,reg),d,'range fallback'])
  }
  return all
}
export function measure(reg,[m,d,stream]){
  const s=compilePlay(m,reg)
  const occupied=new Set(s.allCells.concat(s.denied).map(p=>address(m,p)))
  const tiles=Object.entries(m.terrain).filter(([k])=>occupied.has(k))
  const pins=s.entries.map(({o,anchor,solid,rect})=>{
    const h=hexAt(m,anchor)
    return {key:o.id,art:o.proto,x:o.x,y:o.y,col:h.col,row:h.row,solid,
      verge:!!o.verge,w:rect.w,h:rect.h}
  })
  return {id:d.id,land:d.land,seed:d.seed,stream,tiles,pins,connected:s.cells.length,
    denied:s.denied.length,islands:s.islands.length,area:s.allCells.length+s.denied.length}
}
if(typeof process!=='undefined'){
  const fs=await import('node:fs')
  const reg=prototypes(JSON.parse(fs.readFileSync(process.argv[2])))
  console.log(JSON.stringify(examples(reg).map(row=>measure(reg,row))))
}
