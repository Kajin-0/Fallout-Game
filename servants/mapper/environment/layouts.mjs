// Disposable architecture and survey supports only. No scenery layout
// coordinates or original people, encounters, inventories or event scripts.
import * as W from '../world.mjs'
import {create,ensure} from '../project.mjs'
import {expected} from './levels.mjs'
import {name,pair,water} from './plan.mjs'
import {noise,palette} from './soil.mjs'

// U/V extents, infrastructure, walk waypoints and reference centre.
export const examples={
  road:{label:'Desert road · empty cabin',source:'klatrap',bounds:[23,56,36,64],center:[38,51],
    walk:[[42,59],[42,51],[38,51],[42,48],[42,41]],shells:[[32,36,48,54]]},
  wood:{label:'Woodland · winding trail',source:'argarden',bounds:[33,62,37,64],center:[47,51],
    walk:[[39,56],[44,50],[50,52],[57,46]]},
  rock:{label:'Rock shelf · cut through',source:'klatrap',bounds:[40,71,38,62],center:[55,50],
    walk:[[48,45],[52,50],[58,48],[63,55]]},
  yard:{label:'Settlement · service lane',source:'gecksetl',bounds:[30,58,28,54],center:[44,44],
    walk:[[34,47],[40,48],[47,48],[52,45],[53,38]],shells:[[37,39,42,45],[42,51,35,46]]},
  bank:{label:'Coast · salt strand',source:'coast1',bounds:[32,61,36,63],center:[40,50],
    walk:[[40,57],[41,51],[39,47],[42,42]]}
}
export const contact=(m,u,v)=>{
  const p=W.project(m,u,v)
  return W.hexAt(m,{x:p.x+84,y:p.y-5})
}
export function example(reg,id,src){
  const d=examples[id],site=d?.source
  ensure(d&&src?.survey?.source===site&&src.id==='survey-'+site+'-0'&&!src.district,'Use the unbound original ground floor.')
  let hash=2166136261
  const data=JSON.stringify([src.terrain,src.objects,src.survey.pins])
  for(let j=0;j<data.length;j++)hash=Math.imul(hash^data.charCodeAt(j),16777619)
  ensure((hash>>>0)===expected[site],'Source structure changed.')
  const m={format:'servants.map',version:1,kit:{id:W.KIT,version:W.VERSION},
    id:'plain-'+id,title:d.label,width:21840,height:10400,origin:[327,3589],spatial:1,
    hexY:0,elevation:0,terrain:{},survey:{pins:[]},objects:[],actors:[],exits:[]}
  const [u0,u1,v0,v1]=d.bounds,art=palette(reg),inside=(u,v)=>
    d.shells?.some(([a,b,c,f])=>a<=u&&u<=b&&c<=v&&v<=f)
  const input={paint:[],zones:{},routes:[d.walk.map(([u,v])=>pair(contact(m,u,v)))]}
  m.spawn=input.routes[0][0]
  for(let u=u0;u<=u1;u++)for(let v=v0;v<=v1;v++){
    if(id==='rock'&&(u+v<83||u+v>127||v-u>17))continue
    const k=u+','+v
    let tile=art('edg5000')
    if(id==='bank'&&u<=37)tile=src.terrain[k]
    else if(inside(u,v))tile=src.terrain[k]
    else if(id==='road'&&u>=40&&u<=44){
      const n=noise(81,u,v)
      tile=art('road'+(u===40?(n<.5?'32':'33'):u===44?(n<.5?'26':'27'):
        u===42&&v%4!==0?'07':n<.11?'36':'02'))
    }else input.paint.push(k)
    ensure(tile,'Missing layout support.')
    m.terrain[k]=tile
  }
  for(const o of src.objects){
    if(!inside(...W.tileAt(src,o))||!['roof','walls'].includes(reg.get(o.proto)?.layer))continue
    ensure(!o.container&&!o.action&&!o.script&&!o.target,'Unsafe structural donor.')
    const copy=structuredClone(o)
    copy.id='shell-'+(m.objects.length+1)
    m.objects.push(copy)
  }
  if(id==='wood'||id==='bank'){
    const all=W.compilePlay(m,reg).allCells
    const line=contact(m,46,39).row
    for(const c of all){
      const wet=water(name(reg,m.terrain[W.address(m,c)]))
      if(wet)(m.survey.water??=[]).push(pair(c))
      if(wet||id==='wood'&&c.row<line)m.survey.pins.push(pair(c))
    }
  }
  if(id==='road')input.sight=[[input.routes[0][0],input.routes[0].at(-1)]]
  m.landscapeInput=input
  return create('layout-'+id,d.label,m)
}
