import {loadKit} from '../render.mjs'
import {createSession} from '../session.mjs'
import * as X from '../project.mjs'
import {$} from '../forms.mjs'
import {project} from './world.mjs'
import * as Records from './records.mjs'
import {loadPanel} from './slots.mjs'

const params=new URL(location.href).searchParams
const dev=params.has('dev')
const storage={getItem:k=>localStorage.getItem(k),setItem:(k,v)=>localStorage.setItem(k,v)}
const seed=()=>crypto.getRandomValues(new Uint32Array(1))[0]
const host=$('host')
let alertTimer,root,dry,kit,repo,frame,live,field,active,baseCity,busy=false,queued=false,conflict=false
const app={get repo(){return repo},get busy(){return busy},get field(){return field},
  get live(){return live},get active(){return active},get root(){return root},
  get kit(){return kit},current,title,focus,flash,record,free,write,convert,resume,road,enter,home,checkpoint}
const panel=loadPanel(app)
function focus(){frame?.contentWindow?.focus()}
function flash(text){
  $('notice').textContent=text
  $('notice').hidden=false
  clearTimeout(alertTimer)
  alertTimer=setTimeout(()=>$('notice').hidden=true,4500)
}
function current(){return field?.map.title||live?.rules.districts[live?.location]?.title||'The Northern Frontier'}
function title(r){
  const place=r.location==='field'?X.page(root,r.field.visit.here).title:live.rules.districts[r.city.zoneId].title
  const minute=r.state.clockMin
  const time=[Math.floor(minute/60)%24,minute%60].map(n=>String(n).padStart(2,'0')).join(':')
  return [r.state.profile.name||'Thirteen',place,'Day '+(Math.floor(minute/1440)+1)+' · '+time].join('  /  ')
}
function free(){
  return !!(active&&live&&!busy&&live.free()&&!live.state.traps?.some(t=>t.armed&&t.id==='dynamite'))
}
function record(){
  X.ensure(free(),'Finish moving, talking or fighting before saving.')
  return Records.capture(live,active,field)
}
function convert(raw){
  const v=Records.readCampaign(raw)
  if(v?.v===21){
    const game=Records.fromDistrict(v,root,seed())
    // Old files may lack a zone identifier or character preset.
    if(!game.state.profile)game.state.profile=structuredClone(baseCity.state.profile)
    game.state.story??=structuredClone(baseCity.state.story)
    for(const d of game.state.drops||[])d.zoneId??='processingGate'
    game.city.zoneId??=v.state.room?'processingAnnex':'processingGate'
    return repo.unpack(JSON.stringify(game))
  }
  if(v?.format==='servants.journey'){
    return repo.unpack(JSON.stringify(Records.importField(raw,dry,root,kit.reg,seed(),baseCity)))
  }
  return repo.unpack(raw)
}
function write(id,manual=false){
  const next=record()
  repo.write(id,next)
  queued=false
  if(manual){live.sound('skillOk');flash((id==='quick'?'Quick save':'Journal saved')+' · '+current())}
  return next
}
function checkpoint(){queued=true}
function auto(){
  if(!queued||!free()||panel.open||conflict)return
  try{write('auto')}catch(e){conflict=true;flash('Automatic save paused · '+e.message)}
}
function quick(){
  if(busy||panel.open)return
  try{write('quick',true)}catch(e){flash(e.message)}
}
function road(){
  if(!free())return flash('Finish your current action first.')
  flash('The north road is watched. Your bond still holds.')
}
function started(){
  if(busy||!live)return
  active=Records.fromDistrict(live.serialize(),root,seed())
  field=null
  checkpoint()
}
function dismissed(cp){
  const v=active?.field?.visit
  if(field||!v?.away[cp.id]||cp.dead)return
  delete v.away[cp.id]
  v.dismissed[cp.id]=Records.formerCompanion(cp)
  checkpoint()
}
const hooks={started,menu:panel.menu,quick,road,dismissed,crossed(){if(!busy&&active)checkpoint()}}

