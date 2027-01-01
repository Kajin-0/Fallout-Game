// Version 1. Centre probes use Mapper world units, including for registered originals.
import assert from 'node:assert/strict'
import * as W from '../../mapper/world.mjs'
import * as X from '../../mapper/project.mjs'
import {sections,fieldEdges} from '../../mapper/borders.mjs'
import {cameraFence} from '../../mapper/survey/camera.mjs'
import {library} from '../gen01/city/shell.mjs'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'

const key=c=>[c.col,c.row].join()
const xy=({x,y})=>({x,y})
const median=a=>a.length?a.sort((x,y)=>x-y)[a.length>>1]:null
const delta=(a,b)=>Math.hypot((a.x-b.x)/84,(a.y-b.y)/32)
const best=(a,score)=>a.reduce((p,c)=>score(c)>score(p)?c:p)
export const views=[[800,450,1],[1120,534.72,1],[1600,650,1],[2100,580,1],[1120,534.72,.72]]
const names=['west','east','north','south','nw','ne','sw','se']
export function pin(m,h){
  const x=199-h%200,y=Math.floor(h/200),u=x>>1
  return W.hex(m,4+Math.floor((3*u+y)/2)+(x&1),112+y-u)
}
function envelope(m,ground){
  const a=[...ground]
  return [p=>-p.x,p=>p.x,p=>-p.y,p=>p.y,p=>-p.x-2*p.y,p=>p.x-2*p.y,p=>2*p.y-p.x,p=>2*p.y+p.x].map(fn=>best(a,fn))
}
// Compare screen corners as well as centres. Missing samples include deliberate cutouts.
export function probe(m,reg,root){
  const sc=W.compilePlay(m,reg),ground=sc.cells
  const original=!!m.survey.source&&!m.perimeter
  const exits=original?[]:sections(sc,fieldEdges(root,m))
  const records=m.survey.ports?.filter(p=>p.kind==='edge')||[]
  // Negative world destinations have no resolved local cell. Always use the original address.
  const raw=records.map(p=>({...pin(m,p.at),world:p.data[0]<0}))
  const ports=original?[...new Map(raw.map(c=>[key(c),c])).values()]:exits.flatMap(e=>e.tiles)
  const fence=cameraFence(m,sc.allCells)
  assert(fence&&ground.length)
  fence.setCrossings(exits)
  const corners=envelope(m,original?ground.filter(c=>delta(c,fence(c.x,c.y))<1):ground),points=corners.map((c,i)=>[names[i],c])
  if(ports.length){
    const outward=c=>delta(c,fence(c.x,c.y))
    points.push(['far',best(ports,outward)],['middle',ports[ports.length>>1]])
    for(const [i,e] of exits.entries())for(const k of [0,e.tiles.length>>1,e.tiles.length-1])
      points.push(['port'+i+'-'+k,e.tiles[k]])
  }
  const rows=[]
  for(const [name,c] of points)for(const [w,h,z] of views){
    const scale=h*12/(380*32)*z,width=w/scale,height=h/scale
    const q=fence(c.x,c.y,width,height,c)
    q.x=Math.max(width/2,Math.min(m.width-width/2,q.x))
    q.y=Math.max(height/2,Math.min(m.height-height/2,q.y))
    let blank=0
    for(let i=0;i<=48;i++)for(let j=0;j<=24;j++)
      if(!m.terrain[W.address(m,{x:q.x+width*(i/48-.5),y:q.y+height*(j/24-.5)})])blank++
    const offset=delta(c,q)
    rows.push({name,w,h,z,blank,offset,visible:Math.abs(q.x-c.x)<=width/2-42&&Math.abs(q.y-c.y)<=height/2-48,
      center:xy(q),target:xy(c)})
  }
  const gap=p=>Math.min(...ports.map(q=>W.hexDistance(q,p)))
  const arrival=m.exits.flatMap(e=>root.maps.find(o=>o.id===e.to)?.exits.filter(l=>l.id===e.target&&l.arrival).map(l=>l.arrival)||[])
  const hits=exits.flatMap(e=>e.tiles.map(t=>!!e.margin?.hit?.(t)))
  return {rows,ports:ports.map(c=>({...xy(c),world:c.world??!!m.perimeter})),corners:corners.map(xy),arrival,summary:{
    floor:Object.keys(m.terrain).length,walk:ground.length,all:sc.allCells.length,
    stops:m.survey.scroll?.length||0,records:original?raw.length:ports.length,trigger:ports.length,walkTrigger:ports.filter(c=>sc.byHex.has(key(c))).length,world:original?raw.filter(c=>c.world).length:exits.filter(e=>e.kind==='world').reduce((a,e)=>a+e.tiles.length,0),marginHits:hits.filter(Boolean).length,
    arrivalGap:median(arrival.map(a=>gap(W.hex(m,...a)))),
    centerGap:median(ports.map(c=>delta(c,fence(c.x,c.y))))}}
}

const read=f=>JSON.parse(readFileSync(f))
export function audit(kit,examples,cities,out,adapt){
  const {reg}=library(kit)
  mkdirSync(out,{recursive:true})
  const metrics={}
  function record(id,file,root,index=0){
    metrics[id]={file,index,...probe(root.maps[index],reg,root)}
    console.log(id,JSON.stringify(metrics[id].summary))
  }
  for(const s of ['vctydwtn','vctyctyd','modmain','denbus1','reddown','gecksetl','arvillag','desert3']){
    const f=join(kit,'survey/sites/survey-'+s+'.json')
    record(s,f,read(f))
  }
  for(const s of 'ABCDEF'){
    const f=join(examples,s+'.json')
    record('encounter-'+s,f,{maps:read(f),m01:true})
  }
  for(const seed of [271101,271102])for(const city of ['mine','hamlet','caravan']){
    const id=city+'-'+seed,file=join(cities,String(seed),city,'project.json'),root=read(file)
    root.maps.forEach((m,i)=>record(id+'-'+i,file,root,i))
    if(adapt){
      const copy=adapt(root,reg),path=join(out,id+'.json')
      const data=X.encode(copy,reg)
      writeFileSync(path,data)
      const reopened=X.decode(data,reg)
      assert.equal(X.encode(reopened,reg),data)
      reopened.maps.forEach((m,i)=>record('copy-'+id+'-'+i,path,reopened,i))
    }
  }
  writeFileSync(join(out,'edges.json'),JSON.stringify(metrics))
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)audit(...process.argv.slice(2,6))
