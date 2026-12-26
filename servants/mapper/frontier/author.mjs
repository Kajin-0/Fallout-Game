// Small, deterministic authoring vocabulary. A layout script returns
// ordinary editable maps with stable IDs, no live scene or private images.
import * as W from '../world.mjs'
import * as B from '../construction.mjs'
import * as X from '../project.mjs'
export const flat={solid:false,sight:false}
export const low={sight:false,channels:{shot:false,sound:.05,damage:false,light:.15,cover:.2}}
export const narrow={sight:false,channels:{shot:false,sound:.04,damage:false,light:.07,cover:.06}}
export const lamp=(strength=1,color='honey',radius=170,extra={})=>({lamp:{strength,color,radius,...extra}})
export const look=(label,examine)=>({label,examine})
export const box=(label,examine,bag={},caps=0,tokens={},fields={})=>({container:true,label,examine,contents:{bag,caps,tokens},...fields})
export const use=(label,examine,dialogue,verb='Use')=>({label,examine,action:{verb:verb+' ',dialogue}})
export const ID=(start)=>Object.fromEntries(Object.entries(start).filter(([k,v])=>v!=null))
function nameStart(name){return name.charAt(0).toUpperCase()+name.slice(1)}
const styleSheets={
  tin:{back:'scrap',right:'braced',front:'tin',left:'rust'},
  board:{back:'boards',right:'boards-end',front:'boards',left:'boards-end'},
  hall:{back:'shutter',right:'shutter-v',front:'tin',left:'rust'},
  proper:{back:'stonework',right:'cast-end',front:'stonework',left:'sandstone-v'},
  brick:{back:'common-brick-u',right:'common-brick',front:'common-brick-u',left:'common-brick'},
  steel:{back:'rivets',right:'plating-v',front:'tin',left:'cross'}
}
export function plot(reg,id,title,w,h,level=0){
  const m={...W.blank(reg,w,h),id,title,spatial:1,elevation:level,actors:[],exits:[],triggers:[]}
  const rooms=new Map(),sites=new Map()
  const point=(u,v)=>W.project(m,u,v)
  const round=({x,y})=>({x:Math.round(x),y:Math.round(y)})
  function put(id,proto,x,y,fields={}){
    if(!reg.has(proto))throw Error(m.id+' unknown '+proto)
    if(sites.has(id))throw Error('duplicate '+id)
    const o={id,proto,...round({x,y}),...fields}
    sites.set(id,o);m.objects.push(o)
    return o
  }
  const on=(id,proto,u,v,fields)=>{const {x,y}=point(u,v);return put(id,proto,x,y,fields)}
  const floor=(u,v,k)=>{
    if(!reg.has(k))throw Error('Unknown floor '+k)
    if(u+','+v in m.terrain)m.terrain[u+','+v]=k
  }
  const paint=fn=>{
    for(const key of Object.keys(m.terrain)){
      const [u,v]=key.split(',').map(Number)
      const proto=fn(u,v,point(u+.5,v+.5),m.terrain[key])
      if(proto)floor(u,v,proto)
    }
  }
  function wall(id,u,v,axis,series,extras={}){
    let cursor=0,index=1
    const parts=[]
    for(const segment of series){
      if(typeof segment==='number'){cursor+=segment;continue}
      const [proto,spec={}]=Array.isArray(segment)?segment:[segment]
      const p=reg.get(proto)
      if(!p||p.axis!==axis)throw Error('Axis '+axis+' '+proto)
      const o=on(id+'-'+index++,proto,u+(axis==='u'?cursor:0),v+(axis==='v'?cursor:0),{...extras,...spec})
      if(spec.id)sites.set(spec.id,o)
      parts.push(o)
      cursor+=p.span
    }
    return {span:cursor,parts}
  }
  function room(id,u,v,w,d,settings={}){
    const {style='board',floor:ground='cement',roof='rib',patch={},plan={},name=nameStart(id),lamp}=settings
    const styleSet=styleSheets[style]
    const blueprint=B.room(reg,{id,name,width:w,depth:d,floor:ground,roof,openings:[]})
    blueprint.objects=blueprint.objects.filter(o=>reg.get(o.proto).layer==='roof')
    const built=B.instance(m,reg,blueprint,point(u,v),{id,loose:true})
    const group=id
    for(const o of built.objects){
      o.group=group
      const k=o.id.slice((id+'-lid-').length)
      if(patch[k])o.proto=patch[k]
      sites.set(o.id,o)
    }
    for(const [side,i,j,len,axis,cut] of [['back',0,0,w,'u',false],['right',w,0,d,'v',false],['front',0,d,w,'u',true],['left',0,0,d,'v',true]]){
      const panel=styleSet[side]
      const pieces=plan[side]||Array.from({length:len/reg.get(panel).span},()=>panel)
      const row=wall(id+'-'+side,u+i,v+j,axis,pieces,{group,cutaway:cut})
      if(row.span!==len)throw Error(id+' '+side+' spans '+row.span+' not '+len)
    }
    const xy=(i,j)=>point(u+i,v+j)
    const add=(k,proto,i,j,fields={})=>on(id+'-'+k,proto,u+i,v+j,{group,...fields})
    const list=items=>items.map(item=>add(...item))
    const record={id,u,v,w,d,add,list,xy,cell:(i,j)=>W.hexAt(m,xy(i,j))}
    rooms.set(id,record);return record
  }
  let terrain,lastCount
  function find(p,bias=0){
    // Author fixtures, then choose homes. Reuse the static graph as
    // long as the layout hasn't changed. No search runs on a game tick.
    if(!terrain||m.objects.length!==lastCount){
      terrain=W.compile(m,reg)
      lastCount=m.objects.length
    }
    const s=terrain
    const cells=s.allCells.filter(c=>!(m.actors||[]).some(a=>a.x===c.x&&a.y===c.y)&&!m.exits.some(e=>e.cell[0]===c.col&&e.cell[1]===c.row))
    const d=c=>Math.hypot(c.x-p.x,(c.y-p.y)*1.6)
    const room=s.roofCells.get(W.address(m,p))
    const valid=c=>s.roofCells.get(W.address(m,c))===room
    const q=cells.filter(valid).sort((a,b)=>d(a)-d(b))[bias]
    if(!q||d(q)>122)throw Error(m.id+' no home near '+JSON.stringify([p,room,q?.col,q?.row]))
    return q
  }
  const cell=(u,v)=>{const {col,row}=find(point(u,v));return [col,row]}
  const xy=(x,y)=>{const {col,row}=find({x,y});return [col,row]}
  const pin=(id,label,u,v,bearing)=>({map:m.id,id,label,cell:cell(u,v),bearing})
  function npc(id,name,role,skin,appearance,dir,spot,ai,details={}){
    const [i,j]=spot
    const home=W.hex(m,i,j)
    const scale=['Vest','Skirt','PrimitiveFemale','Vault13Female'].includes(skin)?.91:.96
    m.actors.push(ID({id,name,role,skin,appearance,dir,x:home.x,y:home.y,scale,ai,faction:'families',hp:27,...details}))
  }
  function spawn(u,v){m.spawn=cell(u,v)}
  function cast(id,name,role,skin,pos,fields={}){
    const {ai='idle',dir=3,appearance,...details}=fields
    npc(id,name,role,skin,appearance,dir,pos,ai,details)
    return m.actors.at(-1)
  }
  return {m,sites,point,put,on,floor,paint,room,rooms,wall,spawn,cell,xy,npc,pin,cast}
}
export const door=(proto,label='Door',open=true,extra={})=>[proto,{label,door:{open},...extra}]
export function link(r,a,b,minutes=4){
  const [x,y]=X.link(r,a,b,{minutes})
  if(a.bearing!=null)x.bearing=a.bearing
  if(b.bearing!=null)y.bearing=b.bearing
  return [x,y]
}
export const repeat=(id,n)=>Array.from({length:n},()=>id)
export const strut=(y=0,d=6)=>({...flat,castsShadow:false,depth:d,offset:[0,-y]})
export const roof=(extra={})=>({...flat,onRoof:true,...extra})
export const mount=(y=0,d=6)=>({...strut(y,d),cutaway:true})
export const stock=(label,examine,contents={},params={})=>({...low,container:true,label,examine,contents,...params})
export const tiny={...flat,scale:.75}
export const tuft=(scale=1)=>({...flat,scale})
export const step=(b,items)=>items.map(v=>b.on(...v))
export function notes(b,links){for(const [id,tag] of Object.entries(links)){
  const q=b.sites.get(id);if(!q)throw Error(id);q.landmark=tag
}}


