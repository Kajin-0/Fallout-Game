// Detached proposals never enter project history, autosave or F5 until Apply.
import {capabilities,specification,version,defaults,siteOptions} from './location-spec.mjs'
import {eras,atEra,latest} from './loc02/eras.mjs'
import {conditions,conditionSet} from './loc02/conditions.mjs'
import {purposes,uses} from './loc02/programs.mjs'
import {choices,profiles,landscape,building,settlement,facility} from './location-brief.mjs'
import {frameField,suitability,routes,landings} from './loc02/preview.mjs'
import * as X from './project.mjs'
import {compilePlay} from './world.mjs'
import {artwork} from './render.mjs'
import {viewport} from './viewport.mjs'

const $=id=>document.getElementById(id)
const store='servants.mapper.v1.references.location'
const presets=[...capabilities,...choices]
const selected=id=>presets.find(c=>c.recipe===id)
const options=()=>[...new Set(presets.map(c=>c.group))].map(group=>
  '<optgroup label="'+group+'">'+presets.filter(c=>c.group===group).map(c=>
    '<option value="'+c.recipe+'">'+c.label+'</option>').join('')+'</optgroup>').join('')
function audit(root,base,signal){
  return new Promise((resolve,reject)=>{
    const worker=new Worker(new URL('./survey-worker.mjs',import.meta.url),{type:'module'})
    function finish(error,data){
      signal.removeEventListener('abort',cancel)
      worker.terminate()
      if(error)reject(Error(error))
      else resolve(data)
    }
    const cancel=()=>finish('Cancelled')
    signal.addEventListener('abort',cancel)
    worker.onmessage=({data})=>finish(data.error,data.data)
    worker.onerror=()=>finish('Survey check failed.')
    try{worker.postMessage({root,base})}catch(e){finish(e.message)}
  })
}

