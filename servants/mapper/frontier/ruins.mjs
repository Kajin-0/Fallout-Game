// A survey index belongs to the booked appointment. Never infer one for
// an old stop on reload, or change where a scripted journey takes place.
import {hash} from './author.mjs'
import {perimeterField} from './desert.mjs'

const books=new WeakMap()
const names=Array.from({length:8},(_,i)=>'city'+(i+1))
export const pavement=card=>['blacktop','service','wreck'].includes(card?.land)
const number=c=>1+hash('ruins/'+c.stamp+'/'+c.id)%names.length

export async function loadRuins(root,read){
  const pages=await Promise.all(names.map(async name=>{
    const site=await read(name)
    const m=site.maps?.find(m=>m.elevation===0)
    // The archive header index is unset, and several approaches share
    // the same buildings. Keep every registered entrance independent.
    if(site.id!=='survey-'+name||m?.survey?.source!==name||m.survey.level!==0||
       m.survey.entry[1]!==0||!m.survey.ports.some(p=>p.kind==='edge'))
      throw Error('Incomplete city survey '+name)
    const objects=m.objects.map(({container,bag,caps,action,...art})=>art)
    return {...m,objects,actors:[],exits:[],ruin:true,entryRotation:m.survey.entry[2],lighting:true}
  }))
  books.set(root,pages)
}
export function stampRuin(root,c,card){
  if(pavement(card)&&books.has(root))c.ruin=number(c)
  return c
}
export function ruinDestination(root,c,card){
  if(c.ruin===undefined)return card
  if(c.desert!==undefined||c.highland!==undefined||!pavement(card)||!books.has(root)||c.ruin!==number(c))return
  return {...card,map:'trail-range-r'+c.ruin+(c.east?'e':'w')+'-'+card.map.slice(12)}
}
export function ruinAddress(id){
  const m=/^trail-range-r([1-8])([ew])-(.+)$/.exec(id)
  if(m)return {index:Number(m[1])-1,east:m[2]==='e',original:'trail-range-'+m[3]}
}
export function ruinField(root,id,address,company,reg){
  const source=books.get(root)?.[address.index]
  if(source)return perimeterField(source,id,address,company,reg)
}