export function register(root,area,site){
  const map=area.m
  if(site)map.site=site
  root.maps.push(map)
  return area
}
export function talk(root,id,text,choices=[],nodes={},opening=[]){
  X.ensure(!root.dialogues[id],'Duplicated conversation '+id)
  root.dialogues[id]={opening,nodes:{start:{text,choices},...nodes}}
  return id
}
export const yes=(key,value=true)=>({flags:{[key]:value}})
export const no=(key,value=true)=>({not:yes(key,value)})
export const flag=(key,value=true)=>({set:{[key]:value}})
export const node=(text,...choices)=>({text,choices})
export const opt=(label,apply,next,when)=>ID({label,apply,next,when})
export const leave=(label='Walk away.')=>({label})
export const roll=(label,test,next,fail,apply)=>ID({label,test,next,fail,apply})
export const weapon=(id,dt,dr,skill=55)=>({weapon:id,dt,dr,skills:{smallGuns:skill}})
export const light=(strength=.75,radius=192)=>lamp(strength,'honey',radius)
export function mix(seed){
  let s=seed>>>0
  return ()=>((s=Math.imul(1664525,s)+1013904223>>>0)/4294967296)
}
export function hash(s){
  let n=2166136261
  for(const c of s)n=Math.imul(n^c.charCodeAt(0),16777619)
  return n>>>0
}