export function locationBuilder(api){
  const {state,render}=api
  let opened=false,cell,job,proposal,service,note='',drag
  let recipe='terrain/road',seed='227404',site=defaults()
  let era=latest,stage='streets',condition=conditionSet()
  let purpose='saloon',profile='rocky_valley',time='day',dressing='0',exclude=[]
  const isField=()=>recipe===landscape.recipe
  const isTown=()=>recipe.startsWith('town/')
  const scope=()=>{
    if(!isTown())return selected(recipe)
    const cap=settlement.stages.find(s=>s.id===stage)
    return cap.eras?{...cap,maps:atEra(era).maps}:cap
  }
  const isParcel=()=>recipe===building.recipe
  const isFacility=()=>recipe===facility.recipe
  const shared=()=>isField()||isTown()||isParcel()||isFacility()
  function load(data){
    const spec=specification(JSON.parse(data))
    recipe=spec.recipe
    stage=spec.stage||'streets'
    era=spec.era||latest
    condition=conditionSet(spec.conditions)
    purpose=spec.purpose||'saloon'
    profile=spec.profile||'rocky_valley'
    time=spec.time||'day'
    dressing=String(spec.dressing||0)
    exclude=spec.exclude||[]
    site=spec.site||defaults()
    seed=String(spec.seed)
  }
  try{load(localStorage.getItem(store))}catch{}
  const current=()=>{
    if(!/^(0|[1-9]\d*)$/.test(seed))throw Error('Use whole decimal digits without leading zeroes.')
    if(isFacility())return specification({version:2,recipe,seed:Number(seed),time})
    if(isParcel())return specification({version:2,recipe,seed:Number(seed),purpose,time})
    if(shared()){
      if(!/^(0|[1-9]\d*)$/.test(dressing))throw Error('Use decimal digits for dressing.')
      if(isTown())return specification({version:2,recipe,stage,seed:Number(seed),time,dressing:Number(dressing),
        ...(scope().eras&&{era}),...(scope().conditions&&{conditions:condition})})
      return specification({version:2,recipe,profile,seed:Number(seed),time,dressing:Number(dressing),exclude})
    }
    return specification({version,recipe,seed:Number(seed),...(recipe.startsWith('site/')?{site}:{})})
  }
  function reflect(text=note){
    note=text
    if(!cell?.isConnected)return
    const busy=!!job,ready=!!proposal
    const cap=scope(),count=cap.maps
    const problem=!service?'Checking local editor…':!service.enabled?'Start serve.py with --editor --builder.':
      cap.library&&!service.library?'This preset needs --library with the reviewed P10 manifest.':''
    $('locStatus').textContent=text||problem||count+' map'+(count===1?'':'s')+' · New detached project'
    $('locPreview').hidden=ready||busy
    $('locReroll').hidden=!ready
    $('locApply').hidden=!ready
    $('locReject').hidden=!busy&&!ready
    $('locReject').textContent=busy?'Cancel':'Reject'
    $('locPreview').disabled=!!problem
    $('locFloor').hidden=!ready||cap.maps===1
    $('locCut').hidden=!ready||isField()
    $('locCut').setAttribute('aria-pressed',!!proposal?.cut)
    for(const node of cell.querySelectorAll('select,input,button[data-spec]'))node.disabled=busy
    $('locLandscape').hidden=!shared()
    $('locStage').parentElement.hidden=!isTown()
    $('locStage').value=stage
    $('locEra').parentElement.hidden=!cap.eras
    $('locEra').value=era
    $('locCondition').hidden=!cap.conditions
    for(const k of Object.keys(conditions))$('locCond-'+k).value=condition[k]
    $('locPurpose').parentElement.hidden=!isParcel()
    $('locPurpose').value=purpose
    $('locDress').parentElement.hidden=isParcel()||isFacility()
    $('locProfile').parentElement.hidden=!isField()
    $('locPlan').textContent=proposal?.manifest?.flights?'Landings':isTown()?'Streets':'Suitability'
    $('locProfile').value=profile
    $('locWeather').value=time
    $('locDress').value=dressing
    $('locPlan').hidden=!ready||!shared()||isParcel()
    $('locPlan').setAttribute('aria-pressed',!!proposal?.heat)
    $('locExclude').textContent=exclude.length+' protected areas · Clear'
    $('locExclude').hidden=!isField()||!exclude.length
    $('locSite').hidden=!recipe.startsWith('site/')
    for(const k in siteOptions)$('loc-'+k).value=site[k]
    $('locPreset').value=recipe
    $('locSeed').value=seed
  }
  function isolate(locked){
    document.body.classList.toggle('location-preview',locked)
    for(const node of document.querySelectorAll('.mainbar,#inspector,#tools,#desks,#zoom,#studio>article:not(#builder)'))
      node.inert=locked
  }
  function cancel(message=''){
    job?.abort()
    job=null
    if(proposal){
      proposal=null
      drag=null
      isolate(false)
      render()
    }
    state().kit.retain([],'builder')
    reflect(message)
  }
  function frame(){
    const {map,scene,visual,view,cut}=proposal
    const {canvas}=state()
    const size=canvas.clientWidth+'x'+canvas.clientHeight
    if(size!==proposal.size){
      view.fit(map)
      if(shared()&&map.streetBounds)frameField(view,canvas,map,map.streetBounds)
      else if(isTown()||isFacility()){
        const points=Object.keys(map.terrain).map(s=>s.split(',').map(Number))
        const col=i=>points.map(p=>p[i])
        frameField(view,canvas,map,[Math.min(...col(0)),Math.min(...col(1)),Math.max(...col(0)),Math.max(...col(1))])
      }else if(isField()||isParcel())frameField(view,canvas,map,proposal.manifest.bounds)
      proposal.size=size
    }
    const overlay=!proposal.heat?null:proposal.manifest?.flights?landings(map,proposal.manifest):
      isTown()?routes(map,proposal.manifest.districts.find(d=>d.map===map.id)):
      suitability(map,proposal.fields,proposal.manifest.roads)
    view.render({scene,visual,cut,selection:[],overlay,previewHour:shared()?proposal.root.hero.hour:undefined})
  }
  function show(index){
    const {root,registry,report}=proposal,{kit}=state()
    const map=root.maps[index],scene=compilePlay(map,registry)
    Object.assign(proposal,{index,map,scene,visual:artwork(scene,kit.art),size:null})
    describe()
    render()
  }
  function describe(){
    const {report,map,index}=proposal
    const r=report.maps[index],crew=proposal.manifest?.labor?.wards.find(w=>w.id===map.id)
    reflect([map.title,r.reachable+' reachable · '+map.objects.length+' pieces',
      ...(isParcel()?[proposal.manifest.unit.d.form+' · '+proposal.manifest.check.rooms+
        ' closed regions · '+proposal.manifest.check.doors+' doors']:[]),
      ...(crew?[crew.jobs.length+' people · '+crew.coverage.posts+' posts · '+crew.beds.length+' beds'+
        (proposal.heat?' · Blue bed · Pink post':'')]:[]),
      ...(proposal.manifest?.flights&&proposal.heat?['Amber operator · White return · Mint companion · Pink work face']:[]),
      ...(isFacility()?[r.exits+' links · '+r.portals.length+' doors · depth '+map.elevation]:[]),
      ...(isField()?[proposal.heat?'Green fit · Red excluded · Ivory public · Amber freight · Mint lot':
        proposal.manifest.stats.groups+' groups · '+proposal.manifest.roads.lot.choices+' viable lots']:[]),
      ...(isTown()?[proposal.heat&&!proposal.manifest?.flights?'Gold haul route · Mint lots and alleys · Gold dots at doors':
        r.exits+' links · '+r.portals.length+' doors · '+(proposal.spec.era||proposal.spec.stage)]:[]),
      ...report.warnings].join('\n'))
  }
  async function preview(){
    cancel()
    const {root,doc,base,canvas,kit,locks,hidden}=state()
    if(api.dirty())return reflect('Save the current draft first. Your edits stay in its own slot.')
    if(locks.size||hidden.size)return reflect('Show and unlock layers before starting a new project.')
    const request=job=new AbortController(),{signal}=request
    try{
      const spec=current()
      reflect('Generating '+selected(recipe).label+'…')
      const reply=await fetch('./location-preview',{method:'POST',signal,headers:{'Content-Type':'application/json'},body:JSON.stringify(spec)})
      if(!reply.ok)throw Error(reply.status===429?'Editor busy. Try again after the other preview.':'Preset refused. Check kit, library and seed in the CLI.')
      const {spec:echo,text,sha256,manifest,fields}=await reply.json()
      const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text))
      if(signal.aborted)return
      if(JSON.stringify(specification(echo))!==JSON.stringify(spec)||
          Array.from(new Uint8Array(digest),i=>i.toString(16).padStart(2,'0')).join('')!==sha256)
        throw Error('Mismatched preview. Discarded.')
      const next=X.decode(text,base)
      if(!X.isProject(next)||next.m01||next.survey||next.charter||next.routes||
         next.maps.length!==scope().maps||next.maps.some(m=>!m.survey||m.survey.source))
        throw Error('Expected a detached survey draft.')
      reflect('Checking entrances, floors and access…')
      const report=await audit(next,base,signal)
      if(signal.aborted)return
      if(report.errors.length)throw Error(report.errors[0])
      const registry=X.registry(base,next)
      const ids=[...new Set(next.maps.flatMap(m=>X.manifest(m,registry).pieces))]
      kit.retain(ids,'builder')
      reflect('Preparing '+ids.length+' registered pieces…')
      await kit.prepare(ids)
      if(signal.aborted)return
      if(state().root!==root||state().doc!==doc||api.dirty()||!cell?.isConnected||
         locks.size||hidden.size||!$('session').hidden)throw Error('Draft changed. Preview again.')
      job=null
      proposal={spec,root:next,origin:root,registry,report,manifest,fields,view:viewport(canvas,kit.art),cut:false}
      isolate(true)
      show(next.maps.indexOf(X.page(next)))
    }catch(e){if(!signal.aborted)cancel(e.message)}
  }
  function mount(host){
    cell=host
    cell.innerHTML='<details'+(opened?' open':'')+'><summary id="locTitle">Location Builder</summary>'+
      '<label>Preset<select id="locPreset">'+options()+'</select></label>'+
      '<div id="locLandscape" hidden><label>Stage<select id="locStage">'+
      settlement.stages.map(s=>'<option value="'+s.id+'">'+s.label+'</option>').join('')+
      '</select></label><label>Era<select id="locEra">'+
      eras.map(s=>'<option value="'+s.id+'">'+s.label+'</option>').join('')+
      '</select></label><details id="locCondition" hidden><summary>Block conditions</summary>'+
        Object.entries(conditions).map(([key,options])=>'<label>'+key[0].toUpperCase()+key.slice(1)+'<select id="locCond-'+key+'">'+
          options.map(v=>'<option value="'+v+'">'+v+'</option>').join('')+'</select></label>').join('')+
      '</details><label>Use<select id="locPurpose">'+
        purposes.map(id=>'<option value="'+id+'">'+uses[id][0]+'</option>').join('')+
      '</select></label><label>Landform<select id="locProfile">'+
        profiles.map(p=>'<option value="'+p.id+'">'+p.family+' · '+p.label+'</option>').join('')+
      '</select></label><div class="row"><label>Start<select id="locWeather"><option value="day">Day</option>'+
        '<option value="night">Night</option></select></label>'+
        '<label>Dressing<input id="locDress" inputmode="numeric" maxlength="10"></label></div>'+
        '<button id="locExclude" hidden></button></div>'+
      '<div id="locSite" hidden>'+Object.entries(siteOptions).map(([key,choices])=>
        '<label>'+({brief:'Building',upkeep:'Upkeep',time:'Start'})[key]+'<select id="loc-'+key+'">'+
        Object.entries(choices).map(([value,label])=>'<option value="'+value+'">'+label+'</option>').join('')+'</select></label>'
      ).join('')+'</div>'+
      '<label>Seed<input id="locSeed" inputmode="numeric" maxlength="10"></label>'+
      '<div class="row"><button id="locPreview" class="affirm">Preview</button>'+
      '<button id="locReroll">Reroll</button><button id="locApply" class="affirm">Apply</button>'+
      '<button id="locReject"></button></div>'+
      '<div class="row"><button id="locPlan" hidden>Suitability</button><button id="locCut">Cutaway</button><button id="locFloor">Switch floor</button></div>'+
      '<p id="locStatus" role="status"></p>'+
      '<div class="row"><button data-spec id="locLoad">Load spec</button><button data-spec id="locSave">Save spec</button></div>'+
      '<input id="locFile" type="file" accept=".json" hidden></details>'
    cell.firstChild.ontoggle=e=>{
      if(!host.isConnected)return
      opened=e.target.open
      if(!opened)cancel()
    }
    $('locPreset').onchange=e=>{
      recipe=e.target.value
      seed=String(selected(recipe).seed)
      cancel()
    }
    for(const k in siteOptions)$('loc-'+k).onchange=e=>{site[k]=e.target.value;cancel()}
    $('locEra').onchange=e=>{era=e.target.value;cancel()}
    $('locStage').onchange=e=>{stage=e.target.value;cancel()}
    for(const k of Object.keys(conditions))$('locCond-'+k).onchange=e=>{condition[k]=e.target.value;cancel()}
    $('locPurpose').onchange=e=>{purpose=e.target.value;cancel()}
    $('locProfile').onchange=e=>{profile=e.target.value;cancel()}
    $('locWeather').onchange=e=>{time=e.target.value;cancel()}
    $('locDress').oninput=e=>{dressing=e.target.value;cancel()}
    $('locExclude').onclick=()=>{exclude=[];cancel()}
    $('locPlan').onclick=()=>{proposal.heat=!proposal.heat;describe();render()}
    $('locSeed').oninput=e=>{seed=e.target.value;cancel()}
    $('locPreview').onclick=preview
    $('locReject').onclick=()=>cancel('Draft unchanged.')
    $('locReroll').onclick=()=>{seed=String((Number(seed)+1)>>>0);preview()}
    $('locFloor').onclick=()=>show((proposal.index+1)%proposal.root.maps.length)
    $('locCut').onclick=()=>{proposal.cut=!proposal.cut;reflect();render()}
    $('locApply').onclick=()=>{
      const {root,origin}=proposal
      if(api.applyLocation(root,origin))cancel('Applied. Undo restores your previous draft.')
    }
    $('locSave').onclick=()=>{
      try{
        const text=JSON.stringify(current(),null,2)+'\n',link=document.createElement('a')
        link.href=URL.createObjectURL(new Blob([text],{type:'application/json'}))
        link.download=recipe.replace('/','-')+'-'+seed+'.location.json'
        link.click()
        setTimeout(()=>URL.revokeObjectURL(link.href),5000)
        localStorage.setItem(store,text)
        api.toast('Specification exported and remembered here.')
      }catch(e){api.toast(e.message,true)}
    }
    $('locLoad').onclick=()=>$('locFile').click()
    $('locFile').onchange=async e=>{
      const input=e.target,file=input.files[0]
      input.value=''
      if(!file)return
      try{
        if(file.size>512)throw Error('Choose a small location specification.')
        const text=await file.text()
        if(!host.isConnected)return
        load(text)
        cancel()
      }catch(e){api.toast(e.message,true)}
    }
    reflect()
    if(!service)fetch('./location-support').then(r=>r.json()).catch(()=>({enabled:false})).then(info=>{
      service=info
      reflect()
    })
  }
  function key(e){
    if(e.key==='Escape'&&(proposal||job)){e.preventDefault();cancel();return true}
    if(!proposal)return false
    if(!cell.contains(e.target)||e.ctrlKey||e.metaKey||e.key==='F5')e.preventDefault()
    return true
  }
  // Reuse the actual map canvas, with private camera and independent pins.
  const canvas=state().canvas
  for(const type of ['pointerdown','pointerup','pointercancel','pointermove','contextmenu','wheel'])
    canvas.addEventListener(type,e=>{
      if(!proposal)return
      e.preventDefault()
      e.stopImmediatePropagation()
      const {view}=proposal
      if(type==='wheel')view.zoom(view.cam.zoom*Math.exp(-Math.sign(e.deltaY)*.18),view.local(e))
      if(type==='pointerdown'){drag=e.pointerId;canvas.setPointerCapture(drag)}
      if(type==='pointermove'&&drag===e.pointerId){view.cam.x+=e.movementX;view.cam.y+=e.movementY}
      if(type==='pointerup'||type==='pointercancel')drag=null
      render()
    },{capture:true,passive:false})
  return {mount,key,draw(){if(!proposal)return false;frame();return true},
    leave(){if(job||proposal)cancel('Draft changed. Preview again.')}}
}
