import {bind} from './charter/story.mjs'
import {toll} from './charter/yard.mjs'
import {savedFrontier} from '../regional-store.mjs'
import {supplyLines} from './winter.mjs'
import {settle,settlementFacts} from './accrual.mjs'
import {loadKit} from '../render.mjs'
import {createSession,anticipate} from '../session.mjs'
import * as X from '../project.mjs'
import {$} from '../forms.mjs'
import {project} from './world.mjs'
import * as Records from './records.mjs'
import {createAppeal,leavesCity,appealEffect} from './bond.mjs'
import {tripController,roadFacts,consequences} from './stops.mjs'
import {roadGate} from './arrival.mjs'
import {station,position} from './bearing.mjs'
import {underGlass,arrive,patch} from './explore.mjs'
import {retireRange} from './range.mjs'
import {outdoors} from './camps.mjs'
import {atlas} from './atlas.mjs'
import * as A from './almanac.mjs'
import * as C from './clearance.mjs'
import * as R from './roads.mjs'
import {esc} from '../forms.mjs'
import {loadPanel} from './slots.mjs'

const params=new URL(location.href).searchParams
const survey=params.get('m01')==='1'
const charter=survey||params.get('f06')==='1'
const rebuild=survey?'m01':charter?'f06':params.get('f05')==='1'
const dev=params.has('dev')
const storage={getItem:k=>localStorage.getItem(k),setItem:(k,v)=>localStorage.setItem(k,v),removeItem:k=>localStorage.removeItem(k)}
const seed=()=>crypto.getRandomValues(new Uint32Array(1))[0]
const host=$('host')
let timing,alertTimer,root,dry,kit,repo,frame,live,field,active,baseCity,busy=false,queued=false,conflict=false
const app={get repo(){return repo},get autoPaused(){return conflict},get busy(){return busy},get field(){return field},
  get live(){return live},get active(){return active},get root(){return root},
  get kit(){return kit},current,title,focus,flash,record,free,canSave,write,convert,resume,road,enter,home,checkpoint,auto}
