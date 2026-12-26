// Authored places retain native coordinates, ordinary map records and the
// existing field ledger. All prose and conditions can be edited as data.
import {plot,register,mix,talk,look,flat,low,stock,narrow,light,lamp,node,opt,leave,flag} from './author.mjs'
export const heavy={sight:true,channels:{shot:true,cover:.94,light:.89,sound:.64,damage:true}}
export const cool=(r=221,s=.72)=>lamp(s,'cool',r)
export const reserve=(r=161)=>lamp(.78,'red',r,{backup:true})
export const sign=(name,extra={})=>({...extra,landmark:name})
export const shop=(caps,barter,bag)=>({shop:{caps,barter,bag},ai:'merchant'})
export const sale={label:'Let’s trade.',trade:true}
export const job=(id,state='open',ending)=>({id,state,...ending&&{ending}})
export const settled=(id,ending,xp,more={})=>({quest:job(id,'done',ending),xp,...more})
export const stage=(id,state='open')=>({quests:{[id]:state}})
export const result=(id,ending)=>({endings:{[id]:ending}})
export const open=(when,node)=>({when,node})
export const all=(...items)=>({all:items})
export const any=(...items)=>({any:items})
export const none=(...items)=>({not:any(...items)})
export const claim=(id,more)=>({once:id,...more})
export const action=(verb,apply,extra={})=>({action:{verb:verb+' ',apply,...extra}})
export const device=(label,examine,apply,options={})=>({...look(label,examine),...action('Use',apply,options)})
export const end=(text,label='Leave.')=>node(text,leave(label))
export const short=(root,id,text,choices=[])=>talk(root,id,text,[...choices,sale,leave()])
export const way=(label,examine)=>({...narrow,landmark:label,...look(label,examine),action:{regional:true,verb:'Travel · '}})
export function ward(root,reg,region,id,title,width,height,level=0){
  const b=register(root,plot(reg,id,title,width,height,level),region)
  const m=b.m
  const at=(id,name,role,skin,u,v,dialogue,options={})=>b.cast(id,name,role,skin,b.cell(u,v),{
    faction:region,dialogue,...options})
  // One-off barks can also support a proper shop. Both receive their own
  // conversation ID and their own inventory and recognition state.
  const resident=(id,name,role,skin,u,v,text,options={})=>at(id,name,role,skin,u,v,short(root,id,text),options)
  const wear=(seed,fn)=>{
    const rand=mix(seed)
    b.paint((u,v,p)=>fn(u,v,rand(),p))
  }
  const lay=list=>list.map(row=>b.on(...row))
  const prompt=(id,u,v,dialogue,when,radius=1,apply)=>{
    m.triggers.push({id,cell:b.cell(u,v),radius,...dialogue&&{dialogue},...when&&{when},...apply&&{apply}})
  }
  return Object.assign(b,{at,resident,wear,lay,prompt})
}
export const workSite=(place,days,more={})=>({
  ...claim('work-'+place,more),minutes:days*1440,set:{...more.set,['work-'+place]:true},quest:job(place)
})
