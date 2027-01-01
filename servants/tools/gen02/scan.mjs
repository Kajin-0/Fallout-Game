// P04–06. All survey elevations, closed-door topology, translation-invariant signatures.
import {hash} from '../gen01/stop.mjs'
import {library,forms} from '../gen01/city/shell.mjs'
import * as W from '../../mapper/world.mjs'
import {readdirSync,readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
const label=a=>a.p.label.replace(/\d+$/,'')
const unique=a=>[...new Set(a)]
const common=a=>Object.entries(a.reduce((m,k)=>{m[k]=(m[k]||0)+1;return m},{})).sort((a,b)=>b[1]-a[1])[0]?.[0]||''
export const read=f=>JSON.parse(readFileSync(f))
export const file=(kit,s)=>join(kit,'survey/sites/survey-'+s+'.json')
export function partition(sc){
  const labels=new Map(),sizes=[]
  for(const c of sc.allCells)if(!labels.has(c)){
    const cells=new Set([c])
    for(const a of cells){
      labels.set(a,sizes.length)
      for(const b of a.near)cells.add(b)
    }
    sizes.push(cells.size)
  }
  return {labels,sizes}
}
export function sides(sc,labels,o){
  const h=W.hexAt(sc.map,o),by=new Map()
  for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
    const c=sc.byHex.get([h.col+i,h.row+j].join())
    if(!c||W.hexDistance(o,c)>1||W.blocker(sc.layers.interact,c,o,o.id))continue
    const id=labels.get(c)
    if(!by.has(id))by.set(id,c)
  }
  return by
}
export function courses(m,reg){
  const pieces=m.objects.map(o=>({o,p:reg.get(o.proto),uv:W.tileAt(m,o)}))
  const groups=Map.groupBy(pieces.filter(a=>a.p.layer==='roof'),a=>a.o.group)
  const out=[]
  for(const [roof,caps] of groups){
    const xs=caps.map(a=>a.uv[0]),ys=caps.map(a=>a.uv[1])
    const l=Math.min(...xs),r=Math.max(...xs),t=Math.min(...ys),b=Math.max(...ys)
    const near=pieces.filter(({uv:[x,y]})=>x>=l&&x<=r+1&&y>=t-1&&y<=b)
    const walls=near.filter(a=>a.p.layer==='walls'&&!/^(FEN|TFEN)/.test(a.p.label))
    const doors=walls.filter(a=>a.o.door)
    const fittings=near.filter(a=>a.p.layer==='props'&&a.o.solid)
    const conflict=near.some(a=>a.p.layer==='roof'&&a.o.group!==roof)
    const z=W.project(m,l,t)
    const pins=walls.map(({o})=>[o.x-z.x,o.y-z.y,o.door?'d':'w']).sort()
    const mask=caps.map(({uv:[u,v]})=>[u-l,v-t]).sort()
    const shape=hash(mask).slice(0,16),geometry=hash([shape,pins]).slice(0,16)
    const data={roof,bounds:[l,t,r,b],width:r-l+1,height:b-t+1,area:caps.length,
      walls:walls.length,doors:doors.length,props:fittings.length,shape,geometry,conflict,
      wall:common(walls.filter(a=>!a.o.door).map(label)),pitch:common(caps.map(label)),
      fits:unique(fittings.map(a=>a.p.label)).sort()}
    out.push({data,walls,doors,caps,fittings})
  }
  return out
}
export function scan(kit,out){
  mkdirSync(out,{recursive:true})
  const {reg}=library(kit),list=[],levels=[]
  for(const f of readdirSync(join(kit,'survey/sites')).sort()){
    if(!/^survey-.*\.json$/.test(f))continue
    const site=f.slice(7,-5)
    for(const m of read(file(kit,site)).maps){
      if(!m.survey)continue
      const level=m.survey.level,src=hash(m),ref=site+'.'+level
      const all=courses(m,reg)
      const leaves=m.objects.filter(o=>o.door)
      const shut=structuredClone(m)
      for(const o of shut.objects)if(o.door)o.door.open=false
      const sc=W.compilePlay(shut,reg),{labels,sizes}=partition(sc)
      const edges=new Map(leaves.map(o=>[o.id,[...sides(sc,labels,o).keys()]]))
      const layers=Map.groupBy(m.objects,o=>reg.get(o.proto)?.layer)
      levels.push({ref,groups:all.length,doors:leaves.length,separating:[...edges.values()].filter(x=>x.length===2).length,
        partitions:sizes.length,ground:sc.allCells.length,walls:layers.get('walls')?.length||0,
        props:layers.get('props')?.length||0,roof:layers.get('roof')?.length||0})
      for(const {data:d,doors} of all){
        const links=doors.map(a=>edges.get(a.o.id))
        const connected=unique(links.filter(a=>a.length===2).flat())
        const [l,t,r,b]=d.bounds
        const distances=all.filter(a=>a.data!==d).map(({data:{bounds:[x,y,u,v]}})=>
          Math.hypot(Math.max(0,x-r-1,l-u-1),Math.max(0,y-b-1,t-v-1)))
        const old=Object.keys(forms).find(k=>forms[k].site===site&&forms[k].roof===d.roof&&level===0)
        list.push({...d,site,level,ref,src,old,partitions:connected.map(k=>sizes[k]),
          separating:links.filter(a=>a.length===2).length,gap:distances.length?Math.min(...distances):null})
      }
    }
    console.log(site,list.length,levels.length)
  }
  writeFileSync(join(out,'scan.json'),JSON.stringify({levels,list}))
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)scan(...process.argv.slice(2))
