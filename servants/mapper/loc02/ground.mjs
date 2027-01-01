// Floor support is the original 126,-32 / 84,64 basis. No sprite rotation.
import * as W from '../world.mjs'
import {name} from '../environment/plan.mjs'
import {print,noise,smooth,palette} from '../environment/soil.mjs'
import {reconcile,face} from '../environment/faces.mjs'
import {insist} from '../location-brief.mjs'
import {axes} from './geography.mjs'
export const uvKey=(u,v)=>u+','+v
const corners=[[0,0],[1,0],[1,1],[0,1]]
export const titleKey=id=>'loc02-'+id.replaceAll('_','-')
export function nativeMap(id,title,bounds){
  return {format:'servants.map',version:1,kit:{id:W.KIT,version:W.VERSION},id,title,
    width:21840,height:10400,origin:[327,3589],spatial:1,hexY:0,elevation:0,
    terrain:{},survey:{pins:[]},objects:[],actors:[],exits:[],lighting:true,roadGrids:1,
    streetBounds:[...bounds]}
}
export function pin(m,[u,v]){
  const {col,row}=W.hexAt(m,W.project(m,u+.5,v+.5))
  return [col,row]
}
const two=n=>String(n).padStart(2,'0')
function near(t,i,j){return uvKey(t.u+i,t.v+j)}

// Verified straight edges on the RNDTOXIC pool. Exterior side identity is
// fixed by the run. Only like-sided prints may vary, no mirrored corners.
function slime(i,j,w,h,roll){
  if(!j)return !i?0:i===w-1?3:1+roll(2)
  if(j===h-1)return !i?12:i===w-1?15:13+roll(2)
  if(!i)return 4+4*roll(2)
  if(i===w-1)return 7+4*roll(2)
  return [5,6,9,10,19,24,27][roll(7)]
}
export function nativePatch(g,profile,seed){
  const {u,v,substrate,print:parts}=g
  const roll=n=>Math.floor(noise(seed,u,v,22)*n)
  if(profile.family==='underground'){
    switch(profile.pad){
      case 'cavern':return 'cav100'+roll(4)
      case 'veins':return g.vein>.52?'cav100'+(4+roll(6)):'cav100'+roll(4)
      case 'conduit':return 'brn100'+((u+v)&1)
      case 'steel':return 'mstrflr1'
      case 'vault':return 'rst100'+roll(4)
    }
  }
  if(substrate==='earth')return
  const [i,j,w,h]=parts
  switch(substrate){
    case 'furrow':return 'gar200'+(!j?0:j===h-1?4:1+roll(3))
    case 'green':return 'grass0'+(1+roll(2))
    case 'slab':return 'cmt'+(1+roll(5))+'000'
    case 'rail':return (w>h?j:i)===2?'grt2000':'cmt'+(1+roll(5))+'000'
    case 'plaza':return !i||!j||i===w-1||j===h-1?'curb16':'cmt'+(1+roll(4))+'000'
    case 'wreck':return 'cmt'+(3+roll(6))+'000'
    case 'toxic':return 'slime'+two(slime(i,j,w,h,roll))
    default:throw Error('Unregistered substrate.')
  }
}

export function paint(map,reg,nodes,profile,rng){
  const seed=rng.get('weather'),pick=palette(reg),vertices=new Map()
  function rough(u,v){
    const key=uvKey(u,v)
    if(!vertices.has(key)){
      const n=corners.map(([i,j])=>nodes.get(uvKey(u-i,v-j))).filter(Boolean)
      const relief=n.reduce((s,p)=>s+.47*p.rock+.19*p.exposure+.34*p.drainage,0)/n.length
      const substrate=.56*smooth(seed,u,v,6.4,15)+.19*smooth(seed,u,v,3.6,1)+.25*relief
      const distance=Math.min(...n.map(t=>t.path??Infinity))
      // The two tracks share print vertices at their junction. A lighter
      // eroded track crosses packed dirt. A broken upland wears smooth.
      const road=profile.cut>=.5
      // Use three native courses for the carriageway. A one-course
      // diagonal leaves only corner contacts surrounded by transition art.
      const trunk=n.some(t=>t.road<=1)
      const threshold=trunk||distance<1?road:distance<=3.2?!road:substrate>profile.cut
      vertices.set(key,threshold)
    }
    return vertices.get(key)
  }
  for(const g of nodes.values()){
    const {u,v,k}=g
    const art=nativePatch(g,profile,seed)
    if(art){map.terrain[k]=pick(art);continue}
    const mask=corners.reduce((s,[i,j],d)=>s+(rough(u+i,v+j)?1<<d:0),0)
    map.terrain[k]=print(map,pick,u,v,mask,seed)
  }
  const repaired=reconcile(map,reg,()=>true)
  for(const g of nodes.values())g.art=name(reg,map.terrain[g.k])
  return {repaired,...seams(nodes)}
}
export function material(a){
  if(a.startsWith('edg5'))return 'packed'
  if(/^edg(4|3000|2003)/.test(a))return 'broken'
  if(a.startsWith('edg'))return 'transition'
  return /^cav\d/.test(a)?a.slice(0,4):a.replace(/\d+$/,'')
}
export function seams(nodes){
  const report={pairs:0,known:0,conflicts:0,centers:0,singleton:0,earth:0,island:0}
  for(const c of nodes.values()){
    const a=material(c.art)
    const adj=axes.map(([x,y])=>nodes.get(near(c,x,y)))
    for(let d=0;d<2;d++){
      const g=adj[d]
      if(!g)continue
      const product=face(c.art,d)*face(g.art,d^2)
      report.pairs++
      if(product)report.known++
      if(product<0)report.conflicts++
    }
    if(a==='transition'||c.edge<1||adj.some(g=>!g))continue
    const peers=adj.map(g=>material(g.art))
    report.centers++
    if(!peers.includes(a))report.singleton++
    if(a==='broken'||a==='packed'){
      report.earth++
      if(peers.every(p=>p===(a==='packed'?'broken':'packed')))report.island++
    }
  }
  return report
}
export function verifySeams(report){
  insist(!report.conflicts,'Opposing EDG contacts.')
  insist(!report.island,'Isolated packed or broken diamond.')
  // Upper observed level fraction among the 69 fit layers of >=500 core hexes.
  insist(!report.centers||report.singleton/report.centers<=.0169,'Excess isolated print families.')
}
