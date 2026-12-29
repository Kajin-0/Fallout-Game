// Drawing operations on a copy of a native Charter page. The output consists
// entirely of normal editable tiles, walls, props and roof cells.
import {project,address} from '../world.mjs'

export function streetPlan(source,reg){
  const m={...source,terrain:{...source.terrain},objects:source.objects.map(o=>({...o}))}
  const parts=new Map(m.objects.map(o=>[o.id,o]))
  const covered=new Map(m.objects.filter(o=>reg.get(o.proto).layer==='roof').map(o=>[address(m,o),o]))
  function tile(u,v,material){
    const k=u+','+v
    if(!covered.has(k)&&k in m.terrain)m.terrain[k]=material
  }
  function pad(u,v,w,d,material){
    for(let i=0;i<w;i++)for(let j=0;j<d;j++)tile(u+i,v+j,material)
  }
  // Per-row extents let worn streets widen at crossing points and dwindle
  // at back doors. The last coordinate on each row is exclusive.
  function rows(v,material,...ranges){
    for(const [a,b] of ranges)pad(a,v++,b-a,1,material)
  }
  function yard(base){
    for(const key in m.terrain)if(!covered.has(key))m.terrain[key]=base
  }
  function move(id,u,v){
    const o=parts.get(id)
    if(!o||o.door||o.action||o.container||o.examine)throw Error('Bound or missing: '+id)
    const p=project(m,u,v)
    o.x=Math.round(p.x)
    o.y=Math.round(p.y)
    return o
  }
  function remove(ids){
    for(const id of ids.split(' ')){
      const o=parts.get(id)
      if(!o||o.door||o.container||o.action||o.examine||o.effectFlag||o.effectUnless||o.foundation)throw Error('Keep '+id)
      m.objects.splice(m.objects.indexOf(o),1)
      parts.delete(id)
    }
  }
  function add(name,proto,u,v,details={}){
    const id='ld-'+name
    if(parts.has(id)||!reg.has(proto))throw Error(id+' '+proto)
    const o={id,proto}
    parts.set(id,o)
    m.objects.push(o)
    return Object.assign(move(id,u,v),details)
  }
  function run(name,u,v,ids,group,cutaway=false){
    const fields=group?{group,cutaway}:{}
    let axis,n=0
    for(const proto of ids.split(' ')){
      const p=reg.get(proto)
      if(!p?.axis||axis&&axis!==p.axis)throw Error('Bad join '+name+' '+proto)
      axis=p.axis
      add(name+'-'+(++n),proto,u,v,fields)
      if(axis==='u')u+=p.span
      else v+=p.span
    }
  }
  function wing(group,u,v,w,d,roof,floor){
    for(let i=u;i<u+w;i++)for(let j=v;j<v+d;j++){
      const k=i+','+j,under=m.terrain[k]
      if(covered.has(k)||!under)throw Error('Bad roof extension '+m.id+' '+k)
      const o=add(group+'-lid-'+i+'-'+j,roof,i,j,{group,foundation:{material:floor,under}})
      covered.set(k,o)
      m.terrain[k]=floor
    }
  }
  function surface(group,material){
    for(const [k,o] of covered)if(o.group===group&&o.foundation){
      m.terrain[k]=material
      o.foundation={...o.foundation,material}
    }
  }
  return {m,parts,move,remove,add,run,pad,rows,yard,wing,surface}
}
