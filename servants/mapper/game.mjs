import * as X from './project.mjs'
import * as W from './world.mjs'
import {loadKit} from './render.mjs'
import {mount} from './play.mjs'
import {snapshot,repository,slots,limit} from './saves.mjs'
import {$,esc} from './forms.mjs'

const params=new URL(location.href).searchParams
const trial=window.__mapperFixture?Math.min(8,Math.max(0,parseInt(params.get('benchmark'),10)||0)):0
const panel=$('saves'),host=$('host'),label=$('result')
const slotNames={auto:'Automatic',quick:'Quick save',one:'Journal I',two:'Journal II',three:'Journal III'}
let root,kit,session,repo,starting=false,elapsed=0,queued=false,timer,conflict=false
function flash(message){
  $('notice').textContent=message
  $('notice').hidden=false
  clearTimeout(timer)
  timer=setTimeout(()=>$('notice').hidden=true,3200)
}
const frame=()=>host.querySelector('iframe')
function close(){
  panel.close()
  frame()?.contentWindow.focus()
}
function save(id){
  if(!session||starting||trial)return
  if(conflict&&id==='auto')return
  try{
    repo.write(id,snapshot(session))
    queued=false;elapsed=0
    if(id!=='auto'){
      close()
      session.api.sound('skillOk')
      flash(slotNames[id]+' · '+session.map.title)
    }
  }catch(e){
    if(id==='auto')conflict=true
    if(panel.open)label.textContent=e.message
    else flash(e.message)
  }
}
async function begin(save){
  starting=true
  close()
  $('starting').hidden=false
  $('message').textContent=save?'Returning to '+X.page(root,save.visit.here).title+'…':'Opening '+X.page(root).title+'…'
  try{
    session=await mount(host,root,kit,menu,root.entry,{
      direct:true,benchmark:trial,restore:save,menu,save:()=>saveQuick(),paused:()=>panel.open,
      crossed(){queued=true},
      tick(dt){
        if(!session||starting||conflict||trial)return
        elapsed+=dt
        if((queued||elapsed>60)&&session.api.free())writeAuto()
      }
    })
    if(trial||params.has('profile')){
      const {recorder,tour}=await import('./profile.mjs')
      const live=frame()
      const profile=window.fieldProfiler=recorder(live,{stall:params.get('stall'),scenario:trial?'dry-wells-227404':'manual'})
      if(trial)tour(live,trial,profile,flash).catch(fail)
      else flash('Frame sampling enabled · F9 exports a local report')
    }
    document.title=root.title+' · Servants of the Gate'
    elapsed=0;queued=false
    $('starting').hidden=true
  }finally{starting=false}
}
function saveQuick(){save('quick')}
function writeAuto(){save('auto')}
function info(v){
  const {minute,here}=v.visit
  return X.page(root,here).title+' · Day '+(Math.floor(minute/1440)+1)+' · '+
    [Math.floor(minute/60)%24,minute%60].map(x=>String(x).padStart(2,'0')).join(':')+
    ' · '+v.hero.hp+' HP · $'+v.hero.caps
}
const fail=e=>{$('message').textContent=e.message;$('starting').hidden=false}
function menu(){
  if(trial)return flash('Disposable trial · reload without benchmark for normal play.')
  if(!session||panel.open||starting)return
  $('where').textContent=root.title+'   /   '+session.map.title
  const free=session.api.canSave()&&!session.busy
  $('detail').textContent=free?'F6 saves here. F7 opens this list. Automatic saves follow travel and quiet play.':
    'Return to the field and finish your action before saving. Loading will replace the current session.'
  label.textContent=''
  $('export').disabled=!free
  panel.showModal()
  try{
    $('list').innerHTML=slots.map(id=>{
      const {record:r,error}=repo.read(id)
      const prior=repo.read('prior.'+id)
      const head=esc(slotNames[id])+(r?' · '+esc(info(r)):'')
      const time=r?new Date(r.updated).toLocaleString():error?'Unreadable · '+error:'Empty'
      return '<article><div><strong>'+head+'</strong><small>'+esc(time)+'</small></div>'+
        (prior.record?'<button data-load="prior.'+id+'" title="'+esc(info(prior.record))+'">Previous</button>':'')+
        (r?'<button data-load="'+id+'">Load</button>':'')+
        (['quick','auto'].includes(id)?'':'<button data-save="'+id+'"'+(free?'':' disabled')+'>Save</button>')+'</article>'
    }).join('')
    for(const b of panel.querySelectorAll('[data-save]'))b.onclick=()=>{
      const id=b.dataset.save
      if(!repo.read(id).record||confirm('Replace this entry? You can still load its previous version.'))save(id)
    }
    for(const b of panel.querySelectorAll('[data-load]'))b.onclick=()=>{
      const {record,error}=repo.read(b.dataset.load)
      if(record)begin(record).catch(fail)
      else label.textContent=error||'That slot is empty.'
    }
  }catch(e){label.textContent='Local storage unavailable. Export to a file instead. '+e.message}
}
$('new').onclick=()=>{
  if(confirm('Begin a new journey? Quick and journal slots stay intact. Future automatic saves will follow this journey.'))begin().catch(fail)
}
$('close').onclick=close
panel.oncancel=()=>frame()?.contentWindow.focus()
$('export').onclick=()=>{
  try{
    const v=snapshot(session)
    const raw=JSON.stringify(v,null,2)
    repo.unpack(raw)
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob([raw],{type:'application/json'}))
    a.download=root.id+'-'+v.updated+'.journey.json'
    a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),4000)
    label.textContent='Exported · '+info(v)
  }catch(e){label.textContent=e.message}
}
$('import').onclick=()=>$('source').click()
$('source').onchange=async()=>{
  const file=$('source').files[0]
  if(!file)return
  $('source').value=''
  try{
    X.ensure(file.size<=limit,'File too large')
    const record=repo.unpack(await file.text())
    if(confirm('Load this journey? '+info(record)))await begin(record)
  }catch(e){label.textContent=e.message}
}
window.addEventListener('pagehide',()=>{
  if(!starting&&session?.api.free()&&!session.busy&&!panel.open)writeAuto()
})
async function start(){
  const local=params.get('local')
  if(local)X.ensure(W.validId(local),'Invalid project ID')
  const site=params.get('survey')
  const [base,source]=await Promise.all([loadKit({survey:!!site||local?.startsWith('survey-'),lazy:true,stream:true,limit:256,budget:144*1048576}),local?
    (local.startsWith('survey-')?import('./regional-store.mjs').then(m=>m.savedFrontier(local)):
    localStorage.getItem('servants.mapper.v1.project.saved.'+local)):site?import('./survey/load.mjs').then(m=>m.readSite(site)):fetch('./dry-wells.json').then(r=>r.text())])
  root=X.decode(source,base.reg)
  const jump=site&&root.survey===1&&params.has('level')
  if(jump){
    const m=X.page(root,params.get('level'))
    X.ensure(m?.survey,'Unknown survey level')
    root.entry=m.id
    if(params.has('at')){
      const hex=params.get('at').split(',').map(Number)
      const scene=W.compile(m,base.reg)
      X.ensure(X.coord(hex)&&scene.byHex.get(String(hex))?.near.length,'Occupied or missing hex. Go back to the survey and choose a different point.')
      m.spawn=hex
    }
  }
  X.ensure(X.isProject(root)&&(!local||root.id===local),'Save a connected project before playing it.')
  kit={...base,reg:X.registry(base.reg,root)}
  $('title').textContent=root.title
  const storage={getItem:k=>localStorage.getItem(k),setItem:(k,v)=>localStorage.setItem(k,v)}
  repo=repository(root,kit.reg,storage,local?'local':'release')
  let errors=[],record
  try{if(!trial&&!jump)({record,errors}=repo.latest())}catch{conflict=true;errors=['storage']}
  window.addEventListener('storage',e=>{
    if(e.key===null||e.key.startsWith(repo.prefix)){conflict=true;flash('Saves changed in another window. Automatic saving paused.')}
  })
  await begin(record)
  if(errors.length)flash(record?'Recovered a readable entry. Check prior saves with F7.':'Some saves were unreadable. Use F7 to import a copy.')
}
start().catch(fail)
