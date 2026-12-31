// A sweep concerns a residential block, never the whole settlement.
// The travelling record owns its outcome. Populate bodies only when the
// corresponding map is active, using the ordinary actor and marker paths.
import {refreshDelegation} from './continuity.mjs'
import {blocks,announce} from './almanac.mjs'

export const blocksOnFoot={
  stacks:{map:'stacksTenements',town:'city',group:['stServant1','stServant2','stServant3'],
    watch:'Rig the laundry-chute alarm bell to hold the Stacks.',escape:'Lead residents down the laundry stairs to the yard.'},
  outer:{map:'outerCourtyard',town:'city',group:['barracksServant','yardRes1','yardServ1'],
    watch:'Bar the barracks shutters along the service road.',escape:'Hide the barracks families in outgoing freight wagons.'},
  housing:{map:'harp',town:'gecko',group:['g-tess','g-tod','g-ruby','g-poe'],
    watch:'Vent bathhouse steam across the bunks to block the flamers.',escape:'Lead both shifts out along the warm steam pipe.'},
  creek:{map:'creek',town:'modoc',group:['m-net','m-sam','m-lee'],
    watch:'Have the bridge crew drop the creek planks.',escape:'Guide the wedding party up the dry irrigation ditch.'},
  mine:{map:'beds',town:'redding',group:['r-duck','r-tat','r-rent'],
    watch:'Have the hoist crew block the grade with an empty ore car.',escape:'Move the sleeping mine shift safely into the side drift.'}
}
const listings=Object.entries(blocksOnFoot)
const area=(app,id)=>blocksOnFoot[id].map===(app.field?.map?.id||(app.live.block==='stacksTenements'?app.live.block:app.live.location))
export const gateClosed=r=>!!(r?.events.gate&&!r.events.gateHeld)
const stateOf=(r,id)=>r?.sweeps?.[id]?.state
export function evacuated(r,map,actor){
  if(!r?.events.dispatch)return false
  for(const [id,b] of listings)
    if(b.map===map&&b.group.includes(actor)&&stateOf(r,id)==='evacuated')return true
  return false
}
export function volunteers(r,session){
  const v=session.visit,f=v.flags,d=v.deaths
  if(!r?.orders)return
  // A particular agreement supplies one crew once. A revisit or another
  // conversation with the same person cannot regenerate a spent order.
  if(f['g-sheets']&&f['beds-safe']&&!d['g-tess']&&!r.orders.housing)r.events['aid-gecko']=true
  if(['wire','hand'].includes(f['r-bell'])&&!d['r-bess']&&!r.orders.mine)r.events['aid-redding']=true
}
function hasWatch(app,id){
  const f=app.field?.visit.flags||{},d=app.field?.visit.deaths||{}
  switch(id){
    case 'stacks': case 'outer':return !!app.active.road.events.delegation
    case 'housing':return f['g-title']==='pinned'&&f['g-sheets']&&!d['g-tess']
    case 'creek':return f['m-bridge']&&f['m-oren-safe']&&!f['m-armed']
    case 'mine':return f['r-bell']==='wire'&&!d['r-bess']
  }
}
export function responses(app,id){
  const r=app.active.road,site=blocksOnFoot[id],wave=r.sweeps?.[id]
  if(!site||!r.orders||r.orders[id]||wave&&wave.state!=='launched')return []
  if(site.town==='city')refreshDelegation(r,app.live.state)
  const opts=[]
  if(r.events['aid-'+site.town]&&!r.events['crew-sent-'+site.town])opts.push({id,act:'crew',cost:0,label:'Send the pledged rescue crew.'})
  if(!area(app,id)||r.trip||r.survey?.camp||!app.free()||app.live.engaged())return opts
  if(!wave&&!r.events.survey&&!r.events['mark-'+site.town])return opts
  const left=wave?wave.at+360-app.live.state.clockMin:Infinity
  if(left>90)opts.push({id,act:'lead',cost:90,label:site.escape+' 90 min'})
  if(left>180&&hasWatch(app,id))opts.push({id,act:'stand',cost:180,label:site.watch+' Stand watch · 3 hr'})
  return opts
}
export function arrange(app,id,act){
  const action=responses(app,id).find(q=>q.act===act)
  if(!action)return false
  const r=app.active.road,[,label,town]=blocks.find(x=>x[0]===id)
  if(action.cost)app.advance(action.cost)
  // A dispatch may have launched while the route was being marked. A
  // completed sweep at the same minute as the order has priority.
  if(r.sweeps[id]&&r.sweeps[id].state!=='launched'||r.orders[id])return false
  if(act==='crew'){
    r.events['aid-'+town]=false
    r.events['crew-sent-'+town]=true
  }
  r.orders[id]=act==='stand'?'defended':'evacuated'
  announce(r,app.live.state.clockMin,label+' · '+(act==='crew'?'The pledged crew evacuates the families.':
    act==='stand'?'Watch posted at both ends — nobody gets caught alone.':'Everyone made it out along the escape route.'))
  app.checkpoint()
  return true
}
export function disposition(app){
  const r=app.active?.road
  if(!r?.sweeps)return
  const {field,live}=app,s=live.state
  let changed=false
  for(const [id,b] of Object.entries(blocksOnFoot)){
    const result=stateOf(r,id)
    if(!result||result==='launched')continue
    s.story.clearance??={}
    s.story.clearance[id]=result
    // The harvest vote and local memorials can be held elsewhere. Update
    // their list of surviving households before anyone revisits the block.
    const visit=field?.visit||app.active.field?.visit
    if(result==='lost'&&b.town!=='city'&&visit){
      const cast=app.root.maps.find(m=>m.id===b.map)?.actors||[]
      for(const key of b.group)if(cast.some(a=>a.id===key))visit.deaths[key]=true
    }
    if(!area(app,id))continue
    if(result==='lost'){
      for(const key of b.group){
        const t=field?field.api.actor(key):live.actor(key,live.location)
        if(!t||t.dead)continue
        // Neither a kill by the player nor a fresh source of guns or money.
        Object.assign(t,{hp:0,dead:true,death:'back',hostile:false,xpGiven:true,caps:0,loot:{},
          weapon:null,rounds:0,hitT:0,fallT:10,fallDone:true,movingPose:0,attackPose:null})
        if(field)field.visit.deaths[key]=true
        live.sync(t)
        changed=true
      }
    }
    if(result==='evacuated')changed=true
  }
  if(changed)live.markers()
}
