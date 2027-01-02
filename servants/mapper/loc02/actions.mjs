// Closed workflow shared by the form and the command-line author. A project
// stores the construction requests, not a second copy of the generated town.
import {brief,closed,insist,plain,uint} from '../location-brief.mjs'
import {conditions} from './conditions.mjs'
import {eras} from './eras.mjs'

export const actions=Object.freeze({
  inspect:'Inspect this project',district:'Rebuild district',parcel:'Restock parcel',building:'Refit building floors',
  connect:'Join delivery yards',furnish:'Furnish and light',age:'Age one period',restore:'Restore one period',
  'add-floor':'Build mine and loft',populate:'Place working residents',lock:'Protect',unlock:'Release protection'
})
export const layers=Object.freeze(['all','geometry','actors','bindings','routes','manual'])
export const local=['district','parcel','building','connect']
export const validId=k=>typeof k==='string'&&/^[a-z][a-z0-9-]{0,95}$/.test(k)
export function command(input){
  const {op,map,lot,other,layer,seed,wealth,supply}=input||{}
  insist(plain(input)&&Object.hasOwn(actions,op)&&typeof op==='string','Unsupported revision.')
  const result={op}
  const protect=op==='lock'||op==='unlock'
  if(local.includes(op)||protect){
    insist(validId(map),'Choose a district.')
    result.map=map
    if((op!=='district'&&!protect)||protect&&lot!==undefined){
      insist(validId(lot),'Choose a lot.')
      result.lot=lot
    }
  }
  if(protect){
    insist(layers.includes(layer),'Choose a protection type.')
    result.layer=layer
  }
  if(op==='district'){
    insist(uint(seed),'Choose an unsigned district seed.')
    result.seed=seed
  }
  if(op==='connect'){
    insist(validId(other)&&other!==lot,'Choose two different loading yards.')
    result.other=other
  }
  if(op==='building'){
    insist(conditions.wealth.includes(wealth),'Choose a floor investment.')
    result.wealth=wealth
  }
  if(op==='parcel'){
    insist(conditions.scarcity.includes(supply),'Choose a delivery size.')
    result.supply=supply
  }
  closed(input,Object.keys(result))
  return result
}

export function advance(spec,op){
  const {version,recipe,seed,profile,stage,time,dressing}=brief(spec)
  insist(recipe==='town/mine','Open a detached Blackpit study.')
  if(local.includes(op)){
    insist(stage!=='streets'&&(stage!=='architecture'||['district','connect'].includes(op)),
      'Start with Buildings for district work. Furnish the site before working on a specific parcel or room.')
  }else if(op==='furnish'){
    insist(stage==='architecture','Furnish the Buildings stage.')
    return brief({version,recipe,seed,profile,time,dressing,stage:'interiors'})
  }else if(op==='age'||op==='restore'){
    const boom=eras.findIndex(e=>e.id==='boom')
    const to=stage==='interiors'&&op==='age'?boom:stage==='history'?
      eras.findIndex(e=>e.id===spec.era)+(op==='age'?1:-1):-1
    insist(eras[to],'Choose Interiors to enter the boom or a History period with a neighboring period.')
    return brief({version,recipe,seed,profile,time,dressing,stage:'history',era:eras[to].id})
  }else if(op==='add-floor'||op==='populate'){
    insist(op==='populate'?stage==='levels':stage==='history'&&spec.era==='decline',
      op==='populate'?'Add the mine and loft before staffing.':'Add floors to the final history period.')
    return brief({version,recipe,seed,profile,time,dressing,stage:op==='populate'?'residents':'levels'})
  }
  return brief(spec)
}

export function request(input){
  const {version,action,project,spec}=input||{}
  insist(version===1,'Use revision protocol 1.')
  if(action==='rank'){
    closed(input,['version','action','spec'])
    const s=brief(spec)
    insist((s.recipe==='town/mine'||s.recipe.startsWith('study/'))&&s.seed<=0xfffffffd,
      'Use Blackpit or a field study with room for two more seeds.')
    return {version,action,spec:s}
  }
  closed(input,['version','action','project'])
  insist(plain(project)&&project.location?.version===2&&project.location.spec?.recipe==='town/mine',
    'Open a generated Blackpit study.')
  return {version,action:command(action),project}
}
export const signature=o=>[o.op,o.map,o.lot,o.other,o.layer].join('/')
