// Pipe this private projection to street_compare.py. Do not publish its
// intermediate map, paths, placements or installation paths.
import {pathToFileURL} from 'node:url'
import {readFileSync} from 'node:fs'
import {context} from './inputs.mjs'
import {decode} from '../../mapper/project.mjs'
import {compilePlay} from '../../mapper/world.mjs'
import {name} from '../../mapper/environment/plan.mjs'
import {cameraFence} from '../../mapper/survey/camera.mjs'
import {fieldEdges,sections} from '../../mapper/borders.mjs'

export function exposure(map,reg){
  const sc=compilePlay(map,reg)
  const tiles=[],lanes=[]
  for(const [k,id] of Object.entries(map.terrain)){
    const a=name(reg,id)
    if(!/^(curb|road)/.test(a))continue
    const [u,v]=k.split(',').map(Number)
    tiles.push([99-u+100*v,a.startsWith('road')?1:2])
  }
  const edges=new Set(map.exits.flatMap(e=>e.cells||[e.cell]).map(String))
  for(const {col,row} of sc.cells){
    if(edges.has(col+','+row))continue
    const r=row-112,q=col-4-Math.floor(r/2)
    const x=199-q,y=r+Math.floor(q/2)
    if(x>=0&&x<200&&y>=0&&y<200)lanes.push(x+y*200)
  }
  return {tiles,lanes}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const {reg}=context(process.env.KIT)
  for(const file of process.argv.slice(2)){
    const root=decode(readFileSync(file,'utf8'),reg)
    for(const m of root.maps.filter(m=>m.streetBounds))console.log(JSON.stringify(
      {ref:root.id+'/'+m.id,...exposure(m,reg)}))
  }
}

// Test the camera constraint applied to trigger tiles. The painted extension
// has its own click projection, so its pixels are checked in the renderer.
export function viewProof(root,map,reg,sizes=[[1120,500,.52768],[1440,710,.862],[848,410,.47]]){
  const sc=compilePlay(map,reg)
  const crossings=sections(sc,fieldEdges(root,map))
  const limit=cameraFence(map,sc.allCells)
  if(!limit||!crossings.length)throw Error('No camera or street openings on '+map.id)
  limit.setCrossings(crossings)
  const samples=[]
  for(const [width,height,scale] of sizes)for(const e of crossings){
    let least=Infinity
    for(const c of e.tiles){
      const a=limit(c.x,c.y,width/scale,height/scale)
      least=Math.min(least,width/2-scale*(Math.abs(a.x-c.x)+42),height/2-scale*(Math.abs(a.y-c.y)+24))
    }
    if(!(least>=0&&least<Infinity))throw Error('Clipped or empty street '+map.id+'/'+e.id)
    samples.push({map:map.id,id:e.id,width,height,scale,tiles:e.tiles.length,least})
  }
  return samples
}