const panel=loadPanel(app)
Object.assign(app,{quick,menu:panel.menu,slotsOpen:()=>panel.open,locked,land,camp,advance,orders,bindOrders,prepareRoad})
Object.assign(app,tripController(app,crossOver),createAppeal(app))
const chart=atlas(app,dev)
function focus(){if(chart.open)$('road').focus();else frame?.contentWindow?.focus()}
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
  const trip=r.road.trip
  const address=underGlass(r.road)?(trip?.to?'To '+root.routes.sites[trip.to].title:station(position(root.routes,r.road))):place
  return [r.state.profile.name||'Thirteen',address,
    r.road.filed!=null?A.watch(r.road,minute):'Day '+(Math.floor(minute/1440)+1)+' · '+time].join('  /  ')
}
function free(){
  return !!(active&&live&&!busy&&live.free()&&!live.state.traps?.some(t=>t.armed&&t.id==='dynamite'))
}
function canSave(){
  return !!(active&&live&&!busy&&live.canSave()&&!field?.busy)
}
function record(){
  X.ensure(canSave(),'Wait for an idle player turn before saving.')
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
  if(busy||panel.open)return 'Wait for the crossing or close Records before saving.'
  try{write('quick',true)}catch(e){
    const reason='Could not save · '+e.message
    flash(reason)
    return reason
  }
}
function road(method){
  if(!free())return flash('Finish your current action first.')
  if(active.road.filed==null){
    if(field)return flash(field.map.id==='chain'?'Break the chain and follow the white line east.':'This import is a local visit. Resume a district record to start a journey.')
    if(!live.state.story?.act1Outcome||live.state.story.imprisoned)return flash('Vault City’s north road is under watch — settle your bond at the Auction before leaving.')
    if(!['vcCouncil','vcCouncilChamber','processingGate','outerCourtyard'].includes(live.location))return flash('Reach the Courtyard, gate or chamber first.')
    return app.offer()
  }
  if(field?.map?.inland)return flash('Walk back to '+root.routes.sites[field.map.site].title+' to take the road.')
  chart.show(method)
}
// F2 remains a survey command. Only a completed, paid grid order may
// withdraw from combat. Validate the live stop, campaign and story first.
function border(edge,withdraw){
  if(busy||panel.open||chart.open||field?.busy||live.state.traps?.some(t=>t.armed&&t.id==='dynamite')){
    live.warn('Finish your current action first.')
    return false
  }
  const r=active.road
  if(r.filed==null){
    if(live.battle()){
      live.warn('The road is under watch. Finish combat and settle the Auction first.')
      return false
    }
    road()
    return true
  }
  const stop=restriction(),call=R.currentCall(r)
  if(stop){live.warn(stop);return false}
  if(call&&!app.atRoadEdge(call,edge)||!call&&edge.trail&&r.survey?.local!==field?.map.id){
    live.warn('That crossing does not lead to the current route.')
    return false
  }
  if(live.battle())withdraw()
  if(call)app.leaveEdge(call)
  chart.show()
  checkpoint()
  return true
}
function advance(minutes){
  live.time(minutes)
  if(field){
    field.visit.minute=live.state.clockMin
    if(!active.road.trip)field.shift?.()
  }
}
function locked(){
  if(!free()||live.engaged())return 'Lose your pursuers first.'
  return restriction()
}
function restriction(){
  const r=active.road
  if(r.events.crossed&&!r.events.fitch&&field?.map.id==='scales')return 'Get past the Title Guild riflemen first — deal with Barnaby Fitch or slip through the pipe gallery.'
  if(field?.visit.flags.watching)return 'The guard watch has locked the door inside — settle this first.'
  if(field?.visit.flags.purging)return 'The reactor air test is still running.'
  if(field?.visit.flags.shutters)return 'The bank shutters are down. Find a way out of the hall.'
  if(field?.visit.flags['m-dark'])return 'Settle the night watch at the dry barn before leaving Modoc.'
  if(field?.map?.inland)return 'Return to the northern road before leaving the district.'
  if(field&&field.map.elevation<0)return 'Come up to the surface first.'
  if(!field&&!['processingGate','outerCourtyard'].includes(live.location)&&!dev)return 'Return to the gate or the Courtyard to travel.'
  return ''
}
function orders(){
  const r=active.road
  if(!r.sweeps)return ''
  const [season,...receipts]=supplyLines(r,live.state.story,live.state.clockMin)
  const freight=season?'<details id="freight" class="small"><summary>'+esc(season)+'</summary>'+
    receipts.map(line=>'<div>'+esc(line)+'</div>').join('')+'</details>':''
  return freight+A.blocks.map(([id,label,town])=>{
    const wave=r.sweeps[id],result=wave?.state
    if(!r.visits[town]&&!result&&!r.events['aid-'+town])return ''
    const pending=result==='launched'
    const time=pending?' · '+A.span(wave.at+360-live.state.clockMin)+' to clear':''
    const report=(pending||!result?r.orders[id]:result)||(pending?'incoming':'no standing order')
    const actions=C.responses(app,id).map(opt=>'<button class="northAction" data-rescue="'+id+
      '" data-action="'+opt.act+'">'+esc(opt.label)+'</button>').join('')
    return '<div class="small">'+esc(label+' · '+report+time)+actions+'</div>'
  }).join('')
}
function bindOrders(draw){
  for(const btn of document.querySelectorAll('[data-rescue]'))btn.onclick=()=>{
    C.arrange(app,btn.dataset.rescue,btn.dataset.action)
    draw()
  }
}
function clock(now){
  if(busy||!active||active.road.filed==null)return
  const news=A.sync(active.road,now)
  if(root.charter)toll(active.road,live.state,field?.visit||active.field?.visit,advance)
  if(!news.length&&field?.visit.here==='platform'&&now>=active.road.filed+80*A.DAY)settlementFacts(app,field)
  if(news.length){
    if(active.road.events.receipt)live.state.story.trial_tonnes=2
    if(field){
      // Publish the road conditions on the same tick as their notice.
      // Waiting through ration day must agree with saving and returning.
      roadFacts(app,field)
      settlementFacts(app,field)
    }
    C.disposition(app)
    if(!chart.open)flash(news.at(-1)+' · F2 for the road book.')
    checkpoint()
  }
}
async function crossOver(id,node,entry){
  const map=X.page(root,id)
  X.ensure(map,'Unknown overland arrival')
  if(!field)await enter(id,node,entry)
  else X.ensure(await field.fromRoad(id,entry||map.spawn),'The road is blocked')
}
async function camp(){
  const r=active.road,stop=locked()
  X.ensure(!stop&&!r.survey?.local&&!R.currentCall(r)&&r.trip?.mode!=='freight'&&
    (r.survey?.camp||r.trip?.done),stop||'Put a little distance between you and town first.')
  const id=patch(root.routes,position(root.routes,r))
  await crossOver(id,r.at)
  active.road.survey.local=id
  checkpoint()
  flash(current()+' · F2 to see your bearing again.')
}
async function land(node){
  const site=root.routes.sites[node]
  const gate=roadGate(root.routes,active.road.trip,root.edition===5?X.page(root,site.map):null)
  const lane=gate?.via&&X.page(root,gate.via)
  await crossOver(lane?.id||site.map,node,lane?{cell:lane.spawn}:gate)
  const r=active.road
  A.sync(r,live.state.clockMin)
  arrive(root.routes,r,live.state.clockMin)
  if(node==='modoc'&&root.routes.sites.redding.map)R.discover(r,'redding',live.state.clockMin,'A long line of empty stock cars points the way to Redding.')
  checkpoint()
  flash(site.title+(gate?' · '+gate.title:'')+' · F2 for the road book.')
}
function started(){
  if(busy||!live)return
  active=Records.fromDistrict(live.serialize(),root,seed())
  if(survey)active.m01=1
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
let approach
function adjacentDistrict(id,session){
  if(id===root.routes.sites.city?.map&&params.get('prefetch')!=='local'){
    live.prepareDistrict('outerCourtyard',session.bitmaps)
  }
}
function prepareRoad(id){
  if(field){
    field.scoutRoad(id)
    adjacentDistrict(id,field)
    return
  }
  if(!id||busy||!live||approach?.id===id||params.get('prefetch')==='local')return
  const owner=frame,job=approach={id}
  const valid=()=>approach===job&&!busy&&!field&&frame===owner&&owner.isConnected
  requestAnimationFrame(async()=>{
    if(!valid())return
    const start=performance.now()
    try{
      await anticipate(root,kit,owner,live,active?.field?.visit,id,valid)
      if(valid())timing?.mark('prepare departure',start,id)
    }catch{
      // The normal arrival path checks and retries every required asset.
      if(approach===job)approach=null
    }
  })
}
const pilot=params.get('pilot')==='1'
const hooks={charter,border,gateClosed:()=>C.gateClosed(active?.road),evacuated:(map,key)=>C.evacuated(active?.road,map,key),
  crossed(){if(!busy&&active){C.disposition(app);checkpoint()}},
  pilot:rebuild?()=>({kit,drafts:root.maps.filter(m=>m.district),edition:5}):pilot?()=>({kit}):null,paused:()=>busy||panel.open||chart.open||!!field?.busy,offer:app.offer,
  standing:()=>active?.road.filed!=null?R.status(live.state,active.road):null,
  prepareRoad,clock,watch:()=>active?.road.filed!=null&&A.watch(active.road,live.state.clockMin),started,menu:panel.menu,quick,road,dismissed,homePost:id=>!field&&!!active?.field?.visit?.away[id]}

async function engine(){
  const el=document.createElement('iframe')
  el.title='Servants of the Gate'
  const loaded=new Promise((ok,fail)=>{
    el.onload=ok
    el.onerror=()=>fail(Error('The district entry failed to load.'))
  })
  const query=new URLSearchParams({frontier:'1'})
  for(const k of ['quality','animation','decode'])if(params.has(k))query.set(k,params.get(k))
  el.src='../playtest.html?'+query
  host.append(el)
  try{
    await loaded
    const bridge=await el.contentWindow.openDistrict(hooks)
    return [el,bridge]
  }catch(e){el.remove();throw e}
}
async function mountMap(id,restore,reentry=false,entry){
  const options={direct:true,shared:true,active:id,restore,reentry,gate:entry?.cell,menu:panel.menu,save:quick,paused:()=>panel.open||chart.open||busy,
    crossed:()=>{
      // A local exit charges its minutes after the map has been mounted.
      // The scales witness arrival at the end of that crossing.
      leavesCity(session,active.road)
      roadFacts(app,session)
      settlementFacts(app,session)
      checkpoint()
    },setup:s=>{
      s.openRoad=road
      s.evacuated=(key,map)=>C.evacuated(active.road,map,key)&&!s.visit.deaths[key]
      s.entered=()=>{
        retireRange(s.visit,s.api.state,s.visit.here)
        adjacentDistrict(s.visit.here,s)
        if(!s.busy)leavesCity(s,active.road)
        roadFacts(app,s)
        settlementFacts(app,s)
        C.volunteers(active.road,s)
        if(field===s)C.disposition(app)
      }
      s.applied=e=>{
        consequences(app,s,e)
        settle(app,s,e)
        appealEffect(app,s,e)
        C.volunteers(active.road,s)
        checkpoint()
      }
      bind(s,active.road)
    }}
  const session=createSession(root,kit,frame,options)
  session.visit.minute=live.state.clockMin
  // On a district crossing there is no previous mapper session to scout.
  // Warm the incoming cast at the same time as the new floor and graph.
  const source=frame
  live.preload(X.page(root,id),session.bitmaps,()=>source===frame&&source.isConnected).catch(()=>{})
  adjacentDistrict(id,session)
  const begin=performance.now()
  const {zone,blob}=await session.prepare()
  timing?.mark('room preparation',begin,id)
  if(entry&&!entry.cell){
    const start=zone.mapper.scene.byHex.get(entry.join(','))
    X.ensure(start,'Unavailable road entrance')
    zone.start=[start.x,start.y]
  }
  const loaded=performance.now()
  await live.launch(zone,blob,session)
  timing?.mark('attach field',loaded,id)
  field=session
  active.location='field'
  C.disposition(app)
}
async function resume(save,continueRuling=true){
  if(busy)return
  busy=true
  $('starting').hidden=false
  $('message').textContent='Opening the district…'
  const begin=performance.now()
  approach=null
  const old={frame,live,field,active,baseCity}
  let replacement,autoload=false,problem
  try{
    const [next,bridge]=await engine()
    timing?.mark('load engine',begin)
    replacement=next
    frame=next;live=bridge;field=null
    baseCity=live.serialize()
    let errors=[]
    if(!repo){
      const scope=pilot?(dev?'trial-apron':'apron'):params.has('local')?'local':dev?'development':'release'
      repo=Records.slotsFor(root,kit.reg,live.rules,storage,survey?'m01-'+scope:charter?'f06-'+scope:root.edition===5?'f05-'+scope:scope)
      try{
        ;({record:save,errors}=repo.latest())
        autoload=!!save
      }
      catch{conflict=true;errors=['storage']}
    }
    if(save){
      active=repo.unpack(JSON.stringify(save))
      const read=performance.now()
      await live.restore(Records.legacy(active),active.location==='field')
      timing?.mark('restore district',read,live.location)
      if(active.location==='field'){
        $('message').textContent='Returning to '+X.page(root,active.field.visit.here).title+'…'
        await mountMap(active.field.visit.here,active.field)
        live.resumeTurn(active.state)
      }else C.disposition(app)
    }else active=null
    if(chart.open)chart.dismiss()
    timing?.attach(frame,live)
    old.frame?.remove()
    timing?.mark(old.field&&!field?'return to city':save?'resume':'new game',begin,field?.map.id||live.location)
    if(errors.length)flash('An unreadable record was kept. Use F7 to inspect prior saves.')
    else if(!active){
      // The travel tip sits across the character editor's age and sex
      // controls at laptop sizes. Dismiss just this tip on first input.
      flash('F7 opens travel records and imports earlier saves.')
      const tip=alertTimer
      const dismiss=()=>{if(tip===alertTimer)$('notice').hidden=true}
      for(const type of ['pointerdown','keydown'])
        frame.contentWindow.addEventListener(type,dismiss,{once:true,capture:true})
    }
    queued=false
  }catch(e){
    replacement?.remove()
    ;({frame,live,field,active,baseCity}=old)
    if(!autoload)throw e
    problem=e.message||'Restore interrupted'
  }finally{
    busy=false
    if(frame){$('starting').hidden=true;focus()}
    if(active&&underGlass(active.road))chart.show()
  }
  if(problem){
    // The slot parsed but its world could not be attached. Keep the files
    // untouched and open Records over Intake. A second failure (the engine
    // itself is unavailable) must surface to the launcher, never loop.
    conflict=true
    await resume(null)
    panel.menu()
    $('result').textContent='Could not reopen the last visit. Try Previous or another slot. '+problem
  }else if(continueRuling&&save&&!field&&!live.battle()&&['vcCouncil','vcCouncilChamber','processingGate','outerCourtyard'].includes(live.location)){
    // Older district saves can already hold a verdict without a road record.
    app.offer()
  }
}
// Enter the mapper on the current Servants instance. No district save, loot
// grant or second player is involved. Returning rebinds the district hooks.
async function enter(id,node='wells',entry){
  X.ensure(free()&&!field&&X.page(root,id),'Finish your current action before crossing.')
  const begin=performance.now()
  approach=null
  const before=repo.unpack(JSON.stringify(record()))
  busy=true
  frame.inert=true
  try{
    active=structuredClone(before)
    const restore=active.field
    if(restore){
      const m=X.page(root,id)
      retireRange(restore.visit,active.state,null)
      restore.visit.here=id
      restore.at={cell:m.spawn,dir:1,row:1}
    }
    await mountMap(id,restore,!!restore,entry)
    timing?.residents(field)
    timing?.mark('leave city',begin,id)
    active.road.at=node
    active.road.known[node]=true
    checkpoint()
  }catch(e){
    busy=false
    await resume(before,false)
    throw e
  }finally{busy=false;frame.inert=false;focus()}
}
async function home(district){
  X.ensure(free()&&field,'Finish your current action before returning.')
  const original=record()
  const next=structuredClone(original)
  if(district){
    const [x,y]=live.rules.districts[district].start
    next.city={zoneId:district,player:{x,y,dir:1,row:1}}
    next.state.room=false
    next.state.story.outsideReturn=true
    // Keep the real origin. travelToZone places a travelling hire when
    // the zone changes, but leaves a waiting hire at the saved coordinates.
  }
  next.location='city';next.road.at='city'
  // Use exactly the same validation and district restore as a file import.
  // Only this one settled boundary can keep the engine. A slot load or a
  // damaged binding still goes through the replace-on-success frame path.
  if(params.get('return')==='fresh')await resume(next)
  else{
    const begin=performance.now()
    const checked=repo.unpack(JSON.stringify(next))
    busy=true
    frame.inert=true
    try{
      timing?.finish()
      active=checked
      await live.restore(Records.legacy(checked),false,true)
      field=null
      C.disposition(app)
      if(chart.open)chart.dismiss()
      timing?.attach(frame,live)
      timing?.mark('return to city',begin,live.location)
    }catch(e){
      busy=false
      timing?.mark('replace after failed return',begin)
      try{await resume(next)}
      catch{await resume(original);throw e}
      flash('Reopened the district in a clean session.')
    }finally{busy=false;frame.inert=false;focus()}
  }
  checkpoint()
}
async function start(){
  if(params.has('profile')){
    const {monitor}=await import('./monitor.mjs')
    timing=monitor(app,params.get('stall'))
    window.journeyProfiler={report:timing.report}
  }
  const begin=performance.now()
  const local=params.has('local')&&await savedFrontier(rebuild)
  if(params.has('local'))X.ensure(local,'Save the frontier project in World Mapper first.')
  const base=await loadKit({lazy:true,survey,stream:true,limit:256,budget:144*1048576})
  ;({root,dry}=await project(base.reg,local,rebuild))
  X.ensure((root.edition===5)===!!rebuild&&(root.charter===1)===charter&&(root.m01===1)===survey,'Open this project with the matching campaign launcher.')
  if(rebuild)document.title=charter?root.title:'Northern Frontier · F05'
  kit={...base,reg:X.registry(base.reg,root)}
  if(survey){
    const {loadDesert}=await import('./desert.mjs')
    const {loadHighlands,loadCoasts}=await import('./highlands.mjs')
    const {loadRuins}=await import('./ruins.mjs')
    const read=async name=>{
      const res=await fetch(new URL('../kit/survey/sites/survey-'+name+'.json',import.meta.url))
      if(!res.ok)throw Error('Missing encounter survey '+name)
      return res.json()
    }
    await Promise.all([loadDesert(root,read),loadHighlands(root,read),loadRuins(root,read),loadCoasts(root,read)])
  }
  outdoors(root,kit.reg)
  if(survey)outdoors((await import('../survey/edition.mjs')).earlier(root),kit.reg)
  timing?.mark('catalog and regions',begin)
  chart.warm()
  if(survey){
    // The city desk needs the same set in installTown. Overlap local
    // decodes with frame startup. prepare() joins in-flight requests,
    // handles missing art on demand and never starts a second simulation.
    kit.prepare(root.maps.filter(m=>m.district).flatMap(m=>X.manifest(m,kit.reg).pieces)).catch(()=>{})
  }
  await resume()
  if(dev){
    app.testWire=()=>{
      X.ensure(free(),'Finish moving first.')
      A.docket(active.road,live.state)
      R.discover(active.road,'wells',live.state.clockMin)
      checkpoint()
    }
    window.frontierTrial=app
  }
  let last=performance.now()
  function tick(now){
    if(now-last>=60000){checkpoint();last=now}
    app.continueJourney()
    auto();requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
}
window.addEventListener('storage',e=>{
  if(repo&&(e.key===null||e.key.startsWith(repo.prefix))){conflict=true;flash('Another window changed a save. Automatic saving paused.')}
})
window.addEventListener('pagehide',()=>{checkpoint();auto()})
start().catch(e=>{$('message').textContent=e.message;console.error(e)})