async function engine(){
  const el=document.createElement('iframe')
  el.title='Servants of the Gate'
  const loaded=new Promise((ok,fail)=>{
    el.onload=ok
    el.onerror=()=>fail(Error('The district entry failed to load.'))
  })
  const query=new URLSearchParams({frontier:'1'})
  for(const k of ['quality','animation'])if(params.has(k))query.set(k,params.get(k))
  el.src='../playtest.html?'+query
  host.append(el)
  try{
    await loaded
    const bridge=await el.contentWindow.openDistrict(hooks)
    return [el,bridge]
  }catch(e){el.remove();throw e}
}
async function mountMap(id,restore,reentry=false){
  const options={direct:true,shared:true,active:id,restore,reentry,menu:panel.menu,save:quick,paused:()=>panel.open||busy,
    crossed:checkpoint,setup:s=>{s.openRoad=road}}
  const session=createSession(root,kit,frame,options)
  session.visit.minute=live.state.clockMin
  const {zone,blob}=await session.prepare()
  await live.launch(zone,blob,session)
  field=session
  active.location='field'
}
async function resume(save){
  if(busy)return
  busy=true
  $('starting').hidden=false
  $('message').textContent='Opening the district…'
  const old={frame,live,field,active,baseCity}
  let replacement
  try{
    const [next,bridge]=await engine()
    replacement=next
    frame=next;live=bridge;field=null
    baseCity=live.serialize()
    let errors=[]
    if(!repo){
      repo=Records.slotsFor(root,kit.reg,live.rules,storage,params.has('local')?'local':dev?'development':'release')
      try{({record:save,errors}=repo.latest())}
      catch{conflict=true;errors=['storage']}
    }
    if(save){
      active=repo.unpack(JSON.stringify(save))
      await live.restore(Records.legacy(active),active.location==='field')
      if(active.location==='field'){
        $('message').textContent='Returning to '+X.page(root,active.field.visit.here).title+'…'
        await mountMap(active.field.visit.here,active.field)
      }
    }else active=null
    old.frame?.remove()
    if(errors.length)flash('An unreadable record was kept. Use F7 to inspect prior saves.')
    else if(!active)flash('F7 opens travel records and imports earlier saves.')
    queued=false
  }catch(e){
    replacement?.remove()
    ;({frame,live,field,active,baseCity}=old)
    throw e
  }finally{
    busy=false
    if(frame){$('starting').hidden=true;focus()}
  }
}
// Enter the mapper on the current Servants instance. No district save, loot
// grant or second player is involved. Returning rebinds the district hooks.
async function enter(id,node='wells'){
  X.ensure(free()&&!field&&X.page(root,id),'Finish your current action before crossing.')
  const before=repo.unpack(JSON.stringify(record()))
  busy=true
  frame.inert=true
  try{
    active=structuredClone(before)
    const restore=active.field
    if(restore){
      const m=X.page(root,id)
      restore.visit.here=id
      restore.at={cell:m.spawn,dir:1,row:1}
    }
    await mountMap(id,restore,!!restore)
    active.road.at=node
    active.road.known[node]=true
    checkpoint()
  }catch(e){
    busy=false
    await resume(before)
    throw e
  }finally{busy=false;frame.inert=false;focus()}
}
async function home(){
  X.ensure(free()&&field,'Finish your current action before returning.')
  const next=record()
  next.location='city';next.road.at='city'
  await resume(next)
  checkpoint()
}
async function start(){
  const local=params.has('local')&&localStorage.getItem('servants.mapper.v1.project.saved.frontier')
  if(params.has('local'))X.ensure(local,'Save the frontier project in World Mapper first.')
  const base=await loadKit({lazy:true,stream:true,limit:256,budget:144*1048576})
  ;({root,dry}=await project(base.reg,local))
  kit={...base,reg:X.registry(base.reg,root)}
  await resume()
  if(dev)window.frontierTrial=app
  let last=performance.now()
  function tick(now){
    if(now-last>=60000){checkpoint();last=now}
    auto();requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
}
window.addEventListener('storage',e=>{
  if(repo&&(e.key===null||e.key.startsWith(repo.prefix))){conflict=true;flash('Another window changed a save. Automatic saving paused.')}
})
window.addEventListener('pagehide',()=>{checkpoint();auto()})
start().catch(e=>{$('message').textContent=e.message;console.error(e)})
