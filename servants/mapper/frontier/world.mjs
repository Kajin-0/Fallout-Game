import {readStock,readOverlay} from './prepared.mjs'
import {gate} from './hills.mjs'
import {crossings} from './crossings.mjs'
import {sidings} from './sidings.mjs'
import {workarounds} from './workarounds.mjs'
import {wells} from './wells.mjs'
import {redding} from './redding/index.mjs'
import {modoc} from './modoc/index.mjs'
import {gecko} from './gecko/index.mjs'
import {pipeline} from './pipeline.mjs'
import {wilderness} from './deck.mjs'
import {geography} from './roads.mjs'
import * as X from '../project.mjs'

// Compose editable maps from independent, immutable region documents.
// The older game and editor continue to open the four-site source directly.
export function compose(dry,reg){
  const root=structuredClone(dry)
  Object.assign(root,{id:'frontier',revision:1,title:'The Northern Frontier'})
  root.routes=geography()
  delete root.hero.intro
  wells(root)
  wilderness(root,reg)
  pipeline(root,reg)
  gecko(root,reg)
  modoc(root,reg)
  gate(root,reg)
  workarounds(root)
  if(reg.has('tied-track')){
    redding(root,reg)
    sidings(root,reg)
    crossings(root,reg)
  }
  return root
}
export async function project(reg,local,rebuild=false){
  const source=await fetch(new URL('../dry-wells.json',import.meta.url))
  const dry=X.decode(await source.text(),reg)
  if(rebuild==='m01'){
    const [source,patch,{edition}]=await Promise.all([readStock(reg),local?null:readOverlay(reg),import('../survey/edition.mjs')])
    const stock=X.decode(source,reg)
    const root=edition(stock,reg,patch,local?X.decode(local,reg):null)
    return {dry,root}
  }
  // Never consult factory data in place of a selected Mapper document.
  const input=local||(rebuild==='f06'?await readStock(reg):null)
  const root=input?X.decode(input,reg):compose(dry,reg)
  if(!input&&rebuild){
    const {settlements}=await import('./districts/settlements.mjs')
    settlements(root,reg)
    if(rebuild==='f06'){
      const {extend}=await import('./charter/index.mjs')
      extend(root,reg)
    }
  }
  if(!input)X.validate(root,reg)
  X.ensure(root.id==='frontier','This is not the regional project.')
  return {dry,root}
}
