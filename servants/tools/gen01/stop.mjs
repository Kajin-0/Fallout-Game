// A closed, detached exercise. No live project loader or runtime hooks.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import * as W from '../../mapper/world.mjs'
import * as X from '../../mapper/project.mjs'
import {example,contact} from '../../mapper/environment/layouts.mjs'
import {pair,key,name,plan,detached} from '../../mapper/environment/plan.mjs'
import {compiler,compose,sources,checkGraph,footprint} from '../../mapper/environment/compose.mjs'
import {place} from '../../mapper/environment/library.mjs'
import {palette} from '../../mapper/environment/soil.mjs'

const load=p=>JSON.parse(readFileSync(p))
export const brief=load(new URL('brief.json',import.meta.url))
export const hash=x=>createHash('sha256').update(typeof x==='string'?x:JSON.stringify(x)).digest('hex')
const {grid:g}=brief
export const ids=[brief.control,...brief.variants]
export function stream(seed,id,role){
  assert(Number.isInteger(seed)&&seed>=0&&seed<=0xffffffff&&ids.includes(id),'Unknown seed or arm')
  return parseInt(hash([brief.schema,seed,id,role]).slice(0,8),16)
}

export function kit(path){
  const evidence={brief:hash(brief)}
  const read=part=>{
    const bytes=readFileSync(join(path,part+'.json'),'utf8')
    evidence[part]=hash(bytes)
    return JSON.parse(bytes)
  }
  const cat=read('catalog')
  cat.pieces.push(...read('survey/pieces'))
  const reg=W.prototypes(cat)
  const maps=Object.fromEntries([...new Set(['klatrap',...sources])].map(s=>[s,read('survey/sites/survey-'+s).maps[0]]))
  const donor=example(reg,'road',maps.klatrap).maps[0] // signed P30 recovery selector
  const art=palette(reg)
  const terrain={},lock=[]
  for(let u=g.u[0];u<=g.u[1];u++)for(let v=g.v[0];v<=g.v[1];v++){
    const k=u+','+v,dx=u-g.axis
    if(Math.abs(dx)<=2){
      // Keep the P30 road cross-section on its native V axis.
      terrain[k]=donor.terrain[[42+dx,36+(v-g.v[0])%28]]
      lock.push(k)
    }else terrain[k]=art('edg'+(5000+parseInt(hash(['dust',k]).slice(0,6),16)%9))
  }
  const map={...donor,id:'service',title:'Highway stores',terrain,objects:[],landscapeInput:{lock}}
  map.spawn=pair(contact(map,g.axis,g.approach))
  const base=X.create('gen01-base',map.title,map)
  evidence.substrate=hash(X.encode(base,reg))
  return {base,reg,evidence,make:compiler(reg,maps),src:maps.klatrap,donor}
}
