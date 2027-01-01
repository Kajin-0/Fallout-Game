// Trusted local dependencies. No input branch ever selects a pathname.
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import * as W from '../../mapper/world.mjs'
import {ensure} from '../../mapper/project.mjs'
import {groups,prepare} from '../../mapper/environment/library.mjs'

export const sha=data=>createHash('sha256').update(typeof data==='string'||Buffer.isBuffer(data)?data:JSON.stringify(data)).digest('hex')
export const compact=o=>JSON.parse(JSON.stringify(o))
export const generation='loc02/v2.1'
export function streams(seed,prefix=''){
  const seeds={}
  function get(tag,variation=0){
    const key=prefix+tag
    ensure(/^[a-z][a-z0-9/-]*$/.test(key),'Invalid stream key')
    const n=parseInt(sha(['location-v2',seed,key,variation]).slice(0,8),16)
    ensure(!Object.hasOwn(seeds,key)||seeds[key]===n,'Reassigned stream '+key)
    seeds[key]=n
    return n
  }
  return {get,seeds}
}
export function context(kit,library){
  const digests={},cache=new Map(),donors=new Map()
  function read(name){
    const raw=readFileSync(join(kit,name+'.json'))
    digests[name]=sha(raw)
    return JSON.parse(raw)
  }
  const base=read('catalog'),survey=read('survey/pieces')
  const reg=W.prototypes({...base,pieces:[...base.pieces,...survey]})
  const inputs=Object.freeze({...digests})
  function donor(site,index=0){
    ensure(/^[a-z][a-z0-9-]*$/.test(site),'Invalid source')
    if(!donors.has(site))donors.set(site,read('survey/sites/survey-'+site).maps)
    const map=donors.get(site)[index]
    ensure(map&&Number.isInteger(index)&&map.elevation===index,'Missing original layer '+site+' '+index)
    return map
  }
  const make=(key,seed)=>{
    const d=groups.find(g=>g.id===key)
    ensure(d,'Unknown ENV01 group')
    if(!cache.has(key))cache.set(key,prepare(reg,key,donor(d.site)))
    return cache.get(key).generate(seed)
  }
  // A manifest is per request, independent of preceding warm requests.
  function batch(){
    const used=new Set()
    return {
      site(key,index=0){
        used.add('survey/sites/survey-'+key)
        return donor(key,index)
      },
      make(key,seed){
        const item=make(key,seed)
        used.add('survey/sites/survey-'+item.environment.site)
        return item
      },
      inputs:()=>({...inputs,...Object.fromEntries([...used].sort().map(k=>[k,digests[k]]))})
    }
  }
  return {reg,kit,library,inputs,batch}
}
